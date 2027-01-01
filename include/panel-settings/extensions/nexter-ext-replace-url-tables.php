<?php
/**
 * Tables the Replace URL tool may work on.
 *
 * @since 4.9.7
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || exit;

if ( ! function_exists( 'nexter_ext_replace_allowed_tables' ) ) {
	/**
	 * Keep only the tables the current user may search or change.
	 *
	 * Single sites and network admins keep every table. On a multisite network, a site admin
	 * keeps the tables of their own site only.
	 *
	 * @param mixed $tables Table names.
	 * @return string[] Allowed table names.
	 */
	function nexter_ext_replace_allowed_tables( $tables ) {
		global $wpdb;

		$tables = is_array( $tables ) ? array_filter( $tables, 'is_string' ) : array();

		if ( ! is_multisite() || is_super_admin() ) {
			return array_values( $tables );
		}

		// Table names can be case-insensitive on the database server, so compare them in lower case.
		$site_prefix = strtolower( $wpdb->get_blog_prefix() );
		$base_prefix = strtolower( $wpdb->base_prefix );
		$network     = array_map( 'strtolower', array_values( $wpdb->tables( 'global' ) ) );
		$network[]   = $base_prefix . 'sitecategories';

		$allowed = array();
		foreach ( $tables as $table ) {
			$name = strtolower( $table );

			if ( 0 !== strpos( $name, $site_prefix ) || in_array( $name, $network, true ) ) {
				continue;
			}

			// The main site shares its prefix with the whole network: leave out "prefix + site number" tables.
			if ( $site_prefix === $base_prefix && preg_match( '/^\d+_/', substr( $name, strlen( $base_prefix ) ) ) ) {
				continue;
			}

			$allowed[] = $table;
		}

		return $allowed;
	}
}
