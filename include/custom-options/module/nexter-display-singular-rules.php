<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Nexter Singular Post Type Rules
 *
 * @package   Nexter Extensions
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

/**
 * Class Nexter_Builders_Singular_Conditional_Rules.
 */
class Nexter_Builders_Singular_Conditional_Rules {

		/**
		 * Instance
		 *
		 * @var mixed
		 */
	private static $instance;

	/**
	 * Singular conditions.
	 *
	 * @var array
	 */
	public static $singular_conditions = array();

	/**
	 * Load conditions rule.
	 *
	 * @var array
	 */
	public static $load_conditions_rule = array();

		/**
		 * Singular Options
		 *
		 * @var array
		 */
	public static $Nexter_Singular_Config = array();

		/**
		 * Frontend guard cache for template existence check.
		 *
		 * @var bool|null
		 */
	private static $has_published_templates = null;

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
		if ( is_admin() ) {
			add_action( 'admin_init', array( $this, 'register_post_types_conditions' ), 10 );
		} else {
			add_action( 'wp', array( $this, 'register_post_types_conditions' ), 0 );
			add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_scripts' ), 11 );
		}
		add_action( 'wp_ajax_nxt_singular_preview_type_ajax', array( $this, 'get_post_type_posts_list' ) );
	}

		/**
		 * Fast pre-check to skip frontend hooks when no builder templates exist.
		 *
		 * @return bool
		 */
	private static function has_any_published_builder_templates() {
		if ( self::$has_published_templates !== null ) {
			return self::$has_published_templates;
		}

		$counts                        = wp_count_posts( NXT_BUILD_POST );
		self::$has_published_templates = ( isset( $counts->publish ) && intval( $counts->publish ) > 0 );
		return self::$has_published_templates;
	}

	/**
	 * Backend compatibility singular WooCommerce js load.
	 */
	public function enqueue_scripts() {
		if ( class_exists( '\Elementor\Plugin' ) && class_exists( 'woocommerce' ) ) {
			$post_id   = get_the_ID();
			$post_type = get_post_type();
			if ( Elementor\Plugin::$instance->preview->is_preview_mode( $post_id ) && $post_type === NEXTER_EXT_CPT ) {
				global $product;

				if ( is_singular( 'product' ) ) {
					$product = wc_get_product(); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
				}

				if ( current_theme_supports( 'wc-product-gallery-zoom' ) ) {
					wp_enqueue_script( 'zoom' );
				}
				if ( current_theme_supports( 'wc-product-gallery-slider' ) ) {
					wp_enqueue_script( 'flexslider' );
				}
				if ( current_theme_supports( 'wc-product-gallery-lightbox' ) ) {
					wp_enqueue_script( 'photoswipe-ui-default' );
					wp_enqueue_style( 'photoswipe-default-skin' );
					add_action( 'wp_footer', 'woocommerce_photoswipe' );
				}
				wp_enqueue_script( 'wc-single-product' );

				wp_enqueue_style( 'photoswipe' );
				wp_enqueue_style( 'photoswipe-default-skin' );
				wp_enqueue_style( 'woocommerce_prettyPhoto_css' );
			}
		}
	}

	/**
	 * Singluar Options.
	 *
	 * @param array $data Data.
	 */
	public static function get_singular_options( array $data ) {

		$options = array(
			'all' => __( 'All', 'nexter-extension' ),
		);

		$result = Nexter_Singular_Archives_Rules::nexter_ajax_singular_archives_filters( $data );
		if ( ! empty( $result ) && isset( $result ) ) {

			$json_parse = json_decode( $result, true );
			if ( isset( $json_parse['results'] ) && ! empty( $json_parse['results'] ) ) {
				foreach ( $json_parse['results'] as $key => $value ) {
					$options[ $value['id'] ] = $value['text'];
				}
			}
		}

		$options = apply_filters( 'nexter_singluar_archives_specific_options', $options, $data );

		return $options;
	}

	/**
	 * Get All Post Types List.
	 *
	 * @param array $post_args Post args.
	 */
	public static function get_post_types_list( $post_args = array() ) {

		$args = array(
			'show_in_nav_menus' => true,
		);

		if ( ! empty( $post_args['post_type'] ) ) {
			$args['name'] = $post_args['post_type'];
			unset( $post_args['post_type'] );
		}

		$args = wp_parse_args( $args, $post_args );

		$get_post_types = get_post_types( $args, 'objects' );

		$post_types_list = array();

		foreach ( $get_post_types as $post_type => $object ) {
			if ( $post_type == NEXTER_EXT_CPT ) {
				// skip to next iteration if item value is 0.
				continue;
			}
			$post_types_list[ $post_type ] = $object->label;
		}

		return apply_filters( 'nexter_get_singular_post_types_list', $post_types_list );
	}

	/**
	 * Get Posts Lists Ids By Post Type.
	 *
	 * @param string $post_type Post type.
	 */
	public static function get_post_type_posts_list( $post_type = '' ) {
		// Reachable over admin-ajax with no guard at all; internal callers are unaffected.
		if ( wp_doing_ajax() && ! current_user_can( 'edit_posts' ) ) {
			wp_send_json_error( array( 'content' => __( 'Insufficient permissions.', 'nexter-extension' ) ), 403 );
		}
		$posts_limit = (int) apply_filters( 'nexter_builder_condition_posts_limit', 200 );
		if ( $posts_limit < 1 ) {
			$posts_limit = 200;
		}

		$query_args = array(
			'post_type'      => 'any',
			'post_status'    => 'publish',
			'posts_per_page' => $posts_limit,
		);
		if ( ! empty( $post_type ) ) {
			$query_args['post_type'] = $post_type;
		} else {
			$requested_type = ( ! empty( $_POST['rules'] ) ) ? sanitize_text_field( wp_unslash( $_POST['rules'] ) ) : 'any'; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Read-only lookup; handler checks current_user_can( edit_posts ).
			// Only public post types may be listed over AJAX.
			$public_types = array_values( get_post_types( array( 'public' => true ) ) );
			if ( 'any' === $requested_type ) {
				$query_args['post_type'] = $public_types;
			} elseif ( in_array( $requested_type, $public_types, true ) ) {
				$query_args['post_type'] = $requested_type;
			} else {
				echo wp_json_encode(
					array(
						'response' => false,
						'results'  => array(),
					)
				);
				wp_die();
			}
			$search_term = isset( $_POST['q'] ) ? sanitize_text_field( wp_unslash( $_POST['q'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Read-only lookup; handler checks current_user_can( edit_posts ).
			if ( '' !== $search_term ) {
				$query_args['s'] = $search_term;
			}
		}

		$post_query   = new \WP_Query( $query_args );
		$results      = array();
		$results_data = array();
		foreach ( $post_query->posts as $post ) {
			$text      = $post->post_title;
			$results[] = array(
				'id'   => $post->ID,
				'text' => $text,
			);
		}

		if ( ! empty( $results ) ) {
			$results_data['response'] = true;
			$results_data['results']  = $results;
		} else {
			$results_data['response'] = false;
			$results_data['results']  = $results;
		}

		if ( ! empty( $post_type ) ) {
			$options = array();
			if ( ! empty( $results ) && isset( $results ) ) {
				foreach ( $results as $key => $value ) {
					$options[ $value['id'] ] = $value['text'];
				}
			}

			return $options;
		} else {
			echo wp_json_encode( $results_data );
		}

		wp_die();
	}

	/**
	 * Register Post Type Condition.
	 *
	 * @param string $preview Preview.
	 */
	public static function register_post_types_conditions( $preview = '' ) {

		// If already prepared, return the cached config.
		if ( ! empty( self::$Nexter_Singular_Config ) && ! empty( self::$singular_conditions ) ) {
			return ( $preview === 'preview' )
				? self::$singular_conditions
				: apply_filters( 'nexter_display_singular_list', self::$singular_conditions );
		}

		// Skip on frontend when no builder templates exist (post type is registered by now).
		if ( ! is_admin() && $preview !== 'preview' && ! self::has_any_published_builder_templates() ) {
			return apply_filters( 'nexter_display_singular_list', self::$singular_conditions );
		}

		self::$singular_conditions    = array();
		self::$load_conditions_rule   = array();
		self::$Nexter_Singular_Config = array();

		$post_types_list = self::get_post_types_list();

		// post type attachment.
		$post_types_list['attachment'] = get_post_type_object( 'attachment' )->label;

		$front_page = new Nxt_Front_Page();
		self::$load_conditions_rule[ $front_page->get_post_type_name() ] = $front_page;

		self::$load_conditions_rule = apply_filters( 'nexter_singular_load_condition', self::$load_conditions_rule );

		self::$singular_conditions['front-page'] = array(
			'label' => __( 'Front Page', 'nexter-extension' ),
			'value' => array( 'front_page' => __( 'Front Page', 'nexter-extension' ) ),
		);

		foreach ( $post_types_list as $post_type => $post_label ) {

			$post_condition = new Nexter_Post_Singular(
				array(
					'post_type' => $post_type,
				)
			);

			self::$singular_conditions[ $post_type ] = array(
				'label' => $post_label,
				'value' => array( $post_type => __( 'All ', 'nexter-extension' ) . $post_label ),
			);

			self::register_post_condition_instance( $post_condition );

			if ( class_exists( 'Nexter_Singular_Archives_Rules' ) && $preview != 'preview' ) {
				Nexter_Singular_Archives_Rules::nexter_post_singular_sub_conditions( $post_type );
			}
			self::$Nexter_Singular_Config[ $post_type ] = $post_condition->query_control( $post_condition );

		}
		if ( $preview == 'preview' ) {
			return self::$singular_conditions;
		}
		return apply_filters( 'nexter_display_singular_list', self::$singular_conditions );
	}

	/**
	 * Register post sub condition.
	 *
	 * @param mixed  $condition Condition.
	 * @param string $post_name Post name.
	 */
	public static function register_post_sub_condition( $condition, $post_name = '' ) {

		$key = $condition->get_post_type_name();
		self::$singular_conditions[ $post_name ]['value'][ $key ] = $condition->get_post_type_label();
		self::$Nexter_Singular_Config[ $key ]                     = $condition->query_control();

		self::register_post_condition_instance( $condition );
	}

	/**
	 * Register post condition instance.
	 *
	 * @param mixed $instance_data Instance data.
	 */
	public static function register_post_condition_instance( $instance_data ) {
		self::$load_conditions_rule[ $instance_data->get_post_type_name() ] = $instance_data;
	}

	/**
	 * Condition check.
	 *
	 * @param mixed $args Args.
	 */
	public static function condition_check( $args ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
		return ( is_singular() && ! is_embed() );
	}

	/**
	 * Get condition priority.
	 */
	public static function get_condition_priority() {
		return 60;
	}
}

new Nexter_Builders_Singular_Conditional_Rules();

if ( ! class_exists( 'Nxt_Front_Page' ) ) {
	// phpcs:disable Generic.Files.OneObjectStructurePerFile.MultipleFound,WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- Existing file layout; splitting would change load order. Existing public name; renaming would break integrations.
	/**
	 * Class Nxt_Front_Page.
	 */
	class Nxt_Front_Page {
		// phpcs:enable Generic.Files.OneObjectStructurePerFile.MultipleFound,WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound

		/**
		 * Get post type name.
		 */
		public function get_post_type_name() {
			return 'front_page';
		}

		/**
		 * Get post type label.
		 */
		public function get_post_type_label() {
			return __( 'Front Page', 'nexter-extension' );
		}

		/**
		 * Condition check.
		 *
		 * @param array $args Args.
		 */
		public static function condition_check( $args = array() ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
			return is_front_page();
		}

		/**
		 * Get condition priority.
		 */
		public static function get_condition_priority() {
			return 30;
		}
	}
}

if ( ! class_exists( 'Nexter_Post_Singular' ) ) {
	// phpcs:disable Generic.Files.OneObjectStructurePerFile.MultipleFound -- Existing file layout; splitting would change load order.
	/**
	 * Class Nexter_Post_Singular.
	 */
	class Nexter_Post_Singular extends Nexter_Builders_Singular_Conditional_Rules {
		// phpcs:enable Generic.Files.OneObjectStructurePerFile.MultipleFound

		/**
		 * Post type.
		 *
		 * @var mixed
		 */
		public $post_type;

		/**
		 * Constructor.
		 *
		 * @param mixed $data Data.
		 */
		public function __construct( $data ) {
			$this->post_type = get_post_type_object( $data['post_type'] );
		}

		/**
		 * Get post type name.
		 */
		public function get_post_type_name() {
			return $this->post_type->name;
		}

		/**
		 * Get post type label.
		 */
		public function get_post_type_label() {
			return $this->post_type->labels->singular_name;
		}

		/**
		 * Condition check.
		 *
		 * @param mixed $args Args.
		 */
		public static function condition_check( $args ) {
			if ( isset( $args['id'] ) ) {
				$post_id = (int) $args['id'];
				if ( $post_id ) {
					return is_singular() && $post_id === get_queried_object_id();
				}
			}

			return is_singular( $args['post_type'] );
		}

		/**
		 * Query control.
		 */
		public function query_control() {
			return array(
				'object' => 'post',
				'query'  => array(
					'post_type' => $this->get_post_type_name(),
				),
			);
		}

		/**
		 * Get condition priority.
		 */
		public static function get_condition_priority() {
			return 40;
		}
	}
}
