<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName,WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- Renaming the file would break require paths. nxt is the plugin's established prefix.
/**
 * Class: Nexter_Builder_Ele_Document_Base
 * Name: Document Base
 * Slug: nxt_builder-archives-document
 *
 * @package Nexter
 * @since   1.0.7
 */

if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Class Nexter_Builder_Ele_Document_Base.
 */
class Nexter_Builder_Ele_Document_Base extends Elementor\Core\Base\Document {

	/**
	 * Get name.
	 */
	public function get_name() {
		return 'nxt_builder-archives-document';
	}

	/**
	 * Get properties.
	 */
	public static function get_properties() {

		$properties = parent::get_properties();

		$properties['admin_tab_group'] = '';
		$properties['support_kit']     = true;

		return $properties;
	}
	/**
	 * Get elements data with new query
	 *
	 * @param null    $data              Data.
	 * @param boolean $with_html_content With html content.
	 *
	 * @return array
	 */
	public function get_elements_raw_data( $data = null, $with_html_content = false ) {

		Nexter_Theme_Builder_Load()->documents->switch_to_preview_query();

		// finally: a throwing widget must not leave the global query switched for the rest of the request.
		try {
			$editor_data = parent::get_elements_raw_data( $data, $with_html_content );
		} finally {
			Nexter_Theme_Builder_Load()->documents->restore_current_query();
		}

		return $editor_data;
	}

	/**
	 * Render current element
	 *
	 * @param mixed $data Data.
	 *
	 * @return string
	 * @throws Exception When the element cannot be rendered.
	 */
	public function render_element( $data ) {

		Nexter_Theme_Builder_Load()->documents->switch_to_preview_query();

		// finally: this method is documented @throws Exception.
		try {
			$render_html = parent::render_element( $data );
		} finally {
			Nexter_Theme_Builder_Load()->documents->restore_current_query();
		}

		return $render_html;
	}

	/**
	 * Return elements data
	 *
	 * @param string $status Status.
	 *
	 * @return array
	 */
	public function get_elements_data( $status = 'publish' ) {

		if ( ! isset( $_GET[ NXT_BUILD_POST ] ) || ! isset( $_GET['preview'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
			return parent::get_elements_data( $status );
		}

		Nexter_Theme_Builder_Load()->documents->switch_to_preview_query();

		try {
			$elements = parent::get_elements_data( $status );
		} finally {
			Nexter_Theme_Builder_Load()->documents->restore_current_query();
		}

		return $elements;
	}
}
