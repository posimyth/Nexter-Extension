<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * View Admin Role Switch.
 *
 * @since 4.3.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_View_Admin_Role_Switch.
 */
class Nexter_Ext_View_Admin_Role_Switch {

	/**
	 * Constructor
	 */
	public function __construct() {
		// The way back stays registered when the toggle is off, so a lowered account is never stranded.
		if ( $this->is_enabled() ) {
			add_action( 'admin_bar_menu', array( $this, 'view_admin_as_admin_bar_menu' ), 8 );
		}
		add_action( 'init', array( $this, 'role_switcher_to_view_admin_as' ) );
		add_action( 'profile_update', array( $this, 'maybe_prevent_switchback_to_administrator' ), 20 );
		// WP_User::set_role() (bulk role change, REST, the single-edit screen) never fires
		// profile_update, so a demotion through it left the stale original-role meta in place.
		add_action( 'set_user_role', array( $this, 'maybe_prevent_switchback_to_administrator' ), 20, 1 );
		// Another admin setting the role (even to the role already held) always drops the way back.
		add_action( 'edit_user_profile_update', array( $this, 'clear_on_admin_role_edit' ), 5 );
		add_action( 'load-users.php', array( $this, 'clear_on_bulk_role_change' ) );
		add_action( 'rest_after_insert_user', array( $this, 'clear_on_rest_role_change' ), 10, 3 );
		add_action( 'admin_footer', array( $this, 'add_floating_reset_button' ) );
		add_action( 'wp_footer', array( $this, 'add_floating_reset_button' ) );
	}

	/**
	 * Is enabled.
	 */
	private function is_enabled() {
		$opts = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		return ! empty( $opts['view-admin-role']['switch'] );
	}

	/**
	 * Roles recorded before the switch; the only source of truth for switching back.
	 *
	 * @param mixed $user_id User id.
	 */
	private function get_original_roles( $user_id ) {
		$original = (array) get_user_meta( $user_id, 'nxtext_view_admin_original_role', true );
		return array_values(
			array_filter(
				$original,
				function ( $r ) {
					return is_string( $r ) && wp_roles()->is_role( $r );
				}
			)
		);
	}

	/**
	 * Put a switched account back on its recorded roles and drop it from the whitelist.
	 *
	 * @param mixed $user User.
	 */
	private function restore_original_roles( $user ) {
		$original = $this->get_original_roles( $user->ID );
		if ( empty( $original ) ) {
			return false;
		}

		foreach ( $user->roles as $r ) {
			$user->remove_role( $r );
		}
		foreach ( $original as $r ) {
			$user->add_role( $r );
		}

		update_user_meta( $user->ID, 'nxtext_viewing_admin_switch', 'administrator' );
		delete_user_meta( $user->ID, 'nxtext_view_admin_original_role' );

		$opts    = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$allowed = $opts['view-admin-role']['view_as_users'] ?? array();
		if ( in_array( $user->user_login, $allowed, true ) ) {
			$opts['view-admin-role']['view_as_users'] = array_values( array_diff( $allowed, array( $user->user_login ) ) );
			update_option( 'nexter_extra_ext_options', $opts, true );
		}

		return true;
	}

	/**
	 * View admin as admin bar menu.
	 *
	 * @param mixed $admin_bar Admin bar.
	 */
	public function view_admin_as_admin_bar_menu( $admin_bar ) {
		$opts      = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$whitelist = isset( $opts['view-admin-role']['view_as_users'] ) ? $opts['view-admin-role']['view_as_users'] : array();

		$user     = wp_get_current_user();
		$roles    = array_values( $user->roles ); // Current user roles.
		$username = $user->user_login;

		// Get/set current viewed role.
		$view_role = get_user_meta( $user->ID, 'nxtext_viewing_admin_switch', true );
		if ( empty( $view_role ) ) {
			$view_role = 'administrator';
			update_user_meta( $user->ID, 'nxtext_viewing_admin_switch', $view_role );
		}

		// Get translated role name.
		$wp_roles  = wp_roles()->roles;
		$role_name = isset( $wp_roles[ $view_role ] ) ? $wp_roles[ $view_role ]['name'] : $view_role;
		$label     = ucfirst( $role_name );

		// Add main admin bar menu item.
		$can_switch = in_array( $username, $whitelist ) || ! empty( $this->get_original_roles( $user->ID ) ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
		$is_admin   = in_array( 'administrator', $roles ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.

		if ( $view_role === 'administrator' && $is_admin ) {
			$admin_bar->add_menu(
				array(
					'id'     => 'nxt-ext-role-switch',
					'parent' => 'top-secondary',
					'title'  => 'View as <span style="font-size:0.8125em;">&#9660;</span>',
					'href'   => '#',
					'meta'   => array(
						'title' => __( 'View admin as one of the roles below.', 'nexter-extension' ),
					),
				)
			);
		} elseif ( $can_switch ) {
			$admin_bar->add_menu(
				array(
					'id'     => 'nxt-ext-role-switch',
					'parent' => 'top-secondary',
					'title'  => 'Viewing as ' . esc_html( $label ) . ' <span style="font-size:0.8125em;">&#9660;</span>',
					'href'   => '#',
				)
			);
		}

		// Add submenu items.
		$switch_roles = $this->get_roles_to_switch_to();
		$i            = 1;

		foreach ( $switch_roles as $role_key => $data ) {
			$menu_id = ( $view_role === 'administrator' ) ? "role{$i}_{$role_key}" : "role_{$role_key}";
			$title   = ( $view_role === 'administrator' )
				? esc_html( $data['role_name'] )
				: esc_html__( 'Switch back to ', 'nexter-extension' ) . esc_html( $data['role_name'] );

			if (
				( $view_role === 'administrator' && $is_admin ) ||
				( $view_role !== 'administrator' && $can_switch )
			) {
				$admin_bar->add_menu(
					array(
						'id'     => $menu_id,
						'parent' => 'nxt-ext-role-switch',
						'title'  => $title,
						'href'   => esc_url( $data['nonce_url'] ),
					)
				);
			}

			++$i;
		}
	}

	/**
	 * Get available roles to switch to.
	 *
	 * @since 1.8.0
	 */
	private function get_roles_to_switch_to() {
		$user     = wp_get_current_user();
		$user_ids = $user->roles;
		$roles    = wp_roles()->roles;

		$view_as = get_user_meta( $user->ID, 'nxtext_viewing_admin_switch', true );
		$switch  = array();

		if ( $view_as === 'administrator' ) {
			foreach ( $roles as $slug => $info ) {
				if ( ! in_array( $slug, $user_ids ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					$switch[ $slug ] = array(
						'role_name' => $info['name'],
						'nonce_url' => wp_nonce_url(
							add_query_arg(
								array(
									'action' => 'switch_role_to',
									'role'   => $slug,
								)
							),
							'nxtext_view_admin_' . $slug,
							'nonce'
						),
					);
				}
			}
		} else {
			$switch['administrator'] = array(
				'role_name' => __( 'Administrator', 'nexter-extension' ),
				'nonce_url' => wp_nonce_url(
					add_query_arg(
						array(
							'action' => 'switch_back_to_administrator',
							'role'   => 'administrator',
						)
					),
					'nxtext_view_admin_administrator',
					'nonce'
				),
			);
		}

		return $switch;
	}

	/**
	 * Switch user role for admin/site view.
	 *
	 * @since 1.8.0
	 */
	public function role_switcher_to_view_admin_as() {

		$user    = wp_get_current_user();
		$roles   = $user->roles;
		$uname   = $user->user_login;
		$opts    = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$allowed = $opts['view-admin-role']['view_as_users'] ?? array();

		// Security: Handle role switch with proper validation.
		if ( isset( $_REQUEST['action'], $_REQUEST['role'], $_REQUEST['nonce'] ) ) {
			$action = sanitize_text_field( wp_unslash( $_REQUEST['action'] ) );
			$role   = sanitize_key( wp_unslash( $_REQUEST['role'] ) );
			$nonce  = sanitize_text_field( wp_unslash( $_REQUEST['nonce'] ) );

			// Granting a role is an administrator action; a nonce proves intent, not authority.
			// Checked per-branch below because switch-back deliberately runs while lowered.

			// --- Switch to role ---
			if ( $action === 'switch_role_to' ) {
				if ( ! wp_verify_nonce( $nonce, 'nxtext_view_admin_' . $role ) ) {
					return;
				}

				if ( ! $this->is_enabled() || ! current_user_can( 'manage_options' ) ) {
					return;
				}

				// PHP turns a numeric role name into an integer key, so compare as text.
				$valid_roles = array_map( 'strval', array_keys( wp_roles()->roles ) );

				if ( ! in_array( $role, $valid_roles, true ) ) {
					return;
				}

				$original = get_user_meta( $user->ID, 'nxtext_view_admin_original_role', true );

				if ( empty( $original ) ) {
					update_user_meta( $user->ID, 'nxtext_view_admin_original_role', $roles );
				}

				if ( ! in_array( $uname, $allowed ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					$allowed[] = $uname;
				}

				$opts['view-admin-role']['view_as_users'] = $allowed;
				update_option( 'nexter_extra_ext_options', $opts, true );

				foreach ( $roles as $r ) {
					$user->remove_role( $r );
				}

				$user->add_role( $role );
				update_user_meta( $user->ID, 'nxtext_viewing_admin_switch', $role );

				wp_safe_redirect( admin_url() );
				exit;
			}

			// --- Switch back to Administrator ---
			if ( $action === 'switch_back_to_administrator' ) {
				if ( ! wp_verify_nonce( $nonce, 'nxtext_view_admin_administrator' ) ) {
					return;
				}

				if ( $role !== 'administrator' ) {
					return;
				}

				// Only an account this feature actually switched may switch back.
				if ( ! $this->restore_original_roles( $user ) ) {
					return;
				}

				wp_safe_redirect( admin_url() );
				exit;
			}
		} elseif ( isset( $_REQUEST['reset-view'] ) ) {

			if ( ! is_user_logged_in() ) {
				return;
			}

			$reset_user  = sanitize_user( wp_unslash( $_REQUEST['reset-view'] ) );
			$reset_nonce = isset( $_REQUEST['nonce'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['nonce'] ) ) : '';

			if ( ! wp_verify_nonce( $reset_nonce, 'nxtext_view_admin_reset_' . $reset_user ) ) {
				// A saved or expired link to the visitor's own view: ask them to confirm, change nothing yet.
				if ( $reset_user === $uname && ! empty( $this->get_original_roles( $user->ID ) ) ) {
					$this->confirm_reset_view( $uname );
				}
				return;
			}

			$reset_obj = get_user_by( 'login', $reset_user );
			if ( ! $reset_obj ) {
				return;
			}

			// Restoring someone else's roles needs the capability to manage them.
			if ( $reset_obj->ID !== $user->ID && ! current_user_can( 'promote_user', $reset_obj->ID ) ) {
				return;
			}

			if ( $this->restore_original_roles( $reset_obj ) ) {
				wp_safe_redirect( admin_url() );
				exit;
			}
		}
	}

	/**
	 * URL that restores a switched account, with its nonce.
	 *
	 * @param string $uname User login.
	 * @return string
	 */
	private function get_reset_view_url( $uname ) {
		return add_query_arg(
			array(
				'reset-view' => rawurlencode( $uname ),
				'nonce'      => wp_create_nonce( 'nxtext_view_admin_reset_' . $uname ),
			),
			home_url()
		);
	}

	/**
	 * Ask a switched user to confirm the switch back when their link has no valid nonce.
	 *
	 * @param string $uname User login.
	 */
	private function confirm_reset_view( $uname ) {
		wp_die(
			sprintf(
				'<p>%1$s</p><p><a class="button" href="%2$s">%3$s</a></p>',
				esc_html__( 'This link has expired. Confirm that you want to switch back to your original role.', 'nexter-extension' ),
				esc_url( $this->get_reset_view_url( $uname ) ),
				esc_html__( 'Switch back to Administrator', 'nexter-extension' )
			),
			esc_html__( 'Switch back to Administrator', 'nexter-extension' ),
			array( 'response' => 403 )
		);
	}

	/**
	 * Prevent a user from switching back to the Administrator role
	 * after their role is changed manually in the profile edit screen.
	 *
	 * This prevents a privilege escalation vulnerability (disclosed by Pathstack).
	 *
	 * @since 7.6.3
	 *
	 * @param mixed $user_id User id.
	 */
	public function maybe_prevent_switchback_to_administrator( $user_id ) {

		// Not a switched account: nothing to protect.
		if ( empty( $this->get_original_roles( $user_id ) ) ) {
			return;
		}

		$view_role = get_user_meta( $user_id, 'nxtext_viewing_admin_switch', true );

		// Only proceed if user is NOT currently viewing as administrator.
		if ( $view_role !== 'administrator' ) {

			$user = get_user_by( 'id', $user_id );
			if ( ! $user ) {
				return; // invalid user.
			}

			// Unrelated saves (WooCommerce, other plugins) leave the switched role in place; only a manual role change drops the way back.
			if ( array_values( $user->roles ) === array( $view_role ) ) {
				return;
			}

			$this->clear_switch_state( $user_id );
		}
	}

	/**
	 * Drop the recorded original roles and the whitelist entry, so the account cannot switch back.
	 *
	 * @param mixed $user_id User id.
	 */
	private function clear_switch_state( $user_id ) {
		if ( empty( $this->get_original_roles( $user_id ) ) ) {
			return;
		}
		$user = get_user_by( 'id', $user_id );
		if ( $user ) {
			$opts    = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$allowed = $opts['view-admin-role']['view_as_users'] ?? array();
			if ( in_array( $user->user_login, $allowed, true ) ) {
				$opts['view-admin-role']['view_as_users'] = array_values( array_diff( $allowed, array( $user->user_login ) ) );
				update_option( 'nexter_extra_ext_options', $opts, true );
			}
		}
		delete_user_meta( $user_id, 'nxtext_viewing_admin_switch' );
		delete_user_meta( $user_id, 'nxtext_view_admin_original_role' );
	}

	/**
	 * Single-user edit screen: an admin saving another user's role.
	 *
	 * @param mixed $user_id User id.
	 */
	public function clear_on_admin_role_edit( $user_id ) {
		if ( (int) $user_id === get_current_user_id() || ! isset( $_POST['role'] ) || ! current_user_can( 'promote_user', $user_id ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- core verified update-user_{id} before this hook.
			return;
		}
		$this->clear_switch_state( $user_id );
	}

	/**
	 * Users list "Change role to" bulk action; core skips every hook when the role is unchanged.
	 */
	public function clear_on_bulk_role_change() {
		$action = isset( $_REQUEST['action'] ) ? sanitize_key( wp_unslash( $_REQUEST['action'] ) ) : '';
		if ( 'promote' !== $action && empty( $_REQUEST['changeit'] ) ) {
			return;
		}
		$nonce = isset( $_REQUEST['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_REQUEST['_wpnonce'] ) ) : '';
		if ( empty( $_REQUEST['users'] ) || ! current_user_can( 'promote_users' ) || ! wp_verify_nonce( $nonce, 'bulk-users' ) ) {
			return;
		}
		foreach ( array_map( 'intval', (array) wp_unslash( $_REQUEST['users'] ) ) as $user_id ) {
			if ( $user_id && $user_id !== get_current_user_id() && current_user_can( 'promote_user', $user_id ) ) {
				$this->clear_switch_state( $user_id );
			}
		}
	}

	/**
	 * REST user update that sets roles.
	 *
	 * @param mixed $user     User.
	 * @param mixed $request  Request.
	 * @param mixed $creating Creating.
	 */
	public function clear_on_rest_role_change( $user, $request, $creating ) {
		if ( $creating || ! isset( $request['roles'] ) || (int) $user->ID === get_current_user_id() ) {
			return;
		}
		$this->clear_switch_state( $user->ID );
	}

	/**
	 * Display a floating button for non-admin users to switch back to Administrator.
	 *
	 * @since 6.1.3
	 */
	public function add_floating_reset_button() {
		$user = wp_get_current_user();

		// Show whenever this account is lowered, on the front end too: WooCommerce blocks wp-admin for customers.
		if ( ! $user->exists() || empty( $this->get_original_roles( $user->ID ) ) ) {
			return;
		}

		$reset_url = $this->get_reset_view_url( $user->user_login );
		?>
		<div id="nxt-role-view-reset" style="position:fixed;bottom:20px;right:20px;z-index:99999;">
			<a href="<?php echo esc_url( $reset_url ); ?>" class="button button-primary">
				<?php echo esc_html( __( 'Switch back to Administrator', 'nexter-extension' ) ); ?>
			</a>
		</div>
		<?php
	}
}

new Nexter_Ext_View_Admin_Role_Switch();
