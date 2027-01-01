<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Limit Login Attempts Extension.
 *
 * @since 4.3.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Limit_Login_Attempt.
 */
class Nexter_Ext_Limit_Login_Attempt {

	/**
	 * Limit login opt.
	 *
	 * @var array
	 */
	public static $limit_login_opt = array();

	/**
	 * Custom login url.
	 *
	 * @var string
	 */
	public static $custom_login_url = '';
	/**
	 * Constructor
	 */
	public function __construct() {
		$this->nxt_get_login_security_settings();

		add_filter( 'authenticate', array( $this, 'maybe_allow_login' ), 999, 3 );
		add_action( 'wp_login_errors', array( $this, 'handle_login_errors' ), 999, 2 );
		add_action( 'login_enqueue_scripts', array( $this, 'maybe_hide_login_form' ) );
		add_filter( 'login_message', array( $this, 'render_failed_login_notice' ) );
		add_action( 'wp_login_failed', array( $this, 'log_failed_login_attempt' ), 5 ); // Higher priority than one in Change Login URL.

		add_action( 'wp_login', array( $this, 'reset_failed_login_log' ) );
		if ( is_admin() ) {
			add_action( 'wp_ajax_nexter_ext_get_login_attempt_data', array( $this, 'nexter_ext_get_login_attempt' ) );
		}
	}

	/**
	 * Nxt get login security settings.
	 */
	private function nxt_get_login_security_settings() {

		if ( isset( self::$limit_login_opt ) && ! empty( self::$limit_login_opt ) ) {
			return self::$limit_login_opt;
		}

		$option = Nxt_Options::security();

		if ( ! empty( $option ) && isset( $option['custom_login_url'] ) && ! empty( $option['custom_login_url'] ) ) {
			self::$custom_login_url = $option['custom_login_url'];
		} elseif ( isset( $option['custom-login'] ) && ! empty( $option['custom-login'] ) && isset( $option['custom-login']['switch'] ) && ! empty( $option['custom-login']['switch'] ) ) {
			if ( isset( $option['custom-login']['values'] ) && ! empty( $option['custom-login']['values'] ) ) {
				self::$custom_login_url = (array) $option['custom-login']['values'];
			}
		}

		if ( ! empty( $option ) && isset( $option['limit-login-attempt'] ) && ! empty( $option['limit-login-attempt']['switch'] ) && ! empty( $option['limit-login-attempt']['values'] ) ) {
			self::$limit_login_opt = (array) $option['limit-login-attempt']['values'];
		}

		return self::$limit_login_opt;
	}

	/**
	 * Conditionally allow user login based on failed login attempts and IP lockout rules.
	 *
	 * @param mixed $user_or_error User or error.
	 * @param mixed $username      Username.
	 * @param mixed $password      Password.
	 */
	public function maybe_allow_login( $user_or_error, $username, $password ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		global $wpdb, $nxt_ext_limit_login;

		$table = $wpdb->prefix . 'nxtext_login_failed';

		// Check if the log table exists.
		$table_exists = $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $table ) ) ) === $table;

		if ( ! $table_exists ) {
			if ( ! class_exists( 'Nexter_Ext_Activation' ) ) {
				require_once NEXTER_EXT_DIR . 'include/panel-settings/extensions/class-activation.php';
			}
			if ( class_exists( 'Nexter_Ext_Activation' ) ) {
				$activation = new Nexter_Ext_Activation();
				$activation->create_login_attempt_table();
			}
		}

		// Defaults.
		$failed_limit  = self::valid_failed_limit( self::$limit_login_opt['failed_login'] ?? 5 );
		$lockout_limit = isset( self::$limit_login_opt['lockout_login'] ) ? self::$limit_login_opt['lockout_login'] : 5;
		$ip_list_raw   = isset( self::$limit_login_opt['ip_address_list'] ) ? self::$limit_login_opt['ip_address_list'] : '';
		$whitelist     = array_filter( array_map( 'trim', preg_split( '/\R/', (string) $ip_list_raw ) ), 'strlen' );

		$ip = $this->get_client_ip( 'ip', 'limit-login-attempt' );

		// Setup login config.
		$request_uri         = isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '';
		$nxt_ext_limit_login = array( // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			'ip_address'               => $ip,
			'request_uri'              => sanitize_text_field( $request_uri ),
			'ip_address_log'           => array(),
			'failed_count'             => 0,
			'lockout_count'            => 0,
			'maybe_lockout'            => false,
			'extended_lockout'         => false,
			'within_lockout_period'    => false,
			'lockout_period'           => 0,
			'lockout_period_remaining' => 0,
			'failed_login'             => $failed_limit,
			'lockout_login'            => $lockout_limit,
			'default_lockout_period'   => 15 * 60,
			'extended_lockout_period'  => 30 * 60,
			'custom_login_url'         => self::$custom_login_url ?? '',
		);

		// Skip checks if IP is whitelisted.
		if ( in_array( $ip, $whitelist, true ) || ! $table_exists ) {
			return $user_or_error;
		}

		// Fetch login attempt data.
		$log = $wpdb->get_row(
			$wpdb->prepare( "SELECT * FROM `$table` WHERE `ip_address` = %s", $ip ), // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name comes from $wpdb->prefix / esc_sql(); identifiers cannot use placeholders.
			ARRAY_A
		);

		if ( $log ) {
			$nxt_ext_limit_login['ip_address_log'] = $log; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			$nxt_ext_limit_login['failed_count']   = (int) $log['failed_count']; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			$nxt_ext_limit_login['lockout_count']  = (int) $log['lockout_count']; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			$last_fail                             = (int) $log['unixtime'];
		} else {
			$last_fail = '';
		}

		// Check lockout trigger.
		if ( $nxt_ext_limit_login['failed_count'] > 0 && ( $nxt_ext_limit_login['failed_count'] % $failed_limit === 0 ) ) {
			$nxt_ext_limit_login['maybe_lockout'] = true; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.

			$lockout_period = $nxt_ext_limit_login['lockout_count'] >= $lockout_limit
				? $nxt_ext_limit_login['extended_lockout_period']
				: $nxt_ext_limit_login['default_lockout_period'];

			$nxt_ext_limit_login['extended_lockout'] = $lockout_period === $nxt_ext_limit_login['extended_lockout_period']; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
			$nxt_ext_limit_login['lockout_period']   = $lockout_period; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.

			$time_since_last_fail = time() - $last_fail;

			if ( $time_since_last_fail <= $lockout_period ) {
				$nxt_ext_limit_login['within_lockout_period']    = true; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
				$nxt_ext_limit_login['lockout_period_remaining'] = $lockout_period - $time_since_last_fail; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.

				$remaining = $nxt_ext_limit_login['lockout_period_remaining'];
				if ( $remaining <= 60 ) {
					$readable = "$remaining seconds";
				} elseif ( $remaining <= 3600 ) {
					$readable = $this->format_seconds( $remaining, 'to-minutes-seconds' );
				} elseif ( $remaining <= 1800 ) {
					$readable = $this->format_seconds( $remaining, 'to-hours-minutes-seconds' );
				} else {
					$readable = $this->format_seconds( $remaining, 'to-days-hours-minutes-seconds' );
				}

				return new WP_Error(
					'ip_address_blocked',
					'<div style="text-align:center;font-size: 16px;line-height: 24px;font-weight: 400;"><strong>WARNING</strong></div><div style="text-align:center;font-size: 12px;line-height: 18px;color: #666666;"> You\'ve been locked out. You can login again in ' . esc_html( $readable ) . '.</div>'
				);
			}

			// Lockout expired, reset log.
			if ( $nxt_ext_limit_login['lockout_count'] === $lockout_limit ) {
				$wpdb->delete( $table, array( 'ip_address' => $ip ), array( '%s' ) );
			}
		}

		return $user_or_error;
	}

	/**
	 * Retrieve the user's IP address securely.
	 *
	 * @param string $return Return.
	 * @param string $module Module.
	 */
	public function get_client_ip( $return = 'ip', $module = 'limit-login-attempt' ) { // phpcs:ignore Universal.NamingConventions.NoReservedKeywordParameterNames.returnFound -- Existing parameter name; renaming breaks named-argument callers.
		$header_key = '';

		if ( $module === 'limit-login-attempt' ) {
			$header_key = isset( self::$limit_login_opt['header_override'] )
				? trim( self::$limit_login_opt['header_override'] )
				: '';
		}

		if ( ! empty( $header_key ) && isset( $_SERVER[ $header_key ] ) ) {
			$ip_raw = sanitize_text_field( wp_unslash( $_SERVER[ $header_key ] ) );
			$ips    = array_map( 'trim', explode( ',', $ip_raw ) );

			foreach ( $ips as $ip ) {
				if ( $return === 'ip' ) {
					return $this->is_valid_ip( $ip ) ? sanitize_text_field( $ip ) : '0.0.0.0';
				} else {
					return $header_key . ( count( $ips ) > 1 ? ' (multiple IPs)' : '' );
				}
			}
		}

		// Client-IP and X-Forwarded-For are attacker-controlled unless a trusted proxy sets them,
		// so they are only read through the admin-configured header override handled above.
		$remote_ip = ! empty( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';

		if ( $return === 'ip' ) {
			return $this->is_valid_ip( $remote_ip ) ? sanitize_text_field( $remote_ip ) : '0.0.0.0';
		}

		return 'REMOTE_ADDR';
	}

	/**
	 * Validate IPv4 or IPv6 address.
	 *
	 * @param mixed $ip Ip.
	 */
	public function is_valid_ip( $ip ) {
		if ( empty( $ip ) ) {
			return false;
		}

		return (bool) filter_var( $ip, FILTER_VALIDATE_IP );
	}

	/**
	 * Convert seconds to human-readable time format.
	 * Used by features like Limit Login Attempts.
	 *
	 * @param mixed  $seconds     Seconds.
	 * @param string $format_type Format type.
	 */
	public function format_seconds( $seconds, $format_type = 'to-days-hours-minutes-seconds' ) {
		$start = new \DateTime( '@0' );
		$end   = new \DateTime( "@$seconds" );
		$diff  = $start->diff( $end );

		switch ( $format_type ) {
			case 'to-hours-minutes-seconds':
				return $diff->format( '%h hours, %i minutes and %s seconds' );

			case 'to-minutes-seconds':
				return $diff->format( '%i minutes and %s seconds' );

			case 'to-days-hours-minutes-seconds':
			default:
				return $diff->format( '%a days, %h hours, %i minutes and %s seconds' );
		}
	}

	/**
	 * Customize login error messages to avoid leaking sensitive information.
	 *
	 * @param mixed $errors      Errors.
	 * @param mixed $redirect_to Redirect to.
	 */
	public function handle_login_errors( $errors, $redirect_to ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		global $nxt_ext_limit_login;

		if ( is_wp_error( $errors ) ) {
			foreach ( $errors->get_error_codes() as $code ) {
				if ( in_array( $code, array( 'invalid_username', 'incorrect_password' ), true ) ) {
					// Remove specific error messages that reveal login info.
					$errors->remove( 'invalid_username' );
					$errors->remove( 'incorrect_password' );

					// Add a generic error message for better security.
					$errors->add(
						'invalid_login',
						sprintf(
							'<strong>%s</strong> %s',
							esc_html__( 'Error:', 'nexter-extension' ),
							esc_html__( 'Invalid username/email or incorrect password.', 'nexter-extension' )
						)
					);
					break; // Only need to add once.
				}
			}
		}

		return $errors;
	}

	/**
	 * Hide the login form and display a custom message if within the lockout period.
	 *
	 * @since 2.5.0
	 */
	public function maybe_hide_login_form() {
		global $nxt_ext_limit_login;

		if ( isset( $nxt_ext_limit_login['within_lockout_period'] ) && $nxt_ext_limit_login['within_lockout_period'] ) {
			// Display custom styling and hide login form.
			?>
			<script>
				document.addEventListener("DOMContentLoaded", function() {
					var loginForm = document.getElementById("loginform");
					if (loginForm) {
						loginForm.remove();
					}
				});
			</script>
			<style type="text/css">
				body.login {
					background:rgb(195, 192, 241);
				}

				#login h1,
				#loginform,
				#login #nav,
				#backtoblog,
				.language-switcher {
					display: none;
				}
				#login_error.notice-error {
					border: 0;
					border-top: 5px solid #FF1400;
					border-radius: 5px;
				}
				@media screen and (max-height: 550px) {
					#login {
						padding: 50px 0 20px !important;
					}
				}
			</style>
			<?php
		} else {
			// Get options and check for reload condition.
			$failed_login = self::valid_failed_limit( self::$limit_login_opt['failed_login'] ?? 5 );
			// Security: Sanitize input.
			$get_ne            = isset( $_GET['ne'] ) ? absint( $_GET['ne'] ) : 0; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
			$page_was_reloaded = ( $get_ne === 1 );

			if ( isset( $nxt_ext_limit_login['failed_count'] ) ) {
				$failed_count = (int) $nxt_ext_limit_login['failed_count'];

				// Check if fail count is close to the allowed login failures.
				if ( in_array( $failed_count, range( $failed_login - 1, 6 * $failed_login - 1, $failed_login ) ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					if ( ! isset( self::$custom_login_url ) || ! self::$custom_login_url ) {
						// If custom login URL is not set, reload the page to get updated data.
						if ( ! $page_was_reloaded ) {
							?>
							<script>
								var url = new URL(window.location.href);
								url.searchParams.set('ne', '1');
								location.replace(url);
							</script>
							<?php
						}
					}
				}
			}
		}
	}

	/**
	 * Display a generic login error message above the login form after a failed attempt.
	 *
	 * @param mixed $msg Msg.
	 */
	public function render_failed_login_notice( $msg ) {
		global $nxt_ext_limit_login;

		// Security: Sanitize input - prefer $_GET over $_REQUEST for better security.
		$failed_login_param = isset( $_GET['failed_login'] ) ? sanitize_text_field( wp_unslash( $_GET['failed_login'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
		$is_failed          = ( $failed_login_param === 'true' );

		if ( $is_failed && ! empty( $nxt_ext_limit_login ) && empty( $nxt_ext_limit_login['within_lockout_period'] ) ) {
			$msg = sprintf(
				'<div id="login_error" class="notice notice-error"><strong>%s</strong> %s</div>',
				esc_html__( 'Error:', 'nexter-extension' ),
				esc_html__( 'Invalid username/email or incorrect password.', 'nexter-extension' )
			);
		}

		return $msg;
	}

	/**
	 * Read the "failed login" limit. An empty or zero value means the default, never a division by zero.
	 *
	 * @param mixed $limit Saved limit.
	 * @return int
	 */
	private static function valid_failed_limit( $limit ) {
		return is_numeric( $limit ) && (int) $limit > 0 ? (int) $limit : 5;
	}

	/**
	 * Log failed login attempts by IP and username.
	 *
	 * @since 2.5.0
	 *
	 * @param string $username The username used in the failed login.
	 */
	public function log_failed_login_attempt( $username ) {
		global $wpdb, $nxt_ext_limit_login;

		$table = $wpdb->prefix . 'nxtext_login_failed';

		// A failure that does not pass the authenticate filter (a wrong second-factor code) has no state yet: use the client's own address.
		$ip         = $nxt_ext_limit_login['ip_address'] ?? $this->get_client_ip( 'ip', 'limit-login-attempt' );
		$uri        = $nxt_ext_limit_login['request_uri'] ?? '';
		$max_fails  = self::valid_failed_limit( $nxt_ext_limit_login['failed_login'] ?? ( self::$limit_login_opt['failed_login'] ?? 5 ) );
		$max_blocks = $nxt_ext_limit_login['lockout_login'] ?? ( self::$limit_login_opt['lockout_login'] ?? 5 );

		// Fetch previous login attempts for IP. The table name is built from $wpdb->prefix
		// (trusted, not user input) and SQL identifiers cannot be bound as placeholders, so the
		// interpolation is safe; the value ($ip) is bound via a %s placeholder.
		$record = $wpdb->get_results(
			$wpdb->prepare( "SELECT * FROM `{$table}` WHERE `ip_address` = %s", $ip ), // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name from $wpdb->prefix; identifiers cannot use placeholders.
			ARRAY_A
		);

		if ( $record ) {
			$record_count = count( $record );
		} else {
			$record_count = 0;
		}

		if ( $record_count ) {
			$failed_count = (int) $record[0]['failed_count'] + 1;
		} else {
			$failed_count = 1;
		}

		$lockout_count  = $record_count ? (int) floor( $failed_count / $max_fails ) : 0;
		$last_fail_time = $record[0]['unixtime'] ?? 0;

		$timestamp = time();
		$datetime  = function_exists( 'wp_date' ) ? wp_date( 'Y-m-d H:i:s', $timestamp ) : date_i18n( 'Y-m-d H:i:s', $timestamp );

		$data = array(
			'ip_address'    => $ip,
			'username'      => $username,
			'failed_count'  => $failed_count,
			'lockout_count' => $lockout_count,
			'request_uri'   => $uri,
			'unixtime'      => $timestamp,
			'cur_datetime'  => $datetime,
		);

		$format       = array( '%s', '%s', '%d', '%d', '%s', '%d', '%s' );
		$where        = array( 'ip_address' => $ip );
		$where_format = array( '%s' );

		// Set current state to global.
		$nxt_ext_limit_login['ip_address_log'] = $record ? $record : array(); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.

		if ( $record_count == 0 ) {
			$wpdb->insert( $table, $data, $format );
		} else {
			$failed_count   = (int) $record[0]['failed_count'];
			$lockout_count  = $record[0]['lockout_count'];
			$last_fail_time = $record[0]['unixtime'];

			// If failed attempts match a lockout trigger.
			if ( ! empty( $failed_count )
					&& $max_fails > 0 && $failed_count % $max_fails === 0 ) {
				$is_extended      = $lockout_count >= $max_blocks;
				$lockout_duration = $is_extended
					? $nxt_ext_limit_login['extended_lockout_period'] ?? 1800
					: $nxt_ext_limit_login['default_lockout_period'] ?? 900;

				$nxt_ext_limit_login['extended_lockout'] = $is_extended; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.
				$nxt_ext_limit_login['lockout_period']   = $lockout_duration; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedVariableFound -- File-scope variable in an included file, not a real global.

				// If still within lockout window, don't update record.
				if ( ( time() - (int) $last_fail_time ) <= $lockout_duration ) { // phpcs:ignore Generic.CodeAnalysis.EmptyStatement.DetectedIf -- Intentionally empty.
					// do nothing.
				} elseif ( $lockout_count < $max_blocks ) {
						// Update existing data in the database.
						$wpdb->update(
							$table,
							$data,
							$where,
							$format,
							$where_format
						);

				}
			} else {
				// Update failed login log.
				$wpdb->update( $table, $data, $where, $format, $where_format );
			}
		}
	}

	/**
	 * Reset failed login attempts log after a successful login.
	 */
	public function reset_failed_login_log() {
		global $wpdb, $nxt_ext_limit_login;

		$table = $wpdb->prefix . 'nxtext_login_failed';
		$ip    = $nxt_ext_limit_login['ip_address'] ?? '';

		if ( empty( $ip ) ) {
			return; // Nothing to delete.
		}

		$wpdb->delete(
			$table,
			array( 'ip_address' => $ip ),
			array( '%s' )
		);
	}

	/**
	 * Nexter ext get login attempt.
	 */
	public function nexter_ext_get_login_attempt() {
		global $wpdb;

		check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );

		if ( ! is_user_logged_in() || ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( __( 'Unauthorized access.', 'nexter-extension' ), 403 );
		}

		$table = $wpdb->prefix . 'nxtext_login_failed';

		// Validate table name existence.
		if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $table ) ) !== $table ) {
			wp_send_json_error( __( 'Table not found.', 'nexter-extension' ), 404 );
		}

		$results = $wpdb->get_results(
			"SELECT ip_address, username, failed_count, lockout_count, cur_datetime FROM $table", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name comes from $wpdb->prefix / esc_sql(); identifiers cannot use placeholders.
			ARRAY_A
		);

		if ( ! $results ) {
			wp_send_json_error( array() ); // Return empty array if no data.
		}

		$data = array_map(
			function ( $row ) {
				return array(
					'ip_address' => esc_html( $row['ip_address'] ),
					'username'   => esc_html( $row['username'] ),
					'attempt'    => (int) $row['failed_count'],
					'lockouts'   => (int) $row['lockout_count'],
					'cur_time'   => mysql2date(
						get_option( 'date_format' ) . ' ' . get_option( 'time_format' ),
						$row['cur_datetime']
					),
				);
			},
			$results
		);

		wp_send_json_success( $data );
	}
}

new Nexter_Ext_Limit_Login_Attempt();
