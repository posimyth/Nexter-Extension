<?php
/**
 * Model file paths, key validation and identity.
 *
 * @package Nexter_Extension
 * @subpackage Content_Types
 * @since 4.8.1
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- Existing public name; renaming would break integrations.
/**
 * Class Nxt_Content_Types_Model_Paths
 */
class Nxt_Content_Types_Model_Paths {
	// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound

	/** Directory inside the plugin's uploads folder. Never inside the plugin — plugin writes are wiped on update. */
	const DIR_NAME = 'model';

	/** Directory under wp-content/ that versions up to 4.9.6 used. Its files are copied over once and left in place. */
	const LEGACY_DIR_NAME = 'nexter-model';

	/** Set for a while after a failed copy, so it is not attempted again on every request. */
	const COPY_FAILED_TRANSIENT = 'nxt_model_copy_failed';

	/** One-off event that removes the staging directory of a copy that was cut off. */
	const CLEANUP_HOOK = 'nxt_model_copy_cleanup';

	/** Bumped when the on-disk shape changes in a way older readers cannot parse. */
	const SCHEMA_VERSION = 1;

	/**
	 * Internal kind => directory name.
	 *
	 * @return array<string, string>
	 */
	public static function kind_dirs() {
		return array(
			'cpt'          => 'post-types',
			'tax'          => 'taxonomies',
			'group_fields' => 'field-groups',
		);
	}

	/**
	 * Internal kind => the field inside a definition that carries its key.
	 *
	 * @return array<string, string>
	 */
	public static function key_fields() {
		return array(
			'cpt'          => 'post_type_key',
			'tax'          => 'taxonomy_key',
			'group_fields' => 'key',
		);
	}

	/**
	 * The field holding a definition's key, for one kind.
	 *
	 * @param string $kind cpt | tax | group_fields.
	 * @return string '' for an unknown kind.
	 */
	public static function key_field( $kind ) {
		$fields = self::key_fields();
		return isset( $fields[ $kind ] ) ? $fields[ $kind ] : '';
	}

	/**
	 * Internal kind => the value stored in a definition's own `kind` field.
	 *
	 * @return array<string, string>
	 */
	public static function kind_values() {
		return array(
			'cpt'          => 'cpt',
			'tax'          => 'taxonomy',
			'group_fields' => 'group_fields',
		);
	}

	/**
	 * The `kind` value a definition of this kind should carry.
	 *
	 * @param string $kind cpt | tax | group_fields.
	 * @return string '' for an unknown kind.
	 */
	public static function kind_value( $kind ) {
		$values = self::kind_values();
		return isset( $values[ $kind ] ) ? $values[ $kind ] : '';
	}

	/**
	 * Longest key each kind allows.
	 *
	 * @return array<string, int>
	 */
	public static function key_max_lengths() {
		return array(
			'cpt'          => 20,
			'tax'          => 32,
			// Group keys are ours; they are only ever a meta-key segment. Capped so a key plus the
			// field name plus the `_nxt_gf_` prefix cannot approach MySQL's 255-char meta_key column.
			'group_fields' => 64,
		);
	}

	/**
	 * Names Windows refuses to use for a file, whatever the extension.
	 *
	 * @return string[]
	 */
	public static function reserved_filenames() {
		$out = array( 'con', 'prn', 'aux', 'nul' );
		for ( $i = 1; $i <= 9; $i++ ) {
			$out[] = 'com' . $i;
			$out[] = 'lpt' . $i;
		}
		// Ours: the generated index must never be shadowed by a definition called "index".
		$out[] = 'index';
		return $out;
	}

	/**
	 * Absolute path to the model root, with no trailing slash.
	 *
	 * @return string
	 */
	public static function model_dir() {
		$dir = self::default_model_dir();

		/**
		 * Filter the model root directory.
		 *
		 * @param string $dir Absolute path, no trailing slash.
		 */
		$dir = (string) apply_filters( 'nexter_content_types_model_dir', $dir );

		return untrailingslashit( wp_normalize_path( $dir ) );
	}

	/**
	 * The model root when nothing filters it.
	 *
	 * A site that updates from a version that kept its definitions directly under wp-content gets them copied
	 * here on the first call. If that is not possible the old directory stays in use, so no definition is lost.
	 *
	 * @return string
	 */
	private static function default_model_dir() {
		static $resolved = null;
		if ( null !== $resolved ) {
			return $resolved;
		}

		$dir    = Nxt_Ext_Storage::network_dir( self::DIR_NAME );
		$legacy = Nxt_Ext_Storage::legacy_dir( self::LEGACY_DIR_NAME );

		if ( is_dir( $dir ) || ! is_dir( $legacy ) ) {
			$resolved = $dir;
		} elseif ( get_site_transient( self::COPY_FAILED_TRANSIENT ) ) {
			$resolved = $legacy;
		} elseif ( self::copy_legacy_model( $legacy, $dir ) ) {
			$resolved = $dir;
		} else {
			set_site_transient( self::COPY_FAILED_TRANSIENT, 1, HOUR_IN_SECONDS );
			$resolved = $legacy;
		}

		return $resolved;
	}

	/**
	 * Copy the old model directory to its new place, all or nothing.
	 *
	 * The files go to a staging directory first and are compared with the originals. Only a complete copy is
	 * moved into place, so the new directory never exists half-filled. The originals are not touched.
	 *
	 * @param string $legacy Old model directory.
	 * @param string $dir    New model directory. Must not exist yet.
	 * @return bool
	 */
	private static function copy_legacy_model( $legacy, $dir ) {

		// A request that is cut off half way cannot remove its own staging directory. Look again when none can still run.
		if ( self::remove_old_staging() && ! wp_next_scheduled( self::CLEANUP_HOOK ) ) {
			wp_schedule_single_event( time() + 2 * HOUR_IN_SECONDS, self::CLEANUP_HOOK );
		}

		$staging = $dir . '-' . wp_generate_password( 12, false );
		if ( ! wp_mkdir_p( $staging ) ) {
			return false;
		}

		$copied = true;
		try {
			$items = new RecursiveIteratorIterator(
				new RecursiveDirectoryIterator( $legacy, FilesystemIterator::SKIP_DOTS ),
				RecursiveIteratorIterator::SELF_FIRST
			);
			foreach ( $items as $item ) {
				$target = $staging . '/' . $items->getSubPathname();
				if ( $item->isLink() || '.tmp' === substr( $item->getFilename(), -4 ) ) {
					continue;
				}
				if ( $item->isDir() ) {
					$copied = wp_mkdir_p( $target );
				} else {
					$source = $item->getPathname();
					$copied = @copy( $source, $target ) && md5_file( $source ) === md5_file( $target ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- the result is checked, and the old directory stays in use on failure.
				}
				if ( ! $copied ) {
					break;
				}
			}
		} catch ( Exception $e ) {
			$copied = false;
		}

		if ( $copied && ! is_dir( $dir ) && @rename( $staging, $dir ) ) { // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.rename_rename -- both paths are in the plugin's uploads folder; a rename is what makes the switch atomic.
			return true;
		}

		self::remove_staging( $staging );

		// Another request may have finished the same copy in the meantime.
		clearstatcache();
		return is_dir( $dir );
	}

	/**
	 * Remove staging directories of copies that were cut off.
	 *
	 * @return bool Whether a staging directory is too recent to be removed yet, because its copy may still run.
	 */
	public static function remove_old_staging() {
		$dir    = Nxt_Ext_Storage::network_dir( self::DIR_NAME );
		$recent = false;
		foreach ( (array) glob( $dir . '-*', GLOB_ONLYDIR ) as $staging ) {
			if ( ! preg_match( '/^' . self::DIR_NAME . '-[A-Za-z0-9]{12}$/', basename( $staging ) ) ) {
				continue;
			}
			if ( filemtime( $staging ) < time() - HOUR_IN_SECONDS ) {
				self::remove_staging( $staging );
			} else {
				$recent = true;
			}
		}
		return $recent;
	}

	/**
	 * Remove a staging directory left by a copy that did not complete.
	 *
	 * @param string $staging Directory created by copy_legacy_model().
	 */
	private static function remove_staging( $staging ) {
		require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-base.php';
		require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-direct.php';

		$filesystem = new WP_Filesystem_Direct( null );
		$filesystem->delete( $staging, true );
	}

	/**
	 * Directory for one site's model.
	 *
	 * @param int $blog_id Blog ID, or 0 for the current one.
	 * @return string
	 */
	public static function site_dir( $blog_id = 0 ) {
		$blog_id = $blog_id ? absint( $blog_id ) : get_current_blog_id();
		if ( ! $blog_id ) {
			$blog_id = 1;
		}
		return self::model_dir() . '/sites/' . $blog_id;
	}

	/**
	 * Directory holding one kind of definition for one site.
	 *
	 * @param string $kind    cpt | tax | group_fields.
	 * @param int    $blog_id Blog ID, or 0 for the current one.
	 * @return string|WP_Error
	 */
	public static function kind_dir( $kind, $blog_id = 0 ) {
		$dirs = self::kind_dirs();
		if ( ! isset( $dirs[ $kind ] ) ) {
			return new WP_Error(
				'nxt_model_bad_kind',
				/* translators: %s: the unrecognised kind */
				sprintf( __( 'Unknown definition kind "%s".', 'nexter-extension' ), (string) $kind )
			);
		}
		return self::site_dir( $blog_id ) . '/' . $dirs[ $kind ];
	}

	/**
	 * Whether a key may be used as a definition key, and therefore as a filename.
	 *
	 * @param string $kind cpt | tax | group_fields.
	 * @param string $key  Candidate key.
	 * @return true|WP_Error
	 */
	public static function validate_key( $kind, $key ) {
		$dirs = self::kind_dirs();
		if ( ! isset( $dirs[ $kind ] ) ) {
			return new WP_Error( 'nxt_model_bad_kind', __( 'Unknown definition kind.', 'nexter-extension' ) );
		}

		if ( ! is_string( $key ) ) {
			return new WP_Error( 'nxt_model_key_type', __( 'Definition key must be a string.', 'nexter-extension' ) );
		}
		if ( '' === $key ) {
			return new WP_Error( 'nxt_model_key_empty', __( 'Definition key cannot be empty.', 'nexter-extension' ) );
		}

		// One expression covers `..`, `/`, `\`, a leading dot, whitespace, NUL bytes, unicode
		// look-alikes and anything else: only these characters are ever allowed.
		if ( ! preg_match( '/^[a-z0-9][a-z0-9_-]*$/', $key ) ) {
			return new WP_Error(
				'nxt_model_key_charset',
				__( 'Definition key may contain only lowercase letters, numbers, hyphens and underscores, and must start with a letter or number.', 'nexter-extension' )
			);
		}

		$max = self::key_max_lengths();
		if ( strlen( $key ) > $max[ $kind ] ) {
			return new WP_Error(
				'nxt_model_key_length',
				sprintf(
					/* translators: 1: maximum length */
					__( 'Definition key must be %1$d characters or fewer.', 'nexter-extension' ),
					$max[ $kind ]
				)
			);
		}

		if ( in_array( $key, self::reserved_filenames(), true ) ) {
			return new WP_Error(
				'nxt_model_key_reserved_filename',
				sprintf(
					/* translators: %s: the rejected key */
					__( '"%s" cannot be used as a key because it is not a usable filename on every platform.', 'nexter-extension' ),
					$key
				)
			);
		}

		// The module's existing reserved-key list — core object types, FSE block types and the WordPress query
		// vars that corrupt URL parsing.
		if ( in_array( $kind, array( 'cpt', 'tax' ), true )
			&& class_exists( 'Nxt_Content_Types_Admin_Logic' )
			&& in_array( $key, Nxt_Content_Types_Admin_Logic::reserved_keys(), true )
		) {
			return new WP_Error(
				'nxt_model_key_reserved',
				sprintf(
					/* translators: %s: the rejected key */
					__( '"%s" is reserved by WordPress and cannot be used as a key.', 'nexter-extension' ),
					$key
				)
			);
		}

		return true;
	}

	/**
	 * Absolute path of the file that holds one definition.
	 *
	 * @param string $kind    cpt | tax | group_fields.
	 * @param string $key     Definition key.
	 * @param int    $blog_id Blog ID, or 0 for the current one.
	 * @return string|WP_Error
	 */
	public static function file_for_key( $kind, $key, $blog_id = 0 ) {
		$valid = self::validate_key( $kind, $key );
		if ( is_wp_error( $valid ) ) {
			return $valid;
		}
		$dir = self::kind_dir( $kind, $blog_id );
		if ( is_wp_error( $dir ) ) {
			return $dir;
		}

		$path = $dir . '/' . $key . '.json';
		if ( ! self::is_inside_model_dir( $path ) ) {
			return new WP_Error( 'nxt_model_path_escape', __( 'Resolved path is outside the model directory.', 'nexter-extension' ) );
		}
		return $path;
	}

	/**
	 * Whether a path resolves inside the model directory.
	 *
	 * @param string $path Absolute path.
	 * @return bool
	 */
	public static function is_inside_model_dir( $path ) {
		$path = wp_normalize_path( (string) $path );
		$root = wp_normalize_path( self::model_dir() );

		// A traversal segment anywhere is refused before any filesystem call.
		foreach ( explode( '/', $path ) as $segment ) {
			if ( '..' === $segment ) {
				return false;
			}
		}

		$real_root = realpath( $root );
		if ( false === $real_root ) {
			// The root does not exist yet — compare textually; there is nothing to symlink through.
			return 0 === strpos( $path, $root . '/' );
		}
		$real_root = wp_normalize_path( $real_root );

		// Walk up to the deepest ancestor that exists and resolve that.
		$probe = $path;
		while ( '' !== $probe && ! file_exists( $probe ) ) {
			$parent = dirname( $probe );
			if ( $parent === $probe ) {
				return false;
			}
			$probe = $parent;
		}
		$real_probe = realpath( $probe );
		if ( false === $real_probe ) {
			return false;
		}
		$real_probe = wp_normalize_path( $real_probe );

		return $real_probe === $real_root || 0 === strpos( $real_probe, $real_root . '/' );
	}

	/**
	 * The key a filename claims to hold.
	 *
	 * @param string $path File path.
	 * @return string '' when the name is not a definition file.
	 */
	public static function key_from_file( $path ) {
		$base = basename( (string) $path );
		if ( '.json' !== substr( $base, -5 ) ) {
			return '';
		}
		return substr( $base, 0, -5 );
	}

	/**
	 * A key that is free for a new or duplicated definition.
	 *
	 * @param string $kind    cpt | tax | group_fields.
	 * @param string $desired Preferred key.
	 * @param string $exclude A key to treat as free (the definition being renamed).
	 * @param int    $blog_id Blog ID, or 0 for the current one.
	 * @return string|WP_Error
	 */
	public static function unique_key( $kind, $desired, $exclude = '', $blog_id = 0 ) {
		$desired = sanitize_key( (string) $desired );
		if ( '' === $desired ) {
			$desired = 'untitled';
		}
		$max = self::key_max_lengths();

		// The key asked for, unchanged, is always tried first.
		if ( strlen( $desired ) <= $max[ $kind ] && self::key_is_free( $kind, $desired, $exclude, $blog_id ) ) {
			return $desired;
		}

		// Taken (or too long). Leave room for the "-2" style suffix so no candidate exceeds the cap.
		$stem = substr( $desired, 0, max( 1, $max[ $kind ] - 4 ) );
		$stem = rtrim( $stem, '-_' );
		if ( '' === $stem ) {
			$stem = 'untitled';
		}

		for ( $n = 2; $n <= 200; $n++ ) {
			$candidate = $stem . '-' . $n;
			if ( $candidate === $exclude ) {
				return $candidate;
			}
			if ( self::key_is_free( $kind, $candidate, $exclude, $blog_id ) ) {
				return $candidate;
			}
		}

		return new WP_Error(
			'nxt_model_key_exhausted',
			sprintf(
				/* translators: %s: the key stem that could not be made unique */
				__( 'Could not find a free key based on "%s".', 'nexter-extension' ),
				$stem
			)
		);
	}

	/**
	 * Whether a key is unused by every authority that could refuse it later.
	 *
	 * @param string $kind    cpt | tax | group_fields.
	 * @param string $key     Candidate key.
	 * @param string $exclude A key to treat as free.
	 * @param int    $blog_id Blog ID, or 0 for the current one.
	 * @return bool
	 */
	public static function key_is_free( $kind, $key, $exclude = '', $blog_id = 0 ) {
		if ( $key === $exclude ) {
			return true;
		}
		if ( is_wp_error( self::validate_key( $kind, $key ) ) ) {
			return false;
		}

		$file = self::file_for_key( $kind, $key, $blog_id );
		if ( is_wp_error( $file ) || file_exists( $file ) ) {
			return false;
		}

		// WordPress's live registry. A key free on disk but already registered by another plugin
		// would save and then silently lose the registration race.
		if ( 'cpt' === $kind && post_type_exists( $key ) ) {
			return false;
		}
		if ( 'tax' === $kind && taxonomy_exists( $key ) ) {
			return false;
		}

		// The definitions the database still holds. During the cutover both stores exist, and after
		// it this is the trash-aware check that stops a restored definition colliding.
		if ( in_array( $kind, array( 'cpt', 'tax' ), true )
			&& class_exists( 'Nxt_Content_Types_Admin_Logic' )
			&& Nxt_Content_Types_Admin_Logic::key_in_use( 'cpt' === $kind ? 'cpt' : 'taxonomy', $key )
		) {
			return false;
		}

		return true;
	}
}
