<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Nexter Extension Deactivate Survey
 *
 * @since 4.2.0
 *
 * @package Nexter Extensions
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

if ( ! class_exists( 'Nxt_Ext_Whats_New' ) ) {

	// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound -- Existing public name; renaming would break integrations.
	/**
	 * Class Nxt_Ext_Whats_New.
	 */
	class Nxt_Ext_Whats_New {
		// phpcs:enable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedClassFound


		/**
		 * Member Variable
		 *
		 * @var mixed
		 */
		private static $instance;

		const FEED_URL       = 'https://nexterwp.com/wp-content/nxt-feed-cache.json';
		const TRANSIENT_ITEM = 'nxtext_latest_whats_new_item';
		const OPTION_NAME    = 'nxt_ext_menu_notice_count';
		const TRANSIENT_FEED = 'nxtext_cached_feed_data';

		/**
		 *  Initiator
		 */
		public static function get_instance() {
			if ( ! isset( self::$instance ) ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 *  Constructor
		 */
		public function __construct() {
			$this->initialize_notice_data();
			// Set feed cache first, then check new item.
			add_action( 'admin_init', array( $this, 'nxtext_cache_whats_new_feed' ), 10 );
			add_action( 'admin_init', array( $this, 'check_and_store_latest_item' ), 15 );
			add_action( 'wp_ajax_nxtext_fetch_whats_new', array( $this, 'nxtext_fetch_whats_new_data' ) );
			add_action( 'wp_ajax_nxtext_whats_new_optin', array( $this, 'nxtext_whats_new_optin' ) );
		}

		/**
		 * Initialize option with default values if not exists
		 */
		private function initialize_notice_data() {
			$data = get_option( self::OPTION_NAME );
			if ( ! is_array( $data ) ) {
				$data = array(
					'menu_notice_count' => 0,
					'notice_flag'       => 1,
				);
				update_option( self::OPTION_NAME, $data );
			}
		}

		/**
		 * Clean the remote feed before it is stored or sent to the dashboard, which prints desc as HTML and link / image as URLs.
		 *
		 * @param mixed $items Decoded feed items.
		 * @return array
		 */
		private function sanitize_feed_items( $items ) {
			$clean = array();
			foreach ( (array) $items as $item ) {
				if ( ! is_array( $item ) ) {
					continue;
				}
				$row = array();
				foreach ( $item as $key => $value ) {
					if ( ! is_scalar( $value ) ) {
						continue;
					}
					if ( in_array( $key, array( 'link', 'image', 'url' ), true ) ) {
						$row[ $key ] = esc_url_raw( (string) $value, array( 'http', 'https' ) );
					} elseif ( 'desc' === $key || 'content' === $key ) {
						$row[ $key ] = wp_kses_post( (string) $value );
					} else {
						$row[ $key ] = sanitize_text_field( (string) $value );
					}
				}
				$clean[] = $row;
			}
			return $clean;
		}

		/**
		 * Whether the administrator opted in to fetching the What's New feed from nexterwp.com.
		 * Disabled by default; no remote request is made unless this returns true.
		 *
		 * @return bool
		 */
		public static function is_opted_in() {
			return (bool) apply_filters( 'nxt_ext_whats_new_remote_enabled', 'yes' === get_option( 'nxt_ext_whats_new_optin', 'no' ) ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- Existing public name; renaming would break integrations.
		}

		/**
		 * Unified function to fetch or return cached feed data
		 */
		private function get_or_fetch_feed_items() {

			$cached = get_transient( self::TRANSIENT_FEED );
			if ( $cached && is_array( $cached ) ) {
				return $cached;
			}

			// Remote request only after the administrator has explicitly opted in (off by default).
			if ( ! self::is_opted_in() ) {
				return array();
			}

			$response = wp_remote_get( self::FEED_URL, array( 'timeout' => 15 ) );
			if ( is_wp_error( $response ) ) {
				return array();
			}

			$body = wp_remote_retrieve_body( $response );
			$data = json_decode( $body, true );

			if ( ! is_array( $data ) ) {
				return array();
			}

			$results = $this->sanitize_feed_items( isset( $data['all'] ) ? $data['all'] : ( isset( $data['nexter-extension'] ) ? $data['nexter-extension'] : array() ) );

			set_transient( self::TRANSIENT_FEED, $results, 4 * DAY_IN_SECONDS );

			return $results;
		}

		/**
		 * Caches the feed when the welcome page is accessed
		 */
		public function nxtext_cache_whats_new_feed() {
			if ( empty( $_GET['page'] ) || $_GET['page'] !== 'nexter_welcome' ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only request value used for routing/display; no state change.
				return;
			}
			$this->get_or_fetch_feed_items(); // Will set the transient if not present.
		}

		/**
		 * AJAX: Return cached feed data
		 */
		public function nxtext_fetch_whats_new_data() {
			check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );

			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error();
			}

			// Nothing is fetched until the administrator agrees; the panel asks first.
			if ( ! self::is_opted_in() ) {
				wp_send_json_error( array( 'code' => 'optin_required' ) );
			}

			// The page-load cache only runs on the welcome screen, so fetch here if it is missing.
			$cached = $this->get_or_fetch_feed_items();
			if ( empty( $cached ) || ! is_array( $cached ) ) {
				wp_send_json_error( array( 'code' => 'no_items' ) );
			}

			// Also clean what an older version may already have cached.
			wp_send_json_success( $this->sanitize_feed_items( $cached ) );
		}

		/**
		 * AJAX: Turn the What's New feed on or off, from the consent prompt in the dashboard panel.
		 * Turning it off also drops what was cached, so nothing from nexterwp.com is shown or kept.
		 */
		public function nxtext_whats_new_optin() {
			check_ajax_referer( 'nexter_admin_nonce', 'nexter_nonce' );

			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error();
			}

			$enable = isset( $_POST['enable'] ) && 'yes' === sanitize_text_field( wp_unslash( $_POST['enable'] ) );
			update_option( 'nxt_ext_whats_new_optin', $enable ? 'yes' : 'no', false );

			if ( ! $enable ) {
				delete_transient( self::TRANSIENT_FEED );
				delete_transient( self::TRANSIENT_ITEM );
				wp_send_json_success( array() );
			}

			wp_send_json_success( $this->get_or_fetch_feed_items() );
		}

		/**
		 * Weekly: Checks for new item and stores if different
		 */
		public function check_and_store_latest_item() {
			if ( get_transient( self::TRANSIENT_ITEM ) ) {
				return;
			}

			$cached = $this->get_or_fetch_feed_items();
			if ( empty( $cached[0] ) ) {
				return;
			}

			$new_item  = $cached[0];
			$new_title = isset( $new_item['title'] ) ? $new_item['title'] : '';
			$new_link  = isset( $new_item['link'] ) ? $new_item['link'] : '';
			$new_date  = isset( $new_item['date'] ) ? strtotime( $new_item['date'] ) : 0;

			$stored = get_transient( self::TRANSIENT_ITEM );
			if ( empty( $stored ) || ( isset( $stored['title'] ) && $stored['title'] !== $new_title ) ) {
				$latest = array(
					'title' => $new_title,
					'link'  => $new_link,
					'date'  => $new_date,
				);
				set_transient( self::TRANSIENT_ITEM, $latest, 4 * DAY_IN_SECONDS );

				$data = get_option( self::OPTION_NAME, array() );
				if ( ! is_array( $data ) ) {
					$data = array(
						'menu_notice_count' => 0,
						'notice_flag'       => 1,
					);
				}

				$data['notice_flag'] = isset( $data['notice_flag'] ) ? (int) $data['notice_flag'] + 1 : 1;
				update_option( self::OPTION_NAME, $data );
			}
		}
	}

	Nxt_Ext_Whats_New::get_instance();
}
