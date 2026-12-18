<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * SVG Upload Extension.
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_SVG_Upload.
 */
class Nexter_Ext_SVG_Upload {

	/**
	 * Svg upload opt.
	 *
	 * @var array
	 */
	public static $svg_upload_opt = array();

	/**
	 * Constructor
	 */
	public function __construct() {
		$this->nxt_get_svg_upload_settings();

		add_filter( 'upload_mimes', array( $this, 'add_svg_mime' ) );
		add_filter(
			'wp_check_filetype_and_ext',
			array( $this, 'confirm_file_type_is_svg' ),
			10,
			4
		);
		add_filter( 'wp_handle_sideload_prefilter', array( $this, 'sanitize_and_maybe_allow_svg_upload' ) );
		add_filter( 'wp_handle_upload_prefilter', array( $this, 'sanitize_and_maybe_allow_svg_upload' ) );
		add_filter( 'xmlrpc_prepare_media_item', array( $this, 'sanitize_xmlrpc_svg_upload' ), 10, 2 );
		add_action(
			'rest_insert_attachment',
			array( $this, 'sanitize_after_upload' ),
			10,
			3
		);
		add_filter(
			'wp_generate_attachment_metadata',
			array( $this, 'generate_svg_metadata' ),
			10,
			3
		);
		add_filter( 'wp_calculate_image_srcset', array( $this, 'disable_svg_srcset' ) );
		if ( ! in_array( 'auto-sizes/auto-sizes.php', get_option( 'active_plugins', array() ) ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			// Only add this filter when https://wordpress.org/plugins/auto-sizes/ is not active to prevent PHP deprecation notice.
			add_filter(
				'wp_calculate_image_sizes',
				array( $this, 'remove_svg_responsive_image_attr' ),
				10,
				3
			);
		}
		add_action( 'wp_ajax_svg_get_attachment_url', array( $this, 'get_svg_attachment_url' ) );
		// Security: Remove unauthenticated access.
		add_filter( 'wp_prepare_attachment_for_js', array( $this, 'get_svg_url_in_media_library' ) );
	}

	/**
	 * Nxt get svg upload settings.
	 */
	private function nxt_get_svg_upload_settings() {

		if ( isset( self::$svg_upload_opt ) && ! empty( self::$svg_upload_opt ) ) {
			return self::$svg_upload_opt;
		}

		$option = Nxt_Options::security();

		if ( ! empty( $option ) && isset( $option['svg-upload'] ) && ! empty( $option['svg-upload']['switch'] ) && ! empty( (array) $option['svg-upload']['values'] ) ) {
			self::$svg_upload_opt = (array) $option['svg-upload']['values'];
		}
		return self::$svg_upload_opt;
	}

	/**
	 * Add SVG mime type for media library uploads
	 *
	 * @param mixed $mimes Mimes.
	 */
	public function add_svg_mime( $mimes ) {

		$current_user       = wp_get_current_user();
		$current_user_roles = (array) $current_user->roles; // single dimensional array of role slugs.

		if ( count( self::$svg_upload_opt ) > 0 ) {
			// Add mime type for user roles set to enable SVG upload.
			foreach ( $current_user_roles as $role ) {
				if ( in_array( $role, self::$svg_upload_opt ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
					$mimes['svg'] = 'image/svg+xml';
				}
			}
		}

		return $mimes;
	}

	/**
	 * Confirm the real file type is SVG for allowed user roles.
	 *
	 * @param mixed $filetypes_extensions Filetypes extensions.
	 * @param mixed $file                 File.
	 * @param mixed $filename             Filename.
	 * @param mixed $mimes                Mimes.
	 */
	public function confirm_file_type_is_svg( $filetypes_extensions, $file, $filename, $mimes ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Parameter required by the hook/callback signature.
		$current_user_roles = (array) wp_get_current_user()->roles;

		if ( ! empty( self::$svg_upload_opt ) && str_ends_with( $filename, '.svg' ) ) {
			foreach ( $current_user_roles as $role ) {
				if ( in_array( $role, self::$svg_upload_opt, true ) ) {
					$filetypes_extensions['type'] = 'image/svg+xml';
					$filetypes_extensions['ext']  = 'svg';
					break;
				}
			}
		}

		return $filetypes_extensions;
	}

	/**
	 * Sanitize SVG file before upload.
	 *
	 * @param mixed $file File.
	 */
	public function sanitize_and_maybe_allow_svg_upload( $file ) {
		if ( empty( $file['tmp_name'] ) ) {
			return $file;
		}

		$file_tmp_name = $file['tmp_name']; // full path.
		$file_name     = isset( $file['name'] ) ? sanitize_file_name( $file['name'] ) : '';

		// A sideload is server-made, so is_uploaded_file() is always false for it and rejected every
		// sideloaded file. Sideloads are still sanitized below.
		$is_sideload = ( 'wp_handle_sideload_prefilter' === current_filter() );
		if ( ! $is_sideload && ! is_uploaded_file( $file_tmp_name ) ) {
			$file['error'] = __( 'Invalid file upload.', 'nexter-extension' );
			return $file;
		}
		if ( $is_sideload && ! is_readable( $file_tmp_name ) ) {
			$file['error'] = __( 'Failed to read file.', 'nexter-extension' );
			return $file;
		}

		$file_type_ext = wp_check_filetype_and_ext( $file_tmp_name, $file_name );
		$file_type     = ! empty( $file_type_ext['type'] ) ? $file_type_ext['type'] : '';

		if ( 'image/svg+xml' === $file_type ) {
			// Security: Read file with size limit.
			$max_file_size = 5 * 1024 * 1024; // 5MB limit
			if ( filesize( $file_tmp_name ) > $max_file_size ) {
				$file['error'] = __( 'File size exceeds maximum allowed size.', 'nexter-extension' );
				return $file;
			}

			$original_svg = file_get_contents( $file_tmp_name ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file; WP_Filesystem not needed.

			// Security: Validate file was read successfully.
			if ( $original_svg === false ) {
				$file['error'] = __( 'Failed to read file.', 'nexter-extension' );
				return $file;
			}

			$sanitizer     = $this->get_svg_sanitizer();
			$sanitized_svg = $sanitizer->sanitize( $original_svg );

			if ( false === $sanitized_svg ) {
				$file['error'] = __( 'SVG could not be sanitized and was not uploaded for security reasons.', 'nexter-extension' );
			} else {
				file_put_contents( $file['tmp_name'], $sanitized_svg ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writes a local plugin-managed file; WP_Filesystem not needed.
			}
		}

		return $file;
	}

	/**
	 * Sanitize xmlrpc svg upload.
	 *
	 * @param mixed $media_item Media item.
	 * @param mixed $post       Post.
	 */
	public function sanitize_xmlrpc_svg_upload( $media_item, $post ) {
		if ( is_object( $post ) && property_exists( $post, 'ID' ) && get_post_mime_type( $post ) === 'image/svg+xml' ) {
			$file_path = get_attached_file( $post->ID );

			// Security: Validate file path.
			if ( ! $file_path || ! file_exists( $file_path ) ) {
				return $media_item;
			}

			// Security: Verify file is within uploads directory.
			$real_file_path   = realpath( $file_path );
			$uploads_dir      = wp_upload_dir();
			$real_uploads_dir = realpath( $uploads_dir['basedir'] );

			if ( ! $real_file_path || ! $real_uploads_dir || strpos( $real_file_path, $real_uploads_dir ) !== 0 ) {
				return $media_item;
			}

			$original_svg = file_get_contents( $file_path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file; WP_Filesystem not needed.

			// Security: Validate file was read successfully.
			if ( $original_svg === false ) {
				return $media_item;
			}

			$sanitized_svg = $this->get_svg_sanitizer()->sanitize( $original_svg );

			if ( false !== $sanitized_svg ) {
				file_put_contents( $file_path, $sanitized_svg ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writes a local plugin-managed file; WP_Filesystem not needed.
			}
		}

		return $media_item;
	}

	/**
	 * Get the SVG sanitizer instance.
	 */
	public function get_svg_sanitizer() {
		if ( ! class_exists( '\enshrined\svgSanitize\Sanitizer' ) ) {
			$base_dir = NEXTER_EXT_DIR . 'vendor/enshrined/svg-sanitize/src/';
			$files    = array(
				'data/AttributeInterface.php',
				'data/TagInterface.php',
				'data/AllowedAttributes.php',
				'data/AllowedTags.php',
				'data/XPath.php',
				'ElementReference/Resolver.php',
				'ElementReference/Subject.php',
				'ElementReference/Usage.php',
				'Exceptions/NestingException.php',
				'Helper.php',
				'Sanitizer.php',
			);
			foreach ( $files as $file ) {
				require_once $base_dir . $file;
			}
		}

		return new \enshrined\svgSanitize\Sanitizer();
	}

	/**
	 * Sanitize SVG after it has been uploaded (e.g. via REST API).
	 *
	 * @param mixed $attachment Attachment.
	 * @param mixed $request    Request.
	 * @param mixed $creating   Creating.
	 */
	public function sanitize_after_upload( $attachment, $request, $creating ) {
		if ( $creating && $attachment instanceof WP_Post ) {
			$file_path = get_attached_file( $attachment->ID );

			// Security: Validate file path.
			if ( ! $file_path || ! file_exists( $file_path ) ) {
				return;
			}

			// Security: Verify file is within uploads directory.
			$real_file_path   = realpath( $file_path );
			$uploads_dir      = wp_upload_dir();
			$real_uploads_dir = realpath( $uploads_dir['basedir'] );

			if ( ! $real_file_path || ! $real_uploads_dir || strpos( $real_file_path, $real_uploads_dir ) !== 0 ) {
				return;
			}

			$original_svg = file_get_contents( $file_path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file; WP_Filesystem not needed.

			// Security: Validate file was read successfully.
			if ( $original_svg === false ) {
				return;
			}

			$sanitized_svg = $this->get_svg_sanitizer()->sanitize( $original_svg );

			if ( false !== $sanitized_svg ) {
				file_put_contents( $file_path, $sanitized_svg ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writes a local plugin-managed file; WP_Filesystem not needed.
			}
		}
	}

	/**
	 * Generate metadata for an SVG attachment.
	 *
	 * $context is defaulted rather than required: WordPress core always passes it, but any
	 * plugin that fires this filter with two arguments would otherwise crash this callback
	 * and take the whole request with it. Defaulting costs nothing and makes that impossible.
	 *
	 * @param array  $metadata      Attachment metadata.
	 * @param int    $attachment_id Attachment ID.
	 * @param string $context       'create' on upload, 'update' when regenerating.
	 * @return array
	 */
	public function generate_svg_metadata( $metadata, $attachment_id, $context = 'create' ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- part of the filter signature.
		if ( get_post_mime_type( $attachment_id ) === 'image/svg+xml' ) {
			$svg_path = get_attached_file( $attachment_id );

			// Security: Validate file path.
			if ( ! $svg_path || ! file_exists( $svg_path ) ) {
				return $metadata;
			}

			// External entities are not expanded: no LIBXML_NOENT flag, and libxml 2.9+ loads none by default.
			$svg = @simplexml_load_file( $svg_path ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- Failure is handled through the return value.

			$width  = 0;
			$height = 0;

			if ( $svg && $svg->attributes() ) {
				$attrs = $svg->attributes();
				if ( isset( $attrs->width, $attrs->height ) ) {
					$width  = (int) $attrs->width;
					$height = (int) $attrs->height;
				} elseif ( isset( $attrs->viewBox ) ) {
					$viewBox = explode( ' ', (string) $attrs->viewBox );
					if ( count( $viewBox ) === 4 ) {
						$width  = (int) $viewBox[2];
						$height = (int) $viewBox[3];
					}
				}
			}

			$metadata['width']  = $width;
			$metadata['height'] = $height;

			$url_path         = str_replace( wp_upload_dir()['baseurl'] . '/', '', wp_get_original_image_url( $attachment_id ) );
			$metadata['file'] = $url_path;
		}

		return $metadata;
	}

	/**
	 * Disable srcset for SVG images to avoid incorrect responsive handling.
	 *
	 * @param mixed $sources Sources.
	 */
	public function disable_svg_srcset( $sources ) {
		$first = reset( $sources );
		if ( ! empty( $first['url'] ) && pathinfo( $first['url'], PATHINFO_EXTENSION ) === 'svg' ) {
			return array();
		}
		return $sources;
	}

	/**
	 * Remove responsive image `sizes` attribute for SVG images.
	 *
	 * @param string $sizes     Sizes.
	 * @param mixed  $size      Size.
	 * @param mixed  $image_src Image src.
	 */
	public function remove_svg_responsive_image_attr( string $sizes, $size, $image_src = null ) {
		if ( pathinfo( $image_src, PATHINFO_EXTENSION ) === 'svg' ) {
			return '';
		}
		return $sizes;
	}

	/**
	 * Return SVG URL for preview in media library (AJAX callback).
	 */
	public function get_svg_attachment_url() {
		// Security: Add nonce verification and capability check.
		check_ajax_referer( 'nexter_admin_nonce', 'nonce' );

		if ( ! current_user_can( 'upload_files' ) ) {
			wp_send_json_error( __( 'Insufficient permissions.', 'nexter-extension' ) );
		}

		$attachment_id = isset( $_REQUEST['attachmentID'] ) ? absint( $_REQUEST['attachmentID'] ) : 0;

		if ( $attachment_id ) {
			// Security: Verify attachment exists and user has access.
			$attachment = get_post( $attachment_id );
			if ( ! $attachment || 'attachment' !== $attachment->post_type ) {
				wp_send_json_error( __( 'Invalid attachment.', 'nexter-extension' ) );
			}

			wp_send_json_success( array( 'url' => esc_url( wp_get_attachment_url( $attachment_id ) ) ) );
		}

		wp_send_json_error( __( 'Missing attachment ID.', 'nexter-extension' ) );
	}

	/**
	 * Modify SVG response to include a preview image for the media library.
	 *
	 * @param mixed $response Response.
	 */
	public function get_svg_url_in_media_library( $response ) {
		if ( $response['mime'] === 'image/svg+xml' ) {
			$response['image'] = array(
				'src' => $response['url'],
			);
		}

		return $response;
	}
}

new Nexter_Ext_SVG_Upload();
