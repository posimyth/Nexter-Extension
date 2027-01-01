<?php
/**
 * Change the finished page without opening an output buffer.
 *
 * @package Nexter_Extension
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Nxt_Page_Filter
 *
 * WordPress 6.9 and later buffer the page themselves and pass it through the
 * wp_template_enhancement_output_buffer filter. Older versions, and sites that switched
 * that buffer off, use the ordinary WordPress hooks each feature registers as its fallback.
 */
class Nxt_Page_Filter {

	/**
	 * Run a callback on the finished page. Call this on template_redirect.
	 *
	 * @param callable      $callback Receives the page HTML and returns it. It must not print anything.
	 * @param int           $priority Order among the page callbacks.
	 * @param callable|null $fallback Registers ordinary hooks when WordPress does not buffer the page.
	 * @return void
	 */
	public static function add( $callback, $priority = 10, $fallback = null ) {
		if ( ! function_exists( 'wp_should_output_buffer_template_for_enhancement' ) ) {
			if ( null !== $fallback ) {
				call_user_func( $fallback );
			}
			return;
		}

		add_filter( 'wp_template_enhancement_output_buffer', $callback, $priority );

		if ( null !== $fallback ) {
			// WordPress starts its buffer on this hook at priority 1000, so only then is it known whether it did.
			add_action(
				'wp_before_include_template',
				function () use ( $fallback ) {
					if ( ! self::is_active() ) {
						call_user_func( $fallback );
					}
				},
				1001
			);
		}
	}

	/**
	 * Whether WordPress is buffering this page.
	 *
	 * @return bool
	 */
	public static function is_active() {
		return did_action( 'wp_template_enhancement_output_buffer_started' ) > 0;
	}

	/**
	 * Fallback: run a callback on each piece of page content WordPress lets plugins filter.
	 *
	 * @param callable $callback Receives a piece of HTML and returns it. It may see the same HTML twice.
	 * @param int      $priority Filter priority.
	 * @return void
	 */
	public static function add_content_filters( $callback, $priority = 999 ) {
		$hooks = array(
			'the_content',
			'widget_text',
			'widget_custom_html_content',
			'widget_block_content',
			'elementor/frontend/the_content',
			'render_block_core/html',
			'render_block_core/shortcode',
			'render_block_core/template-part',
			'render_block_core/group',
			'render_block_core/cover',
			'render_block_core/image',
			'render_block_core/media-text',
		);
		foreach ( $hooks as $hook ) {
			add_filter( $hook, $callback, $priority );
		}
	}
}
