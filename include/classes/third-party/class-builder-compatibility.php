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
			$content            = do_shortcode( wp_kses_post( $cur_post->post_content ) );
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
			echo $output; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		}
	}

	Nexter_Builder_Compatibility::get_instance();
}
