<?php
/**
 * Nexter Footer Template
 *
 * @package Nexter Extensions
 * @since 1.0.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! function_exists( 'nexter_footer_sections' ) ) {

	/**
	 * Nexter footer sections.
	 *
	 * @param mixed $sections Sections.
	 */
	function nexter_footer_sections( $sections ) {

		$sections_footer = Nexter_Builder_Sections_Conditional::nexter_sections_condition_hooks( 'sections', 'footer' );

		if ( ! empty( $sections_footer ) ) {
			$sections = array_merge( $sections, $sections_footer );
		}
		return $sections;
	}
	add_filter( 'nexter_footer_sections_ids', 'nexter_footer_sections' );
}

/**
 * Override template Footer
 *
 * @since 3.2.0
 */
function nexter_ext_render_footer() {
	?>
		<footer itemtype="https://schema.org/WPFooter" itemscope="itemscope" id="nxt-ext-footer" role="contentinfo">
			<?php do_action( 'nexter_footer_content' ); ?>
		</footer>
	<?php
}

/**
 * Nexter Footer Content Load
 *
 * @since 1.0.0
 */
if ( ! function_exists( 'nexter_footer_content_load' ) ) {

	/**
	 * Nexter footer content load.
	 */
	function nexter_footer_content_load() {

		$sections_footer = Nexter_Builder_Sections_Conditional::nexter_sections_condition_hooks( 'sections', 'footer' );

		if ( ! empty( $sections_footer ) ) {

			foreach ( $sections_footer as $post_id ) {
				Nexter_Builder_Sections_Conditional::get_instance()->get_action_content( $post_id );
			}
		}
	}
	add_action( 'nexter_footer_content', 'nexter_footer_content_load' );
}

/*
 * Nexter Footer Classes
 *
 * @since 1.0.0
 */
if ( ! function_exists( 'nexter_footer_class_style' ) ) {

	/**
	 * Nexter footer class style.
	 *
	 * @param mixed $classes Classes.
	 */
	function nexter_footer_class_style( $classes ) {

		$sections_footer = Nexter_Builder_Sections_Conditional::nexter_sections_condition_hooks( 'sections', 'footer' );

		if ( ! empty( $sections_footer ) ) {

			$sections_style = '';
			foreach ( $sections_footer as $post_id ) {
				$sections_style = get_post_meta( $post_id, 'nxt-hooks-footer-style', true );
			}
			if ( ! empty( $sections_style ) ) {
				$classes[] = 'w-' . esc_attr( $sections_style );
			}
		}

		return $classes;
	}
	add_filter( 'nexter_footer_class', 'nexter_footer_class_style', 10, 1 );
}

/*
 * Nexter Footer Style Css
 *
 * @since 1.0.0
*/
if ( ! function_exists( 'nexter_footer_render_style' ) ) {
	/**
	 * Nexter footer render style.
	 *
	 * @param mixed $theme_css Theme css.
	 */
	function nexter_footer_render_style( $theme_css ) {

		$sections_footer = Nexter_Builder_Sections_Conditional::nexter_sections_condition_hooks( 'sections', 'footer' );
		$style           = array();
		if ( ! empty( $sections_footer ) ) {

			$sections_style = '';
			foreach ( $sections_footer as $post_id ) {
				$sections_style = get_post_meta( $post_id, 'nxt-hooks-footer-style', true );
				$smart_bgcolor  = get_post_meta( $post_id, 'nxt-hooks-footer-smart-bgcolor', true );
				if ( ! empty( $smart_bgcolor ) && ! empty( $sections_style ) && $sections_style == 'smart' ) {
					$style['.smart-footer.off-preview #content.site-content'] = array(
						'transform' => 'scale(.93) translateY(30px)',
					);
					$style['.smart-footer #content.site-content']             = array(
						'transform-origin' => '50% bottom',
						'transition'       => 'all 0.5s cubic-bezier(0,0,.2,1)',
						'overflow'         => 'hidden',
					);
					$style['.smart-footer.off-preview']                       = array(
						'background' => ( ! empty( $smart_bgcolor ) ? $smart_bgcolor : '#000' ),
					);
				} elseif ( ! empty( $sections_style ) && $sections_style == 'fixed' ) {
					$style['#nxt-footer.w-fixed'] = array(
						'position' => 'fixed',
						'z-index'  => 0,
						'right'    => 0,
						'bottom'   => 0,
						'left'     => 0,
					);
				}
			}
		}
		if ( ! empty( $style ) ) {
			$theme_css[] = $style;
		}
		return $theme_css;
	}
	add_filter( 'nxt_render_theme_css', 'nexter_footer_render_style' );
}

/**
 * Enqueue Footer Style JS
 */
function nexter_footer_load_scripts() {
	$sections_footer = Nexter_Builder_Sections_Conditional::nexter_sections_condition_hooks( 'sections', 'footer' );

	if ( ! empty( $sections_footer ) ) {

		$sections_style = array();
		foreach ( $sections_footer as $post_id ) {
			$sections_style [] = get_post_meta( $post_id, 'nxt-hooks-footer-style', true );
		}

		if ( ! empty( $sections_style ) && array_intersect( $sections_style, array( 'fixed', 'smart' ) ) ) {
			wp_enqueue_script(
				'nexter-ext-footer',
				NEXTER_EXT_URL . 'assets/js/main/nexter-footer.min.js',
				array(),
				NEXTER_EXT_VER,
				true
			);
		}
	}
}
add_action( 'wp_enqueue_scripts', 'nexter_footer_load_scripts' );
