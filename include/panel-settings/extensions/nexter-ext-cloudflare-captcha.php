<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Cloudflare Captcha Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Cloudflare_Captcha.
 */
class Nexter_Ext_Cloudflare_Captcha {

	/**
	 * Captcha opt.
	 *
	 * @var array
	 */
	public static $captcha_opt = array();
	/**
	 * Widget renderer ready.
	 *
	 * @var bool
	 */
	private $widget_renderer_ready = false;
	/**
	 * Woo checked.
	 *
	 * @var array
	 */
	private $woo_checked = array();

	/**
	 * Constructor
	 */
	public function __construct() {
		$this->nxt_get_settings();
		$this->ensure_widget_renderer();

		add_action( 'login_enqueue_scripts', array( $this, 'enqueue_login_turnstile_scripts' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_frontend_turnstile_scripts' ) );

		add_filter(
			'script_loader_tag',
			function ( $tag, $handle ) {
				if ( 'nxt-turnstile' === $handle ) {
					// Add data-cfasync="false" attribute.
					$tag = str_replace( 'src=', "data-cfasync='false' src=", $tag );
				}
				return $tag;
			},
			10,
			2
		);
		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'login_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'login_form', array( $this, 'render_login_turnstile_field' ) );
			add_filter( 'authenticate', array( $this, 'validate_turnstile_on_login' ), 21, 1 );
		}
		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'reset_pwd_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'lostpassword_form', array( $this, 'render_password_reset_form_turnstile_field' ) );
			add_action( 'lostpassword_post', array( $this, 'validate_turnstile_on_password_reset' ), 10, 1 );
		}
		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'registration_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'register_form', array( $this, 'render_registration_form_turnstile_field' ) );
			add_action( 'register_post', array( $this, 'validate_turnstile_on_registration' ), 10, 3 );
		}
		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'comments_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'comment_form_after_fields', array( $this, 'render_comment_form_turnstile_field' ) );
			add_filter( 'preprocess_comment', array( $this, 'validate_turnstile_on_comment' ), 10, 1 );
			add_filter( 'rest_pre_insert_comment', array( $this, 'block_anonymous_rest_comment' ), 10, 1 );
		}

		// WooCommerce Forms - Register hooks on init to ensure WooCommerce is loaded.
		add_action( 'init', array( $this, 'register_woocommerce_hooks' ), 20 );
	}

	/**
	 * Ensure widget renderer.
	 */
	private function ensure_widget_renderer() {
		if ( $this->widget_renderer_ready ) {
			return;
		}
		require_once plugin_dir_path( __FILE__ ) . 'class-nxt-cloudflare-turnstile-renderer.php';
		$this->widget_renderer_ready = true;
	}

	/**
	 * Register WooCommerce hooks
	 */
	public function register_woocommerce_hooks() {
		if ( ! class_exists( 'WooCommerce' ) ) {
			return;
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_checkout', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'woocommerce_checkout_before_order_review', array( $this, 'render_woo_checkout_turnstile_field' ), 20 );
			add_action( 'woocommerce_review_order_before_payment', array( $this, 'render_woo_checkout_turnstile_field' ), 20 );
			add_action( 'woocommerce_checkout_after_customer_details', array( $this, 'render_woo_checkout_turnstile_field' ), 20 );
			add_action( 'woocommerce_checkout_billing', array( $this, 'render_woo_checkout_turnstile_field' ), 25 );
			add_action( 'woocommerce_checkout_process', array( $this, 'validate_turnstile_on_woo_checkout' ) );
			add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_woo_checkout_styles' ) );
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_pay_for_order', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'woocommerce_pay_order_before_submit', array( $this, 'render_woo_pay_for_order_turnstile_field' ), 20 );
			add_action( 'woocommerce_review_order_before_submit', array( $this, 'render_woo_pay_for_order_turnstile_field' ), 20 );
			add_action( 'woocommerce_checkout_process', array( $this, 'validate_turnstile_on_woo_pay_for_order' ) );
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_login_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'woocommerce_login_form', array( $this, 'render_woo_login_turnstile_field' ) );
			add_filter( 'woocommerce_process_login_errors', array( $this, 'validate_turnstile_on_woo_login' ), 10, 3 );
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_registration_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'woocommerce_register_form', array( $this, 'render_woo_registration_turnstile_field' ) );
			add_filter( 'woocommerce_registration_errors', array( $this, 'validate_turnstile_on_woo_registration' ), 10, 3 );
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_reset_pwd_form', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			add_action( 'woocommerce_lostpassword_form', array( $this, 'render_woo_reset_pwd_turnstile_field' ) );
			add_filter( 'woocommerce_lostpassword_validation', array( $this, 'validate_turnstile_on_woo_reset_pwd' ), 10, 2 );
		}
	}

	/**
	 * Nxt get settings.
	 */
	private function nxt_get_settings() {

		if ( isset( self::$captcha_opt ) && ! empty( self::$captcha_opt ) ) {
			return self::$captcha_opt;
		}

		$option = Nxt_Options::security();

		if ( ! empty( $option ) && isset( $option['captcha-security'] ) && ! empty( $option['captcha-security']['switch'] ) && ! empty( $option['captcha-security']['values'] ) ) {
			self::$captcha_opt = (array) $option['captcha-security']['values'];
		}

		return self::$captcha_opt;
	}

	/**
	 * Enqueue login turnstile scripts.
	 */
	public function enqueue_login_turnstile_scripts() {

		if ( ! empty( self::$captcha_opt['formType'] ) && array_intersect( array( 'login_form', 'registration_form', 'reset_pwd_form' ), self::$captcha_opt['formType'] ) ) {
			$this->enqueue_scripts();
		}
	}

	/**
	 * Nxt comments enabled.
	 */
	public function nxt_comments_enabled() {

		$extension_option = Nxt_Options::performance();

		$data = array(
			'disable_comments'            => '',
			'disble_custom_post_comments' => array(),
		);

		if ( ! empty( $extension_option ) ) {
			if ( isset( $extension_option['disble_custom_post_comments'] ) && ! empty( $extension_option['disble_custom_post_comments'] ) ) {
				$data['disble_custom_post_comments'] = $extension_option['disble_custom_post_comments'];
			}
			if ( isset( $extension_option['disable_comments'] ) && ! empty( $extension_option['disable_comments'] ) ) {
				$data['disable_comments'] = $extension_option['disable_comments'];
			} elseif ( isset( $extension_option['disable-comments'] ) && ! empty( $extension_option['disable-comments'] ) && isset( $extension_option['disable-comments']['switch'] ) && ! empty( $extension_option['disable-comments']['switch'] ) ) {
				if ( isset( $extension_option['disable-comments']['values'] ) && ! empty( $extension_option['disable-comments']['values'] ) ) {
					$disable_values = $extension_option['disable-comments']['values'];
					if ( isset( $disable_values['disable_comments'] ) && ! empty( $disable_values['disable_comments'] ) ) {
						$data['disable_comments'] = $disable_values['disable_comments'];
					}
					if ( isset( $disable_values['disble_custom_post_comments'] ) && ! empty( $disable_values['disble_custom_post_comments'] ) ) {
						$data['disble_custom_post_comments'] = $disable_values['disble_custom_post_comments'];
					}
				}
			}
		}

		return $data;
	}

	/**
	 * Enqueue frontend turnstile scripts.
	 */
	public function enqueue_frontend_turnstile_scripts() {
		global $post;
		$disabled_for_post_type = false;

		// Check for WooCommerce pages.
		if ( class_exists( 'WooCommerce' ) ) {
			$is_checkout = is_checkout();
			// Security: Sanitize GET parameter.
			$is_pay_for_order = ( isset( $_GET['pay_for_order'] ) && sanitize_text_field( wp_unslash( $_GET['pay_for_order'] ) ) ) || is_wc_endpoint_url( 'order-pay' ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.

			if ( $is_checkout || $is_pay_for_order ) {
				if ( ! empty( self::$captcha_opt['formType'] ) &&
					( in_array( 'woo_checkout', self::$captcha_opt['formType'] ) || // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
						in_array( 'woo_pay_for_order', self::$captcha_opt['formType'] ) ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					$this->enqueue_scripts();
				}
			}

			// Check for WooCommerce login/registration/reset password pages.
			if ( is_account_page() ) {
				if ( ! empty( self::$captcha_opt['formType'] ) &&
					( in_array( 'woo_login_form', self::$captcha_opt['formType'] ) || // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
						in_array( 'woo_registration_form', self::$captcha_opt['formType'] ) || // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
						in_array( 'woo_reset_pwd_form', self::$captcha_opt['formType'] ) ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					$this->enqueue_scripts();
				}
			}
		}

		if ( is_object( $post ) && property_exists( $post, 'comment_status' ) ) {
			if ( property_exists( $post, 'post_type' ) ) {
				$disable_option = $this->nxt_comments_enabled();
				$post_types     = array();
				if ( ! empty( $disable_option['disable_comments'] ) && $disable_option['disable_comments'] === 'custom' ) {
					if ( isset( $disable_option['disble_custom_post_comments'] ) && ! empty( $disable_option['disble_custom_post_comments'] ) ) {
						$post_types = $disable_option['disble_custom_post_comments'];
						if ( $post->post_type && in_array( $post->post_type, $post_types ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
							$disabled_for_post_type = true;
						}
					}
				} elseif ( ! empty( $disable_option['disable_comments'] ) && $disable_option['disable_comments'] === 'all' ) {
					$disabled_for_post_type = true;
				}
			} else {
				$disabled_for_post_type = false;
			}

			if ( 'open' == $post->comment_status && ! $disabled_for_post_type && ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'comments_form', self::$captcha_opt['formType'] ) ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
				$this->enqueue_scripts();
			}
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'nexter_block_form', self::$captcha_opt['formType'] ) && has_action( 'nexter_form_integrate' ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			$this->enqueue_scripts();
		}
	}

	/**
	 * Enqueue scripts.
	 */
	public function enqueue_scripts() {
		$defer = array( 'strategy' => 'defer' );
		wp_enqueue_script( 'nxt-turnstile', 'https://challenges.cloudflare.com/turnstile/v0/api.js', array(), null, $defer ); // phpcs:ignore PluginCheck.CodeAnalysis.EnqueuedResourceOffloading.OffloadedContent,PluginCheck.CodeAnalysis.Offloading.OffloadedContent,WordPress.WP.EnqueuedResourceParameters.MissingVersion -- documented external service (see readme External services); loaded only when the feature is enabled. Third-party CDN script; version is controlled by the provider.

		$inline_js  = "function nxt_CloudflareWPCallback() {\n";
		$inline_js .= "    document.querySelectorAll('#wp-submit').forEach(function(el) {\n";
		$inline_js .= "        el.style.opacity = '1';\n";
		$inline_js .= "        el.style.pointerEvents = 'auto';\n";
		$inline_js .= "    });\n";
		$inline_js .= "}\n";
		$inline_js .= "function nxt_CloudflareCommentCallback() {\n";
		$inline_js .= "    document.querySelectorAll('.cf-turnstile-comment').forEach(function(el) {\n";
		$inline_js .= "        el.style.opacity = '1';\n";
		$inline_js .= "        el.style.pointerEvents = 'auto';\n";
		$inline_js .= "    });\n";
		$inline_js .= "}\n";

		wp_add_inline_script( 'nxt-turnstile', $inline_js );
	}

	/**
	 * Enqueue WooCommerce checkout styles
	 */
	public function enqueue_woo_checkout_styles() {
		if ( ! is_checkout() ) {
			return;
		}

		if ( ! empty( self::$captcha_opt['formType'] ) && in_array( 'woo_checkout', self::$captcha_opt['formType'] ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			$css = '
                .woocommerce-checkout .nxt-woo-checkout-turnstile { 
                    margin: 20px 0 !important; 
                    clear: both;
                    display: block;
                }
                .woocommerce-checkout .nxt-woo-checkout-turnstile .cf-turnstile,
                .woocommerce-checkout .cf-turnstile { 
                    margin: 0 !important; 
                    display: block;
                    min-height: 65px;
                }
                .woocommerce-checkout .nxt-turnstile-wrapper {
                    margin: 20px 0 !important;
                    clear: both;
                    display: block;
                }
            ';

			// Try to add to WooCommerce styles, fallback to custom handle.
			if ( wp_style_is( 'woocommerce-general', 'enqueued' ) || wp_style_is( 'woocommerce-general', 'registered' ) ) {
				wp_add_inline_style( 'woocommerce-general', $css );
			} else {
				// Register and enqueue our own style.
				wp_register_style( 'nxt-turnstile-woo-checkout', false ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- Inline-only handle (no src) or third-party CDN script.
				wp_enqueue_style( 'nxt-turnstile-woo-checkout' );
				wp_add_inline_style( 'nxt-turnstile-woo-checkout', $css );
			}
		}
	}

	/**
	 * Display the Turnstile widget on the WordPress login form.
	 */
	public function render_login_turnstile_field() {
		$this->render_turnstile_widget(
			'wordpress-login',            // Action/form name (purpose of widget).
			'nxt_CloudflareWPCallback',   // JS callback function.
			'#wp-submit',                 // Button selector to enable after success.
			'wp-login',                   // Additional CSS class.
			'flexible',                   // Widget size.
			true                          // Disable submit button initially.
		);
	}

	/**
	 * Display the Turnstile Widget on the password reset form
	 */
	public function render_password_reset_form_turnstile_field() {
		$this->render_turnstile_widget(
			'wordpress-reset',            // Action/form name (purpose of widget).
			'nxt_CloudflareWPCallback',   // JS callback function.
			'#wp-submit',                 // Button selector to enable after success.
			'wp-reset',                   // Additional CSS class.
			'flexible',                   // Widget size.
			true                          // Disable submit button initially.
		);
	}

	/**
	 * Display the Turnstile Widget on the registration form
	 */
	public function render_registration_form_turnstile_field() {
		$this->render_turnstile_widget(
			'wordpress-register',            // Action/form name (purpose of widget).
			'nxt_CloudflareWPCallback',   // JS callback function.
			'#wp-submit',                 // Button selector to enable after success.
			'wp-register',                   // Additional CSS class.
			'flexible',                   // Widget size.
			true                          // Disable submit button initially.
		);
	}

	/**
	 * Display the Turnstile Widget on the WordPress comment form.
	 */
	public function render_comment_form_turnstile_field() {
		$this->render_turnstile_widget(
			'wordpress-comment',   // Action name for Turnstile.
			'',                    // No callback required for comment form.
			'',                    // No specific button selector.
			'wp-comment',          // Additional CSS class.
			'normal',              // Widget size: normal (300px).
			false                  // Do not disable the submit button.
		);
	}

	/**
	 * Display the Turnstile Widget on the Nexter Block Form.
	 */
	public function render_nexter_block_form_turnstile() {
		$this->render_turnstile_widget(
			'nexter-block',   // Action name for Turnstile.
			'',                    // No callback required for comment form.
			'',                    // No specific button selector.
			'nxt-block',          // Additional CSS class.
			'normal',              // Widget size: normal (300px).
			false                  // Do not disable the submit button.
		);
	}

	/**
	 * Outputs the Turnstile widget markup.
	 *
	 * @param string $form_action        Form action.
	 * @param string $callback_function  Callback function.
	 * @param string $button_selector    Button selector.
	 * @param string $css_class          Css class.
	 * @param string $size               Size.
	 * @param bool   $disable_submit_btn Disable submit btn.
	 */
	public function render_turnstile_widget( $form_action = '', $callback_function = '', $button_selector = '', $css_class = '', $size = 'flexible', $disable_submit_btn = true ) {
		$this->ensure_widget_renderer();
		$site_key = ( isset( self::$captcha_opt['turnSiteKey'] ) && ! empty( self::$captcha_opt['turnSiteKey'] ) ) ? sanitize_text_field( self::$captcha_opt['turnSiteKey'] ) : '';
		Nxt_Cloudflare_Turnstile_Renderer::render_widget( $site_key, $form_action, $callback_function, $button_selector, $css_class, $size, $disable_submit_btn );
	}

	/**
	 * Check if WooCommerce is active.
	 */
	public function is_woocommerce() {
		return in_array( 'woocommerce/woocommerce.php', get_option( 'active_plugins', array() ) ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * True when both keys are set, i.e. the widget is shown and a missing token is a bypass.
	 */
	private function turnstile_is_configured() {
		return ! empty( self::$captcha_opt['turnSiteKey'] ) && ! empty( self::$captcha_opt['turnSecretKey'] );
	}

	/**
	 * Authenticate user login via Turnstile verification.
	 *
	 * @param mixed $user User.
	 */
	public function validate_turnstile_on_login( $user ) {
		// Skip if authentication already failed.
		if ( is_wp_error( $user ) || ! isset( $user->ID ) ) {
			return $user;
		}

		// Bypass for XML-RPC and REST requests.
		if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
			return $user;
		}
		if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
			return $user;
		}

		// Skip only when our WooCommerce login check already ran in this request (a posted nonce field is not proof).
		if ( ! empty( $this->woo_checked['login'] ) ) {
			return $user;
		}

		// Programmatic sign-ins (no login form POST) or keys not set (no widget shown): nothing to check.
		if ( empty( $_POST['log'] ) || ! $this->turnstile_is_configured() ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			return $user;
		}

		// Validate Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			return new WP_Error(
				'turnstile_error',
				esc_html__( 'Please verify that you are human.', 'nexter-extension' )
			);
		}

		return $user;
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA during WordPress password reset.
	 *
	 * @param mixed $errors Errors.
	 */
	public function validate_turnstile_on_password_reset( $errors ) {
		// Skip if WooCommerce is handling the lost password request.
		if ( ! empty( $this->woo_checked['reset'] ) ) {
			return $errors;
		}

		// Keys not set means no widget was shown, so do not block the form.
		if ( ! $this->turnstile_is_configured() ) {
			return $errors;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			$errors->add(
				'turnstile_error',
				esc_html__( 'Please verify that you are human.', 'nexter-extension' )
			);
		}

		return $errors;
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA during user registration.
	 *
	 * @param mixed $sanitized_user_login Sanitized user login.
	 * @param mixed $user_email           User email.
	 * @param mixed $errors               Errors.
	 */
	public function validate_turnstile_on_registration( $sanitized_user_login, $user_email, $errors ) {
		// Skip for XML-RPC and REST API requests.
		if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
			return $errors;
		}
		if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
			return $errors;
		}

		// Skip if WooCommerce registration is detected (handled separately).
		if ( ! empty( $this->woo_checked['register'] ) ) {
			return $errors;
		}

		// Keys not set means no widget was shown, so do not block the form.
		if ( ! $this->turnstile_is_configured() ) {
			return $errors;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			$errors->add(
				'turnstile_error',
				esc_html__( 'Please verify that you are human.', 'nexter-extension' )
			);
		}

		return $errors;
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on comment submission.
	 *
	 * @param mixed $comment Comment.
	 */
	public function validate_turnstile_on_comment( $comment ) {
		// Only the public comment form shows the widget: not logged-in users, pingbacks, REST or admin replies.
		$is_public_form = ( isset( $_SERVER['SCRIPT_NAME'] ) && 'wp-comments-post.php' === basename( sanitize_text_field( wp_unslash( $_SERVER['SCRIPT_NAME'] ) ) ) ) || ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST );
		$is_comment     = empty( $comment['comment_type'] ) || 'comment' === $comment['comment_type'];
		if ( ! $is_public_form || ! $is_comment || is_user_logged_in() || ! $this->turnstile_is_configured() ) {
			return $comment;
		}

		// Perform Turnstile validation.
		$response = $this->verify_turnstile_response(); // assumes refactored method.
		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			wp_die(
				esc_html__( 'Please verify that you are human.', 'nexter-extension' ),
				esc_html__( 'Comment Blocked', 'nexter-extension' ),
				array(
					'response'  => 403,
					'back_link' => true,
				)
			);
		}

		return $comment;
	}

	/**
	 * Blocks anonymous REST comments, which cannot carry a Turnstile token.
	 *
	 * @param mixed $prepared_comment Prepared comment.
	 */
	public function block_anonymous_rest_comment( $prepared_comment ) {
		if ( is_user_logged_in() || ! $this->turnstile_is_configured() ) {
			return $prepared_comment;
		}
		return new WP_Error( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ), array( 'status' => 403 ) );
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on Nexter Form submission.
	 *
	 * @param mixed $default       Default.
	 * @param mixed $captcha_value Captcha value.
	 */
	public function validate_turnstile_nexter_form( $default, $captcha_value ) { // phpcs:ignore Universal.NamingConventions.NoReservedKeywordParameterNames.defaultFound -- Existing parameter name; renaming breaks named-argument callers.
		// Skip if Turnstile response is not present (i.e., widget not rendered).
		if ( empty( $captcha_value ) ) {
			return array(
				'success' => false,
				'data'    => esc_html__( 'Invalid CAPTCHA validation response format.', 'nexter-extension' ),
			);
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response( $captcha_value );

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			return array(
				'success' => false,
				'data'    => esc_html__( 'Please verify that you are human.', 'nexter-extension' ),
			);
		}

		return array(
			'success' => true,
			'data'    => esc_html__( 'Cloudflare Turnstile validated successfully.', 'nexter-extension' ),
		);
	}

	/**
	 * Display the Turnstile widget on WooCommerce checkout.
	 */
	public function render_woo_checkout_turnstile_field() {
		static $displayed = false;
		if ( $displayed ) {
			return;
		}
		$displayed = true;

		// Ensure site key exists.
		if ( empty( self::$captcha_opt['turnSiteKey'] ) ) {
			return;
		}

		// Ensure scripts are enqueued.
		$this->enqueue_scripts();

		// Output wrapper with inline styles as fallback.
		echo '<div class="nxt-turnstile-wrapper nxt-woo-checkout-turnstile">';
		echo '<style type="text/css">
            .woocommerce-checkout .nxt-woo-checkout-turnstile { 
                margin: 20px 0 !important; 
                clear: both;
                display: block !important;
            }
            .woocommerce-checkout .nxt-woo-checkout-turnstile .cf-turnstile,
            .woocommerce-checkout .cf-turnstile { 
                margin: 0 !important; 
                display: block !important;
                min-height: 65px;
            }
            .woocommerce-checkout .nxt-turnstile-wrapper {
                margin: 20px 0 !important;
                clear: both;
                display: block !important;
            }
        </style>';

		// Render the widget.
		$this->render_turnstile_widget(
			'woocommerce-checkout',
			'',
			'',
			'woo-checkout',
			'normal',
			false
		);

		echo '</div>';
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on WooCommerce checkout.
	 */
	public function validate_turnstile_on_woo_checkout() {
		// Skip if Turnstile response is not present.
		if ( empty( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			wc_add_notice( esc_html__( 'Please verify that you are human.', 'nexter-extension' ), 'error' );
			return;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			wc_add_notice( esc_html__( 'Please verify that you are human.', 'nexter-extension' ), 'error' );
		}
	}

	/**
	 * Display the Turnstile widget on WooCommerce pay for order page.
	 */
	public function render_woo_pay_for_order_turnstile_field() {
		static $displayed = false;
		if ( $displayed ) {
			return;
		}
		$displayed = true;

		// Ensure site key exists.
		if ( empty( self::$captcha_opt['turnSiteKey'] ) ) {
			return;
		}

		// Ensure scripts are enqueued.
		$this->enqueue_scripts();

		echo '<style>.woocommerce-order-pay .cf-turnstile { margin: 0 0 20px; }</style>';
		$this->render_turnstile_widget(
			'woocommerce-pay-order',
			'',
			'',
			'woo-pay-order',
			'normal',
			false
		);
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on WooCommerce pay for order.
	 */
	public function validate_turnstile_on_woo_pay_for_order() {
		// Security: Sanitize and validate GET parameters.
		$pay_for_order = isset( $_GET['pay_for_order'] ) ? sanitize_text_field( wp_unslash( $_GET['pay_for_order'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
		$order_key     = isset( $_GET['key'] ) ? sanitize_text_field( wp_unslash( $_GET['key'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.

		// Only validate on pay for order page.
		if ( empty( $pay_for_order ) || empty( $order_key ) ) {
			return;
		}

		// Skip if Turnstile response is not present.
		if ( empty( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			wc_add_notice( esc_html__( 'Please verify that you are human.', 'nexter-extension' ), 'error' );
			return;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			wc_add_notice( esc_html__( 'Please verify that you are human.', 'nexter-extension' ), 'error' );
		}
	}

	/**
	 * Display the Turnstile widget on WooCommerce login form.
	 */
	public function render_woo_login_turnstile_field() {
		echo '<style>.woocommerce-form-login .cf-turnstile { margin: 0 0 15px; }</style>';
		$this->render_turnstile_widget(
			'woocommerce-login',
			'',
			'',
			'woo-login',
			'normal',
			false
		);
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on WooCommerce login.
	 *
	 * @param mixed $validation_error Validation error.
	 * @param mixed $username         Username.
	 * @param mixed $password         Password.
	 */
	public function validate_turnstile_on_woo_login( $validation_error, $username, $password ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		$this->woo_checked['login'] = true;
		// Skip if Turnstile response is not present.
		if ( empty( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			$validation_error->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
			return $validation_error;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			$validation_error->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
		}

		return $validation_error;
	}

	/**
	 * Display the Turnstile widget on WooCommerce registration form.
	 */
	public function render_woo_registration_turnstile_field() {
		echo '<style>.woocommerce-form-register .cf-turnstile { margin: 0 0 15px; }</style>';
		$this->render_turnstile_widget(
			'woocommerce-register',
			'',
			'',
			'woo-register',
			'normal',
			false
		);
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on WooCommerce registration.
	 *
	 * @param mixed $validation_error Validation error.
	 * @param mixed $username         Username.
	 * @param mixed $email            Email.
	 */
	public function validate_turnstile_on_woo_registration( $validation_error, $username, $email ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		$this->woo_checked['register'] = true;
		// Skip if Turnstile response is not present.
		if ( empty( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			$validation_error->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
			return $validation_error;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			$validation_error->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
		}

		return $validation_error;
	}

	/**
	 * Display the Turnstile widget on WooCommerce reset password form.
	 */
	public function render_woo_reset_pwd_turnstile_field() {
		echo '<style>.woocommerce-ResetPassword .cf-turnstile { margin: 0 0 15px; }</style>';
		$this->render_turnstile_widget(
			'woocommerce-reset-password',
			'',
			'',
			'woo-reset-pwd',
			'normal',
			false
		);
	}

	/**
	 * Validates Cloudflare Turnstile CAPTCHA on WooCommerce reset password.
	 *
	 * @param mixed $errors     Errors.
	 * @param mixed $user_login User login.
	 */
	public function validate_turnstile_on_woo_reset_pwd( $errors, $user_login ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		$this->woo_checked['reset'] = true;
		// Skip if Turnstile response is not present.
		if ( empty( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			$errors->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
			return $errors;
		}

		// Verify Turnstile.
		$response = $this->verify_turnstile_response();

		if ( empty( $response['success'] ) || $response['success'] !== true ) {
			$errors->add( 'turnstile_error', esc_html__( 'Please verify that you are human.', 'nexter-extension' ) );
		}

		return $errors;
	}

	/**
	 * Validates the Turnstile CAPTCHA response with Cloudflare's API.
	 *
	 * @param string $token Token.
	 */
	public function verify_turnstile_response( $token = '' ) {
		// If token not provided explicitly, try from POST.
		if ( empty( $token ) && isset( $_POST['cf-turnstile-response'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
			$token = sanitize_text_field( wp_unslash( $_POST['cf-turnstile-response'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Runs inside core/WooCommerce form hooks; the CAPTCHA token is the request check.
		}

		// Bail early if token is still empty.
		if ( empty( $token ) ) {
			return array( 'success' => false );
		}

		// Get Turnstile keys from settings.
		$secret_key = ( isset( self::$captcha_opt['turnSecretKey'] ) && ! empty( self::$captcha_opt['turnSecretKey'] ) ) ? sanitize_text_field( self::$captcha_opt['turnSecretKey'] ) : '';

		// Bail if no secret key.
		if ( empty( $secret_key ) ) {
			return array( 'success' => false );
		}

		// Prepare request to Cloudflare API.
		$response = wp_remote_post(
			// phpcs:ignore PluginCheck.CodeAnalysis.Offloading.OffloadedContent -- server-side siteverify call to the documented Cloudflare Turnstile service (see readme External services).
			'https://challenges.cloudflare.com/turnstile/v0/siteverify',
			array(
				'body'    => array(
					'secret'   => $secret_key,
					'response' => $token,
				),
				'timeout' => 5,
			)
		);

		// Validate response.
		if ( is_wp_error( $response ) ) {
			return array( 'success' => false );
		}

		$body = wp_remote_retrieve_body( $response );
		$data = json_decode( $body );

		return array(
			'success' => ! empty( $data->success ) && $data->success === true,
		);
	}
}

new Nexter_Ext_Cloudflare_Captcha();
