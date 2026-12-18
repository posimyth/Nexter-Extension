<?php
/**
 * PHPMailer's OAuth token interface. WordPress ships PHPMailer without this file.
 *
 * @package Nexter Extension
 */

namespace PHPMailer\PHPMailer; // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedNamespaceFound -- Must be PHPMailer's namespace: declares the OAuthTokenProvider interface core does not ship.

defined( 'ABSPATH' ) || exit;

if ( ! interface_exists( __NAMESPACE__ . '\\OAuthTokenProvider' ) ) {
	interface OAuthTokenProvider {
		/**
		 * Base64 encoded XOAUTH2 string.
		 *
		 * @return string
		 */
		public function getOauth64(); // phpcs:ignore WordPress.NamingConventions.ValidFunctionName.MethodNameInvalid -- Name is fixed by PHPMailer's OAuthTokenProvider interface.
	}
}
