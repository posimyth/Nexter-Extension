<?php
/**
 * Debug mode config.
 *
 * @package Nexter Extensions
 */

// Edits the WP_DEBUG constants in wp-config.php for the WP Debug Mode module.
defined( 'ABSPATH' ) || exit;

if ( ! function_exists( 'nxt_debug_mode_config_path' ) ) {
	/**
	 * Locate wp-config.php the way WordPress does: in ABSPATH, or one level up when that folder is not a WordPress root.
	 *
	 * @return string Path, or '' when there is none.
	 */
	function nxt_debug_mode_config_path() { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		if ( file_exists( ABSPATH . 'wp-config.php' ) ) {
			return ABSPATH . 'wp-config.php';
		}
		$parent = dirname( untrailingslashit( ABSPATH ) );
		if ( file_exists( $parent . '/wp-config.php' ) && ! file_exists( $parent . '/wp-settings.php' ) ) {
			return $parent . '/wp-config.php';
		}
		return '';
	}
}

if ( ! function_exists( 'nxt_debug_mode_strip_edit' ) ) {
	/**
	 * Take the plugin's own marked edit out of the text of a wp-config.php. Everything else stays as it is.
	 *
	 * @param string $content Text of the file.
	 * @return string
	 */
	function nxt_debug_mode_strip_edit( $content ) {
		$content = preg_replace( '/^[^\n]*\/\/ nexter-debug-mode\r?\n/m', '', $content );
		return preg_replace_callback(
			'/define\( \'WP_DEBUG\', true \); \/\* nexter-debug-was: (.*?) \*\//s',
			function ( $m ) {
				return $m[1];
			},
			$content
		);
	}
}

if ( ! function_exists( 'nxt_debug_mode_remove_edit' ) ) {
	/**
	 * Remove the plugin's edit from wp-config.php when the plugin is deleted.
	 *
	 * Writes nothing when there is no edit, when the file is read-only or when the result would not parse.
	 *
	 * @return bool True when an edit was removed.
	 */
	function nxt_debug_mode_remove_edit() {
		$config  = nxt_debug_mode_config_path();
		$content = '' !== $config && is_readable( $config ) ? file_get_contents( $config ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
		if ( ! is_string( $content ) ) {
			return false;
		}
		$clean = nxt_debug_mode_strip_edit( $content );
		if ( ! is_string( $clean ) || $clean === $content ) {
			return false;
		}
		try {
			token_get_all( $clean, TOKEN_PARSE );
		} catch ( \Throwable $e ) {
			return false;
		}

		// WordPress has already connected to the file system to delete the plugin. Use that connection: a new one could break the deletion.
		global $wp_filesystem;
		if ( ! is_object( $wp_filesystem ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
			if ( ! WP_Filesystem() ) {
				return false;
			}
		}
		$file = $config;
		if ( 'direct' !== $wp_filesystem->method ) {
			// Over FTP or SSH the same folder can have another path.
			$folder = $wp_filesystem->find_folder( dirname( $config ) );
			if ( ! $folder ) {
				return false;
			}
			$file = trailingslashit( $folder ) . 'wp-config.php';
		}
		if ( $wp_filesystem->get_contents( $file ) !== $content || ! $wp_filesystem->is_writable( $file ) ) {
			return false;
		}
		$mode = fileperms( $config );
		return (bool) $wp_filesystem->put_contents( $file, $clean, $mode ? $mode & 0777 : FS_CHMOD_FILE );
	}
}

if ( ! function_exists( 'nxt_debug_mode_update_config' ) ) {
	/**
	 * Switch debugging on or off in wp-config.php.
	 *
	 * Every edit is marked, so switching off puts back exactly what the site had before.
	 *
	 * @param bool $enable True to switch debugging on.
	 * @throws \Exception When the file cannot be found, read, written or would become invalid PHP.
	 */
	function nxt_debug_mode_update_config( $enable ) { // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedFunctionFound -- Existing public name; renaming would break integrations.
		require_once ABSPATH . 'wp-admin/includes/file.php';
		global $wp_filesystem;

		if ( ! WP_Filesystem() ) {
			throw new \Exception( 'Could not initialize WP_Filesystem.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}
		$config = nxt_debug_mode_config_path();
		if ( '' === $config || ! $wp_filesystem->exists( $config ) ) {
			throw new \Exception( 'Config file not found.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}
		if ( ! $wp_filesystem->is_writable( $config ) ) {
			throw new \Exception( 'wp-config.php is not writable. Please check file permissions.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}
		$content = $wp_filesystem->get_contents( $config );
		if ( false === $content ) {
			throw new \Exception( 'Failed to read wp-config.php.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}

		// Undo an earlier edit first, so on and off always start from the site's own file.
		$content = nxt_debug_mode_strip_edit( $content );

		if ( $enable ) {
			$add    = '';
			$regexp = '/define\(\s*[\'"]WP_DEBUG[\'"]\s*,\s*(true|false|0|1|!0|!1)\s*\);/';
			if ( preg_match( $regexp, $content, $found ) ) {
				$content = preg_replace_callback(
					$regexp,
					function ( $m ) {
						return "define( 'WP_DEBUG', true ); /* nexter-debug-was: " . $m[0] . ' */';
					},
					$content,
					1
				);
			} else {
				$add .= "define( 'WP_DEBUG', true ); // nexter-debug-mode\n";
			}
			// Log errors and keep them off visitors' screens, unless the site already decided.
			if ( false === strpos( $content, 'WP_DEBUG_LOG' ) ) {
				$add .= "define( 'WP_DEBUG_LOG', true ); // nexter-debug-mode\n";
			}
			if ( false === strpos( $content, 'WP_DEBUG_DISPLAY' ) ) {
				$add .= "define( 'WP_DEBUG_DISPLAY', false ); // nexter-debug-mode\n";
			}
			if ( '' !== $add ) {
				$pos = strpos( $content, "\n" );
				if ( false === $pos ) {
					throw new \Exception( 'Something went wrong while processing the file.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
				}
				$content = substr_replace( $content, $add, $pos + 1, 0 );
			}
		}

		// Never write a wp-config.php that no longer parses: that would take the whole site down.
		try {
			token_get_all( $content, TOKEN_PARSE );
		} catch ( \Throwable $e ) {
			throw new \Exception( 'Refusing to write an invalid wp-config.php.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}

		if ( ! $wp_filesystem->put_contents( $config, $content, FS_CHMOD_FILE ) ) {
			throw new \Exception( 'Failed to write wp-config.php.' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- internal exception message, caught by the caller and never printed raw.
		}
	}
}
