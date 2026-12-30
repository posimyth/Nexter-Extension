<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Local Google Font Extension.
 *
 * @since 1.1.0
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || die();

/**
 * Class Nexter_Ext_Local_Google_Font.
 */
class Nexter_Ext_Local_Google_Font {
	/**
	 * Constructor
	 */
	public function __construct() {
		// Load the configuration options.
		$get_Option = Nxt_Options::performance();

		$google_fonts = array();
		if ( ! empty( $get_Option ) && isset( $get_Option['google-fonts'] ) && isset( $get_Option['google-fonts']['switch'] ) && ! empty( $get_Option['google-fonts']['switch'] ) && isset( $get_Option['google-fonts']['values'] ) && ! empty( $get_Option['google-fonts']['values'] ) ) {
			$google_fonts = (array) $get_Option['google-fonts']['values'];
		}
		add_action( 'wp_ajax_nxt_clear_local_fonts', array( $this, 'nxt_clear_local_fonts_ajax' ) );
		// Check if the local Google Fonts option is enabled.
		if ( ( ( isset( $get_Option['nexter_google_fonts'] ) && empty( $get_Option['nexter_google_fonts']['disable_gfont'] ) ) || ( isset( $google_fonts['disable_gfont'] ) && empty( $google_fonts['disable_gfont'] ) ) ) && ! is_admin() ) {
			/* Self Host Google Font */
			if ( ! empty( $get_Option['nexter_google_fonts']['self_host_gfont'] ) || ! empty( $google_fonts['self_host_gfont'] ) ) {
				// Hook into the template redirect to start buffering for local Google Fonts.
				add_action( 'template_redirect', array( $this, 'nxt_start_buffering_for_local_fonts' ) );
			}

			/* Self Host Google Font */
			if ( ! empty( $get_Option['nexter_google_fonts']['display_swap'] ) || ! empty( $google_fonts['display_swap'] ) ) {
				// Hook into the template redirect to start buffering for display swap.
				add_action( 'template_redirect', array( $this, 'nxt_start_buffering_for_display_swap' ) );
			}
		}

		// Check if the disable Google Fonts option is enabled.
		if ( ( isset( $get_Option['nexter_google_fonts'] ) && ! empty( $get_Option['nexter_google_fonts']['disable_gfont'] ) ) || ( isset( $google_fonts['disable_gfont'] ) && ! empty( $google_fonts['disable_gfont'] ) ) ) {
			// Only load on the frontend.
			if ( ! is_admin() ) {
				// Hook into the template redirect to disable Google Fonts.
				add_action( 'template_redirect', array( $this, 'nxt_disable_google_fonts' ) );
			}
		}

		// Local Google Font Old.
		if ( is_admin() ) {
			add_action( 'enqueue_block_editor_assets', array( $this, 'head_style_local_google_font' ) );
		}
		add_action( 'wp_head', array( $this, 'head_style_local_google_font' ), 11 );

		add_filter(
			'elementor/fonts/groups',
			function ( $groups ) {
				$local_font = $this->check_nxt_ext_local_google_font( true );

				if ( ! isset( $local_font ) || empty( $local_font ) ) {
					return $groups;
				}

				$groups['nexter-local-google-fonts'] = __( 'Local Google Fonts', 'nexter-extension' );

				return $groups;
			}
		);

		add_filter(
			'elementor/fonts/additional_fonts',
			function ( $fonts ) {
				$local_font = $this->check_nxt_ext_local_google_font( false, true );

				if ( ! isset( $local_font ) || empty( $local_font ) ) {
					return $fonts;
				}
				if ( ! empty( $local_font ) ) {
					foreach ( $local_font as $family ) {
						$fonts[ $family ] = 'nexter-local-google-fonts';
					}
				}

				return $fonts;
			}
		);

		add_filter(
			'fl_builder_google_fonts_pre_enqueue',
			function ( $fonts ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
				return array();
			}
		);

		// takes care of theme enqueues.
		add_action(
			'wp_enqueue_scripts',
			function () {
				global $wp_styles;
				if ( isset( $wp_styles->queue ) ) {
					foreach ( $wp_styles->queue as $key => $handle ) {
						if ( false !== strpos( $handle, 'fl-builder-google-fonts-' ) ) {
							unset( $wp_styles->queue[ $key ] );
						}
					}
				}
			},
			101
		);

		add_filter(
			'fl_builder_font_families_google',
			function ( $gfont ) {
				$local_font = $this->check_nxt_ext_local_google_font( true );

				if ( ! isset( $local_font ) || empty( $local_font ) ) {
					return $gfont;
				}

				return $gfont;
			}
		);
		add_filter( 'fl_theme_system_fonts', array( $this, 'nexter_local_google_font_beaver_builder' ) );
		add_filter( 'fl_builder_font_families_system', array( $this, 'nexter_local_google_font_beaver_builder' ) );

		add_filter(
			'tpgb_google_font_load',
			function ( $gfont ) {
				$local_font = $this->check_nxt_ext_local_google_font( true );

				if ( ! isset( $local_font ) || empty( $local_font ) ) {
					return $gfont;
				}

				return false;
			}
		);
		add_filter(
			'tpgb-custom-fonts-list',
			function ( $font ) {
				$local_font = $this->check_nxt_ext_local_google_font( true );

				if ( ! isset( $local_font ) || empty( $local_font ) ) {
					return $font;
				}
				$local_font = $this->check_nxt_ext_local_google_font( false, true );
				if ( ! empty( $local_font ) ) {
					foreach ( $local_font as $family ) {
						$font[] = (object) array(
							'label' => $family,
							'value' => $family,
						);
					}
				}
				return $font;
			}
		);
	}

	/**
	 * Start output buffering for local Google Fonts
	 */
	public function nxt_start_buffering_for_local_fonts() {
		// Exclude certain requests like feed, preview, and admin pages.
		if ( is_feed() || is_preview() || is_customize_preview() || is_embed() ) {
			return;
		}

		// Start buffering and process the output for local fonts.
		ob_start( array( $this, 'nxt_process_local_google_fonts' ) );

		// Close this buffer explicitly at shutdown so the start is always paired with an end (the callback then runs on flush).
		$nxt_ob_level = ob_get_level();
		add_action(
			'shutdown',
			function () use ( $nxt_ob_level ) {
				while ( ob_get_level() > $nxt_ob_level - 1 && ob_get_level() >= $nxt_ob_level ) {
					@ob_end_flush(); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- a buffer may already be closed by another plugin.
				}
			},
			0
		);
	}

	/**
	 * Process the buffered output for local Google Fonts
	 *
	 * @param string $html The HTML output of the page.
	 * @return string Processed HTML
	 */
	public function nxt_process_local_google_fonts( $html ) {
		// Call the function to process local Google Fonts.
		return $this->nxt_local_google_fonts( $html );
	}

	/**
	 * Handle local Google Fonts processing
	 *
	 * @param string $html HTML content to search for Google Fonts.
	 * @return string Processed HTML with local Google Fonts
	 */
	private function nxt_local_google_fonts( $html ) {
		global $wp_filesystem;

		// Initialize WP_Filesystem.
		if ( ! function_exists( 'WP_Filesystem' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}
		WP_Filesystem();

		// Create the local fonts directory first: realpath() returns false for a path that does not exist yet.
		$directory = Nxt_Ext_Storage::dir( 'localfonts' ) . '/';
		if ( ! $wp_filesystem->is_dir( $directory ) ) {
			wp_mkdir_p( $directory );
		}

		// Security: Ensure the directory is within the plugin's uploads folder.
		if ( ! Nxt_Ext_Storage::is_inside( $directory, Nxt_Ext_Storage::dir() ) ) {
			return $html;
		}

		// Match Google Fonts links in the HTML. The host must be fonts.googleapis.com itself, not a URL that merely contains it.
		preg_match_all( '#<link[^>]+?href=(["\'])((?:https?:)?//fonts\.googleapis\.com/css[^"\']*)\1[^>]*>#i', $html, $google_fonts, PREG_SET_ORDER );

		// Process each Google Font link.
		if ( ! empty( $google_fonts ) ) {
			foreach ( $google_fonts as $google_font ) {
				// Decode &#038; first, or the request drops every family after the first. The decoded key also skips old one-family files.
				$font_href = html_entity_decode( $google_font[2] );
				$file_name = substr( md5( $font_href ), 0, 12 ) . '.google-fonts.min.css';
				$file_path = $directory . $file_name;
				$file_url  = Nxt_Ext_Storage::url( 'localfonts/' . $file_name );

				// Fonts saved by an earlier version keep being served from the old folder until the cache is cleared.
				if ( ! $wp_filesystem->exists( $file_path ) ) {
					$legacy_path = Nxt_Ext_Storage::legacy_dir( 'nxt_assets/localfonts/' . $file_name );
					if ( $wp_filesystem->exists( $legacy_path ) ) {
						$file_path = $legacy_path;
						$file_url  = content_url( 'nxt_assets/localfonts/' . $file_name );
					}
				}

				// Download Google Fonts CSS file if not already cached. After a failure wait before retrying,
				// so an unreachable Google does not add a blocking request to every page view.
				$fail_key = 'nxt_gfont_fail_' . substr( md5( $font_href ), 0, 12 );
				if ( ! $wp_filesystem->exists( $file_path ) && ! get_transient( $fail_key ) ) {
					$this->nxt_download_google_font( $font_href, $file_path );
					if ( ! $wp_filesystem->exists( $file_path ) ) {
						set_transient( $fail_key, 1, 15 * MINUTE_IN_SECONDS );
					}
				}

				// Nothing was saved: keep the original link rather than point the page at a missing file.
				if ( ! $wp_filesystem->exists( $file_path ) ) {
					continue;
				}

				// Replace the Google Fonts link in the HTML with the local file path.
				$new_google_font = str_replace( $google_font[2], $file_url, $google_font[0] );
				$html            = str_replace( $google_font[0], $new_google_font, $html );
			}
		}

		return $html;
	}

	/**
	 * Download and save the Google Fonts CSS file and the associated font files (.woff, .ttf)
	 *
	 * @param string $url       Google Fonts URL.
	 * @param string $file_path Path to save the downloaded CSS file.
	 * @return void
	 */
	private function nxt_download_google_font( $url, $file_path ) {
		global $wp_filesystem;

		// Ensure URL uses HTTPS.
		if ( substr( $url, 0, 2 ) === '//' ) {
			$url = 'https:' . $url;
		}

		// Fetch the Google Fonts CSS file.
		$response = wp_safe_remote_get( $url );

		// Check if the response is valid.
		if ( is_wp_error( $response ) || wp_remote_retrieve_response_code( $response ) !== 200 ) {
			return;
		}

		// Get the CSS content.
		$css_content = wp_remote_retrieve_body( $response );

		// Save nothing that is not a font stylesheet, such as an error page.
		if ( false === strpos( $css_content, '@font-face' ) || false !== strpos( $css_content, '<' ) ) {
			return;
		}

		// Match @font-face src URLs for font files (.woff2, .woff, .ttf, etc.).
		preg_match_all( '/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(woff2|woff|ttf))\)/', $css_content, $matches );

		// Process and download each font file.
		if ( ! empty( $matches[1] ) ) {
			foreach ( $matches[1] as $font_url ) {
				// Extract the font file name from the URL.
				$font_file_name = basename( $font_url );

				// Security: Sanitize font file name to prevent directory traversal.
				$font_file_name = sanitize_file_name( basename( $font_file_name ) );

				// Security: Validate file extension.
				$allowed_extensions = array( 'woff2', 'woff', 'ttf', 'otf' );
				$file_extension     = strtolower( pathinfo( $font_file_name, PATHINFO_EXTENSION ) );

				if ( ! in_array( $file_extension, $allowed_extensions, true ) ) {
					continue; // Skip invalid file types.
				}

				// Define the local file path to save the font file.
				$fonts_dir      = Nxt_Ext_Storage::dir( 'localfonts' );
				$font_file_path = $fonts_dir . '/' . $font_file_name;

				// Security: Verify path is within allowed directory.
				$real_font_path = realpath( dirname( $font_file_path ) );
				$real_fonts_dir = realpath( $fonts_dir );

				if ( $real_font_path !== $real_fonts_dir ) {
					continue; // Skip if path is outside allowed directory.
				}

				// Download the font file. Without it nothing is saved, so the page keeps the original link and the download is tried again later.
				if ( ! $this->nxt_download_font_file( $font_url, $font_file_path ) ) {
					return;
				}

				// Replace the font URL in the CSS with the local path.
				$local_url   = Nxt_Ext_Storage::url( 'localfonts/' . $font_file_name );
				$css_content = str_replace( $font_url, $local_url, $css_content );
			}
		}

		// Save the updated CSS content with local URLs.
		$wp_filesystem->put_contents( $file_path, $css_content, FS_CHMOD_FILE );
	}

	/**
	 * Download a specific font file (woff2, woff, ttf) and store it locally
	 *
	 * @param string $font_url       URL of the font file to download.
	 * @param string $font_file_path Local file path to save the font file.
	 * @return bool Whether a font file was saved.
	 */
	private function nxt_download_font_file( $font_url, $font_file_path ) {
		global $wp_filesystem;

		// Fetch the font file.
		$response = wp_safe_remote_get( $font_url );

		// Check if the response is valid.
		if ( is_wp_error( $response ) || wp_remote_retrieve_response_code( $response ) !== 200 ) {
			return false;
		}

		// The first four bytes tell the font format: WOFF2, WOFF, TrueType or OpenType.
		$font_data = wp_remote_retrieve_body( $response );
		if ( ! in_array( substr( $font_data, 0, 4 ), array( 'wOF2', 'wOFF', "\x00\x01\x00\x00", 'true', 'OTTO' ), true ) ) {
			return false;
		}

		// Save the font file content.
		return (bool) $wp_filesystem->put_contents( $font_file_path, $font_data, FS_CHMOD_FILE );
	}

	/**
	 * Disable Google Fonts by removing their links from the HTML output
	 */
	public function nxt_disable_google_fonts() {
		ob_start( array( $this, 'nxt_remove_google_fonts' ) );

		// Close this buffer explicitly at shutdown so the start is always paired with an end (the callback then runs on flush).
		$nxt_ob_level = ob_get_level();
		add_action(
			'shutdown',
			function () use ( $nxt_ob_level ) {
				while ( ob_get_level() > $nxt_ob_level - 1 && ob_get_level() >= $nxt_ob_level ) {
					@ob_end_flush(); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- a buffer may already be closed by another plugin.
				}
			},
			0
		);
	}

	/**
	 * Remove Google Fonts from the HTML output
	 *
	 * @param string $html The HTML content of the page.
	 * @return string The HTML content without Google Fonts
	 */
	public function nxt_remove_google_fonts( $html ) {
		// Use a regular expression to remove Google Fonts links.
		$html = preg_replace( '/<link[^<>]*\/\/fonts\.(googleapis|google|gstatic)\.com[^<>]*>/i', '', $html );
		return $html;
	}

	/**
	 * Unlink local files.
	 */
	public static function nxt_clear_local_fonts() {
		// The current folder, and the one versions up to 4.9.6 used.
		$folders = array(
			Nxt_Ext_Storage::dir( 'localfonts' ),
			Nxt_Ext_Storage::legacy_dir( 'nxt_assets/localfonts' ),
		);
		$found   = false;

		foreach ( $folders as $fonts_dir ) {
			$files = is_dir( $fonts_dir ) ? glob( $fonts_dir . '/*' ) : false;
			if ( ! is_array( $files ) ) {
				continue;
			}
			$found = true;

			foreach ( $files as $file ) {
				// Security: Only delete files that really are in the fonts folder.
				if ( is_file( $file ) && Nxt_Ext_Storage::is_inside( $file, $fonts_dir ) ) {
					wp_delete_file( $file );
				}
			}
		}

		if ( ! $found ) {
			return false;
		}

		return true;
	}

	/**
	 * Clear local fonts ajax action.
	 */
	public static function nxt_clear_local_fonts_ajax() {
		check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );
		if ( ! is_user_logged_in() || ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error(
				array(
					'content' => __( 'Insufficient permissions.', 'nexter-extension' ),
				)
			);
		}
		self::nxt_clear_local_fonts();

		wp_send_json_success(
			array(
				'message' => __( 'Local fonts cleared.', 'nexter-extension' ),
			)
		);
	}

	/**
	 * Start output buffering for Google Fonts display swap
	 */
	public function nxt_start_buffering_for_display_swap() {
		// Start buffering and process the output for Google Fonts display swap.
		ob_start( array( $this, 'nxt_process_display_swap' ) );

		// Close this buffer explicitly at shutdown so the start is always paired with an end (the callback then runs on flush).
		$nxt_ob_level = ob_get_level();
		add_action(
			'shutdown',
			function () use ( $nxt_ob_level ) {
				while ( ob_get_level() > $nxt_ob_level - 1 && ob_get_level() >= $nxt_ob_level ) {
					@ob_end_flush(); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- a buffer may already be closed by another plugin.
				}
			},
			0
		);
	}

	/**
	 * Process the buffered output for Google Fonts display swap
	 *
	 * @param string $html The HTML output of the page.
	 * @return string Processed HTML with display=swap for Google Fonts
	 */
	public function nxt_process_display_swap( $html ) {
		return $this->nxt_display_swap( $html );
	}

	/**
	 * Add display=swap to Google Fonts links
	 *
	 * @param string $html The HTML content of the page.
	 * @return string The HTML content with display=swap for Google Fonts
	 */
	public static function nxt_display_swap( $html ) {
		// Match Google Fonts links in the HTML. The href must start with fonts.googleapis.com/css (same
		// anchoring as the self-host rewriter), so a URL that merely contains that string — e.g. a
		// canonical built from an attacker's query key — is never matched.
		preg_match_all( '#<link[^>]+?href=(["\'])((?:https?:)?//fonts\.googleapis\.com/css[^"\']*)\1[^>]*>#i', $html, $google_fonts, PREG_SET_ORDER );

		// Process each Google Font link.
		if ( ! empty( $google_fonts ) ) {
			foreach ( $google_fonts as $google_font ) {
				// Remove any existing display parameter (decode &#038; so the match works), add display=swap,
				// then re-escape before the value goes back into the markup: a decoded value is never written out.
				$new_href = preg_replace( '/&display=(auto|block|fallback|optional|swap)/', '', html_entity_decode( $google_font[2] ) );
				$new_href = esc_url( $new_href . '&display=swap' );
				if ( '' === $new_href ) {
					continue;
				}
				// Create new font tag with the updated URL.
				$new_google_font = str_replace( $google_font[2], $new_href, $google_font[0] );
				// Replace the original font tag in the HTML.
				$html = str_replace( $google_font[0], $new_google_font, $html );
			}
		}
		return $html;
	}

	/**
	 * Check Local Google Font
	 *
	 * @since 1.1.0
	 *
	 * @param bool $style  Style.
	 * @param bool $values Values.
	 */
	public function check_nxt_ext_local_google_font( $style = false, $values = false ) {
		$check   = false;
		$nxt_ext = Nxt_Options::extra_ext();
		if ( ! empty( $nxt_ext ) && isset( $nxt_ext['local-google-font'] ) && ! empty( $nxt_ext['local-google-font']['switch'] ) && ! empty( $nxt_ext['local-google-font']['values'] ) ) {
			$check = true;
			if ( $style == true ) {
				return $nxt_ext['local-google-font']['style'];
			}
			if ( $values == true ) {
				return $nxt_ext['local-google-font']['values'];
			}
		}

		return $check;
	}

	/**
	 * Local Google Font load Style wp_Head.
	 */
	public function head_style_local_google_font() {
		$font_style = $this->check_nxt_ext_local_google_font( true );
		if ( $this->check_nxt_ext_local_google_font() && ! empty( $font_style ) ) {
			if ( is_admin() ) {
				wp_add_inline_style( 'wp-edit-blocks', wp_strip_all_tags( $font_style ) );
			} else {
				echo '<style type="text/css">' . wp_strip_all_tags( $font_style ) . '</style>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			}
		}
	}

	/**
	 * Nexter Local Google Font Compatibility of Beaver Builder.
	 *
	 * @param mixed $system_fonts System fonts.
	 */
	public function nexter_local_google_font_beaver_builder( $system_fonts ) {
		$local_font = $this->check_nxt_ext_local_google_font( false, true );

		if ( ! isset( $local_font ) || empty( $local_font ) ) {
			return $fonts;
		}
		$google_fonts_list = Nexter_Font_Families_Listing::get_google_fonts_load();
		if ( ! empty( $local_font ) ) {
			foreach ( $local_font as $family ) {
				$font_weights = array();
				if ( isset( $google_fonts_list[ $family ] ) && isset( $google_fonts_list[ $family ][0] ) ) {
					$weights = $google_fonts_list[ $family ][0];

					$font_weights = array_map(
						function ( $variation ) {
							$init_variation = $variation;

							$variation = str_replace( 'normal', '', $variation );
							$variation = str_replace( 'italic', '', $variation );

							if ( $init_variation[3] === 'i' ) {
								$variation .= 'i';
							} elseif ( $init_variation[0] === 'i' ) {
								$variation .= '400i';
							}

							return $variation;
						},
						$weights
					);

					$system_fonts[ $family ] = array(
						'fallback' => 'Verdana, Arial, sans-serif',
						'weights'  => $font_weights,
					);
				}
			}
		}

		return $system_fonts;
	}
}

// Instantiate the class to run the functionality.
new Nexter_Ext_Local_Google_Font();
