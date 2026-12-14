<?php
/**
 * PHPMailer's OAuth token interface. WordPress ships PHPMailer without this file.
 *
 * @package Nexter Extension
 */

namespace PHPMailer\PHPMailer;

defined( 'ABSPATH' ) || exit;

if ( ! interface_exists( __NAMESPACE__ . '\\OAuthTokenProvider' ) ) {
	interface OAuthTokenProvider {
		/**
		 * Base64 encoded XOAUTH2 string.
		 *
		 * @return string
		 */
		public function getOauth64();
	}
}
