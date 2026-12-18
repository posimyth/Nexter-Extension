<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Wilder Admin Menu Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Wilder_Admin_Menu.
 */
class Nexter_Ext_Wilder_Admin_Menu {

	/**
	 * Admin menu width.
	 *
	 * @var int
	 */
	public static $admin_menu_width = 160; // Default fallback width.

	/**
	 * Constructor
	 */
	public function __construct() {
		$option = Nxt_Options::extra_ext();

		if ( ! empty( $option ) && isset( $option['wider-admin-menu'] ) && ! empty( $option['wider-admin-menu']['switch'] ) && ! empty( $option['wider-admin-menu']['values'] ) ) {
			self::$admin_menu_width = $option['wider-admin-menu']['values'];

			add_action( 'admin_head', array( $this, 'set_admin_menu_width' ), 99 );
		}
	}

	/**
	 * Set admin menu width.
	 */
	public function set_admin_menu_width() {
		$width   = esc_attr( self::$admin_menu_width ) . 'px';
		$version = get_bloginfo( 'version' );
		$is_rtl  = is_rtl();
		$margin  = $is_rtl ? 'margin-right' : 'margin-left';
		$pos     = $is_rtl ? 'right' : 'left';

		?>
		<style>
			#wpcontent, #wpfooter {
				<?php echo esc_attr( $margin ); ?>: <?php echo esc_attr( $width ); ?>;
			}
			#adminmenuback, #adminmenuwrap, #adminmenu, #adminmenu .wp-submenu {
				width: <?php echo esc_attr( $width ); ?>;
			}
			#adminmenu .wp-submenu {
				<?php echo esc_attr( $pos ); ?>: <?php echo esc_attr( $width ); ?>;
			}
			#adminmenu .wp-not-current-submenu .wp-submenu,
			.folded #adminmenu .wp-has-current-submenu .wp-submenu {
				min-width: <?php echo esc_attr( $width ); ?>;
			}
			@media (min-width: 960px) {
				.woocommerce-layout__header,
				#e-admin-top-bar-root {
					width: calc(100% - <?php echo esc_attr( $width ); ?>);
				}
			}
			.auto-fold .interface-interface-skeleton {
				<?php echo esc_attr( $pos ); ?>: <?php echo esc_attr( $width ); ?>;
			}
			.fb-header-nav {
				width: calc(100% - <?php echo esc_attr( $width ); ?>) !important;
			}
		</style>
		<?php
	}
}

new Nexter_Ext_Wilder_Admin_Menu();
