<?php // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- nxt is the plugin's established prefix.
/**
 * Centralized Settings Cache
 *
 * Single point of truth for frequently-read Nexter options.  Each option is
 * fetched from the database at most once per request and held in a static
 * property so that the 20+ scattered get_option() calls across the plugin
 * never pay the unserialization / filter cost more than once.
 *
 * Usage:
 *   $ext = Nxt_Options::extra_ext();      // nexter_extra_ext_options
 *   $perf = Nxt_Options::performance();   // nexter_site_performance
 *   $sec = Nxt_Options::security();       // nexter_site_security
 *   $wl  = Nxt_Options::white_label();    // nexter_white_label
 *
 * After any option is saved (update_option), call Nxt_Options::flush()
 * or Nxt_Options::flush( 'nexter_site_performance' ) to invalidate.
 *
 * @package Nexter Extension
 * @since 4.6.3
 */

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- Existing public name; renaming would break integrations.
/**
 * Class Nxt_Options.
 */
class Nxt_Options {
	// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound

	/**
	 * Cache.
	 *
	 * @var array<string, mixed|null>
	 */
	private static $cache = array();

	/**
	 * Hooks registered.
	 *
	 * @var bool Whether auto-flush hooks have been registered.
	 */
	private static $hooks_registered = false;

	/**
	 * Option keys managed by this cache.
	 * Maps a short alias to the real wp_options option_name.
	 *
	 * @var array
	 */
	private static $keys = array(
		'extra_ext'            => 'nexter_extra_ext_options',
		'performance'          => 'nexter_site_performance',
		'security'             => 'nexter_site_security',
		'white_label'          => 'nexter_white_label',
		'disabled_images'      => 'nexter_disabled_images',
		'custom_img_sizes'     => 'nexter_custom_image_sizes',
		'elementor_icons'      => 'nexter_elementor_icons',
		'google_fonts'         => 'nexter_google_fonts',
		'activate'             => 'nexter_activate',
		'settings_opts'        => 'nexter_settings_opts',
		'builder_switcher'     => 'nxt_builder_switcher',
		// Shared with our companion plugin Nexter Blocks (prefix `tpgb_`), so the name must match.
		'tpgb_white_label'     => 'tpgb_white_label',
		'notice_count'         => 'nxt_ext_menu_notice_count',
		// Shared with Nexter Blocks, as above.
		'tpgb_connection_data' => 'tpgb_connection_data',
		'cookie_consent'       => 'nexter_cookie_consent_settings',
	);

	/**
	 * Aliases whose stored value is always a nested settings tree (array).
	 * Deep-normalized so nested stdClass (JSON decode / DB) never breaks array access.
	 *
	 * @var string[]
	 */
	private static $tree_option_aliases = array(
		'extra_ext',
		'performance',
		'security',
		'white_label',
		'disabled_images',
		'custom_img_sizes',
		'elementor_icons',
		'google_fonts',
		'settings_opts',
		'tpgb_white_label',
		'tpgb_connection_data',
		'cookie_consent',
	);

	// ── Public getters ─────────────────────────────────────────────

	/**
	 * Tpgb connection data: settings shared with our companion plugin Nexter Blocks (prefix `tpgb_`).
	 *
	 * @return array|false  tpgb_connection_data value.
	 */
	public static function tpgb_connection_data() {
		return get_option( 'tpgb_connection_data' );
	}

	/**
	 * Extra ext.
	 *
	 * @return array|false  nexter_extra_ext_options value.
	 */
	public static function extra_ext() {
		return self::get( 'extra_ext' );
	}

	/**
	 * Whether the Content Fields module is switched on.
	 *
	 * Defaults to ON when the key was never written, unlike the SEO switch: a site upgrading with
	 * existing post types, taxonomies and field groups would otherwise have them all unregister on
	 * update, taking their content out of the admin with it. Only an explicit false disables it.
	 *
	 * @return bool
	 */
	public static function fields_enabled() {
		$ext = self::extra_ext();
		if ( ! is_array( $ext ) || ! isset( $ext['fields'] ) || ! is_array( $ext['fields'] ) ) {
			return true;
		}
		if ( ! array_key_exists( 'switch', $ext['fields'] ) ) {
			return true;
		}
		return ! empty( $ext['fields']['switch'] );
	}

	/**
	 * Performance.
	 *
	 * @return array|false  nexter_site_performance value.
	 */
	public static function performance() {
		return self::get( 'performance' );
	}

	/**
	 * Security.
	 *
	 * @return array|false  nexter_site_security value.
	 */
	public static function security() {
		return self::get( 'security' );
	}

	/**
	 * White label.
	 *
	 * @return array|false  nexter_white_label value.
	 */
	public static function white_label() {
		return self::get( 'white_label' );
	}

	/**
	 * Product name, logo and visibility values supplied through the nexter_ext_branding filter.
	 * Read this when the value is needed, never while plugins are still loading.
	 *
	 * @since 4.9.7
	 *
	 * @param string $group settings, dashboard or names.
	 * @return array Empty when nothing changes the branding.
	 */
	public static function branding( $group = 'settings' ) {
		/**
		 * Filters the name, logo and visibility values used on this plugin's own screens.
		 *
		 * @since 4.9.7
		 *
		 * @param array $branding Arrays keyed by settings, dashboard and names.
		 */
		$branding = apply_filters( 'nexter_ext_branding', array() );

		return ( is_array( $branding ) && isset( $branding[ $group ] ) && is_array( $branding[ $group ] ) ) ? $branding[ $group ] : array();
	}

	/**
	 * Disabled images.
	 *
	 * @return array|false  nexter_disabled_images value.
	 */
	public static function disabled_images() {
		return self::get( 'disabled_images' );
	}

	/**
	 * Custom img sizes.
	 *
	 * @return array|false  nexter_custom_image_sizes value.
	 */
	public static function custom_img_sizes() {
		return self::get( 'custom_img_sizes' );
	}

	/**
	 * Elementor icons.
	 *
	 * @return array|false  nexter_elementor_icons value.
	 */
	public static function elementor_icons() {
		return self::get( 'elementor_icons' );
	}

	/**
	 * Google fonts.
	 *
	 * @return array|false  nexter_google_fonts value.
	 */
	public static function google_fonts() {
		return self::get( 'google_fonts' );
	}

	/**
	 * Activate.
	 *
	 * @return mixed  nexter_activate value.
	 */
	public static function activate() {
		return self::get( 'activate' );
	}

	/**
	 * Settings opts.
	 *
	 * @return array|false  nexter_settings_opts value.
	 */
	public static function settings_opts() {
		return self::get( 'settings_opts' );
	}

	/**
	 * Builder switcher.
	 *
	 * @return mixed  nxt_builder_switcher value.
	 */
	public static function builder_switcher() {
		return self::get( 'builder_switcher' );
	}

	/**
	 * Tpgb white label: the Nexter Blocks branding option (prefix `tpgb_`).
	 *
	 * @return array|false  tpgb_white_label value.
	 */
	public static function tpgb_white_label() {
		return self::get( 'tpgb_white_label' );
	}

	/**
	 * Notice count.
	 *
	 * @return array|false  nxt_ext_menu_notice_count value.
	 */
	public static function notice_count() {
		return self::get( 'notice_count' );
	}

	/**
	 * Cookie consent.
	 *
	 * @return array|false  nexter_cookie_consent_settings value.
	 */
	public static function cookie_consent() {
		return self::get( 'cookie_consent' );
	}

	// ── Cache management ───────────────────────────────────────────

	/**
	 * Invalidate one or all cached options.
	 *
	 * @param string|null $option_name  Full option_name (e.g. 'nexter_site_performance')
	 *                                  or null to flush everything.
	 */
	public static function flush( $option_name = null ) {
		if ( null === $option_name ) {
			self::$cache = array();
			return;
		}

		// Accept either the alias or the full option name.
		$alias = array_search( $option_name, self::$keys, true );
		if ( false !== $alias ) {
			unset( self::$cache[ $alias ] );
		}
	}

	// ── Internal ───────────────────────────────────────────────────

	/**
	 * Register auto-flush hooks so that update_option() on any managed
	 * key automatically invalidates the in-memory cache.
	 */
	private static function register_hooks() {
		if ( self::$hooks_registered ) {
			return;
		}
		self::$hooks_registered = true;

		foreach ( self::$keys as $option_name ) {
			$name     = $option_name; // capture for closure.
			$flush_cb = function () use ( $name ) {
				self::flush( $name );
			};
			add_action( "update_option_{$option_name}", $flush_cb );
			add_action( "delete_option_{$option_name}", $flush_cb );
		}
	}

	/**
	 * Lazy-load an option by alias.
	 *
	 * @param string $alias  One of the keys in self::$keys.
	 * @return mixed
	 */
	private static function get( $alias ) {
		self::register_hooks();

		if ( ! array_key_exists( $alias, self::$cache ) ) {
			$raw                   = get_option( self::$keys[ $alias ] );
			self::$cache[ $alias ] = in_array( $alias, self::$tree_option_aliases, true )
				? self::coerce_option_tree_to_array( $raw )
				: $raw;
		}
		return self::$cache[ $alias ];
	}

	/**
	 * Normalize tree options to plain arrays (handles stdClass and arrays containing objects).
	 *
	 * @param mixed $value Raw option from get_option().
	 * @return array|false False when the option is missing in the database.
	 */
	private static function coerce_option_tree_to_array( $value ) {
		if ( false === $value ) {
			return false;
		}
		if ( null === $value || '' === $value ) {
			return array();
		}
		if ( is_array( $value ) || is_object( $value ) ) {
			return self::json_decode_assoc( $value );
		}
		return array();
	}

	/**
	 * Json decode assoc.
	 *
	 * @param mixed $value Serializable value.
	 * @return array
	 */
	private static function json_decode_assoc( $value ) {
		$json = wp_json_encode( $value );
		if ( false === $json || 'null' === $json ) {
			return array();
		}
		$decoded = json_decode( $json, true );
		return is_array( $decoded ) ? $decoded : array();
	}
}
