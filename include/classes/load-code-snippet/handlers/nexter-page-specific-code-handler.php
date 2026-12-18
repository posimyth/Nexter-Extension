<?php // phpcs:ignore WordPress.Files.FileName.InvalidClassFileName -- Renaming the file would break require paths.
/**
 * Page-Specific Code Handler
 * Handles content-based code snippet execution for posts, pages, and archives
 *
 * @since 1.0.0
 * @package Nexter Extensions
 */

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Class Nexter_Page_Specific_Code_Handler.
 */
class Nexter_Page_Specific_Code_Handler {
	/**
	 * PHP snippet runtime queues (single hook registration, many snippets).
	 *
	 * @var array<string, array>
	 */
	private static $php_runtime = array(
		'content'            => array(),
		'excerpt'            => array(),
		'loop'               => array(),
		'registered'         => false,
		'after_x_executed'   => array(),
		'after_x_last_queue' => array(),
	);

	/**
	 * CSS/JS/HTML runtime queues (single hook registration, many snippets).
	 *
	 * @var array<string, mixed>
	 */
	private static $asset_runtime = array(
		'content'            => array(),
		'excerpt'            => array(),
		'loop'               => array(),
		'header'             => array(),
		'footer'             => array(),
		'registered'         => false,
		'after_x_executed'   => array(),
		'after_x_last_queue' => array(),
	);

	/**
	 * Get instance
	 */
	public static function get_instance() {
		static $instance = null;
		if ( null === $instance ) {
			$instance = new self();
		}
		return $instance;
	}

	/**
	 * Get page-specific location to hook mappings
	 * Using WordPress core hooks for better compatibility with live sites
	 */
	public static function get_page_specific_location_hooks() {
		return array(
			// Page-Specific - Page, Post, Custom Post Type.
			'insert_before_post'      => 'the_post', // Hook into the_post action for proper post element insertion.
			'insert_after_post'       => 'the_content', // Hook into the_content filter for proper post element insertion.
			'insert_before_content'   => 'the_content',
			'insert_after_content'    => 'the_content',

			// Paragraph-level insertions (handled specially through content filter).
			'insert_before_paragraph' => 'the_content',
			'insert_after_paragraph'  => 'the_content',

			// Archive-specific locations - use template_redirect for better timing.
			'insert_before_excerpt'   => 'template_redirect',
			'insert_after_excerpt'    => 'template_redirect',
			'between_posts'           => 'template_redirect',
			'before_post'             => 'template_redirect',
			'after_post'              => 'template_redirect',
		);
	}

	/**
	 * Get advanced content insertion locations
	 */
	public static function get_advanced_content_locations() {
		return array(
			'insert_after_words',
			'insert_every_words',
			'insert_middle_content',
			'insert_after_25',
			'insert_after_33',
			'insert_after_66',
			'insert_after_75',
			'insert_after_80',
		);
	}

	/**
	 * Check if location is page-specific
	 *
	 * @param mixed $location Location.
	 */
	public static function is_page_specific_location( $location ) {
		$page_locations     = array_keys( self::get_page_specific_location_hooks() );
		$advanced_locations = self::get_advanced_content_locations();
		$archive_locations  = self::is_archive_based_location( $location ) ? array( $location ) : array();
		return in_array( $location, array_merge( $page_locations, $advanced_locations, $archive_locations ) ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * Check if location is advanced content location
	 *
	 * @param mixed $location Location.
	 */
	public static function is_advanced_content_location( $location ) {
		return in_array( $location, self::get_advanced_content_locations() ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * Check if location is content-based (uses the_content filter)
	 *
	 * @param mixed $location Location.
	 */
	public static function is_content_based_location( $location ) {
		$content_locations = array(
			'insert_before_content',
			'insert_after_content',
			'insert_before_paragraph',
			'insert_after_paragraph',
		);
		return in_array( $location, $content_locations ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * Check if location is excerpt-based (uses get_the_excerpt filter) - DEPRECATED
	 * These are now handled as archive-based locations
	 *
	 * @deprecated No longer used - excerpt locations moved to archive-based
	 *
	 * @param mixed $location Location.
	 */
	public static function is_excerpt_based_location( $location ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
		// All excerpt locations are now archive-based.
		return false;
	}

	/**
	 * Check if location is post-based (uses the_post action) - FOR SINGULAR PAGES ONLY
	 * Archive post locations are now handled as archive-based
	 *
	 * @param mixed $location Location.
	 */
	public static function is_post_based_location( $location ) {
		$post_locations = array(
			'insert_before_post',  // Singular page "insert before post".
			'insert_after_post',    // Singular page "insert after post".
		);
		return in_array( $location, $post_locations ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * Check if location is archive-based (requires archive pages)
	 *
	 * @param mixed $location Location.
	 */
	public static function is_archive_based_location( $location ) {
		$archive_locations = array(
			'insert_before_excerpt',
			'insert_after_excerpt',
			'between_posts',
			'before_post',
			'before_x_post',
			'after_x_post',
		);

		return in_array( $location, $archive_locations ); // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
	}

	/**
	 * Handle content insertion based on location
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 * @param mixed $location       Location.
	 * @param mixed $snippet_id     Snippet id.
	 */
	private static function handle_content_insertion( $content, $insert_content, $location, $snippet_id ) {
		if ( self::is_advanced_content_location( $location ) ) {
			return self::insert_content_at_advanced_location( $content, $insert_content, $location, $snippet_id );
		}
		$html_data = $insert_content;
		if ( ! is_numeric( $snippet_id ) ) {
			if ( is_array( $html_data ) && isset( $html_data['file_path'] ) && file_exists( $html_data['file_path'] ) ) {
				ob_start();
				// Use safe file execution method.
				if ( class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
					Nexter_Code_Snippets_File_Based::safe_include_file( $html_data['file_path'] );
				} else {
					// Fallback: basic validation.
					$file_path   = wp_normalize_path( $html_data['file_path'] );
					$storage_dir = wp_normalize_path( WP_CONTENT_DIR . '/nexter-snippet-data' );
					if ( strpos( $file_path, $storage_dir ) === 0 && substr( $file_path, -4 ) === '.php' ) {
						require_once $file_path;
					}
				}
				$insert_content = ob_get_clean();
			}
		}

		switch ( $location ) {
			case 'insert_before_content':
				return $insert_content . $content;

			case 'insert_after_content':
			case 'insert_after_post':
				return $content . $insert_content;

			case 'insert_before_paragraph':
				return self::insert_before_first_paragraph( $content, $insert_content );

			case 'insert_after_paragraph':
				return self::insert_after_first_paragraph( $content, $insert_content );

			default:
				return $content;
		}
	}

	/**
	 * Get enqueue hook for page-specific locations
	 *
	 * @param mixed $location Location.
	 */
	public static function get_page_specific_enqueue_hook( $location ) {
		$frontend_header_locations = array(
			'before_content',
			'insert_before_content',
			'insert_before_post',
			'insert_before_excerpt',
			'insert_before_paragraph',
			'before_post',
			// Advanced content insertion locations.
			'insert_after_words',
			'insert_every_words',
			'insert_middle_content',
			'insert_after_25',
			'insert_after_33',
			'insert_after_66',
			'insert_after_75',
			'insert_after_80',
		);
		$frontend_footer_locations = array(
			'after_content',
			'insert_after_content',
			'insert_after_post',
			'insert_after_excerpt',
			'insert_after_paragraph',
			'after_post',
		);

		// Archive-based locations (between_posts) should use wp_head for CSS/JS.
		$archive_header_locations = array( 'between_posts' );

		if ( in_array( $location, $frontend_header_locations ) || in_array( $location, $archive_header_locations ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			return 'wp_head';
		} elseif ( in_array( $location, $frontend_footer_locations ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			return 'wp_footer';
		}

		return 'wp_head'; // Default.
	}

	/**
	 * Execute PHP code for page-specific locations
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $code       Code.
	 * @param mixed $location   Location.
	 */
	public static function execute_page_specific_php( $snippet_id, $code, $location ) {
		if ( ! self::is_page_specific_location( $location ) ) {
			return false;
		}

		$hook_priority = is_numeric( $snippet_id ) ? get_post_meta( $snippet_id, 'nxt-code-hooks-priority', true ) : ( is_array( $code ) && isset( $code['hooks_priority'] ) ? $code['hooks_priority'] : 10 );
		$priority      = ! empty( $hook_priority ) ? intval( $hook_priority ) : 10;
		$item          = array(
			'snippet_id' => $snippet_id,
			'code'       => $code,
			'location'   => $location,
			'priority'   => $priority,
		);

		if ( self::is_content_based_location( $location ) || self::is_advanced_content_location( $location ) || $location === 'insert_after_post' ) {
			self::$php_runtime['content'][] = $item;
		} elseif ( $location === 'insert_before_excerpt' || $location === 'insert_after_excerpt' ) {
			self::$php_runtime['excerpt'][] = $item;
		} elseif ( self::is_archive_based_location( $location ) || self::is_post_based_location( $location ) ) {
			self::$php_runtime['loop'][] = $item;
		} else {
			return false;
		}

		self::register_php_runtime_hooks_once();
		return true;
	}

	/**
	 * Register PHP dispatcher hooks once.
	 */
	private static function register_php_runtime_hooks_once() {
		if ( self::$php_runtime['registered'] ) {
			return;
		}

		self::$php_runtime['registered'] = true;
		add_filter( 'the_content', array( __CLASS__, 'dispatch_php_content' ), 10, 1 );
		add_filter( 'the_excerpt', array( __CLASS__, 'dispatch_php_excerpt' ), 10, 1 );
		add_action( 'the_post', array( __CLASS__, 'dispatch_php_loop' ), 10, 2 );
		add_action( 'loop_end', array( __CLASS__, 'dispatch_php_loop_end' ), 10, 0 );
	}

	/**
	 * Is php runtime item executable.
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $code       Code.
	 */
	private static function is_php_runtime_item_executable( $snippet_id, $code ) {
		$is_active = is_numeric( $snippet_id ) ? get_post_meta( $snippet_id, 'nxt-code-status', true ) : ( is_array( $code ) && isset( $code['status'] ) ? $code['status'] : 0 );
		if ( (string) $is_active !== '1' ) {
			return false;
		}

		$code_hidden_execute = is_numeric( $snippet_id ) ? get_post_meta( $snippet_id, 'nxt-code-php-hidden-execute', true ) : ( is_array( $code ) && isset( $code['php_hidden_execute'] ) ? $code['php_hidden_execute'] : 'no' );
		if ( $code_hidden_execute !== 'yes' ) {
			return false;
		}

		return ! self::should_skip_due_to_schedule_restrictions( $snippet_id );
	}

	/**
	 * Execute php capture output.
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $code       Code.
	 */
	private static function execute_php_capture_output( $snippet_id, $code ) {
		ob_start();
		if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
			Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
		}
		return ob_get_clean();
	}

	/**
	 * Dispatch PHP snippet content.
	 *
	 * Security note: snippet output is administrator-authored code (the Code Snippets screen is an
	 * administrator feature; the MCP path additionally requires unfiltered_html). It is intentionally
	 * returned unescaped, as escaping would break the feature; it never contains visitor input.
	 *
	 * @param string $content Content to process.
	 */
	public static function dispatch_php_content( $content ) {
		if ( empty( self::$php_runtime['content'] ) ) {
			return $content;
		}
		if ( ! is_singular() || ! in_the_loop() || ! is_main_query() ) {
			return $content;
		}

		$items = self::$php_runtime['content'];
		usort(
			$items,
			function ( $a, $b ) {
				return intval( $a['priority'] ) <=> intval( $b['priority'] );
			}
		);

		foreach ( $items as $item ) {
			$snippet_id = $item['snippet_id'];
			$code       = $item['code'];
			$location   = $item['location'];

			if ( ! self::is_php_runtime_item_executable( $snippet_id, $code ) ) {
				continue;
			}

			$insert_content = self::execute_php_capture_output( $snippet_id, $code );
			$content        = self::handle_content_insertion( $content, $insert_content, $location, $snippet_id );
		}

		return $content;
	}

	/**
	 * Dispatch php excerpt.
	 *
	 * @param mixed $excerpt Excerpt.
	 */
	public static function dispatch_php_excerpt( $excerpt ) {
		if ( empty( self::$php_runtime['excerpt'] ) ) {
			return $excerpt;
		}
		if ( ! is_archive() && ! is_home() ) {
			return $excerpt;
		}

		$items = self::$php_runtime['excerpt'];
		usort(
			$items,
			function ( $a, $b ) {
				return intval( $a['priority'] ) <=> intval( $b['priority'] );
			}
		);

		foreach ( $items as $item ) {
			$snippet_id = $item['snippet_id'];
			$code       = $item['code'];
			$location   = $item['location'];

			if ( ! self::is_php_runtime_item_executable( $snippet_id, $code ) ) {
				continue;
			}

			$insert_content = self::execute_php_capture_output( $snippet_id, $code );
			if ( $location === 'insert_before_excerpt' ) {
				$excerpt = $insert_content . $excerpt;
			} elseif ( $location === 'insert_after_excerpt' ) {
				$excerpt = $excerpt . $insert_content;
			}
		}

		return $excerpt;
	}

	/**
	 * Dispatch php loop.
	 *
	 * @param mixed $post_object Post object.
	 * @param mixed $query       Query.
	 */
	public static function dispatch_php_loop( $post_object, $query ) {
		if ( empty( self::$php_runtime['loop'] ) || is_admin() || ( ! is_archive() && ! is_home() && ! is_singular() ) ) {
			return;
		}

		$items = self::$php_runtime['loop'];
		usort(
			$items,
			function ( $a, $b ) {
				return intval( $a['priority'] ) <=> intval( $b['priority'] );
			}
		);

		foreach ( $items as $item ) {
			$snippet_id = $item['snippet_id'];
			$code       = $item['code'];
			$location   = $item['location'];

			if ( ! self::is_php_runtime_item_executable( $snippet_id, $code ) ) {
				continue;
			}

			if ( $location === 'insert_before_post' ) {
				if ( is_singular() && in_the_loop() && is_main_query() && isset( $post_object->ID ) && get_the_ID() === $post_object->ID ) {
					if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
						Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
					}
				}
				continue;
			}

			if ( ! is_archive() && ! is_home() ) {
				continue;
			}

			$current_post_index = isset( $query->current_post ) ? intval( $query->current_post ) + 1 : 1;
			$target_post_number = is_numeric( $snippet_id ) ? get_post_meta( $snippet_id, 'nxt-post-number', true ) : ( is_array( $code ) && isset( $code['post_number'] ) ? $code['post_number'] : 1 );
			$target_post_number = max( 1, intval( $target_post_number ) );

			if ( $location === 'before_post' ) {
				if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
					Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
				}
				continue;
			}

			if ( $location === 'between_posts' ) {
				if ( $current_post_index > 1 && class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
					Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
				}
				continue;
			}

			if ( $location === 'before_x_post' ) {
				if ( $current_post_index === $target_post_number && class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
					Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
				}
				continue;
			}

			if ( $location === 'after_x_post' ) {
				$execution_key = $snippet_id . '_' . $target_post_number;
				if ( $current_post_index === ( $target_post_number + 1 ) && empty( self::$php_runtime['after_x_executed'][ $execution_key ] ) ) {
					self::$php_runtime['after_x_executed'][ $execution_key ] = true;
					if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
						Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id );
					}
				} elseif ( $current_post_index === $target_post_number && isset( $query->post_count ) && ( $query->current_post + 1 ) >= $query->post_count ) {
					self::$php_runtime['after_x_last_queue'][ $execution_key ] = array(
						'snippet_id' => $snippet_id,
						'code'       => $code,
					);
				}
			}
		}
	}

	/**
	 * Dispatch php loop end.
	 */
	public static function dispatch_php_loop_end() {
		if ( empty( self::$php_runtime['after_x_last_queue'] ) ) {
			return;
		}

		foreach ( self::$php_runtime['after_x_last_queue'] as $item ) {
			if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
				Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $item['code'], $item['snippet_id'] );
			}
		}
		self::$php_runtime['after_x_last_queue'] = array();
	}

	/**
	 * Queue a page-specific non-PHP snippet and register shared dispatchers.
	 *
	 * @param mixed $asset_type Asset type.
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $payload    Payload.
	 * @param mixed $location   Location.
	 */
	private static function queue_page_specific_asset( $asset_type, $snippet_id, $payload, $location ) {
		if ( ! self::is_page_specific_location( $location ) ) {
			return false;
		}

		$item = array(
			'asset_type' => $asset_type,
			'snippet_id' => $snippet_id,
			'payload'    => $payload,
			'location'   => $location,
			'priority'   => self::resolve_snippet_priority( $snippet_id, $payload ),
		);

		if ( self::is_content_based_location( $location ) || self::is_advanced_content_location( $location ) || $location === 'insert_after_post' ) {
			self::$asset_runtime['content'][] = $item;
		} elseif ( in_array( $location, array( 'insert_before_excerpt', 'insert_after_excerpt' ), true ) ) {
			self::$asset_runtime['excerpt'][] = $item;
		} elseif ( in_array( $location, array( 'between_posts', 'before_post', 'before_x_post', 'after_x_post', 'insert_before_post' ), true ) ) {
			self::$asset_runtime['loop'][] = $item;
		} else {
			$hook = self::get_page_specific_enqueue_hook( $location );
			if ( 'wp_footer' === $hook ) {
				self::$asset_runtime['footer'][] = $item;
			} else {
				self::$asset_runtime['header'][] = $item;
			}
		}

		self::register_asset_runtime_hooks_once();
		return true;
	}

	/**
	 * Register asset runtime hooks once.
	 */
	private static function register_asset_runtime_hooks_once() {
		if ( self::$asset_runtime['registered'] ) {
			return;
		}
		self::$asset_runtime['registered'] = true;

		add_filter( 'the_content', array( __CLASS__, 'dispatch_asset_content' ), 10, 1 );
		add_filter( 'the_excerpt', array( __CLASS__, 'dispatch_asset_excerpt' ), 10, 1 );
		add_action( 'the_post', array( __CLASS__, 'dispatch_asset_loop' ), 10, 2 );
		add_action( 'loop_end', array( __CLASS__, 'dispatch_asset_loop_end' ), 10, 0 );
		add_action( 'wp_head', array( __CLASS__, 'dispatch_asset_header' ), 10, 0 );
		add_action( 'wp_footer', array( __CLASS__, 'dispatch_asset_footer' ), 10, 0 );
	}

	/**
	 * Resolve snippet priority.
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $payload    Payload.
	 */
	private static function resolve_snippet_priority( $snippet_id, $payload ) {
		$hook_priority = is_numeric( $snippet_id )
			? get_post_meta( $snippet_id, 'nxt-code-hooks-priority', true )
			: ( ( is_array( $payload ) && isset( $payload['hooksPriority'] ) ) ? $payload['hooksPriority'] : 10 );
		return ! empty( $hook_priority ) ? intval( $hook_priority ) : 10;
	}

	/**
	 * Is asset runtime item active.
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $payload    Payload.
	 */
	private static function is_asset_runtime_item_active( $snippet_id, $payload ) {
		$status = is_numeric( $snippet_id )
			? get_post_meta( $snippet_id, 'nxt-code-status', true )
			: ( ( is_array( $payload ) && isset( $payload['status'] ) ) ? $payload['status'] : 0 );
		return (string) $status === '1';
	}

	/**
	 * Resolve asset output.
	 *
	 * @param mixed $asset_type Asset type.
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $payload    Payload.
	 */
	private static function resolve_asset_output( $asset_type, $snippet_id, $payload ) {
		$raw = '';

		if ( $asset_type === 'html' ) {
			if ( is_array( $payload ) ) {
				if ( ! empty( $payload['file_path'] ) && file_exists( $payload['file_path'] ) ) {
					ob_start();
					if ( class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
						Nexter_Code_Snippets_File_Based::safe_include_file( $payload['file_path'] );
					} else {
						$file_path   = wp_normalize_path( $payload['file_path'] );
						$storage_dir = wp_normalize_path( WP_CONTENT_DIR . '/nexter-snippet-data' );
						if ( strpos( $file_path, $storage_dir ) === 0 && substr( $file_path, -4 ) === '.php' ) {
							require_once $file_path;
						}
					}
					$raw = ob_get_clean();
				}
			} elseif ( is_string( $payload ) ) {
				$raw = $payload;
			}
			return $raw;
		}

		if ( is_array( $payload ) ) {
			$file_path = isset( $payload['file_path'] ) ? $payload['file_path'] : '';
			if ( ! empty( $file_path ) && is_readable( $file_path ) && class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
				$file_based    = new Nexter_Code_Snippets_File_Based();
				$file_contents = file_get_contents( $file_path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reads a local file; WP_Filesystem not needed.
				if ( $file_contents !== false ) {
					$raw = $file_based->parseBlock( $file_contents, true );
				}
			}
		} elseif ( is_string( $payload ) ) {
			$raw      = $payload;
			$compress = is_numeric( $snippet_id ) ? get_post_meta( $snippet_id, 'nxt-code-compresscode', true ) : false;
			if ( ! empty( $compress ) ) {
				$raw = ( $asset_type === 'css' ) ? self::compress_css( $raw ) : self::compress_js( $raw );
			}
		}

		if ( $raw === '' ) {
			return '';
		}

		if ( $asset_type === 'css' ) {
			return '<style id="nexter-snippet-' . esc_attr( $snippet_id ) . '">' . $raw . '</style>';
		}
		if ( $asset_type === 'js' ) {
			return '<script id="nexter-snippet-' . esc_attr( $snippet_id ) . '">' . $raw . '</script>';
		}
		return '';
	}

	/**
	 * Sorted runtime items.
	 *
	 * @param mixed $bucket Bucket.
	 */
	private static function sorted_runtime_items( $bucket ) {
		$items = self::$asset_runtime[ $bucket ];
		if ( empty( $items ) ) {
			return array();
		}
		usort(
			$items,
			function ( $a, $b ) {
				return intval( $a['priority'] ) <=> intval( $b['priority'] );
			}
		);
		return $items;
	}

	/**
	 * Dispatch asset snippet content.
	 *
	 * Security note: see dispatch_php_content(); admin-authored snippet markup is returned as authored.
	 *
	 * @param string $content Content to process.
	 */
	public static function dispatch_asset_content( $content ) {
		if ( empty( self::$asset_runtime['content'] ) || ! is_singular() || ! in_the_loop() || ! is_main_query() ) {
			return $content;
		}
		foreach ( self::sorted_runtime_items( 'content' ) as $item ) {
			if ( ! self::is_asset_runtime_item_active( $item['snippet_id'], $item['payload'] ) ) {
				continue;
			}
			$insert = self::resolve_asset_output( $item['asset_type'], $item['snippet_id'], $item['payload'] );
			if ( $insert === '' ) {
				continue;
			}
			$content = self::handle_content_insertion( $content, $insert, $item['location'], $item['snippet_id'] );
		}
		return $content;
	}

	/**
	 * Dispatch asset excerpt.
	 *
	 * @param mixed $excerpt Excerpt.
	 */
	public static function dispatch_asset_excerpt( $excerpt ) {
		if ( empty( self::$asset_runtime['excerpt'] ) || ( ! is_archive() && ! is_home() ) ) {
			return $excerpt;
		}
		foreach ( self::sorted_runtime_items( 'excerpt' ) as $item ) {
			if ( ! self::is_asset_runtime_item_active( $item['snippet_id'], $item['payload'] ) ) {
				continue;
			}
			$insert = self::resolve_asset_output( $item['asset_type'], $item['snippet_id'], $item['payload'] );
			if ( $insert === '' ) {
				continue;
			}
			if ( $item['location'] === 'insert_before_excerpt' ) {
				$excerpt = $insert . $excerpt;
			} elseif ( $item['location'] === 'insert_after_excerpt' ) {
				$excerpt = $excerpt . $insert;
			}
		}
		return $excerpt;
	}

	/**
	 * Dispatch asset loop.
	 *
	 * @param mixed $post_object Post object.
	 * @param mixed $query       Query.
	 */
	public static function dispatch_asset_loop( $post_object, $query ) {
		if ( empty( self::$asset_runtime['loop'] ) || is_admin() ) {
			return;
		}
		foreach ( self::sorted_runtime_items( 'loop' ) as $item ) {
			if ( ! self::is_asset_runtime_item_active( $item['snippet_id'], $item['payload'] ) ) {
				continue;
			}
			$location   = $item['location'];
			$snippet_id = $item['snippet_id'];
			$insert     = self::resolve_asset_output( $item['asset_type'], $snippet_id, $item['payload'] );
			if ( $insert === '' ) {
				continue;
			}

			if ( $location === 'insert_before_post' ) {
				if ( is_singular() && in_the_loop() && is_main_query() && isset( $post_object->ID ) && get_the_ID() === $post_object->ID ) {
					echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				}
				continue;
			}

			if ( ! is_archive() && ! is_home() ) {
				continue;
			}

			$current_post_index = isset( $query->current_post ) ? intval( $query->current_post ) + 1 : 1;
			$target_post_number = is_numeric( $snippet_id )
				? get_post_meta( $snippet_id, 'nxt-post-number', true )
				: ( ( is_array( $item['payload'] ) && isset( $item['payload']['post_number'] ) ) ? $item['payload']['post_number'] : 1 );
			$target_post_number = max( 1, intval( $target_post_number ) );

			if ( $location === 'before_post' ) {
				echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			} elseif ( $location === 'between_posts' ) {
				if ( $current_post_index > 1 ) {
					echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				}
			} elseif ( $location === 'before_x_post' ) {
				if ( $current_post_index === $target_post_number ) {
					echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				}
			} elseif ( $location === 'after_x_post' ) {
				$execution_key = $snippet_id . '_' . $target_post_number . '_' . $item['asset_type'];
				if ( $current_post_index === ( $target_post_number + 1 ) && empty( self::$asset_runtime['after_x_executed'][ $execution_key ] ) ) {
					self::$asset_runtime['after_x_executed'][ $execution_key ] = true;
					echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				} elseif ( $current_post_index === $target_post_number && isset( $query->post_count ) && ( $query->current_post + 1 ) >= $query->post_count ) {
					self::$asset_runtime['after_x_last_queue'][ $execution_key ] = $insert;
				}
			}
		}
	}

	/**
	 * Dispatch asset loop end.
	 */
	public static function dispatch_asset_loop_end() {
		if ( empty( self::$asset_runtime['after_x_last_queue'] ) ) {
			return;
		}
		foreach ( self::$asset_runtime['after_x_last_queue'] as $insert ) {
			echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		}
		self::$asset_runtime['after_x_last_queue'] = array();
	}

	/**
	 * Dispatch asset header.
	 */
	public static function dispatch_asset_header() {
		if ( empty( self::$asset_runtime['header'] ) ) {
			return;
		}
		foreach ( self::sorted_runtime_items( 'header' ) as $item ) {
			if ( ! self::is_asset_runtime_item_active( $item['snippet_id'], $item['payload'] ) ) {
				continue;
			}
			if ( self::is_archive_based_location( $item['location'] ) && ! is_archive() && ! is_home() ) {
				continue;
			}
			$insert = self::resolve_asset_output( $item['asset_type'], $item['snippet_id'], $item['payload'] );
			if ( $insert !== '' ) {
				echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			}
		}
	}

	/**
	 * Dispatch asset footer.
	 */
	public static function dispatch_asset_footer() {
		if ( empty( self::$asset_runtime['footer'] ) ) {
			return;
		}
		foreach ( self::sorted_runtime_items( 'footer' ) as $item ) {
			if ( ! self::is_asset_runtime_item_active( $item['snippet_id'], $item['payload'] ) ) {
				continue;
			}
			if ( self::is_archive_based_location( $item['location'] ) && ! is_archive() && ! is_home() ) {
				continue;
			}
			$insert = self::resolve_asset_output( $item['asset_type'], $item['snippet_id'], $item['payload'] );
			if ( $insert !== '' ) {
				echo $insert; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			}
		}
	}

	/**
	 * Check if snippet should execute
	 *
	 * @param mixed $snippet_id Snippet id.
	 */
	private static function should_execute_snippet( $snippet_id ) {
		$is_active = get_post_meta( $snippet_id, 'nxt-code-status', true );
		if ( $is_active != '1' ) {
			return false;
		}

		// Check author permissions (security).
		$authorID           = get_post_field( 'post_author', $snippet_id );
		$theAuthorDataRoles = get_userdata( $authorID );
		$theRolesAuthor     = isset( $theAuthorDataRoles->roles ) ? $theAuthorDataRoles->roles : array();

		if ( ! in_array( 'administrator', $theRolesAuthor ) ) { // phpcs:ignore WordPress.PHP.StrictInArray.MissingTrueStrict -- Loose match kept; haystack can mix ints and numeric strings.
			return false;
		}

		// Check PHP execution permission.
		$code_hidden_execute = get_post_meta( $snippet_id, 'nxt-code-php-hidden-execute', true );
		return ( $code_hidden_execute === 'yes' );
	}

	/**
	 * Execute PHP safely
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $code       Code.
	 */
	private static function execute_php_safely( $snippet_id, $code ) {
		if ( class_exists( 'Nexter_Builder_Code_Snippets_Executor' ) ) {
			$result = Nexter_Builder_Code_Snippets_Executor::get_instance()->execute_php_snippet( $code, $snippet_id, false );
			if ( is_wp_error( $result ) ) {
				// Log the error if WP_DEBUG is enabled.
				if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
					error_log( '[Nexter Extension] PHP snippet execution error in page-specific location: ' . $result->get_error_message() ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log -- Intentional diagnostic logging.
				}
			}
		} else {
			// Fallback to direct execution if executor class not available.
			$code = html_entity_decode( htmlspecialchars_decode( $code ) );
			eval( $code ); // phpcs:ignore Generic.PHP.ForbiddenFunctions.Found,Squiz.PHP.Eval.Discouraged -- Code Snippets feature: runs administrator-authored PHP that is validated and gated by capability checks.
		}
	}

	/**
	 * Enqueue CSS for page-specific locations
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $css        Css.
	 * @param mixed $location   Location.
	 */
	public static function enqueue_page_specific_css( $snippet_id, $css, $location ) {
		if ( ! self::is_page_specific_location( $location ) ) {
			return false;
		}

		// Route through shared dispatcher runtime (register hooks once).
		return self::queue_page_specific_asset( 'css', $snippet_id, $css, $location );
	}


	/**
	 * Enqueue JavaScript for page-specific locations
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $js         Js.
	 * @param mixed $location   Location.
	 */
	public static function enqueue_page_specific_js( $snippet_id, $js, $location ) {
		if ( ! self::is_page_specific_location( $location ) ) {
			return false;
		}

		// Route through shared dispatcher runtime (register hooks once).
		return self::queue_page_specific_asset( 'js', $snippet_id, $js, $location );
	}


	/**
	 * Output HTML for page-specific locations
	 *
	 * @param int|mixed $snippet_id Snippet id.
	 * @param mixed     $html       Html.
	 * @param string    $location   Location.
	 *
	 * @return bool
	 */
	public static function output_page_specific_html( $snippet_id, $html, $location ) {
		if ( ! self::is_page_specific_location( $location ) ) {
			return false;
		}

		// Route through shared dispatcher runtime (register hooks once).
		return self::queue_page_specific_asset( 'html', $snippet_id, $html, $location );
	}


	/**
	 * Check if HTML snippet should execute
	 *
	 * @param mixed $snippet_id Snippet id.
	 */
	private static function should_execute_html_snippet( $snippet_id ) {
		$is_active = get_post_meta( $snippet_id, 'nxt-code-status', true );
		return ( $is_active == '1' );
	}

	/**
	 * Register loop-specific hooks
	 *
	 * @param mixed $snippet_id Snippet id.
	 * @param mixed $html       Html.
	 * @param mixed $location   Location.
	 * @param mixed $priority   Priority.
	 */
	private static function register_loop_hooks( $snippet_id, $html, $location, $priority ) {
		static $post_counter = 0;

		switch ( $location ) {
			case 'between_posts':
				add_action(
					'the_post',
					function () use ( $snippet_id, $html, &$post_counter ) {
						if ( $post_counter > 0 ) { // Not the first post.
							$is_active = get_post_meta( $snippet_id, 'nxt-code-status', true );
							if ( $is_active == '1' ) {
								echo apply_filters( 'nexter_html_snippets_executed', $html, $snippet_id ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Snippet code is authored by administrators and must be output as written.
							}
						}
						$post_counter++;
					},
					$priority
				);
				break;

			case 'before_post':
				add_action(
					'the_post',
					function () use ( $snippet_id, $html ) {
						$is_active = get_post_meta( $snippet_id, 'nxt-code-status', true );
						if ( $is_active == '1' ) {
							echo apply_filters( 'nexter_html_snippets_executed', $html, $snippet_id ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Snippet code is authored by administrators and must be output as written.
						}
					},
					$priority - 1
				); // Before the_post.
				break;

			case 'after_post':
				add_action(
					'the_post',
					function () use ( $snippet_id, $html ) {
						$is_active = get_post_meta( $snippet_id, 'nxt-code-status', true );
						if ( $is_active == '1' ) {
							echo apply_filters( 'nexter_html_snippets_executed', $html, $snippet_id ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Snippet code is authored by administrators and must be output as written.
						}
					},
					$priority + 1
				); // After the_post.
				break;
		}
	}

	/**
	 * Insert content at advanced locations (word/percentage based)
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 * @param mixed $location       Location.
	 * @param mixed $snippet_id     Snippet id.
	 */
	private static function insert_content_at_advanced_location( $content, $insert_content, $location, $snippet_id ) {
		// All advanced content locations are Pro features
		// Route them through the Pro plugin filter system.
		return apply_filters( 'nexter_process_pro_content_insertion', $content, $location, $insert_content, $snippet_id );
	}

	/**
	 * Insert content after a specific word count
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 * @param mixed $target_words   Target words.
	 */
	private static function insert_after_word_count( $content, $insert_content, $target_words ) {
		// Split content into words while preserving HTML structure.
		$words              = preg_split( '/(\s+)/', $content, -1, PREG_SPLIT_DELIM_CAPTURE );
		$current_word_count = 0;
		$insert_position    = 0;

		foreach ( $words as $index => $word ) {
			if ( trim( $word ) !== '' && ! preg_match( '/<[^>]*>/', $word ) ) {
				// This is an actual word (not whitespace or HTML tag).
				$word_count_in_segment = str_word_count( wp_strip_all_tags( $word ) );
				$current_word_count   += $word_count_in_segment;

				if ( $current_word_count >= $target_words ) {
					$insert_position = $index;
					break;
				}
			}
		}

		if ( $insert_position > 0 ) {
			// Insert content at the calculated position.
			$before = implode( '', array_slice( $words, 0, $insert_position ) );
			$after  = implode( '', array_slice( $words, $insert_position ) );
			return $before . $insert_content . $after;
		}

		// If target word count not reached, append at the end.
		return $content . $insert_content;
	}

	/**
	 * Insert content at regular word intervals throughout the content
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 * @param mixed $word_interval  Word interval.
	 */
	private static function insert_every_word_count( $content, $insert_content, $word_interval ) {
		// Split content into words while preserving HTML structure.
		$words              = preg_split( '/(\s+)/', $content, -1, PREG_SPLIT_DELIM_CAPTURE );
		$current_word_count = 0;
		$insertions_made    = 0;
		$result_words       = array();

		foreach ( $words as $index => $word ) {
			$result_words[] = $word;

			if ( trim( $word ) !== '' && ! preg_match( '/<[^>]*>/', $word ) ) {
				// This is an actual word (not whitespace or HTML tag).
				$word_count_in_segment = str_word_count( wp_strip_all_tags( $word ) );
				$current_word_count   += $word_count_in_segment;

				// Check if we've reached the interval.
				if ( $current_word_count >= $word_interval * ( $insertions_made + 1 ) ) {
					$result_words[] = $insert_content;
					++$insertions_made;
				}
			}
		}

		return implode( '', $result_words );
	}

	/**
	 * Insert content before first paragraph
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 */
	private static function insert_before_first_paragraph( $content, $insert_content ) {
		// Look for the first <p> tag.
		if ( preg_match( '/<p\b[^>]*>/i', $content, $matches, PREG_OFFSET_CAPTURE ) ) {
			$insert_position = $matches[0][1];
			return substr( $content, 0, $insert_position ) . $insert_content . substr( $content, $insert_position );
		}

		// If no paragraph found, prepend to content.
		return $insert_content . $content;
	}

	/**
	 * Insert content after first paragraph
	 *
	 * @param mixed $content        Content.
	 * @param mixed $insert_content Insert content.
	 */
	private static function insert_after_first_paragraph( $content, $insert_content ) {
		// Look for the first complete <p>...</p> block.
		if ( preg_match( '/<p\b[^>]*>.*?<\/p>/si', $content, $matches, PREG_OFFSET_CAPTURE ) ) {
			$insert_position = $matches[0][1] + strlen( $matches[0][0] );
			return substr( $content, 0, $insert_position ) . $insert_content . substr( $content, $insert_position );
		}

		// If no paragraph found, append to content.
		return $content . $insert_content;
	}

	/**
	 * Compress CSS by removing comments and extra whitespace
	 *
	 * @param mixed $css Css.
	 */
	private static function compress_css( $css ) {
		// Remove comments.
		$css = preg_replace( '!/\*[^*]*\*+([^/][^*]*\*+)*/!', '', $css );
		// Remove unnecessary whitespace.
		$css = str_replace( array( "\r\n", "\r", "\n", "\t", '  ', '    ', '    ' ), '', $css );
		return trim( $css );
	}

	/**
	 * Compress JavaScript by removing comments and extra whitespace
	 *
	 * @param mixed $js Js.
	 */
	private static function compress_js( $js ) {
		// Remove single-line comments (but preserve URLs).
		$js = preg_replace( '/(?<![:\'])\/\/.*$/m', '', $js );
		// Remove multi-line comments.
		$js = preg_replace( '/\/\*[\s\S]*?\*\//', '', $js );
		// Remove unnecessary whitespace.
		$js = preg_replace( '/\s+/', ' ', $js );
		return trim( $js );
	}

	/**
	 * Check if snippet should be skipped due to schedule restrictions
	 * Uses the same logic as the main system
	 *
	 * @param mixed $snippet_id Snippet id.
	 */
	private static function should_skip_due_to_schedule_restrictions( $snippet_id ) {
		// Check if Pro plugin is available for schedule restrictions.
		if ( defined( 'NXT_PRO_EXT' ) && function_exists( 'apply_filters' ) ) {
			$should_skip = apply_filters( 'nexter_check_pro_schedule_restrictions', false, $snippet_id );
			return $should_skip;
		}

		// If no Pro plugin, no schedule restrictions to check.
		return false;
	}
}
