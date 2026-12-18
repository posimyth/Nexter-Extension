<?php
/**
 * Image Optimisation statistics handler. There is no usage cap.
 *
 * @since 4.5.3
 *
 * @package Nexter Extensions
 */

defined( 'ABSPATH' ) || exit;

/**
 * Class Nexter_Ext_Image_Optimization_Limit.
 */
class Nexter_Ext_Image_Optimization_Limit {

	/**
	 * Singleton instance
	 *
	 * @var self|null
	 */
	private static $instance = null;

	/**
	 * Usage and stats data cache for current request
	 *
	 * @var array|null
	 */
	private $data = null;

	/**
	 * Option name for all image optimisation stats.
	 *
	 * @var string
	 */
	const OPTION_NAME = 'nxt_image_opt_stats';

	/**
	 * Get singleton instance.
	 *
	 * @return self
	 */
	public static function get_instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Private constructor for singleton pattern.
	 */
	private function __construct() {}

	/**
	 * Get lifetime statistics data (to, ts, tc, cs) with lazy loading.
	 *
	 * @return array
	 */
	private function get_stored_data(): array {
		if ( null !== $this->data ) {
			return $this->data;
		}

		$data = get_option( self::OPTION_NAME, array() );

		// Run migration when option is empty or missing lifetime stats (first install, or option lost, or old format). Restores lifetime stats from attachment metadata scan.
		if ( empty( $data ) || ! is_array( $data ) || ! isset( $data['to'] ) ) {
			$data = $this->migrate_old_data();
			update_option( self::OPTION_NAME, $data );
		}

		$defaults = array(
			'to' => 0,
			'ts' => 0,
			'tc' => 0,
			'cs' => 0.0,
		);
		$data     = wp_parse_args( $data, $defaults );

		// Repair: when Storage Saved / Total Savings (ts) is zero, recalc lifetime stats from attachments so they are restored.
		if ( (int) ( $data['ts'] ?? 0 ) === 0 ) {
			$lifetime = $this->scan_lifetime_stats_from_attachments();
			if ( $lifetime['to'] > 0 || $lifetime['ts'] > 0 ) {
				$data['to'] = $lifetime['to'];
				$data['ts'] = $lifetime['ts'];
				$data['tc'] = $lifetime['tc'];
				$data['cs'] = $lifetime['cs'];
				update_option( self::OPTION_NAME, $data );
			}
		}

		// After "Restore all images": if no optimized images remain, set lifetime stats (to, ts, tc, cs) to 0 so Storage Saved / Total Savings show 0.
		if ( ( (int) ( $data['to'] ?? 0 ) > 0 || (int) ( $data['ts'] ?? 0 ) > 0 ) ) {
			$lifetime = $this->scan_lifetime_stats_from_attachments();
			if ( $lifetime['to'] === 0 && $lifetime['ts'] === 0 ) {
				$data['to'] = 0;
				$data['ts'] = 0;
				$data['tc'] = 0;
				$data['cs'] = 0.0;
				update_option( self::OPTION_NAME, $data );
			}
		}

		$this->data = $data;
		return $this->data;
	}

	/**
	 * Scan all attachments for nxt_optimized_file in metadata and return lifetime stats (to, ts, tc, cs). Used by migration and repair.
	 *
	 * @return array{to: int, ts: int, tc: int, cs: float}
	 */
	private function scan_lifetime_stats_from_attachments(): array {
		$total_opt = 0;
		$sum_orig  = 0.0;
		$sum_opt   = 0.0;
		$query     = new WP_Query(
			array(
				'post_type'              => 'attachment',
				'post_mime_type'         => array( 'image/jpeg', 'image/jpg', 'image/png', 'image/gif' ),
				'post_status'            => 'inherit',
				'posts_per_page'         => -1,
				'fields'                 => 'ids',
				'no_found_rows'          => true,
				'update_post_meta_cache' => true,
			)
		);
		if ( ! empty( $query->posts ) && is_array( $query->posts ) ) {
			foreach ( $query->posts as $post_id ) {
				$meta = wp_get_attachment_metadata( (int) $post_id );
				if ( ! is_array( $meta ) || empty( $meta['nxt_optimized_file'] ) ) {
					continue;
				}
				++$total_opt;
				// Prefer total (main + thumbnails): nxt_original_size / nxt_optimized_size; fallback to main-only for Storage Saved / Total Savings.
				$sum_orig += (float) ( $meta['nxt_original_size'] ?? $meta['nxt_main_original_size'] ?? 0 );
				$sum_opt  += (float) ( $meta['nxt_optimized_size'] ?? $meta['nxt_main_optimized_size'] ?? 0 );
			}
		}
		$total_ts = (int) max( 0, $sum_orig - $sum_opt );
		$cs       = 0.0;
		if ( $total_opt > 0 && $sum_orig > 0 ) {
			$cs = ( ( $sum_orig - $sum_opt ) / $sum_orig ) * 100 * $total_opt;
		}
		return array(
			'to' => $total_opt,
			'ts' => $total_ts,
			'tc' => $total_opt,
			'cs' => (float) $cs,
		);
	}

	/**
	 * Migrate data from old options and scan for existing optimizations.
	 * Lifetime stats come from an attachment scan.
	 *
	 * @return array Initialized stats array
	 */
	private function migrate_old_data(): array {
		// Lifetime stats from attachment metadata scan.
		$lifetime = $this->scan_lifetime_stats_from_attachments();

		$data = array(
			'to' => $lifetime['to'],
			'ts' => $lifetime['ts'],
			'tc' => $lifetime['tc'],
			'cs' => $lifetime['cs'],
		);

		// Cleanup old options after migration.
		delete_option( 'nxt_image_opt_monthly_count' );
		delete_option( 'nxt_image_opt_current_month' );
		delete_option( 'nxt_image_opt_usage' );

		return $data;
	}

	/**
	 * Update the stored data.
	 *
	 * @param array $data Data.
	 */
	private function save_data( array $data ): bool {
		$this->data = $data;
		return update_option( self::OPTION_NAME, $data );
	}

	/**

	 * Record a successful Optimisation.
	 *
	 * @param int $attachment_id  Attachment id.
	 * @param int $original_size  Total original bytes (main + sizes).
	 * @param int $optimized_size Total optimized bytes (main + sizes).
	 */
	public function record_optimization( int $attachment_id, int $original_size, int $optimized_size ): void {
		$data = $this->get_stored_data();

		// Handle global statistics - Only increment 'total optimized' if it's new.
		$ever_optimized = get_post_meta( $attachment_id, 'nxt_ever_optimized', true );
		$is_first_time  = empty( $ever_optimized );

		// Fallback: If stats are empty but this image succeeded, ensure we have at least 1 in stats.
		if ( (int) ( $data['to'] ?? 0 ) === 0 ) {
			$is_first_time = true;
		}

		if ( $is_first_time ) {
			$data['to'] = (int) ( $data['to'] ?? 0 ) + 1;
			update_post_meta( $attachment_id, 'nxt_ever_optimized', '1' );

			// Only add to average compression on first-time optimization.
			if ( $original_size > 0 ) {
				$data['tc'] = (int) ( $data['tc'] ?? 0 ) + 1;
				$saved      = max( 0, $original_size - $optimized_size );
				$data['cs'] = (float) ( $data['cs'] ?? 0 ) + ( ( $saved / $original_size ) * 100 );
			}
		}

		// Update total savings (Bytes).
		$saved = max( 0, $original_size - $optimized_size );
		if ( $is_first_time ) {
			$data['ts'] = (float) ( $data['ts'] ?? 0 ) + $saved;
		}

		$this->save_data( $data );
	}

	/**
	 * Record a restoration: subtract from lifetime stats (to, ts, tc, cs) only.
	 *
	 * @param int $attachment_id  Attachment id.
	 * @param int $original_size  Original size.
	 * @param int $optimized_size Optimized size.
	 */
	public function record_restoration( int $attachment_id, int $original_size, int $optimized_size ): void {
		$data = $this->get_stored_data();

		delete_post_meta( $attachment_id, 'nxt_image_opt_credits' );
		delete_post_meta( $attachment_id, 'nxt_image_opt_month' );
		delete_post_meta( $attachment_id, 'nxt_ever_optimized' );

		// Subtract from lifetime stats only (Storage Saved, Total Optimized, etc.).
		if ( isset( $data['to'] ) && $data['to'] > 0 ) {
			--$data['to'];
		}

		$saved = max( 0, $original_size - $optimized_size );
		if ( isset( $data['ts'] ) ) {
			$data['ts'] = max( 0.0, (float) $data['ts'] - $saved );
		}

		if ( $original_size > 0 && isset( $data['tc'] ) && $data['tc'] > 0 ) {
			--$data['tc'];
			$data['cs'] = max( 0.0, (float) $data['cs'] - ( ( $saved / $original_size ) * 100 ) );
		}

		$this->save_data( $data );
	}

	/**
	 * Count all image attachments (any image/* mime type, excluding trash).
	 *
	 * @return int
	 */
	private function count_total_images(): int {
		if ( function_exists( 'wp_count_attachments' ) ) {
			$counts = wp_count_attachments( 'image' );
			if ( $counts instanceof \stdClass ) {
				$total = 0;
				foreach ( (array) $counts as $mime => $count ) {
					// Skip trashed items and SVGs so they are not counted in "Images Remaining".
					if ( 'trash' === $mime || 'image/svg+xml' === $mime ) {
						continue;
					}
					$total += (int) $count;
				}
				return $total;
			}
		}
		$count_attachments = wp_count_posts( 'attachment' );
		return (int) ( $count_attachments->inherit ?? 0 );
	}

	/**
	 * Count attachments that have been optimised by Nexter (nxt_optimized_file present and file exists).
	 *
	 * @return int
	 */
	private function count_optimized_attachments(): int {
		$args = array(
			'post_type'      => 'attachment',
			'post_mime_type' => array( 'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/avif' ),
			'post_status'    => 'inherit',
			'posts_per_page' => 5000, // phpcs:ignore WordPress.WP.PostsPerPage.posts_per_page_posts_per_page -- Larger batch size intended.
			'fields'         => 'ids',
			'no_found_rows'  => true,
		);
		$q    = new \WP_Query( $args );
		if ( empty( $q->posts ) || ! is_array( $q->posts ) ) {
			return 0;
		}
		$optimized = 0;
		foreach ( $q->posts as $id ) {
			$meta = wp_get_attachment_metadata( (int) $id );
			if ( ! is_array( $meta ) || empty( $meta['nxt_optimized_file'] ) ) {
				continue;
			}
			$opt_path = class_exists( 'Nexter_Ext_Image_Upload_Optimization' )
				? Nexter_Ext_Image_Upload_Optimization::get_absolute_path( $meta['nxt_optimized_file'] )
				: null;
			if ( $opt_path && file_exists( $opt_path ) ) {
				++$optimized;
			}
		}
		return $optimized;
	}

	/**
	 * Count WebP/AVIF attachments that we did NOT create (no nxt_optimized_file).
	 * These are "native" uploads; converted WebP/AVIF are counted in optimized, not skipped.
	 *
	 * @return int
	 */
	private function count_native_webp_avif(): int {
		$args = array(
			'post_type'      => 'attachment',
			'post_mime_type' => array( 'image/webp', 'image/avif' ),
			'post_status'    => 'inherit',
			'posts_per_page' => 5000, // phpcs:ignore WordPress.WP.PostsPerPage.posts_per_page_posts_per_page -- Larger batch size intended.
			'fields'         => 'ids',
			'no_found_rows'  => true,
		);
		$q    = new \WP_Query( $args );
		if ( empty( $q->posts ) || ! is_array( $q->posts ) ) {
			return 0;
		}
		$skipped = 0;
		foreach ( $q->posts as $id ) {
			$meta = wp_get_attachment_metadata( (int) $id );
			if ( ! is_array( $meta ) || empty( $meta['nxt_optimized_file'] ) ) {
				++$skipped;
			}
		}
		return $skipped;
	}

	/**
	 * Get all stats for UI.
	 * Skipped = native WebP/AVIF only (not our converted ones). Remaining = total - optimized - skipped.
	 */
	public function get_ui_stats(): array {
		$data = $this->get_stored_data();

		// Recompute counts directly from attachments so totals match actual media library.
		$total_images    = $this->count_total_images();
		$optimized_count = $this->count_optimized_attachments();
		$skipped         = $this->count_native_webp_avif();
		$unoptimized     = max( 0, $total_images - $optimized_count - $skipped );

		$avg_compression = ( isset( $data['tc'] ) && $data['tc'] > 0 ) ? round( (float) $data['cs'] / (int) $data['tc'], 1 ) : 0;

		return array(
			'total'            => $total_images,
			'optimized'        => $optimized_count,
			'unoptimized'      => $unoptimized,
			'skipped'          => $skipped,
			'storage_saved'    => (int) ( $data['ts'] ?? 0 ),
			'avg_compression'  => $avg_compression,
			'total_savings_mb' => isset( $data['ts'] ) ? round( (int) $data['ts'] / ( 1024 * 1024 ), 2 ) : 0,
		);
	}
}
