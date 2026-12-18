<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Class: Nexter_Builder_Ele_Archives_Document
 * Name: Nexter Singular Document
 * Slug: nxt_builder-archives
 *
 * @package Nexter
 * @since   1.0.7
 */

if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Class Nexter_Builder_Ele_Archives_Document.
 */
class Nexter_Builder_Ele_Archives_Document extends Nexter_Builder_Ele_Document_Base {

	/**
	 * Get name.
	 */
	public function get_name() {
		return 'nxt_builder-archives';
	}

	/**
	 * Get title.
	 */
	public static function get_title() {
		return esc_html__( 'Nexter Archives Template', 'nexter-extension' );
	}

	/**
	 * Get wp preview url.
	 */
	public function get_wp_preview_url() {

		$current_post_id = $this->get_main_id();
		$nxt_document    = new Nexter_Builder_Elementor_Documents();

		$preview_type = '';
		$preview_id   = 0;
		if ( method_exists( $nxt_document, 'nexter_preview_post_setting' ) ) {
			$preview_data = $nxt_document->nexter_preview_post_setting( $current_post_id );
			$preview_type = isset( $preview_data['preview_type'] ) ? $preview_data['preview_type'] : '';
			$preview_id   = ( isset( $preview_data['preview_id'] ) && ! empty( $preview_data['preview_id'] ) ) ? $preview_data['preview_id'] : 0;
		}

		return add_query_arg(
			array(
				'preview_nonce'      => wp_create_nonce( 'post_preview_' . $current_post_id ),
				'nxt_build_template' => $current_post_id,
			),
			esc_url( nexter_theme_builder_load()->get_archive_preview_link( $preview_type, $preview_id, $current_post_id ) )
		);
	}
}
