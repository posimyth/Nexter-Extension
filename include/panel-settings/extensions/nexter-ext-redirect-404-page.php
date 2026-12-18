<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Redirect 404 Page Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Redirect_404_Page.
 */
class Nexter_Ext_Redirect_404_Page {

	/**
	 * Constructor
	 */
	public function __construct() {
		add_filter( 'template_redirect', array( $this, 'redirect_404_page' ), PHP_INT_MAX );
	}

	/**
	 * Redirect 404 page.
	 */
	public function redirect_404_page() {
		if ( ! is_404() || is_admin() || ( defined( 'DOING_CRON' ) && DOING_CRON ) || ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) ) {
			return;
		} elseif ( is_404() ) {
			$redirect_url = site_url();
			header( 'HTTP/1.1 301 Moved Permanently' );
			header( 'Location: ' . sanitize_url( $redirect_url ) );
			exit;
		}
	}
}

new Nexter_Ext_Redirect_404_Page();
