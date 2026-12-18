<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName,WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- Renaming the file would break require paths. nxt is the plugin's established prefix.
/**
 * Nexter Visual Composer Compatibility
 *
 * @package Nexter
 * @since 1.0.0
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'Nexter_Visual_Composer_Builder' ) ) :

	/**
	 * Class Nexter_Visual_Composer_Builder.
	 */
	class Nexter_Visual_Composer_Builder extends Nexter_Builder_Compatibility {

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
		 * Post Render content Vc Addons
		 *
		 * @param mixed $post_id Post id.
		 */
		public function render_content( $post_id ) {

			$cur_post = get_post( $post_id, OBJECT );
			if ( ! $cur_post ) {
				return; // Deleted or stale template id.
			}

			echo do_shortcode( $cur_post->post_content );
		}

		/**
		 * Load enqueue styles and scripts.
		 *
		 * @param mixed $post_id Post id.
		 */
		public function enqueue_scripts( $post_id ) {}
	}

endif;
