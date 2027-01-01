<?php // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- nxt is the plugin's established prefix.
/**
 * Replace url.
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/nexter-ext-replace-url-tables.php';

if ( ! function_exists( 'nexter_ext_sanitize_replace_term' ) ) {
	/**
	 * Sanitize a search or replacement term.
	 *
	 * The term is matched against, and written into, raw database values, so percent-encoded
	 * characters and backslashes have to survive. sanitize_text_field() would remove them and the
	 * replacement would silently write something other than what was typed.
	 *
	 * @param mixed $term Unslashed term.
	 * @return string
	 */
	function nexter_ext_sanitize_replace_term( $term ) {
		if ( ! is_string( $term ) ) {
			return '';
		}

		$term = wp_kses_no_null( wp_check_invalid_utf8( $term ), array( 'slash_zero' => 'keep' ) );

		// Same rule as post content: only users who may save any HTML can write any HTML.
		if ( false !== strpos( $term, '<' ) && ! current_user_can( 'unfiltered_html' ) ) {
			$term = wp_kses_post( $term );
		}

		return trim( $term );
	}
}

if ( ! function_exists( 'nxt_replace_url' ) ) {
	/**
	 * Nxt replace url.
	 */
	function nxt_replace_url() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		// Security: Require authentication.
		if ( ! is_user_logged_in() ) {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Authentication required.', 'nexter-extension' ),
				)
			);
		}

		check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );

		// Security: Require administrator role.
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Insufficient permissions.', 'nexter-extension' ),
				)
			);
		}

		$user          = wp_get_current_user();
		$allowed_roles = array( 'administrator' );
		if ( ! empty( $user ) && isset( $user->roles ) && array_intersect( $allowed_roles, $user->roles ) ) {
			$from = isset( $_POST['from'] ) ? nexter_ext_sanitize_replace_term( wp_unslash( $_POST['from'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized by nexter_ext_sanitize_replace_term().
			$to   = isset( $_POST['to'] ) ? nexter_ext_sanitize_replace_term( wp_unslash( $_POST['to'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized by nexter_ext_sanitize_replace_term().

			$case   = ( isset( $_POST['case'] ) && ! empty( $_POST['case'] ) ) ? sanitize_text_field( wp_unslash( $_POST['case'] ) ) : '';
			$guidV  = ( isset( $_POST['guid'] ) && ! empty( $_POST['guid'] ) ) ? sanitize_text_field( wp_unslash( $_POST['guid'] ) ) : '';
			$limitV = ( isset( $_POST['limit'] ) && ! empty( $_POST['limit'] ) ) ? absint( wp_unslash( $_POST['limit'] ) ) : 20000;

			// Security: Validate and sanitize table names more strictly.
			$selTables = isset( $_POST['tables'] ) ? map_deep( wp_unslash( $_POST['tables'] ), 'sanitize_text_field' ) : '';
			if ( is_string( $selTables ) ) {
				$selTables = json_decode( $selTables, true );
			}
			$selTables = is_array( $selTables ) ? array_map(
				function ( $table ) {
					// Only allow alphanumeric, underscore, and dollar sign for table names.
					return preg_replace( '/[^a-zA-Z0-9_$]/', '', sanitize_text_field( $table ) );
				},
				$selTables
			) : array();
			$selTables = nexter_ext_replace_allowed_tables( array_filter( $selTables ) ); // Remove empty values and tables of other sites.

			$from = trim( $from );
			$to   = trim( $to );

			if ( $from === $to ) {
				wp_send_json_error(
					array(
						'success' => false,
						'message' => __( 'The "OLD" and "NEW" URLs must be different', 'nexter-extension' ),
					)
				);
			}

			$rows_affected = 0;
			if ( ! empty( $selTables ) ) {
				$replaceValue  = false;
				$rows_affected = nxt_search_replace( $selTables, $from, $to, $case, $guidV, $limitV, $replaceValue );
			} else {
				wp_send_json_error(
					array(
						'success' => false,
						'message' => __( 'Select any table before replace', 'nexter-extension' ),
					)
				);
			}

			wp_send_json_success(
				array(
					'result' => $rows_affected,
				)
			);
		} else {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Only Admin can run this.', 'nexter-extension' ),
				)
			);
		}
	}
	add_action( 'wp_ajax_nxt_replace_url', 'nxt_replace_url' );
	// Removed unauthenticated access to prevent security vulnerability
	// add_action('wp_ajax_nopriv_nxt_replace_url', 'nxt_replace_url' ).
}

if ( ! function_exists( 'nxt_replace_confirm_url' ) ) {
	/**
	 * Nxt replace confirm url.
	 */
	function nxt_replace_confirm_url() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		// Security: Require authentication.
		if ( ! is_user_logged_in() ) {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Authentication required.', 'nexter-extension' ),
				)
			);
		}

		check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );

		// Security: Require administrator role.
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Insufficient permissions.', 'nexter-extension' ),
				)
			);
		}

		$user          = wp_get_current_user();
		$allowed_roles = array( 'administrator' );
		if ( ! empty( $user ) && isset( $user->roles ) && array_intersect( $allowed_roles, $user->roles ) ) {
			$from = isset( $_POST['from'] ) ? nexter_ext_sanitize_replace_term( wp_unslash( $_POST['from'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized by nexter_ext_sanitize_replace_term().
			$to   = isset( $_POST['to'] ) ? nexter_ext_sanitize_replace_term( wp_unslash( $_POST['to'] ) ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized by nexter_ext_sanitize_replace_term().

			$case   = ( isset( $_POST['case'] ) && ! empty( $_POST['case'] ) ) ? sanitize_text_field( wp_unslash( $_POST['case'] ) ) : '';
			$guidV  = ( isset( $_POST['guid'] ) && ! empty( $_POST['guid'] ) ) ? sanitize_text_field( wp_unslash( $_POST['guid'] ) ) : '';
			$limitV = ( isset( $_POST['limit'] ) && ! empty( $_POST['limit'] ) ) ? absint( wp_unslash( $_POST['limit'] ) ) : 20000;

			$from = trim( $from );
			$to   = trim( $to );

			$rows_affected = 0;
			// Security: Validate and sanitize table names more strictly.
			$selTables = isset( $_POST['tables'] ) ? map_deep( wp_unslash( $_POST['tables'] ), 'sanitize_text_field' ) : '';
			if ( is_string( $selTables ) ) {
				$selTables = json_decode( $selTables, true );
			}
			$selTables = is_array( $selTables ) ? array_map(
				function ( $table ) {
					// Only allow alphanumeric, underscore, and dollar sign for table names.
					return preg_replace( '/[^a-zA-Z0-9_$]/', '', sanitize_text_field( $table ) );
				},
				$selTables
			) : array();
			$selTables = nexter_ext_replace_allowed_tables( array_filter( $selTables ) ); // Remove empty values and tables of other sites.

			if ( ! empty( $selTables ) ) {
				$replaceValue  = true;
				$rows_affected = nxt_search_replace( $selTables, $from, $to, $case, $guidV, $limitV, $replaceValue );
			} else {
				wp_send_json_error(
					array(
						'success' => false,
						'message' => __( 'Select any table before replace', 'nexter-extension' ),
					)
				);
			}

			wp_send_json_success(
				array(
					'result' => $rows_affected,
				)
			);
		} else {
			wp_send_json_error(
				array(
					'success' => false,
					'message' => __( 'Only Admin can run this.', 'nexter-extension' ),
				)
			);
		}
	}
	add_action( 'wp_ajax_nxt_replace_confirm_url', 'nxt_replace_confirm_url' );
}

if ( ! function_exists( 'nxt_table_exists' ) ) {
	/**
	 * Check if a table exists in the database.
	 *
	 * @param string $table Table name.
	 * @return bool True if table exists.
	 */
	function nxt_table_exists( $table ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		global $wpdb;
		$table = preg_replace( '/[^a-zA-Z0-9_$]/', '', $table );
		if ( empty( $table ) ) {
			return false;
		}
		$table_escaped = esc_sql( $table );
		$dbname        = ! empty( $wpdb->dbname ) ? $wpdb->dbname : ( defined( 'DB_NAME' ) ? DB_NAME : '' );
		if ( empty( $dbname ) ) {
			return false;
		}
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
		$result = $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = %s AND table_name = %s',
				$dbname,
				$table
			)
		);
		return ( 1 === (int) $result );
	}
}

if ( ! function_exists( 'nxt_get_columns' ) ) {
	/**
	 * Nxt get columns.
	 *
	 * @param mixed $table Table.
	 */
	function nxt_get_columns( $table ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		global $wpdb;
		$prim_keys = array();
		$columns   = array();

		// Security: Validate and sanitize table name to prevent SQL injection.
		$table = preg_replace( '/[^a-zA-Z0-9_$]/', '', $table );
		if ( empty( $table ) ) {
			return array( array(), array() );
		}

		// Bug 4: Verify table exists before querying.
		if ( ! nxt_table_exists( $table ) ) {
			return array( array(), array() );
		}

		// Security: Table names cannot be prepared, so we validate and escape separately.
		$table_escaped = esc_sql( $table );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
		$fields = $wpdb->get_results( "DESCRIBE `{$table_escaped}`" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name comes from $wpdb->prefix / esc_sql(); identifiers cannot use placeholders.

		if ( is_array( $fields ) ) {
			foreach ( $fields as $column ) {
				$columns[] = $column->Field;
				if ( $column->Key == 'PRI' ) {
					$prim_keys[] = $column->Field;
				}
			}
		}

		return array( $prim_keys, $columns );
	}
}

if ( ! function_exists( 'mysql_escape_mimic' ) ) {
	/**
	 * Mysql escape mimic.
	 *
	 * @param mixed $input Input.
	 */
	function mysql_escape_mimic( $input ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		if ( is_array( $input ) ) {
			return array_map( __METHOD__, $input );
		}
		if ( ! empty( $input ) && is_string( $input ) ) {
			return str_replace( array( '\\', "\0", "\n", "\r", "'", '"', "\x1a" ), array( '\\\\', '\\0', '\\n', '\\r', "\\'", '\\"', '\\Z' ), $input );
		}

		return $input;
	}
}

if ( ! function_exists( 'nxt_replace_plain' ) ) {
	/**
	 * Replace in one plain string.
	 *
	 * Also replaces the JSON-escaped form (http:\/\/old.test): Elementor and other builders store URLs that way,
	 * and Elementor's own Replace URL tool does the same.
	 *
	 * @param string $from   Old value.
	 * @param string $to     New value.
	 * @param string $subject Subject.
	 * @param string $ci   'yes' for case-insensitive.
	 * @return string
	 */
	function nxt_replace_plain( $from, $to, $subject, $ci ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		$replace = ( 'yes' === $ci ) ? 'str_ireplace' : 'str_replace';
		$subject = $replace( $from, $to, $subject );
		if ( false !== strpos( $from, '/' ) ) {
			$subject = $replace( str_replace( '/', '\\/', $from ), str_replace( '/', '\\/', $to ), $subject );
		}
		return $subject;
	}
}

if ( ! function_exists( 'nxt_replace_serialized_text' ) ) {
	/**
	 * Replace inside serialized data that holds objects, without unserializing it (so no object can be created).
	 * Every string's length is rewritten; a string that is itself serialized data is handled the same way.
	 *
	 * @param string $from Old value.
	 * @param string $to   New value.
	 * @param string $data Serialized data.
	 * @param string $ci 'yes' for case-insensitive.
	 * @return string
	 */
	function nxt_replace_serialized_text( $from, $to, $data, $ci ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		$out = '';
		$pos = 0;
		while ( preg_match( '/s:(\d+):"/', $data, $m, PREG_OFFSET_CAPTURE, $pos ) ) {
			$start = $m[0][1];
			$len   = (int) $m[1][0];
			$body  = $start + strlen( $m[0][0] );
			if ( '";' !== substr( $data, $body + $len, 2 ) ) {
				// Not a real string header: keep it as it is and carry on after it.
				$out .= substr( $data, $pos, $body - $pos );
				$pos  = $body;
				continue;
			}
			$str  = substr( $data, $body, $len );
			$new  = is_serialized( $str ) ? nxt_replace_serialized_text( $from, $to, $str, $ci ) : nxt_replace_plain( $from, $to, $str, $ci );
			$out .= substr( $data, $pos, $start - $pos ) . 's:' . strlen( $new ) . ':"' . $new . '";';
			$pos  = $body + $len + 2;
		}
		return $out . substr( $data, $pos );
	}
}

if ( ! function_exists( 'nxt_unserialize_replace' ) ) {
	/**
	 * Nxt unserialize replace.
	 *
	 * @param string $from       From.
	 * @param string $to         To.
	 * @param string $data       Data.
	 * @param bool   $serialised Serialised.
	 * @param bool   $case       Case.
	 */
	function nxt_unserialize_replace( $from = '', $to = '', $data = '', $serialised = false, $case = false ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound,Universal.NamingConventions.NoReservedKeywordParameterNames.caseFound -- Existing public name; renaming would break integrations. Existing parameter name; renaming breaks named-argument callers.
		try {
			return nxt_unserialize_replace_inner( $from, $to, $data, $serialised, $case );
		} catch ( Exception $e ) {
			return $data;
		}
	}
}

if ( ! function_exists( 'nxt_unserialize_replace_inner' ) ) {
	/**
	 * Nxt unserialize replace inner.
	 *
	 * @param string $from       From.
	 * @param string $to         To.
	 * @param string $data       Data.
	 * @param bool   $serialised Serialised.
	 * @param bool   $case       Case.
	 */
	function nxt_unserialize_replace_inner( $from = '', $to = '', $data = '', $serialised = false, $case = false ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound,Universal.NamingConventions.NoReservedKeywordParameterNames.caseFound -- Existing public name; renaming would break integrations. Existing parameter name; renaming breaks named-argument callers.
		// Security: Prevent PHP object injection by using a safer unserialize approach
		// Only unserialize data that we control (from database, not user input).

		if ( is_string( $data ) && ! is_serialized_string( $data ) && is_serialized( $data ) ) {
			// Serialized objects are rewritten as text: unserializing them would instantiate arbitrary classes.
			if ( preg_match( '/(?:^|[;{}])[OC]:\d+:"/', trim( $data ) ) ) {
				return nxt_replace_serialized_text( $from, $to, $data, $case );
			}
			$unserialized = false;
			if ( ! is_serialized( $data ) ) {
				$unserialized = false;
			} else {
				$serialized_string = trim( $data );

				// Security: Use allowed_classes parameter to prevent arbitrary class instantiation
				// This ensures that only arrays and primitives are deserialized, preventing PHP Object Injection attacks.
				if ( version_compare( PHP_VERSION, '7.0.0', '>=' ) ) {
					// Secure version - PHP 7.0+.
					$unserialized = @unserialize( $serialized_string, array( 'allowed_classes' => false ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged,WordPress.PHP.DiscouragedPHPFunctions.serialize_unserialize -- Failure is handled through the return value. Stored data is PHP-serialized; objects are rejected before this call.
				} else {
					// For PHP 5.6, check for object notation before unserializing
					// Reject any serialized data containing objects to prevent PHP object injection.
					if ( preg_match( '/O:\d+:"/', $serialized_string ) ) {
						// Contains object - reject for security to prevent PHP object injection.
						return $data;
					}
					$unserialized = @unserialize( $serialized_string ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged,WordPress.PHP.DiscouragedPHPFunctions.serialize_unserialize -- Failure is handled through the return value. Stored data is PHP-serialized; objects are rejected before this call.
				}
			}
			if ( $unserialized !== false ) {
				$data = nxt_unserialize_replace( $from, $to, $unserialized, true, $case );
			}
		} elseif ( is_array( $data ) ) {
			$_temp = array();
			foreach ( $data as $key => $value ) {
				$_temp[ $key ] = nxt_unserialize_replace( $from, $to, $value, false, $case );
			}

			$data = $_temp;
			unset( $_temp );
		} elseif ( is_object( $data ) ) {
			// Security: Prevent unserialization of potentially dangerous objects.
			if ( '__PHP_Incomplete_Class' !== get_class( $data ) ) {
				// Bug 6: Try clone; fall back to same object if not cloneable (e.g. PDO, internal classes).
				try {
					$_temp = clone $data;
				} catch ( Exception $e ) {
					$_temp = $data;
				}
				$props = get_object_vars( $data );
				foreach ( $props as $key => $value ) {
					// Bug 6: Skip integer-keyed properties.
					if ( is_int( $key ) ) {
						continue;
					}
					// Bug 6: Skip protected/private properties (prefixed with \0).
					if ( is_string( $key ) && 1 === preg_match( '/^\\0.+/', $key ) ) {
						continue;
					}
					$_temp->$key = nxt_unserialize_replace( $from, $to, $value, false, $case );
				}

				$data = $_temp;
				unset( $_temp );
			}
		} elseif ( is_serialized_string( $data ) ) {
			$unserialized = false;

			if ( ! is_serialized( $data ) ) {
				$unserialized = false;
			} else {
				$serialized_string = trim( $data );

				// Security: Use allowed_classes parameter to prevent arbitrary class instantiation
				// This ensures that only arrays and primitives are deserialized, preventing PHP Object Injection attacks.
				if ( version_compare( PHP_VERSION, '7.0.0', '>=' ) ) {
					// Secure version - PHP 7.0+.
					$unserialized = @unserialize( $serialized_string, array( 'allowed_classes' => false ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged,WordPress.PHP.DiscouragedPHPFunctions.serialize_unserialize -- Failure is handled through the return value. Stored data is PHP-serialized; objects are rejected before this call.
				} else {
					// For PHP 5.6, check for object notation before unserializing
					// Reject any serialized data containing objects to prevent PHP object injection.
					if ( preg_match( '/O:\d+:"/', $serialized_string ) ) {
						// Contains object - reject for security to prevent PHP object injection.
						return $data;
					}
					$unserialized = @unserialize( $serialized_string ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged,WordPress.PHP.DiscouragedPHPFunctions.serialize_unserialize -- Failure is handled through the return value. Stored data is PHP-serialized; objects are rejected before this call.
				}
			}

			if ( $unserialized !== false ) {
				$data = nxt_unserialize_replace( $from, $to, $unserialized, true, $case );
			}
		} elseif ( is_string( $data ) ) {
				$data = nxt_replace_plain( $from, $to, $data, $case );
		}
		if ( $serialised ) {
			return serialize( $data ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.serialize_serialize -- Serialized format required by the stored data / cache key.
		}
		return $data;
	}
}

if ( ! function_exists( 'nxt_search_replace' ) ) {
	/**
	 * Nxt search replace.
	 *
	 * @param mixed $selTables    Sel tables.
	 * @param mixed $from         From.
	 * @param mixed $to           To.
	 * @param mixed $case         Case.
	 * @param mixed $guidV        Guid v.
	 * @param mixed $limitV       Limit v.
	 * @param mixed $replaceValue Replace value.
	 */
	function nxt_search_replace( $selTables, $from, $to, $case, $guidV, $limitV, $replaceValue ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound,Universal.NamingConventions.NoReservedKeywordParameterNames.caseFound -- Existing public name; renaming would break integrations. Existing parameter name; renaming breaks named-argument callers.
		global $wpdb;
		$changes = 0;

		$selTables = nexter_ext_replace_allowed_tables( $selTables );

		if ( ! empty( $selTables ) ) {
			foreach ( $selTables as $table ) {
				// Security: Validate and sanitize table name.
				$table = preg_replace( '/[^a-zA-Z0-9_$]/', '', $table );
				if ( empty( $table ) ) {
					continue;
				}

				list( $prim_keys, $columns ) = nxt_get_columns( $table );

				// Bug 3: Skip tables with no primary key - cannot safely UPDATE without PK.
				if ( empty( $prim_keys ) || empty( $columns ) ) {
					continue;
				}

				// Bug 2: Paginate - process all rows, not just first $limitV.
				$limitV = absint( $limitV );
				if ( $limitV < 1 ) {
					// A page size of 0 never advances the offset, so the loop below would never end.
					$limitV = 20000;
				}
				$off           = 0;
				$table_escaped = esc_sql( $table );

				// LIMIT/OFFSET with no ORDER BY lets MySQL hand back rows in any order it likes, so
				// paging over a big table could skip rows entirely and visit others twice.
				$order_parts = array();
				foreach ( $prim_keys as $prim_key ) {
					$order_parts[] = '`' . esc_sql( $prim_key ) . '`';
				}
				$order_by = implode( ', ', $order_parts );

				do {
					// Table and column names cannot be bound as placeholders; both are filtered to
					// [a-zA-Z0-9_$], escaped, and the table is confirmed to exist before we get here.
					// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
					$data         = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM `{$table_escaped}` ORDER BY {$order_by} LIMIT %d, %d", $off, $limitV ), ARRAY_A );
					$rows_fetched = is_array( $data ) ? count( $data ) : 0;

					foreach ( (array) $data as $row ) {
						$update_data = array();
						$where_data  = array();

						foreach ( $columns as $column ) {
							// Security: Validate column name to prevent SQL injection.
							$column = preg_replace( '/[^a-zA-Z0-9_$]/', '', $column );
							if ( empty( $column ) || ! isset( $row[ $column ] ) ) {
								continue;
							}

							$data_to_fix = $row[ $column ];
							if ( in_array( $column, $prim_keys, true ) ) {
								// Security: Use wpdb->prepare with proper escaping
								// Note: Column names cannot be prepared, so we validate them separately.
								$column_escaped = esc_sql( $column );
								$where_data[]   = $wpdb->prepare( "`{$column_escaped}` = %s", $data_to_fix ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name comes from $wpdb->prefix / esc_sql(); identifiers cannot use placeholders.
								continue;
							}

							/** Condition to skip GUID Column in table */
							if ( ! empty( $guidV ) && $guidV == 'no' && $column == 'guid' ) {
								continue;
							}
							$replaced_data = nxt_unserialize_replace( $from, $to, $data_to_fix, false, $case );

							if ( $replaced_data != $data_to_fix ) {
								++$changes;
								// Security: Use wpdb->prepare with proper escaping
								// Note: Column names cannot be prepared, so we validate them separately.
								$column_escaped = esc_sql( $column );
								$update_data[]  = $wpdb->prepare( "`{$column_escaped}` = %s", $replaced_data ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Table name comes from $wpdb->prefix / esc_sql(); identifiers cannot use placeholders.
							}
						}

						if ( ! empty( $replaceValue ) && $replaceValue == true && ! empty( $update_data ) ) {
							// Security: Use prepared statements instead of string concatenation
							// Note: This is a complex query, but we've already sanitized table name and data.
							$table_escaped = esc_sql( $table );
							$set_clause    = implode( ', ', $update_data );
							$where_clause  = implode( ' AND ', array_filter( $where_data ) );

							// Security: Validate that we have valid data before executing.
							if ( ! empty( $set_clause ) && ! empty( $where_clause ) ) {
								// Note: update_data and where_data already use wpdb->prepare, so they're safe.
								$sqlQuery = "UPDATE `{$table_escaped}` SET {$set_clause} WHERE {$where_clause}";
								// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.PreparedSQL.NotPrepared
								$wpdb->query( $sqlQuery );
							}
						}
					}

					$off += $limitV;
				} while ( $rows_fetched === $limitV );
			}
		}
		return $changes;
	}
}
