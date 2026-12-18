<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Disable Gutenberg Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Disable_Gutenberg.
 */
class Nexter_Ext_Disable_Gutenberg {

	/**
	 * Post type opt.
	 *
	 * @var array
	 */
	public static $post_type_opt = array();

	/**
	 * Constructor.
	 */
	public function __construct() {
		$this->nxt_get_disable_gutenberg_settings();

		// Register both block-editor filters in the constructor so they are always
		// present when WordPress applies them — no dependency on $pagenow/$typenow.
		add_filter( 'use_block_editor_for_post_type', array( $this, 'maybe_disable_block_editor' ), 100, 2 );

		// Gutenberg plugin hook removal must still run at admin_init (before admin_menu fires).
		add_action( 'admin_init', array( $this, 'maybe_remove_gutenberg_hooks' ) );
		add_action( 'admin_print_styles', array( $this, 'safari_18_fix' ) );

		if ( isset( self::$post_type_opt->frontend_style ) && true === self::$post_type_opt->frontend_style ) {
			add_action( 'wp_enqueue_scripts', array( $this, 'disable_gutenberg_frontend_style' ), 100 );
		}
	}

	/**
	 * Nxt get disable gutenberg settings.
	 */
	private function nxt_get_disable_gutenberg_settings() {
		if ( isset( self::$post_type_opt ) && ! empty( self::$post_type_opt ) ) {
			return self::$post_type_opt;
		}
		$option = Nxt_Options::extra_ext();
		if ( ! empty( $option ) && isset( $option['disable-gutenberg'] )
			&& ! empty( $option['disable-gutenberg']['switch'] )
			&& ! empty( $option['disable-gutenberg']['values'] ) ) {
			self::$post_type_opt = (object) $option['disable-gutenberg']['values'];
		}
	}

	/**
	 * Filter: use_block_editor_for_post_type — disable by post type.
	 *
	 * @param mixed $use_block_editor Use block editor.
	 * @param mixed $post_type        Post type.
	 */
	public function maybe_disable_block_editor( $use_block_editor, $post_type ) {
		if ( ! $this->should_disable_for_post_type( $post_type ) ) {
			return $use_block_editor;
		}
		return false;
	}

	/**
	 * Returns true when the block editor should be suppressed for the given post type.
	 *
	 * @param mixed $post_type Post type.
	 */
	private function should_disable_for_post_type( $post_type ) {
		if ( empty( self::$post_type_opt ) ) {
			return false;
		}
		$disable_type = isset( self::$post_type_opt->type ) ? self::$post_type_opt->type : 'only-on';
		$posts        = isset( self::$post_type_opt->posts ) ? (array) self::$post_type_opt->posts : array();

		switch ( $disable_type ) {
			case 'all-post-types':
				return true;
			case 'except-on':
				// Guard: if no post types are selected, disable nothing.
				return ! empty( $posts ) && ! in_array( $post_type, $posts, true );
			case 'only-on':
			default:
				return ! empty( $posts ) && in_array( $post_type, $posts, true );
		}
	}

	/**
	 * Admin_init: remove Gutenberg plugin hooks when the plugin is active and the
	 * editor should be suppressed for the current screen's post type.
	 * Must run at admin_init because admin_menu fires before the page script takes over.
	 */
	public function maybe_remove_gutenberg_hooks() {
		if ( ! is_admin() || ! function_exists( 'gutenberg_register_scripts_and_styles' ) ) {
			return;
		}

		global $pagenow;
		$post_type = null;
		if ( 'post.php' === $pagenow ) {
			$post_type = isset( $_GET['post'] ) // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
				? get_post_type( absint( wp_unslash( $_GET['post'] ) ) ) // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
				: 'post';
		} elseif ( 'post-new.php' === $pagenow ) {
			$post_type = isset( $_GET['post_type'] ) // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
				? sanitize_text_field( wp_unslash( $_GET['post_type'] ) ) // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
				: 'post';
		}

		if ( ! $post_type || ! $this->should_disable_for_post_type( $post_type ) ) {
			return;
		}

		add_filter( 'gutenberg_can_edit_post_type', '__return_false', 100 );
		$this->remove_all_gutenberg_hooks();
	}

	/**
	 * Remove all gutenberg hooks.
	 */
	private function remove_all_gutenberg_hooks() {
		// [Gutenberg core hook removals]
		$actions = array(
			array( 'admin_menu', 'gutenberg_menu' ),
			array( 'admin_init', 'gutenberg_redirect_demo' ),
			array( 'wp_enqueue_scripts', 'gutenberg_register_scripts_and_styles' ),
			array( 'admin_enqueue_scripts', 'gutenberg_register_scripts_and_styles' ),
			array( 'admin_notices', 'gutenberg_wordpress_version_notice' ),
			array( 'rest_api_init', 'gutenberg_register_rest_widget_updater_routes' ),
			array( 'admin_print_styles', 'gutenberg_block_editor_admin_print_styles' ),
			array( 'admin_print_scripts', 'gutenberg_block_editor_admin_print_scripts' ),
			array( 'admin_print_footer_scripts', 'gutenberg_block_editor_admin_print_footer_scripts' ),
			array( 'admin_footer', 'gutenberg_block_editor_admin_footer' ),
			array( 'admin_enqueue_scripts', 'gutenberg_widgets_init' ),
			array( 'admin_notices', 'gutenberg_build_files_notice' ),
			array( 'rest_api_init', 'gutenberg_register_rest_routes' ),
			array( 'rest_api_init', 'gutenberg_add_taxonomy_visibility_field' ),
			array( 'do_meta_boxes', 'gutenberg_meta_box_save' ),
			array( 'submitpost_box', 'gutenberg_intercept_meta_box_render' ),
			array( 'submitpage_box', 'gutenberg_intercept_meta_box_render' ),
			array( 'edit_page_form', 'gutenberg_intercept_meta_box_render' ),
			array( 'edit_form_advanced', 'gutenberg_intercept_meta_box_render' ),
		);

		$filters = array(
			array( 'load_script_translation_file', 'gutenberg_override_translation_file' ),
			array( 'block_editor_settings', 'gutenberg_extend_block_editor_styles' ),
			array( 'default_content', 'gutenberg_default_demo_content' ),
			array( 'default_title', 'gutenberg_default_demo_title' ),
			array( 'block_editor_settings', 'gutenberg_legacy_widget_settings' ),
			array( 'rest_request_after_callbacks', 'gutenberg_filter_oembed_result' ),
			array( 'wp_refresh_nonces', 'gutenberg_add_rest_nonce_to_heartbeat_response_headers' ),
			array( 'get_edit_post_link', 'gutenberg_revisions_link_to_editor' ),
			array( 'wp_prepare_revision_for_js', 'gutenberg_revisions_restore' ),
			array( 'redirect_post_location', 'gutenberg_meta_box_save_redirect' ),
			array( 'filter_gutenberg_meta_boxes', 'gutenberg_filter_meta_boxes' ),
			array( 'body_class', 'gutenberg_add_responsive_body_class' ),
			array( 'admin_url', 'gutenberg_modify_add_new_button_url' ),
			array( 'register_post_type_args', 'gutenberg_filter_post_type_labels' ),
		);

		foreach ( $actions as [$hook, $func] ) {
			remove_action( $hook, $func );
		}

		foreach ( $filters as [$hook, $func] ) {
			remove_filter( $hook, $func );
		}
	}

	/**
	 * Disable Gutenberg block styles on the frontend for selected post types.
	 */
	public function disable_gutenberg_frontend_style() {
		if ( ! is_singular() ) {
			return;
		}

		global $post;
		if ( ! isset( $post->post_type ) ) {
			return;
		}

		// Read the saved mode; fall back to 'only-on' for sites that haven't set one yet.
		$disable_gutenberg_type = ( ! empty( self::$post_type_opt ) && isset( self::$post_type_opt->type ) )
			? self::$post_type_opt->type
			: 'only-on';
		$post_type              = $post->post_type;

		$should_disable = (
			( $disable_gutenberg_type === 'only-on' && ! empty( self::$post_type_opt->posts ) && in_array( $post_type, self::$post_type_opt->posts, true ) ) ||
			( $disable_gutenberg_type === 'except-on' && ! empty( self::$post_type_opt->posts ) && ! in_array( $post_type, self::$post_type_opt->posts, true ) ) ||
			( $disable_gutenberg_type === 'all-post-types' )
		);

		if ( ! $should_disable ) {
			return;
		}

		// Remove Gutenberg styles.
		$block_styles_to_keep = array(); // Add any styles you wish to retain.

		global $wp_styles;
		if ( isset( $wp_styles->queue ) && is_array( $wp_styles->queue ) ) {
			foreach ( $wp_styles->queue as $handle ) {
				if ( strpos( $handle, 'wp-block' ) === 0 && ! in_array( $handle, $block_styles_to_keep, true ) ) {
					wp_dequeue_style( $handle );
				}
			}
		}

		wp_dequeue_style( 'core-block-supports' );
		wp_dequeue_style( 'global-styles' );
		wp_dequeue_style( 'classic-theme-styles' );
		wp_deregister_style( 'wp-block-library' );
	}

	/**
	 * Safari 18 fix.
	 */
	public function safari_18_fix() {
		global $current_screen;
		if ( ! isset( $current_screen->base ) || $current_screen->base !== 'post' ) {
			return;
		}

		$clear = is_rtl() ? 'right' : 'left';
		echo '<style id="classic-editor-safari-18-temp-fix">
            _::-webkit-full-page-media, _:future, :root #post-body #postbox-container-2 {
                clear: ' . esc_html( $clear ) . ';
            }
        </style>';
	}
}

new Nexter_Ext_Disable_Gutenberg();
