<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Deactivate Plugin Nexter Extension
 *
 * @since 4.3.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Nexter_Ext_Deactivation.
 */
class Nexter_Ext_Deactivation {

	/**
	 * Drops the login attempt log table used for Limit Login Attempts feature.
	 *
	 * @return void
	 */
	public function remove_login_attempt_table() {
		global $wpdb;

		$table_name = $wpdb->prefix . 'nxtext_login_failed';
		$table_name = esc_sql( $table_name );
		// Use $wpdb->query safely to drop the table if it exists.
		$wpdb->query( "DROP TABLE IF EXISTS `$table_name`" ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- plugin-owned log table; name built from $wpdb->prefix.
	}
}
