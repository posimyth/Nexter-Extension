<?php
/**
 * Runs when Nexter Extension is DELETED (not merely deactivated).
 *
 * Clears what earlier versions stored for usage analytics (since removed from the plugin): the sharing
 * choice, the notice's answer, the counters and the weekly event.
 *
 * Deliberately narrow: beyond that it only clears the migration's own run bookkeeping and the
 * per-feature housekeeping below. The plugin's feature settings (extensions, performance,
 * security, SEO, snippets) are left alone, as are the per-object import markers and the values
 * the import wrote, so deleting and reinstalling does not wipe someone's configuration or data.
 *
 * @package NexterExtension
 */

// WordPress defines this when it invokes an uninstall script. Nothing else may run this file.
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Is another product that shares this consent still installed?
 *
 * The opt-in option, the notice's answer and the onboarding flag are shared across the Nexter
 * family. Deleting them while a sibling is still present would silently reset that sibling's
 * consent and re-prompt a user who had already decided, so those are only removed once this is the
 * last participating product on the site.
 *
 * @return bool
 */
function nxt_ext_suite_sibling_present() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
	$siblings = array(
		'the-plus-addons-for-block-editor/the-plus-addons-for-block-editor.php',
		'the-plus-addons-for-elementor-page-builder/theplus_elementor_addon.php',
	);

	foreach ( $siblings as $sibling ) {
		if ( file_exists( WP_PLUGIN_DIR . '/' . $sibling ) ) {
			return true;
		}
	}

	return false;
}

// Left behind by versions that had usage analytics.
wp_clear_scheduled_hook( 'posimyth_heartbeat_ne' );

delete_option( 'posimyth_ne_install_time' );
delete_option( 'posimyth_ne_usage' );
delete_option( 'posimyth_ne_first_use_at' );
delete_option( 'posimyth_ne_activate_reported' );
delete_option( 'nexter_ext_share_analytics' );
delete_option( 'nexter_ext_analytics_removed' );
delete_transient( 'posimyth_ne_deact_reported' );

if ( ! nxt_ext_suite_sibling_present() ) {
	// Site options first (that is how they were written), then the legacy per-blog shape.
	delete_site_option( 'posimyth_nexter_share_analytics' );
	delete_site_option( 'posi_consent_dismissed_nexter_suite' );
	delete_site_option( 'posi_consent_snoozed_until_nexter_suite' );
	delete_site_option( 'posi_consent_grace_start_nexter_suite' );
	delete_site_option( 'posimyth_ne_legacy_consent_migrated' );
	delete_option( 'posimyth_nexter_share_analytics' );
	delete_option( 'posi_consent_dismissed_nexter_suite' );
	delete_option( 'posi_consent_snoozed_until_nexter_suite' );
	delete_option( 'posi_consent_grace_start_nexter_suite' );
	delete_option( 'nxt_onboarding_done' );
}

// The migration's own bookkeeping. A run state and a per-source lock describe a run that no
// longer exists once the plugin is deleted, and a lock left behind blocks the first import
// after a reinstall until it expires.
//
// The per-object markers and the values the import wrote are deliberately NOT removed here.
// They are two halves of one record of the user's SEO data: dropping the values would destroy
// content the user may still want, and dropping only the markers would leave the plugin
// reporting work as outstanding that was in fact already done. Recovering from stale markers
// is a job for "Import it again" on the migration screen, which clears both together.
delete_option( 'nexter_content_seo_import_state' );

foreach ( array( 'yoast', 'rankmath', 'surerank', 'aioseo' ) as $nxt_ext_seo_source ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
	delete_option( 'nexter_content_seo_import_state_lock_' . $nxt_ext_seo_source );
}
unset( $nxt_ext_seo_source );

// Derived cache, rebuilt from the rules option on demand.
delete_transient( 'nxt_content_seo_redirect_compiled' );

/*
 * WP Debug Mode writes marked debug constants into wp-config.php. Take only those out again and leave
 * the site's own debug lines alone. The settings stay, so also store that the feature is now off.
 */
require_once __DIR__ . '/include/panel-settings/extensions/custom-fields/nxt-debug-mode-config.php';
if ( nxt_debug_mode_remove_edit() ) {
	foreach ( is_multisite() ? get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) : array( 0 ) as $nxt_ext_site_id ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
		$nxt_ext_options = $nxt_ext_site_id ? get_blog_option( $nxt_ext_site_id, 'nexter_extra_ext_options' ) : get_option( 'nexter_extra_ext_options' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
		if ( is_array( $nxt_ext_options ) && ! empty( $nxt_ext_options['wp-debug-mode']['switch'] ) ) {
			$nxt_ext_options['wp-debug-mode']['switch'] = false; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			$nxt_ext_site_id ? update_blog_option( $nxt_ext_site_id, 'nexter_extra_ext_options', $nxt_ext_options ) : update_option( 'nexter_extra_ext_options', $nxt_ext_options );
		}
	}
	unset( $nxt_ext_site_id, $nxt_ext_options );
}

/*
 * Content Fields and abilities housekeeping, per site. Definitions, their files and field values
 * are user content and stay; only the ability journal, the login lockout records and derived caches,
 * locks and flags go.
 */
if ( ! function_exists( 'nxt_ct_uninstall_site' ) ) {
	/**
	 * Nxt ct uninstall site.
	 */
	function nxt_ct_uninstall_site() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		global $wpdb;
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}nxt_ability_journal" );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}nxtext_login_failed" );
		foreach ( array( 'nxt_ability_journal', 'nxt_ability_journal_db', 'nxt_ability_journal_dropped', 'nxt_ability_journal_pruned_at', 'nexter_ability_cache_version', 'nexter_ability_usage', 'nxt_ct_flush_rewrite', 'nxt_model_cache', 'nxt_model_sync_error' ) as $option ) {
			delete_option( $option );
		}
		foreach ( array( 'nxt_ct_definitions_v1', 'nxt_ct_registered_args_v1', 'nxt_model_migration_backoff' ) as $transient ) {
			delete_transient( $transient );
		}
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s", $wpdb->esc_like( 'nxt_import_lock_' ) . '%', $wpdb->esc_like( 'nxt_import_job_' ) . '%' ) );
		wp_clear_scheduled_hook( 'nxt_ability_journal_prune' );
		wp_clear_scheduled_hook( 'nxt_model_copy_cleanup' );
	}
}

if ( is_multisite() && function_exists( 'get_sites' ) ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $nxt_ct_site_id ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
		switch_to_blog( (int) $nxt_ct_site_id );
		nxt_ct_uninstall_site();
		restore_current_blog();
	}
	unset( $nxt_ct_site_id );
} else {
	nxt_ct_uninstall_site();
}

/*
 * Cookie Consent, run once per site (a network uninstall executes this file a single time).
 *
 * Consent records are proof of consent, so the table and the settings go only when the owner
 * opted in via records.delete_on_uninstall. Housekeeping state and the retention cron always go.
 */
if ( ! function_exists( 'nxt_cc_uninstall_site' ) ) {
	/**
	 * Nxt cc uninstall site.
	 */
	function nxt_cc_uninstall_site() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		global $wpdb;

		$settings = get_option( 'nexter_cookie_consent_settings', array() );
		$purge    = is_array( $settings ) && ! empty( $settings['records']['delete_on_uninstall'] );

		if ( $purge ) {
			// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name, not user input.
			$wpdb->query( "DROP TABLE IF EXISTS {$wpdb->prefix}nexter_consent_log" );
			foreach ( array( 'nexter_cookie_consent_settings', 'nexter_cookie_consent_cookies', 'nexter_cookie_consent_third_party_domains', 'nexter_cookie_consent_ignored', 'nexter_ext_consent_db_ver' ) as $option ) {
				delete_option( $option );
			}
		}

		delete_option( 'nexter_cc_last_purge' );
		// phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- prefix is a constant.
		$wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s", $wpdb->esc_like( 'nxt_cc_rl_' ) . '%' ) );
		wp_clear_scheduled_hook( 'nxt_cookie_consent_retention_cron' );
	}
}

if ( is_multisite() && function_exists( 'get_sites' ) ) {
	foreach ( get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	) as $nxt_cc_site_id ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
		switch_to_blog( (int) $nxt_cc_site_id );
		nxt_cc_uninstall_site();
		restore_current_blog();
	}
} else {
	nxt_cc_uninstall_site();
}

// Per-user: the fallback notice's dismissal flag. Network-wide on purpose, since user meta is shared.
delete_metadata( 'user', 0, 'nxt_cc_fallback_notice_dismissed', '', true );
