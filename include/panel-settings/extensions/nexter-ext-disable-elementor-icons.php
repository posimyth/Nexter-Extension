<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Manage Image Extension.
 *
 * @since
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Disable_Elementor_Icons.
 */
class Nexter_Ext_Disable_Elementor_Icons {

	/**
	 * Constructor.
	 */
	public function __construct() {
		if ( ! is_admin() ) {
			add_action( 'elementor/frontend/after_register_styles', array( $this, 'nexter_ext_ele_disable_icons' ), 20 );
			add_action( 'wp_enqueue_scripts', array( $this, 'disable_eicons' ), 11 );
		}
	}

	/**
	 * Nexter ext ele disable icons.
	 */
	public function nexter_ext_ele_disable_icons() {
		$get_performance = Nxt_Options::performance();
		$disable_icons   = array();
		if ( ! empty( $get_performance ) && isset( $get_performance['disable-elementor-icons'] ) && isset( $get_performance['disable-elementor-icons']['switch'] ) && isset( $get_performance['disable-elementor-icons']['values'] ) ) {
			$disable_icons = (array) $get_performance['disable-elementor-icons']['values'];
		} else {
			$disable_icons = get_option( 'nexter_elementor_icons' );
		}
		if ( ! empty( $disable_icons ) ) {
			foreach ( array( 'solid', 'regular', 'brands' ) as $icons ) {
				if ( in_array( $icons, $disable_icons ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					wp_deregister_style( 'elementor-icons-fa-' . $icons );
				}
			}
		}
	}

	/**
	 * Disable eicons.
	 */
	public function disable_eicons() {
		$get_performance = Nxt_Options::performance();
		$disable_icons   = array();
		if ( ! empty( $get_performance ) && isset( $get_performance['disable-elementor-icons'] ) && isset( $get_performance['disable-elementor-icons']['switch'] ) && isset( $get_performance['disable-elementor-icons']['values'] ) ) {
			$disable_icons = (array) $get_performance['disable-elementor-icons']['values'];
		} else {
			$disable_icons = get_option( 'nexter_elementor_icons' );
		}
		if ( ! empty( $disable_icons ) && in_array( 'eicons', $disable_icons ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			wp_dequeue_style( 'elementor-icons' );
			wp_deregister_style( 'elementor-icons' );
		}
	}
}

new Nexter_Ext_Disable_Elementor_Icons();
