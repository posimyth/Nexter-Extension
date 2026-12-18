<?php // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- nxt is the plugin's established prefix.
/**
 * Debug mode active.
 *
 * @package Nexter Extensions
 */

// Switch WP_DEBUG on in wp-config.php (see nxt-debug-mode-config.php).
defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/nxt-debug-mode-config.php';
nxt_debug_mode_update_config( true );
