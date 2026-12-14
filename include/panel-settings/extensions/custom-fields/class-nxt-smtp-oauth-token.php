<?php
/**
 * XOAUTH2 token for Gmail SMTP, built on the League OAuth2 client.
 *
 * @package Nexter Extension
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Nxt_Smtp_OAuth_Token' ) ) {

	class Nxt_Smtp_OAuth_Token implements \PHPMailer\PHPMailer\OAuthTokenProvider {

		/** @var \League\OAuth2\Client\Provider\AbstractProvider */
		private $provider;

		/** @var string */
		private $refresh_token;

		/** @var string */
		private $email;

		/** @var \League\OAuth2\Client\Token\AccessTokenInterface|null */
		private $token;

		public function __construct( $provider, $refresh_token, $email ) {
			$this->provider      = $provider;
			$this->refresh_token = $refresh_token;
			$this->email         = $email;
		}

		/**
		 * Base64 encoded XOAUTH2 string. If no token can be fetched the server rejects the login and
		 * wp_mail() reports a normal failure.
		 *
		 * @return string
		 */
		public function getOauth64() {
			$access = '';
			try {
				if ( null === $this->token || ( $this->token->getExpires() && $this->token->hasExpired() ) ) {
					$this->token = $this->provider->getAccessToken(
						new \League\OAuth2\Client\Grant\RefreshToken(),
						array( 'refresh_token' => $this->refresh_token )
					);
				}
				$access = $this->token->getToken();
			} catch ( \Throwable $e ) {
				if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
					error_log( 'SMTP OAuth token request failed: ' . $e->getMessage() ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- only with WP_DEBUG.
				}
			}

			return base64_encode( 'user=' . $this->email . "\001auth=Bearer " . $access . "\001\001" ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode -- required by the XOAUTH2 protocol.
		}
	}
}
