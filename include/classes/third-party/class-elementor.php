<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Nexter Elementor Compatibility
 *
 * @package Nexter
 * @since 1.0.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( '\Elementor\Plugin' ) ) {
	return;
}
if ( ! class_exists( 'Nexter_Elementor_Builder' ) ) {

	/**
	 * Class Nexter_Elementor_Builder.
	 */
	class Nexter_Elementor_Builder extends Nexter_Builder_Compatibility {

		/**
		 * Instance
		 *
		 * @var mixed
		 */
		private static $instance;

		/**
		 * Initiator
		 */
		public static function get_instance() {
			if ( ! isset( self::$instance ) ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Render content for post.
		 *
		 * @param mixed $post_id Post id.
		 */
		public function render_content( $post_id ) {
			$content = Elementor\Plugin::instance()->frontend->get_builder_content_for_display( $post_id ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			if ( empty( $content ) ) {
				$content = Elementor\Plugin::instance()->frontend->get_builder_content( $post_id );
			}
			echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Markup rendered and escaped by Elementor.
		}

		/**
		 * Load enqueue styles and scripts.
		 *
		 * @param mixed $post_id Post id.
		 */
		public function enqueue_scripts( $post_id ) {
			if ( $post_id === '' ) {
				return;
			}

			$post_id = (int) $post_id;

			// Register post for Atomic Widget Styles so local-{post_id}-frontend CSS is generated.
			if ( class_exists( '\Elementor\Modules\AtomicWidgets\Styles\Atomic_Styles_Manager' ) ) {
				do_action( 'elementor/post/render', $post_id ); // phpcs:ignore WordPress.NamingConventions.ValidHookName.UseUnderscores,WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Existing public hook name; renaming would break integrations. Existing public name; renaming would break integrations.
			}

			if ( class_exists( '\Elementor\Core\Files\CSS\Post' ) ) {
				$css_file = \Elementor\Core\Files\CSS\Post::create( $post_id );
				$css_file->enqueue();
			} elseif ( class_exists( '\Elementor\Post_CSS_File' ) ) {
				$css_file = new \Elementor\Post_CSS_File( $post_id );
				$css_file->enqueue();
			}
		}
	}

}
