<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Post Revision Control Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Nexter_Ext_Post_Revision_Control.
 */
final class Nexter_Ext_Post_Revision_Control {

	/**
	 * Revision settings.
	 *
	 * @var array
	 */
	public static $revision_settings = array();

	/**
	 * Constructor.
	 */
	public function __construct() {
		self::load_revision_settings();
		add_action( 'init', array( $this, 'enable_revisions_for_cpt' ), 20 );
		add_filter( 'wp_revisions_to_keep', array( $this, 'limit_post_revisions' ), 10, 2 );
	}

	/**
	 * Load revision control settings from the WordPress options.
	 */
	private static function load_revision_settings(): void {
		if ( ! empty( self::$revision_settings ) ) {
			return;
		}

		$options = Nxt_Options::performance() ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.

		if (
			! empty( $options['post-revision-control']['switch'] ) &&
			! empty( $options['post-revision-control']['values'] )
		) {
			// The options layer returns arrays, but this class reads ->revision and ->posts.
			self::$revision_settings = (object) $options['post-revision-control']['values'];
		}
	}

	/**
	 * Enable revisions for cpt.
	 */
	public function enable_revisions_for_cpt(): void {
		if ( empty( self::$revision_settings ) ) {
			return;
		}

		$post_types = isset( self::$revision_settings->posts ) ? self::$revision_settings->posts : array();

		if ( ! is_array( $post_types ) ) {
			return;
		}
		if ( ! empty( $post_types ) ) {
			foreach ( $post_types as $post_type ) {
				if ( ! post_type_exists( $post_type ) ) {
					continue;
				}
				if ( ! post_type_supports( $post_type, 'revisions' ) ) {
					add_post_type_support( $post_type, 'revisions' );
				}
			}
		}
	}

	/**
	 * Filter: Limit the number of revisions saved per post type.
	 *
	 * @param int     $num  Num.
	 * @param WP_Post $post Post.
	 */
	public function limit_post_revisions( int $num, WP_Post $post ): int {
		$max_revisions = isset( self::$revision_settings->revision ) ? self::$revision_settings->revision : 10;
		$post_types    = isset( self::$revision_settings->posts ) ? self::$revision_settings->posts : array();

		if ( ! is_array( $post_types ) ) {
			return $num;
		}

		if ( ! empty( $post->post_type ) && ! empty( $post_types ) && in_array( $post->post_type, $post_types ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			return (int) $max_revisions;
		}

		return $num;
	}
}

new Nexter_Ext_Post_Revision_Control();
