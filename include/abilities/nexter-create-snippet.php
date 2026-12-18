<?php
/**
 * Ability: Create a new Nexter Extension code snippet.
 *
 * @package Nexter Extensions
 */

declare(strict_types=1);

if ( ! function_exists( 'nexter_snippet_map_location' ) ) {
	/**
	 * Translate a documented location name into the one the runtime recognises.
	 *
	 * Values this API documents (front-end, header-css, header-js, ...) are all rejected by
	 * Nexter_Global_Code_Handler::is_global_location(), so without this a snippet created here
	 * saved correctly and then never executed.
	 *
	 * An unmapped value used to be stored verbatim, which left that same failure reachable by
	 * any name not in the table below — a near miss like "footer", "frontend" or "Site_Header"
	 * saved cleanly and never ran, with nothing to show why. The result is now checked against
	 * the runtime's own list, and anything it would reject falls back to the documented default
	 * for the snippet type, so a snippet can no longer be stored in a place that never runs.
	 *
	 * @param string $location Incoming location.
	 * @param string $type     Snippet type ('php', 'css', 'javascript', 'htmlmixed'), for the fallback.
	 * @return string A location Nexter_Global_Code_Handler will actually run.
	 */
	function nexter_snippet_map_location( $location, $type = '' ) {
		$map = array(
			'front-end'    => 'frontend_only',
			'admin'        => 'admin_only',
			'global'       => 'run_everywhere',
			'wp_head'      => 'site_header',
			'wp_body_open' => 'site_body',
			'wp_footer'    => 'site_footer',
			'header-css'   => 'site_header',
			'footer-css'   => 'site_footer',
			'header-js'    => 'site_header',
			'footer-js'    => 'site_footer',
			'header-html'  => 'site_header',
			'footer-html'  => 'site_footer',
		);

		$location = strtolower( trim( (string) $location ) );

		// Callers spell the legacy names with either separator, so front_end and front-end both
		// have to land. Only the lookup is normalised; a value that is already valid is untouched.
		$lookup = str_replace( '_', '-', $location );
		foreach ( $map as $legacy => $runtime ) {
			if ( str_replace( '_', '-', $legacy ) === $lookup ) {
				$location = $runtime;
				break;
			}
		}

		// A runtime location spelled with hyphens (site-header) is the same place, so try that
		// form too rather than dropping the caller's intent and using the type default.
		foreach ( array( $location, str_replace( '-', '_', $location ) ) as $candidate ) {
			if ( class_exists( 'Nexter_Global_Code_Handler' ) && Nexter_Global_Code_Handler::is_global_location( $candidate ) ) {
				return $candidate;
			}
		}

		// Same defaults the dashboard uses, so a corrected snippet lands where a hand-made one does.
		$defaults = array(
			'php'        => 'run_everywhere',
			'css'        => 'site_header',
			'javascript' => 'site_header',
			'htmlmixed'  => 'site_header',
		);

		return isset( $defaults[ $type ] ) ? $defaults[ $type ] : 'site_header';
	}
}

if ( ! defined( 'ABSPATH' ) ) {
	exit();
}

// The Abilities API arrived in WordPress 6.9; older sites skip this file.
if ( ! function_exists( 'wp_register_ability' ) ) {
	return;
}

wp_register_ability(
	'nexter/create-snippet',
	array(
		'label'               => __( 'Create Code Snippet', 'nexter-extension' ),
		'description'         => __(
			'Creates a new Nexter Extension code snippet. Supports PHP, CSS, JavaScript, and HTML snippet types with configurable insertion locations, conditions, scheduling, and display rules.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'name'               => array(
					'type'        => 'string',
					'description' => 'Name/title for the snippet.',
					'minLength'   => 1,
				),
				'code'               => array(
					'type'        => 'string',
					'description' => 'The source code. For PHP snippets, do NOT include opening <?php tag.',
				),
				'type'               => array(
					'type'        => 'string',
					'description' => 'Code language type.',
					'enum'        => array( 'php', 'css', 'javascript', 'htmlmixed' ),
					'default'     => 'php',
				),
				'description'        => array(
					'type'        => 'string',
					'description' => 'Brief description of what the snippet does.',
				),
				'tags'               => array(
					'type'        => 'array',
					'items'       => array( 'type' => 'string' ),
					'description' => 'Tags for categorizing the snippet.',
				),
				'status'             => array(
					'type'        => 'integer',
					'description' => '1 = active (enabled), 0 = inactive (disabled). Default: 0.',
					'enum'        => array( 0, 1 ),
					'default'     => 0,
				),
				'insertion'          => array(
					'type'        => 'string',
					'description' => 'Insertion method: auto or shortcode.',
					'enum'        => array( 'auto', 'shortcode' ),
					'default'     => 'auto',
				),
				'location'           => array(
					'type'        => 'string',
					'description' => 'Where to run: site_header, site_body, site_footer, admin_header, admin_footer, run_everywhere, frontend_only, admin_only. Defaults to site_header for css/javascript/htmlmixed and run_everywhere for php. Legacy names (front-end, global, header-css, footer-js, ...) are still accepted and mapped.',
				),
				'code_execute'       => array(
					'type'        => 'string',
					'description' => 'Execution scope: global, front-end, admin.',
					'default'     => 'global',
				),
				'priority'           => array(
					'type'        => 'integer',
					'description' => 'Execution priority (lower = earlier). Default: 10.',
					'default'     => 10,
				),
				'start_date'         => array(
					'type'        => 'string',
					'description' => 'Schedule start date (ISO format).',
				),
				'end_date'           => array(
					'type'        => 'string',
					'description' => 'Schedule end date (ISO format).',
				),
				'include_rules'      => array(
					'type'        => 'array',
					'description' => 'Include display rules array.',
				),
				'exclude_rules'      => array(
					'type'        => 'array',
					'description' => 'Exclude display rules array.',
				),
				'php_hidden_execute' => array(
					'type'        => 'string',
					'description' => 'Whether PHP runs hidden (no output): yes or no.',
					'enum'        => array( 'yes', 'no' ),
					'default'     => 'no',
				),
			),
			'required'             => array( 'name', 'type' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success' => array( 'type' => 'boolean' ),
				'id'      => array(
					'type'        => 'string',
					'description' => 'The ID of the newly created snippet.',
				),
				'message' => array( 'type' => 'string' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_create_snippet',
		'permission_callback' => 'nexter_mcp_code_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Creates a new code snippet in Nexter Extension.',
						'IMPORTANT: For PHP code, do NOT include <?php opening tag — it is added automatically.',
						'The snippet is created as inactive (status=0) by default. Use nexter/toggle-snippet to activate.',
						'Supported types: php, css, javascript, htmlmixed.',
					)
				),
				'readonly'     => false,
				'destructive'  => false,
				'idempotent'   => false,
			),
		),
	)
);

/**
 * Nexter mcp create snippet.
 *
 * @param array $input Input.
 */
function nexter_mcp_create_snippet( array $input ): array {
	if ( ! class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
		return array(
			'success' => false,
			'error'   => 'Nexter Extension code snippets not available.',
		);
	}

	$name = sanitize_text_field( $input['name'] ?? '' );
	if ( empty( $name ) ) {
		return array(
			'success' => false,
			'error'   => 'Snippet name is required.',
		);
	}

	$type = sanitize_text_field( $input['type'] ?? 'php' );
	if ( ! in_array( $type, array( 'php', 'css', 'javascript', 'htmlmixed' ), true ) ) {
		return array(
			'success' => false,
			'error'   => 'Invalid type. Must be: php, css, javascript, or htmlmixed.',
		);
	}

	$code = $input['code'] ?? '';

	if ( $type === 'php' && preg_match( '/^<\?php/', $code ) ) {
		return array(
			'success' => false,
			'error'   => 'PHP code must NOT start with <?php — it is added automatically.',
		);
	}

	$file_based  = new Nexter_Code_Snippets_File_Based();
	$storage_dir = Nexter_Code_Snippets_File_Based::getfileDir();

	if ( empty( $storage_dir ) ) {
		return array(
			'success' => false,
			'error'   => 'Snippet storage directory not available.',
		);
	}

	if ( ! is_dir( $storage_dir ) ) {
		wp_mkdir_p( $storage_dir );
	}

	// Generate filename.
	$existing_files = glob( $storage_dir . '/*.php' );
	$file_count     = is_array( $existing_files ) ? count( $existing_files ) : 0;
	if ( $file_count < 1 ) {
		$file_count = 1;
	}
	$name_arr = explode( ' ', $name );
	if ( count( $name_arr ) > 4 ) {
		$name_arr = array_slice( $name_arr, 0, 4 );
	}
	$file_title = sanitize_title( implode( ' ', $name_arr ), 'snippet' );
	$file_name  = $file_count . '-' . $file_title . '.php';
	$file_name  = sanitize_file_name( $file_name );
	$file_path  = $storage_dir . '/' . $file_name;

	// Avoid collision.
	while ( is_file( $file_path ) ) {
		++$file_count;
		$file_name = $file_count . '-' . $file_title . '.php';
		$file_name = sanitize_file_name( $file_name );
		$file_path = $storage_dir . '/' . $file_name;
	}

	$tags = array();
	if ( isset( $input['tags'] ) && is_array( $input['tags'] ) ) {
		$tags = array_map( 'sanitize_text_field', $input['tags'] );
	}

	// Set default location if not provided.
	$location = sanitize_text_field( $input['location'] ?? '' );
	if ( empty( $location ) ) {
		// Same defaults the dashboard uses, so an AI-created snippet lands where a hand-made one does.
		$defaults = array(
			'php'        => 'run_everywhere',
			'css'        => 'site_header',
			'javascript' => 'site_header',
			'htmlmixed'  => 'site_header',
		);
		$location = $defaults[ $type ] ?? '';
	}

	$location = nexter_snippet_map_location( $location, $type );

	$condition = array(
		'status'             => isset( $input['status'] ) ? (int) $input['status'] : 0,
		'priority'           => isset( $input['priority'] ) ? (int) $input['priority'] : 10,
		'insertion'          => sanitize_text_field( $input['insertion'] ?? 'auto' ),
		'location'           => $location,
		'code-execute'       => sanitize_text_field( $input['code_execute'] ?? 'global' ),
		'css_selector'       => '',
		'element_index'      => 0,
		'compresscode'       => false,
		'on_ajax_work'       => false,
		'startDate'          => sanitize_text_field( $input['start_date'] ?? '' ),
		'endDate'            => sanitize_text_field( $input['end_date'] ?? '' ),
		'shortcodeattr'      => array(),
		'customname'         => '',
		'in-sub-rule'        => $input['include_rules'] ?? array(),
		'ex-sub-rule'        => $input['exclude_rules'] ?? array(),
		'smart-logic'        => array(),
		'php-hidden-execute' => sanitize_text_field( $input['php_hidden_execute'] ?? 'no' ),
	);

	$meta_data = array(
		'name'        => $name,
		'description' => sanitize_textarea_field( $input['description'] ?? '' ),
		'tags'        => $tags,
		'type'        => $type,
		'status'      => 'publish',
		'created_by'  => get_current_user_id(),
		'created_at'  => gmdate( 'Y-m-d H:i:s' ),
		'updated_at'  => gmdate( 'Y-m-d H:i:s' ),
		'updated_by'  => get_current_user_id(),
		'condition'   => $condition,
	);

	// Build file content.
	$doc_block = '<?php' . PHP_EOL . '// <Internal Start>' . PHP_EOL . '/*' . PHP_EOL . '*';
	foreach ( $meta_data as $key => $value ) {
		if ( is_array( $value ) ) {
			$value = wp_json_encode( $value );
		}
		$safe_val   = str_replace( array( '*/', PHP_EOL ), array( '* /', ' ' ), (string) $value );
		$doc_block .= PHP_EOL . '* @' . $key . ': ' . $safe_val;
	}
	$doc_block .= PHP_EOL . '*/' . PHP_EOL . '?>' . PHP_EOL;
	$doc_block .= '<?php if (!defined("ABSPATH")) { return;} // <Internal End> ?>' . PHP_EOL;

	if ( $type === 'php' ) {
		$code = '<?php' . PHP_EOL . $code;
	}

	$full_content = $doc_block . $code;

	$result = file_put_contents( $file_path, $full_content ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writes a local plugin-managed file; WP_Filesystem not needed.
	if ( $result === false ) {
		return array(
			'success' => false,
			'error'   => 'Failed to write snippet file.',
		);
	}

	$file_based->snippetIndexData();

	$get_data = get_option( 'nxt-build-get-data' );
	if ( ! empty( $get_data ) && is_array( $get_data ) ) {
		$get_data['saved'] = time();
		update_option( 'nxt-build-get-data', $get_data, false );
	}

	$id = preg_replace( '/\.php$/', '', $file_name );

	return array(
		'success' => true,
		'id'      => $id,
		'message' => 'Snippet "' . $name . '" created successfully.',
	);
}
