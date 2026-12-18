<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName,WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- Renaming the file would break require paths. nxt is the plugin's established prefix.
/**
 * Load Pages (Singluar/Archives) Templates
 *
 * @package Nexter Extensions
 * @since 1.0.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Nexter_Load_Singular_Archives' ) ) {

	/**
	 * Class Nexter_Load_Singular_Archives.
	 */
	class Nexter_Load_Singular_Archives {


		/**
		 * Member Variable
		 *
		 * @var mixed
		 */
		private static $instance;

		/**
		 *  Initiator
		 */
		public static function get_instance() {
			if ( ! isset( self::$instance ) ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Constructor
		 */
		public function __construct() {
			$load_pages_uri = NEXTER_EXT_DIR . 'include/classes/load-pages/';

			require_once $load_pages_uri . 'nexter-pages-loader.php';
			require_once $load_pages_uri . 'nexter-pages-conditional.php';
		}
	}

	Nexter_Load_Singular_Archives::get_instance();
}
