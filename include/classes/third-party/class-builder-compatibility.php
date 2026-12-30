<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName,WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- Renaming the file would break require paths. nxt is the plugin's established prefix.
/**
 * Theme Page Builder Compatibility
 *
 * @package Nexter Extension
 * @since   3.2.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Nexter_Builder_Compatibility' ) ) {

	/**
	 * Class Nexter_Builder_Compatibility.
	 */
	class Nexter_Builder_Compatibility {

		/**
		 * Instance
		 *
		 * @var mixed
		 */
		private static $instance;

		/**
		 * Template post ids.
		 *
		 * @var array
		 */
		protected $template_post_ids = array();

		/**
		 * Settings in which Nexter Blocks keep the id of a template they load.
		 */
		const TEMPLATE_SETTINGS = array( 'templates', 'blockTemplate', 'blockTemp', 'blockTemp1', 'blockTemp2', 'gblblockTemp', 'resblockTemp', 'frontTemp', 'backTemp', 'tempList', 'Rtemplet', 'contentSource' );

		/**
		 * One entry per template being rendered: the templates its Nexter blocks load
		 * (content hash => ids of the templates around it) and their held shortcodes.
		 *
		 * @var array
		 */
		private static $renders = array();

		/**
		 * Block parser class that was in use before ours.
		 *
		 * @var string
		 */
		private static $parser_class = 'WP_Block_Parser';

		/**
		 * Initiator
		 */
		public static function get_instance() {
			if ( ! isset( self::$instance ) ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Constructor
		 */
		public function __construct() {
			add_filter( 'nexter_template_load_ids', array( $this, 'nexter_template_list_ids' ), 10, 1 );
		}

		/**
		 * Nexter template list ids.
		 *
		 * @param mixed $post_ids Post ids.
		 */
		public function nexter_template_list_ids( $post_ids ) {
			if ( ! empty( $this->template_post_ids ) ) {
				$post_ids = array_unique( array_merge( array_keys( $this->template_post_ids ), $post_ids ) );
			}
			return $post_ids;
		}

		/**
		 * Get activate page builder
		 *
		 * @since 2.0.2
		 *
		 * @param mixed $post_id Post id.
		 */
		public function get_active_page_builder( $post_id ) {
			global $wp_post_types;

				$post = get_post( $post_id );

				$this->template_post_ids[ (int) $post_id ] = true;

			if ( function_exists( 'ultimate_post' ) ) {
				$ultp = ultimate_post();

				// Common method across versions (if it exists).
				if ( method_exists( $ultp, 'register_scripts_common' ) ) {
					$ultp->register_scripts_common();
				}

				// If old version defines set_css_style().
				if ( method_exists( $ultp, 'set_css_style' ) ) {
					$ultp->set_css_style( $post_id );
				} elseif ( method_exists( $ultp, 'enqueue_styles' ) ) {
					// Otherwise, if new version has enqueue_styles().
					$ultp->enqueue_styles();
				} elseif ( method_exists( $ultp, 'enqueue_scripts_common' ) ) {
					// As a fallback, possibly enqueue scripts common.
					$ultp->enqueue_scripts_common();
				}
			}

				// Activate Visual Composer.
				$vc_status = get_post_meta( $post_id, '_wpb_vc_js_status', true );
			if ( class_exists( 'Vc_Manager' ) && ( $vc_status == 'true' || has_shortcode( $post->post_content, 'vc_row' ) ) ) {
				return Nexter_Visual_Composer_Builder::get_instance();
			}

			if ( ! empty( get_post_meta( $post_id, '_bricks_template_type', true ) ) && class_exists( 'Bricks\Frontend' ) ) {
				return Nexter_Bricks_Builder::get_instance();
			}

				// Activate Elementor.
			if ( class_exists( '\Elementor\Plugin' ) && $this->check_elementor_build( $post_id ) ) {
				return Nexter_Elementor_Builder::get_instance();
			}

				// Activate Beaver.
			if ( class_exists( 'FLBuilderModel' ) ) {
				if ( apply_filters( 'fl_builder_do_render_content', true, FLBuilderModel::get_post_id() ) && get_post_meta( $post_id, '_fl_builder_enabled', true ) ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Existing public name; renaming would break integrations.
					return Nexter_Beaver_Builder::get_instance();
				}
			}

			$has_rest_support = false;
			if ( defined( 'NXT_BUILD_POST' ) && isset( $wp_post_types[ NXT_BUILD_POST ] ) ) {
				$has_rest_support = $wp_post_types[ NXT_BUILD_POST ]->show_in_rest;
			}

			if ( $has_rest_support ) {
				return new Nexter_Gutenberg_Editor();
			}

			return self::get_instance();
		}

		/**
		 * Check Elementor Builder
		 *
		 * @since 2.0.3
		 *
		 * @param mixed $post_id Post id.
		 */
		public function check_elementor_build( $post_id ) {
			if ( class_exists( '\Elementor\Plugin' ) ) {
				if ( version_compare( ELEMENTOR_VERSION, '1.5.0', '<' ) ) {
					return ( 'builder' === Elementor\Plugin::$instance->db->get_edit_mode( $post_id ) );
				} else {
					$document = Elementor\Plugin::$instance->documents->get( $post_id );
					if ( $document ) {
						return $document->is_built_with_elementor();
					} else {
						return false;
					}
				}
			} else {
				return false;
			}
		}

		/**
		 * Post Render content.
		 *
		 * @param mixed $post_id Post id.
		 */
		public function render_content( $post_id ) {

			$cur_post = get_post( $post_id, OBJECT );
			if ( ! $cur_post ) {
				return; // Deleted or stale template id.
			}

			/*
			 * Shortcodes run only on the template's stored content. The core
			 * the_content filter renders blocks (priority 9) before do_shortcode
			 * (priority 11), so block output holding visitor text (e.g. the search
			 * term printed by core/query-title) would otherwise be run as shortcodes.
			 */
			$shortcodes         = array();
			$content            = $this->prepare_shortcodes( wp_kses_post( $cur_post->post_content ), $shortcodes );
			$shortcode_priority = has_filter( 'the_content', 'do_shortcode' );
			if ( false !== $shortcode_priority ) {
				remove_filter( 'the_content', 'do_shortcode', $shortcode_priority );
			}
			ob_start();
				echo apply_filters( 'the_content', $content ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped,WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Existing public name; renaming would break integrations.
			$output = ob_get_clean();
			if ( false !== $shortcode_priority ) {
				add_filter( 'the_content', 'do_shortcode', $shortcode_priority );
			}
			echo $this->restore_shortcodes( $output, $shortcodes ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		}

		/**
		 * Run the shortcodes of a template's stored content before its blocks are rendered.
		 *
		 * WordPress ignores shortcodes inside HTML comments, which is where blocks keep their
		 * attributes (button text, info box description, ...). Those shortcodes are swapped for
		 * placeholders here and run by restore_shortcodes() once the blocks are rendered.
		 *
		 * Every call must be followed by one restore_shortcodes() call.
		 *
		 * @param string $content    Stored template content.
		 * @param array  $shortcodes Filled with placeholder => shortcode text.
		 * @return string Content ready for block rendering.
		 */
		protected function prepare_shortcodes( $content, &$shortcodes ) {
			$content    = (string) $content;
			$shortcodes = array();

			if ( ! self::$renders ) {
				add_filter( 'block_parser_class', array( __CLASS__, 'use_template_parser' ), PHP_INT_MAX );
			}
			self::$renders[] = array(
				'templates'  => array(),
				'shortcodes' => array(),
			);

			return $this->prepare_template_content( $content, parse_blocks( $content ), $shortcodes );
		}

		/**
		 * Hold the shortcodes in block attributes and run the ones in the text.
		 *
		 * @param string $content    Stored template content.
		 * @param array  $blocks     The same content, parsed.
		 * @param array  $shortcodes Filled with placeholder => shortcode text.
		 * @param array  $parents    Ids of the patterns and templates around this content.
		 * @return string Content ready for block rendering.
		 */
		private function prepare_template_content( $content, $blocks, &$shortcodes, $parents = array() ) {
			if ( has_blocks( $content ) && $this->can_hold_shortcodes( $content ) ) {
				$changed = false;
				$blocks  = $this->hold_block_shortcodes( $blocks, $shortcodes, $changed, $parents );
				if ( $changed ) {
					$content = serialize_blocks( $blocks );
				}
			}

			return do_shortcode( $content );
		}

		/**
		 * Whether block content can hold shortcodes, itself or in a pattern or template it loads.
		 *
		 * @param string $content Stored block content.
		 * @return bool
		 */
		private function can_hold_shortcodes( $content ) {
			return false !== strpos( $content, '[' ) || has_block( 'core/block', $content ) || preg_match( '/"(' . implode( '|', self::TEMPLATE_SETTINGS ) . ')":"?[1-9]/', $content );
		}

		/**
		 * Use our block parser while a template is rendered. Hooked to block_parser_class.
		 *
		 * @param string $parser_class Block parser class.
		 * @return string
		 */
		public static function use_template_parser( $parser_class ) {
			if ( 'Nexter_Template_Block_Parser' !== $parser_class ) {
				self::$parser_class = $parser_class;
			}
			return 'Nexter_Template_Block_Parser';
		}

		/**
		 * Parse block content. Shortcodes in a template that a Nexter block loads are handled
		 * here like those of the template around it, because the block renders it by itself.
		 *
		 * @param string $content Block content.
		 * @return array Parsed blocks.
		 */
		public static function parse_template_blocks( $content ) {
			$parser = new self::$parser_class();
			$blocks = $parser->parse( $content );
			$render = count( self::$renders ) - 1;
			$hash   = md5( $content );

			if ( ! isset( self::$renders[ $render ]['templates'][ $hash ] ) ) {
				return $blocks;
			}

			$shortcodes = array();
			$prepared   = self::get_instance()->prepare_template_content( $content, $blocks, $shortcodes, self::$renders[ $render ]['templates'][ $hash ] );

			self::$renders[ $render ]['shortcodes'] += $shortcodes;
			if ( $prepared === $content ) {
				return $blocks;
			}
			$parser = new self::$parser_class();
			return $parser->parse( $prepared );
		}

		/**
		 * Note the templates that a Nexter block loads, so that parse_template_blocks() knows them.
		 *
		 * @param array $block   Parsed block.
		 * @param bool  $changed Set to true when the block was changed.
		 * @param array $parents Ids of the patterns and templates around the block.
		 * @return array Parsed block, without templates that would load themselves again.
		 */
		private function note_block_templates( $block, &$changed, $parents ) {
			$render = count( self::$renders ) - 1;
			$loops  = array();

			array_walk_recursive(
				$block['attrs'],
				function ( &$value, $key ) use ( $render, $parents, &$loops ) {
					if ( ! in_array( $key, self::TEMPLATE_SETTINGS, true ) || ! is_numeric( $value ) ) {
						return;
					}
					// Same translation lookup as in Nexter Blocks.
					$id       = (int) apply_filters( 'wpml_object_id', (int) $value, get_post_type( (int) $value ), true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- WPML hook.
					$template = $id ? get_post( $id ) : null;
					if ( ! $template ) {
						return;
					}
					if ( in_array( $id, $parents, true ) ) {
						// A template inside itself prints nothing, as for synced patterns.
						$loops[] = 'data-ref="' . $value . '"';
						$value   = '';
						return;
					}
					self::$renders[ $render ]['templates'][ md5( $template->post_content ) ] = array_merge( $parents, array( $id ) );
				}
			);

			if ( $loops ) {
				$changed = true;
				foreach ( $block['innerContent'] as $index => $html ) {
					$block['innerContent'][ $index ] = is_string( $html ) ? str_replace( $loops, 'data-ref=""', $html ) : $html;
				}
			}

			return $block;
		}

		/**
		 * Swap shortcodes in block attributes for placeholders, including blocks in synced patterns.
		 *
		 * @param array $blocks     Parsed blocks.
		 * @param array $shortcodes Filled with placeholder => shortcode text.
		 * @param bool  $changed    Set to true when a block was changed.
		 * @param array $parents    Ids of the synced patterns and templates being expanded.
		 * @return array Parsed blocks.
		 */
		private function hold_block_shortcodes( $blocks, &$shortcodes, &$changed, $parents = array() ) {
			foreach ( $blocks as $index => $block ) {
				$inner_parents = $parents;

				if ( 'core/block' === $block['blockName'] ) {
					$ref     = isset( $block['attrs']['ref'] ) ? (int) $block['attrs']['ref'] : 0;
					$is_loop = in_array( $ref, $parents, true );
					// A pattern inside itself prints nothing, as in WordPress.
					$pattern = $is_loop ? array() : $this->get_shortcode_pattern_blocks( $block );

					if ( $is_loop || $pattern ) {
						// Same markup core/block prints, but its shortcodes are now handled as template content.
						$block           = array(
							'blockName'    => null,
							'attrs'        => array(),
							'innerBlocks'  => $pattern,
							'innerHTML'    => '',
							'innerContent' => $pattern ? array_fill( 0, count( $pattern ), null ) : array(),
						);
						$inner_parents[] = $ref;
						$changed         = true;
					}
				}

				if ( ! empty( $block['attrs'] ) ) {
					if ( 0 === strpos( (string) $block['blockName'], 'tpgb/' ) ) {
						$block = $this->note_block_templates( $block, $changed, $parents );
					}
					$block['attrs'] = $this->hold_attribute_shortcodes( $block['attrs'], $shortcodes, $changed );
				}
				if ( ! empty( $block['innerBlocks'] ) ) {
					$block['innerBlocks'] = $this->hold_block_shortcodes( $block['innerBlocks'], $shortcodes, $changed, $inner_parents );
				}

				$blocks[ $index ] = $block;
			}

			return $blocks;
		}

		/**
		 * Get the blocks of a synced pattern that can hold shortcodes.
		 *
		 * @param array $block Parsed core/block block.
		 * @return array Parsed blocks, or an empty array to leave the pattern to WordPress.
		 */
		private function get_shortcode_pattern_blocks( $block ) {
			$ref = isset( $block['attrs']['ref'] ) ? (int) $block['attrs']['ref'] : 0;
			// Pattern overrides need the context that core/block provides.
			if ( ! $ref || ! empty( $block['attrs']['content'] ) || ! empty( $block['attrs']['overrides'] ) ) {
				return array();
			}

			$pattern = get_post( $ref );
			if ( ! $pattern || 'wp_block' !== $pattern->post_type || 'publish' !== $pattern->post_status || ! empty( $pattern->post_password ) ) {
				return array();
			}
			if ( ! $this->can_hold_shortcodes( $pattern->post_content ) ) {
				return array();
			}

			return parse_blocks( $pattern->post_content );
		}

		/**
		 * Swap shortcodes in attribute values for placeholders.
		 *
		 * @param mixed $value      Attribute value.
		 * @param array $shortcodes Filled with placeholder => shortcode text.
		 * @param bool  $changed    Set to true when a value was changed.
		 * @return mixed Attribute value.
		 */
		private function hold_attribute_shortcodes( $value, &$shortcodes, &$changed ) {
			global $shortcode_tags;

			if ( is_array( $value ) ) {
				foreach ( $value as $key => $item ) {
					$value[ $key ] = $this->hold_attribute_shortcodes( $item, $shortcodes, $changed );
				}
				return $value;
			}

			if ( ! is_string( $value ) || false === strpos( $value, '[' ) || empty( $shortcode_tags ) ) {
				return $value;
			}

			return preg_replace_callback(
				'/' . get_shortcode_regex() . '/',
				function ( $found ) use ( &$shortcodes, &$changed ) {
					// Keyed hash: visitors cannot guess it, and it is the same on every page load.
					$placeholder                = 'nxtsc' . wp_hash( $found[0], 'nonce' ) . 'x';
					$shortcodes[ $placeholder ] = $found[0];
					$changed                    = true;
					return $placeholder;
				},
				$value
			);
		}

		/**
		 * Run the shortcodes held by prepare_shortcodes() in the rendered output.
		 *
		 * Only the held shortcodes run; any other bracketed text in the output is left as text.
		 *
		 * @param string $output     Rendered output.
		 * @param array  $shortcodes Placeholder => shortcode text.
		 * @return string Output.
		 */
		protected function restore_shortcodes( $output, $shortcodes ) {
			$render = array_pop( self::$renders );
			if ( ! self::$renders ) {
				remove_filter( 'block_parser_class', array( __CLASS__, 'use_template_parser' ), PHP_INT_MAX );
			}
			if ( $render ) {
				$shortcodes += $render['shortcodes'];
			}

			if ( empty( $shortcodes ) ) {
				return $output;
			}

			$parts = wp_html_split( $output );
			foreach ( $parts as $index => $part ) {
				if ( false === strpos( $part, 'nxtsc' ) ) {
					continue;
				}

				if ( '<' === substr( $part, 0, 1 ) ) {
					// Inside a tag: hide other brackets, then let WordPress apply its rules for shortcodes in HTML attributes.
					$part            = str_replace( array( '[', ']' ), array( '&#91;', '&#93;' ), $part );
					$parts[ $index ] = do_shortcode( strtr( $part, array_map( 'esc_attr', $shortcodes ) ) );
				} else {
					$parts[ $index ] = strtr( $part, array_map( 'do_shortcode', array_filter( $shortcodes, function ( $placeholder ) use ( $part ) {
						return false !== strpos( $part, $placeholder );
					}, ARRAY_FILTER_USE_KEY ) ) );
				}
			}

			return implode( '', $parts );
		}
	}

	/**
	 * Block parser in use while Nexter_Builder_Compatibility renders a template.
	 */
	class Nexter_Template_Block_Parser { // phpcs:ignore Generic.Files.OneObjectStructurePerFile.MultipleFound -- Tiny helper, used only by the class above.

		/**
		 * Parse block content.
		 *
		 * @param string $document Block content.
		 * @return array Parsed blocks.
		 */
		public function parse( $document ) {
			return Nexter_Builder_Compatibility::parse_template_blocks( $document );
		}
	}

	Nexter_Builder_Compatibility::get_instance();
}
