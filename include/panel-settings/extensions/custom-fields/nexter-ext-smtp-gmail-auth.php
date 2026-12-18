<?php
/**
 * Smtp gmail auth.
 *
 * @package Nexter Extensions
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// PHP Version Check.
if ( version_compare( PHP_VERSION, '8.0.2', '<' ) ) {
	if ( is_admin() ) {
		add_action(
			'admin_notices',
			function () {
				printf(
					'<div class="notice notice-error"><p>%s</p></div>',
					esc_html(
						sprintf(
							/* translators: 1: Required PHP version, 2: Current version */
							__( 'The Nexter Extension SMTP integration requires PHP version %1$s or higher. You are using %2$s.', 'nexter-extension' ),
							'8.0.2',
							PHP_VERSION
						)
					)
				);
			}
		);
	}

	return;
}


// Load the OAuth2 client libraries. PHPMailer itself is the copy bundled with WordPress.
if ( file_exists( NEXTER_EXT_DIR . 'vendor/autoload.php' ) ) {
	require_once NEXTER_EXT_DIR . 'vendor/autoload.php';
}

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use League\OAuth2\Client\Provider\Google;
use League\OAuth2\Client\Provider\Exception\IdentityProviderException;

// Configure WordPress to use SMTP with OAuth.
add_action(
	'phpmailer_init',
	function ( PHPMailer $phpmailer ) {
		$options = Nxt_Options::extra_ext() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$smtp    = $options['smtp-email']['values'] ?? array();

		// Check for all required credentials.
		if (
		empty( $smtp['gclient_id'] ) ||
		empty( $smtp['gsecret_key'] ) ||
		'' === Nxt_Secret::smtp( $smtp, 'refresh_token' ) ||
		empty( $smtp['email'] )
		) {
			return;
		}

		if ( empty( $smtp['type'] ) || ( isset( $smtp['type'] ) && $smtp['type'] != 'gmail' ) ) {
			return;
		}

		// Set up PHPMailer for Gmail SMTP with OAuth2.
		$phpmailer->isSMTP();
		$phpmailer->Host       = 'smtp.gmail.com';
		$phpmailer->Port       = 587;
		$phpmailer->SMTPSecure = 'tls';
		$phpmailer->SMTPAuth   = true;
		$phpmailer->AuthType   = 'XOAUTH2';

		try {
			$provider = new \League\OAuth2\Client\Provider\Google(
				array(
					'clientId'     => $smtp['gclient_id'],
					'clientSecret' => $smtp['gsecret_key'],
				)
			);

			// Validate credentials by attempting to get a new access token
			// This prevents the "Uncaught IdentityProviderException" from crashing the script later in PHPMailer core
			// $grant = new \League\OAuth2\Client\Grant\RefreshToken();
			// $token = $provider->getAccessToken($grant, ['refresh_token' => $smtp['refresh_token']]).

			// The token provider refreshes the access token when PHPMailer authenticates.
			require_once __DIR__ . '/nxt-oauth-token-interface.php';
			require_once __DIR__ . '/class-nxt-smtp-oauth-token.php';
			$phpmailer->setOAuth(
				new Nxt_Smtp_OAuth_Token( $provider, Nxt_Secret::smtp( $smtp, 'refresh_token' ), $smtp['email'] )
			);

			$phpmailer->setFrom( $smtp['email'], $smtp['name'] ?? get_bloginfo( 'name' ) );

		} catch ( IdentityProviderException $e ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				error_log( 'SMTP OAuth Check Failed: IdentityProviderException - ' . $e->getMessage() ); } // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Intentional diagnostic logging.
			// Do NOT set up OAuth if check fails, to avoid fatal error during connection.
			return;
		} catch ( Exception $e ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				error_log( 'SMTP OAuth Check Failed: Exception - ' . $e->getMessage() ); } // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Intentional diagnostic logging.
			return;
		} catch ( \Throwable $e ) {
			if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
				error_log( 'SMTP OAuth Check Failed: Throwable - ' . $e->getMessage() ); } // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Intentional diagnostic logging.
			return;
		}
	}
);
