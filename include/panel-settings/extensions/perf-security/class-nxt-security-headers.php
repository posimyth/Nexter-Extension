<?php
/**
 * Security Headers Module
 * Handles: X-Frame-Options, meta generator removal, file editor disable, secure cookies, XSS protection
 *
 * @package Nexter Extension
 * @since 4.6.3
 */

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- Existing public name; renaming would break integrations.
/**
 * Class Nxt_Security_Headers.
 */
class Nxt_Security_Headers {
	// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound

	/**
	 * Adv sec opt.
	 *
	 * @var array Advance security values array.
	 */
	private $adv_sec_opt;

	/**
	 * Constructor.
	 *
	 * @param array $adv_sec_opt Advance security values.
	 */
	public function __construct( $adv_sec_opt ) {
		$this->adv_sec_opt = $adv_sec_opt;

		add_action( 'init', array( $this, 'add_security_header' ) );

		if ( is_array( $adv_sec_opt ) && in_array( 'secure_cookies', $adv_sec_opt, true ) ) {
			add_action( 'send_headers', array( $this, 'harden_session_cookie' ), 99 );
			add_action( 'admin_init', array( $this, 'harden_session_cookie' ), 99 );
			add_action( 'template_redirect', array( $this, 'harden_session_cookie' ), 9999 );
			add_action( 'login_init', array( $this, 'harden_session_cookie' ), 99 );
			add_filter( 'rest_post_dispatch', array( $this, 'harden_session_cookie_rest' ), 99 );
		}

		if ( ! empty( $adv_sec_opt['iframe_security'] ) ) {
			add_action( 'send_headers', array( $this, 'add_x_frame_options_header' ) );
		}

		if ( is_array( $adv_sec_opt ) && in_array( 'remove_meta_generator', $adv_sec_opt, true ) ) {
			add_action( 'init', array( $this, 'remove_meta_generator' ) );
		}

		// XSS Protection.
		if ( is_array( $adv_sec_opt ) && in_array( 'xss_protection', $adv_sec_opt, true ) ) {
			add_action(
				'send_headers',
				function () {
					header( 'X-XSS-Protection: 1; mode=block' );
				},
				99
			);
		}
	}

	/**
	 * Add security header.
	 */
	public function add_security_header() {
		if ( is_array( $this->adv_sec_opt ) && in_array( 'disable_file_editor', $this->adv_sec_opt, true ) && ! defined( 'DISALLOW_FILE_EDIT' ) ) {
			define( 'DISALLOW_FILE_EDIT', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- Existing public name; renaming would break integrations.
		}
	}

	/**
	 * Add the HttpOnly (and, on HTTPS, Secure) flags to a PHP session cookie, only when something
	 * has actually started a session. No PHP setting is changed.
	 */
	public function harden_session_cookie() {
		if ( ! function_exists( 'session_status' ) || PHP_SESSION_ACTIVE !== session_status() || headers_sent() || '1' !== (string) ini_get( 'session.use_cookies' ) ) {
			return;
		}
		$params  = session_get_cookie_params();
		$expires = empty( $params['lifetime'] ) ? 0 : time() + (int) $params['lifetime'];
		$secure  = is_ssl() || ! empty( $params['secure'] );
		if ( PHP_VERSION_ID >= 70300 ) {
			$options = array(
				'expires'  => $expires,
				'path'     => $params['path'],
				'domain'   => $params['domain'],
				'secure'   => $secure,
				'httponly' => true,
			);
			if ( ! empty( $params['samesite'] ) ) {
				$options['samesite'] = $params['samesite'];
			}
			setcookie( session_name(), session_id(), $options );
		} else {
			setcookie( session_name(), session_id(), $expires, $params['path'], $params['domain'], $secure, true );
		}
	}

	/**
	 * REST requests: same cookie flags, passing the response through unchanged.
	 *
	 * @param mixed $response REST response.
	 * @return mixed
	 */
	public function harden_session_cookie_rest( $response ) {
		$this->harden_session_cookie();
		return $response;
	}

	/**
	 * Send the X-Frame-Options header.
	 */
	public function add_x_frame_options_header() {
		// Use the advance-security values captured in the constructor. Previously this re-read
		// Nxt_Options::security() and looked for ['iframe_security'] at the TOP level, but that
		// key actually lives at ['advance-security']['values']['iframe_security'] — so the lookup
		// always failed and the X-Frame-Options (clickjacking protection) header was never sent.
		$mode = ( is_array( $this->adv_sec_opt ) && ! empty( $this->adv_sec_opt['iframe_security'] ) )
			? $this->adv_sec_opt['iframe_security'] : '';
		switch ( $mode ) {
			case 'sameorigin':
				if ( ! defined( 'DOING_CRON' ) ) {
					header( 'X-Frame-Options: sameorigin' );
				}
				break;
			case 'deny':
				header( 'X-Frame-Options: deny' );
				break;
		}
	}

	/**
	 * Remove meta generator.
	 */
	public function remove_meta_generator() {
		// Buffer from template_redirect: block themes never fire get_header, so hooking that did nothing there.
		add_action( 'template_redirect', array( $this, 'clean_generated_header' ), 0 );
	}

	/**
	 * Start a buffer that strips generator metas, and close it once wp_head is done (only the head is needed).
	 */
	public function clean_generated_header() {
		if ( headers_sent() || is_feed() || is_embed() || wp_doing_ajax() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return;
		}
		ob_start( 'nxt_remove_meta_tags' );
		$level = ob_get_level();
		add_action(
			'wp_head',
			function () use ( $level ) {
				// Flush only the buffer started here, never one that belongs to another plugin.
				if ( ob_get_level() === $level ) {
					ob_end_flush();
				}
			},
			PHP_INT_MAX
		);
	}

	/**
	 * Toggle wp-includes folder visibility.
	 *
	 * @param bool $state State.
	 * @return bool
	 */
	public static function toggle_wp_includes_folder_visiblity( $state ) {
		if ( ! function_exists( 'wp_filesystem' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}

		global $wp_filesystem;

		if ( WP_Filesystem() ) {
			$file_path = ABSPATH . 'wp-includes/index.php';

			if ( ! $wp_filesystem->is_writable( $file_path ) ) {
				return false;
			}

			if ( $state ) {
				return (bool) $wp_filesystem->put_contents( $file_path, '', FS_CHMOD_FILE );
			} else {
				return (bool) $wp_filesystem->delete( $file_path );
			}
		}

		return false;
	}
}
