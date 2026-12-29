<?php // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- nxt is the plugin's established prefix.
/**
 * Plugin Name: Nexter Extension
 * Plugin URI: https://nexterwp.com
 * Description: Nexter Extension adds lightweight performance, security, and admin features to WordPress so you can improve and manage your website without installing many plugins.
 * Version: 4.9.7
 * Author: POSIMYTH
 * Author URI: https://posimyth.com
 * Text Domain: nexter-extension
 * Requires at least: 5.9
 * Requires PHP: 7.4
 * License: GPLv3
 * License URI: https://opensource.org/licenses/GPL-3.0
 * Domain Path: /languages
 *
 * @package Nexter Extensions
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* Define Constants */
define( 'NEXTER_EXT_FILE', __FILE__ );
define( 'NEXTER_EXT', 'nexter-extensions' );
define( 'NEXTER_EXT_BASE', plugin_basename( NEXTER_EXT_FILE ) );
define( 'NEXTER_EXT_DIR', plugin_dir_path( NEXTER_EXT_FILE ) );
define( 'NEXTER_EXT_URL', plugins_url( '/', NEXTER_EXT_FILE ) );
define( 'NEXTER_EXT_CPT', 'nxt_builder' );
define( 'NEXTER_EXT_VER', '4.9.7' );
// Rewrite-rules revision for the Theme Builder CPT. Bump this whenever the CPT's slug or
// rewrite args change to trigger a one-time automatic flush (see nxt_ext_flush_rewrite_rules
// / nxt_ext_maybe_flush_rewrite_rules). Mirrors Elementor's activation + admin_init upgrade
// flush model so users never have to open Settings → Permalinks.
define( 'NEXTER_EXT_REWRITE_VER', '1' );

// Bump whenever create_consent_log_table()'s columns change; dbDelta() adds them without touching rows.
define( 'NEXTER_EXT_CONSENT_DB_VER', '2' ); // 2: also takes the settings option off autoload

if ( ! defined( 'NXT_BUILD_POST' ) ) {
	define( 'NXT_BUILD_POST', 'nxt_builder' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- Existing public name; renaming would break integrations.
}

/* Centralized settings cache — load once, before any module reads options. */
require_once NEXTER_EXT_DIR . 'include/classes/class-nxt-options.php';
require_once NEXTER_EXT_DIR . 'include/classes/class-nxt-secret.php';
require_once NEXTER_EXT_DIR . 'include/classes/class-nxt-storage.php';

/**
 * Load Custom Login Redirect early if enabled.
 * Runs on plugins_loaded at priority 1 (before the main plugin bootstrap at priority 10) so
 * Nexter_Ext_Custom_Login_Redirect can attach init / setup_theme / wp_loaded handlers in time.
 *
 * @since 4.6.3
 */
function nexter_ext_early_custom_login_redirect() {
	if ( defined( 'WP_CLI' ) && WP_CLI ) {
		return;
	}
	$security_option = Nxt_Options::security();
	if ( ! empty( $security_option ) && isset( $security_option['custom-login']['switch'] ) && ! empty( $security_option['custom-login']['switch'] ) ) {
		require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/nexter-ext-custom-login-redirect.php';
		new Nexter_Ext_Custom_Login_Redirect();
	}
}
add_action( 'plugins_loaded', 'nexter_ext_early_custom_login_redirect', 1 );

/**
 * Nexter Extension Plugins Loaded
 */
function nexter_extension_plugins_loaded() {
	load_plugin_textdomain( 'nexter-extension', false, dirname( NEXTER_EXT_BASE ) . '/languages' );

	if ( ! version_compare( PHP_VERSION, '7.4', '>=' ) ) {
		add_action( 'admin_notices', 'nexter_ext_php_version_notice' );
	} else {
		require_once NEXTER_EXT_DIR . 'include/class-nexter-load-ext.php';
	}
}
add_action( 'plugins_loaded', 'nexter_extension_plugins_loaded' );
/**
 * Handle plugin activation.
 */
function nxt_ext_activate() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.

	if ( ! get_option( 'nexter-ext-install-data' ) ) {
		update_option(
			'nexter-ext-install-data',
			array(
				'install-version' => NEXTER_EXT_VER,
				'install-date'    => wp_date( 'd-m-Y' ),
			)
		);
	}

	require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/class-activation.php';
	if ( class_exists( 'Nexter_Ext_Activation' ) ) {
		$activation = new Nexter_Ext_Activation();
		$activation->create_login_attempt_table();

		// One consent-log table per site on network activation; later sites are covered by wp_initialize_site.
		if ( is_multisite() && function_exists( 'get_sites' ) ) {
			foreach ( get_sites( array( 'fields' => 'ids' ) ) as $site_id ) {
				$activation->create_consent_log_table( (int) $site_id );
			}
		} else {
			$activation->create_consent_log_table();
		}
	}
	delete_transient( 'nxtext_cached_feed_data' );

	// Auto-flush rewrite rules on activation (same concept as Elementor's Maintenance::activation).
	nxt_ext_flush_rewrite_rules();
}

/**
 * Register the Theme Builder CPT and flush rewrite rules.
 *
 * Shared by activation and the admin_init upgrade check. The CPT is registered directly
 * because during plugin activation its own `init` hook has not fired yet, so without this
 * the flush would omit the CPT's rules. Flushing makes the CPT permalink — and therefore
 * Elementor's editor preview — work immediately, with no manual Settings → Permalinks save.
 *
 * @return void
 */
function nxt_ext_flush_rewrite_rules() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	if ( ! post_type_exists( 'nxt_builder' ) ) {
		require_once NEXTER_EXT_DIR . 'include/nexter-template/nexter-template-function.php';
		if ( function_exists( 'nexter_builders_register_post' ) ) {
			nexter_builders_register_post();
		}
	}
	flush_rewrite_rules();
	update_option( 'nexter_ext_rewrite_ver', NEXTER_EXT_REWRITE_VER, true );
}

/**
 * Handle plugin deactivation.
 */
function nxt_ext_deactivate() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/class-deactivation.php';

	if ( is_admin() && class_exists( 'Nexter_Ext_Deactivation' ) ) {
		$deactivation = new Nexter_Ext_Deactivation();
		$deactivation->remove_login_attempt_table();
	}
	delete_transient( 'nxtext_cached_feed_data' );

	// Weekly event scheduled by earlier versions, which had usage analytics.
	wp_clear_scheduled_hook( 'posimyth_heartbeat_ne' );

	// Records stay; uninstall.php decides their fate per site via the delete-on-uninstall setting.
	wp_clear_scheduled_hook( 'nxt_cookie_consent_retention_cron' );
}

// Plugin Activation and Deactivation Hooks.
register_activation_hook( __FILE__, 'nxt_ext_activate' );
register_deactivation_hook( __FILE__, 'nxt_ext_deactivate' );

/**
 * Auto-flush rewrite rules after a plugin UPDATE or on an already-installed site.
 *
 * Register_activation_hook() does not fire on plugin updates, so — exactly like Elementor's
 * version-gated Upgrade Manager — this runs on `admin_init` (admin screens only, NEVER on
 * front-end/visitor requests) and flushes only when the stored rewrite revision differs from
 * NEXTER_EXT_REWRITE_VER. After it flushes once it records the current revision and never runs
 * again until the constant is bumped. Front-end visitors trigger nothing, and no manual
 * Settings → Permalinks save is ever required.
 *
 * @return void
 */
function nxt_ext_maybe_flush_rewrite_rules() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	if ( get_option( 'nexter_ext_rewrite_ver' ) === NEXTER_EXT_REWRITE_VER ) {
		return; // Already current — cheap autoloaded-option read, no flush.
	}
	nxt_ext_flush_rewrite_rules();
}
add_action( 'admin_init', 'nxt_ext_maybe_flush_rewrite_rules' );

/**
 * Clears what the removed usage analytics left behind on sites that arrived by update.
 *
 * Runs once per site. Only this plugin's own data is deleted; the sharing choice is stored for the
 * whole Nexter family, so uninstall.php removes it with the last of those plugins.
 *
 * @return void
 */
function nxt_ext_maybe_remove_analytics_data() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Matches this file's existing function names.
	if ( get_option( 'nexter_ext_analytics_removed' ) ) {
		return;
	}

	wp_clear_scheduled_hook( 'posimyth_heartbeat_ne' );
	delete_option( 'posimyth_ne_install_time' );
	delete_option( 'posimyth_ne_usage' );
	delete_option( 'posimyth_ne_first_use_at' );
	delete_option( 'posimyth_ne_activate_reported' );
	delete_option( 'nexter_ext_share_analytics' );
	delete_transient( 'posimyth_ne_deact_reported' );

	update_option( 'nexter_ext_analytics_removed', 1, true );
}
add_action( 'admin_init', 'nxt_ext_maybe_remove_analytics_data' );

/**
 * Cookie Consent: creates the consent-log table on every NEW subsite, not just on network activation.
 *
 * @param \WP_Site $new_site Newly created site.
 * @return void
 */
function nxt_ext_cookie_consent_new_site( $new_site ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/class-activation.php';
	if ( class_exists( 'Nexter_Ext_Activation' ) ) {
		( new Nexter_Ext_Activation() )->create_consent_log_table( (int) $new_site->blog_id );
	}
}
add_action( 'wp_initialize_site', 'nxt_ext_cookie_consent_new_site', 20 );

/**
 * Drops the consent-log table with its site; never on deactivation, because it is proof of consent.
 *
 * @param \WP_Site $old_site Site being deleted.
 * @return void
 */
function nxt_ext_cookie_consent_delete_site( $old_site ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	global $wpdb;
	switch_to_blog( (int) $old_site->blog_id );
	$wpdb->query( "DROP TABLE IF EXISTS `{$wpdb->prefix}nexter_consent_log`" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	restore_current_blog();
}
add_action( 'wp_uninitialize_site', 'nxt_ext_cookie_consent_delete_site' );

/**
 * Creates or upgrades the consent-log table on sites that arrived by update.
 *
 * Admin screens only, and a no-op once the stored revision matches NEXTER_EXT_CONSENT_DB_VER.
 *
 * @return void
 */
function nxt_ext_maybe_upgrade_consent_table() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	if ( get_option( 'nexter_ext_consent_db_ver' ) === NEXTER_EXT_CONSENT_DB_VER ) {
		return;
	}

	require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/class-activation.php';
	if ( ! class_exists( 'Nexter_Ext_Activation' ) ) {
		return;
	}

	( new Nexter_Ext_Activation() )->create_consent_log_table();

	// update_option() ignores its autoload argument for an unchanged value, so an already-stored
	// settings option stays autoloaded until this flips it (WP 6.4+; older cores keep the old behaviour).
	if ( function_exists( 'wp_set_option_autoload' ) && false !== get_option( 'nexter_cookie_consent_settings', false ) ) {
		wp_set_option_autoload( 'nexter_cookie_consent_settings', false );
	}

	update_option( 'nexter_ext_consent_db_ver', NEXTER_EXT_CONSENT_DB_VER, false );
}
add_action( 'admin_init', 'nxt_ext_maybe_upgrade_consent_table' );
/**
 * Nexter Ext notice for minimum PHP version.
 */
function nexter_ext_php_version_notice() {
	/* translators: %s: Php Required */
	$message      = sprintf( esc_html__( 'Nexter Extensions requires PHP version %s+, plugin is currently NOT RUNNING.', 'nexter-extension' ), '7.4' );
	$html_message = sprintf( '<div class="error">%s</div>', wpautop( $message ) );
	echo wp_kses_post( $html_message );
}

add_action( 'upgrader_process_complete', 'nxt_ext_after_update', 10, 2 );
/**
 * Nxt ext after update.
 *
 * @param mixed $upgrader_object Upgrader object.
 * @param mixed $options         Options.
 */
function nxt_ext_after_update( $upgrader_object, $options ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.

	if ( $options['action'] === 'update' && $options['type'] === 'plugin' ) {

		$plugin_slug = 'nexter-extension/nexter-extension.php';

		if ( isset( $options['plugins'] ) && in_array( $plugin_slug, $options['plugins'], true ) ) {
			delete_transient( 'nxtext_cached_feed_data' );
		}
	}
}
