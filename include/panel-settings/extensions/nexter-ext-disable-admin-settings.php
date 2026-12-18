<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Disable Admin Settings Extension.
 *
 * @since 1.1.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Disable_Admin_Settings.
 */
class Nexter_Ext_Disable_Admin_Settings {

	/**
	 * Constructor
	 */
	public function __construct() {

		$extension_option = Nxt_Options::extra_ext();

		if ( ! empty( $extension_option ) && isset( $extension_option['disable-admin-setting'] ) && ! empty( $extension_option['disable-admin-setting']['switch'] ) && ! empty( $extension_option['disable-admin-setting']['values'] ) ) {
			$disable_values = $extension_option['disable-admin-setting']['values'];

			if ( is_admin() && ! empty( $disable_values ) ) {
				// Only the visible notices are hidden. The WordPress update checks themselves are never disabled or altered.
				$hide_css = '';
				if ( in_array( 'disable_theme_up_noti', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					add_filter( 'auto_theme_update_send_email', '__return_false' );
					$hide_css .= '.theme-update-message,.update-message.notice-warning.theme-update-message,.theme-browser .theme .update-message,#menu-appearance .update-plugins{display:none!important;}';
				}
				if ( in_array( 'disable_plugin_up_noti', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					add_filter( 'auto_plugin_update_send_email', '__return_false' );
					$hide_css .= '.plugin-update-tr,#menu-plugins .update-plugins,.plugins .update .plugin-title ~ .update-message{display:none!important;}';
				}
				if ( '' !== $hide_css ) {
					add_action(
						'admin_head',
						function () use ( $hide_css ) {
							echo '<style id="nxt-hide-update-notices">' . esc_html( $hide_css ) . '</style>';
						}
					);
				}
				if ( in_array( 'disable_admin_notice', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					add_action(
						'in_admin_header',
						function () {
							remove_all_actions( 'admin_notices' );
							remove_all_actions( 'all_admin_notices' );
						},
						1000
					);
				}
				if ( in_array( 'disable_core_up_noti', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					// Hide the core update nag and footer version only; the core update check is untouched.
					add_filter( 'update_footer', '__return_false', 11 );
					add_action(
						'admin_init',
						function () {
							remove_action( 'admin_notices', 'update_nag', 3 );
							remove_action( 'network_admin_notices', 'update_nag', 3 );
							remove_action( 'admin_notices', 'maintenance_nag', 10 );
							remove_action( 'network_admin_notices', 'maintenance_nag', 10 );
						}
					);
				}
				if ( in_array( 'remove_admin_panel', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					add_action(
						'admin_init',
						function () {
							remove_action( 'welcome_panel', 'wp_welcome_panel' );
						}
					);
				}

				add_action(
					'wp_dashboard_setup',
					function () use ( $disable_values ) {
						global $wp_meta_boxes;

						$widgets_to_disable = array(
							'disable_dashboard_activity'  => 'dashboard_activity',
							'disable_dashboard_right_now' => 'dashboard_right_now',
							'disable_dashboard_quick_press' => 'dashboard_quick_press',
							'disable_dashboard_site_health' => 'dashboard_site_health',
							'disable_dashboard_primary'   => 'dashboard_primary',
							'disable_wc_dashboard_status' => 'woocommerce_dashboard_status',
							'disable_wc_recent_reviews'   => 'woocommerce_dashboard_recent_reviews',
							'disable_wc_admin_setup'      => 'wc_admin_dashboard_setup',
						);

						foreach ( $widgets_to_disable as $key => $widget_id ) {
							if ( in_array( $key, $disable_values, true ) ) {
								foreach ( array( 'normal', 'side' ) as $context ) {
									if ( isset( $wp_meta_boxes['dashboard'][ $context ]['core'][ $widget_id ] ) ) {
										unset( $wp_meta_boxes['dashboard'][ $context ]['core'][ $widget_id ] );
									} elseif ( isset( $wp_meta_boxes['dashboard'][ $context ]['high'][ $widget_id ] ) ) {
										unset( $wp_meta_boxes['dashboard'][ $context ]['high'][ $widget_id ] );
									}
								}
							}
						}
					},
					PHP_INT_MAX
				);

				if ( in_array( 'remove_php_up_notice', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					remove_action( 'admin_notices', 'update_nag', 3 );

					/**
					 * Nxt remove php update notice.
					 */
					function nxt_remove_php_update_notice() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
						remove_meta_box( 'dashboard_php_nag', 'dashboard', 'normal' );
					}
					add_action( 'wp_dashboard_setup', 'nxt_remove_php_update_notice' );
				}
			} elseif ( ! empty( $disable_values ) && in_array( 'disable_fadmin_bar', $disable_values ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
				add_filter( 'show_admin_bar', '__return_false' );
			}
		}
	}
}

new Nexter_Ext_Disable_Admin_Settings();
