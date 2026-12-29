<?php
/**
 * Where the plugin keeps the files it creates.
 *
 * Everything the plugin writes lives in one folder inside the site's uploads directory. Versions up to
 * 4.9.6 wrote to separate folders directly under wp-content. Those older folders are still read, restored
 * from and cleaned up, so a site that updates loses nothing, but nothing new is written there.
 *
 * @package NexterExtension
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'Nxt_Ext_Storage' ) ) {

	/**
	 * Resolves the plugin's storage folder and the folders older versions used.
	 */
	class Nxt_Ext_Storage {

		/**
		 * Folder inside uploads that holds every file this plugin creates.
		 */
		const DIR_NAME = 'nexter-extension';

		/**
		 * Absolute path of a storage folder of the current site. No trailing slash.
		 *
		 * @param string $sub Optional folder or file below the storage folder.
		 * @return string
		 */
		public static function dir( $sub = '' ) {
			$uploads = wp_get_upload_dir();

			return self::join( $uploads['basedir'], $sub );
		}

		/**
		 * Public URL that matches dir(). No trailing slash.
		 *
		 * @param string $sub Optional folder or file below the storage folder.
		 * @return string
		 */
		public static function url( $sub = '' ) {
			$uploads = wp_get_upload_dir();

			// WordPress builds the uploads URL from the stored site URL, which can still be http on an https page.
			return self::join( set_url_scheme( $uploads['baseurl'] ), $sub );
		}

		/**
		 * Like dir(), but the same folder for every site of a network.
		 *
		 * @param string $sub Optional folder or file below the storage folder.
		 * @return string
		 */
		public static function network_dir( $sub = '' ) {
			if ( ! is_multisite() || is_main_site() ) {
				return self::dir( $sub );
			}

			switch_to_blog( get_main_site_id() );
			$dir = self::dir( $sub );
			restore_current_blog();

			return $dir;
		}

		/**
		 * A folder that versions up to 4.9.6 created. For reading and cleaning up only.
		 *
		 * @param string $sub Folder name, relative to the content directory.
		 * @return string
		 */
		public static function legacy_dir( $sub ) {
			return untrailingslashit( untrailingslashit( WP_CONTENT_DIR ) . '/' . ltrim( $sub, '/' ) );
		}

		/**
		 * Is this existing path inside that existing folder, with links and ".." resolved?
		 *
		 * @param string $path File or folder.
		 * @param string $dir  Folder it has to be in.
		 * @return bool
		 */
		public static function is_inside( $path, $dir ) {
			// Offload plugins can point uploads at a stream such as s3://, where realpath() does not work.
			if ( wp_is_stream( $dir ) ) {
				return false === strpos( $path, '..' ) && 0 === strpos( $path, trailingslashit( $dir ) );
			}

			$real_path = realpath( $path );
			$real_dir  = realpath( $dir );

			if ( false === $real_path || false === $real_dir ) {
				return false;
			}

			return 0 === strpos( wp_normalize_path( $real_path ), trailingslashit( wp_normalize_path( $real_dir ) ) );
		}

		/**
		 * Join the storage folder and an optional sub path to a base.
		 *
		 * @param string $base Uploads path or URL.
		 * @param string $sub  Sub path.
		 * @return string
		 */
		private static function join( $base, $sub ) {
			$path = untrailingslashit( $base ) . '/' . self::DIR_NAME;
			$sub  = trim( (string) $sub, '/' );

			return '' === $sub ? $path : $path . '/' . $sub;
		}
	}
}
