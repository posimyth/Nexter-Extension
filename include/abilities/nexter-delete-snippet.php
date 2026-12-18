<?php
/**
 * Ability: Delete a Nexter Extension code snippet.
 *
 * @package Nexter Extensions
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit();
}

// The Abilities API arrived in WordPress 6.9; older sites skip this file.
if ( ! function_exists( 'wp_register_ability' ) ) {
	return;
}

wp_register_ability(
	'nexter/delete-snippet',
	array(
		'label'               => __( 'Delete Code Snippet', 'nexter-extension' ),
		'description'         => __(
			'Permanently deletes a Nexter Extension code snippet by ID. This removes the snippet file from the filesystem and updates the index. This action cannot be undone.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'id' => array(
					'type'        => 'string',
					'description' => 'The snippet ID to delete (from nexter/list-snippets).',
					'minLength'   => 1,
				),
			),
			'required'             => array( 'id' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success' => array( 'type' => 'boolean' ),
				'message' => array( 'type' => 'string' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_delete_snippet',
		'permission_callback' => 'nexter_mcp_code_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => true,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'DESTRUCTIVE: Permanently deletes a code snippet. This cannot be undone.',
						'Always confirm with the user before deleting.',
						'Use nexter/list-snippets to verify the correct snippet ID.',
					)
				),
				'readonly'     => false,
				'destructive'  => true,
				'idempotent'   => true,
			),
		),
	)
);

/**
 * Nexter mcp delete snippet.
 *
 * @param array $input Input.
 */
function nexter_mcp_delete_snippet( array $input ): array {
	if ( ! class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
		return array(
			'success' => false,
			'error'   => 'Nexter Extension code snippets not available.',
		);
	}

	$id = preg_replace( '/[^a-zA-Z0-9_-]/', '', $input['id'] ?? '' );
	if ( empty( $id ) ) {
		return array(
			'success' => false,
			'error'   => 'Snippet ID is required.',
		);
	}

	$file_based  = new Nexter_Code_Snippets_File_Based();
	$storage_dir = Nexter_Code_Snippets_File_Based::getfileDir();

	if ( empty( $storage_dir ) || ! is_dir( $storage_dir ) ) {
		return array(
			'success' => false,
			'error'   => 'Snippet storage directory not available.',
		);
	}

	$file_path = wp_normalize_path( $storage_dir . '/' . $id . '.php' );

	$real_storage = realpath( $storage_dir );
	if ( ! $real_storage ) {
		return array(
			'success' => false,
			'error'   => 'Storage directory validation failed.',
		);
	}

	if ( ! is_file( $file_path ) ) {
		return array(
			'success' => false,
			'error'   => 'Snippet not found: ' . $id,
		);
	}

	$real_file = realpath( $file_path );
	if ( ! $real_file || strpos( $real_file, $real_storage ) !== 0 ) {
		return array(
			'success' => false,
			'error'   => 'Invalid file path detected.',
		);
	}

	$data         = $file_based->get_all_snippets( array(), $id, false );
	$snippet_name = ( isset( $data['meta']['name'] ) ) ? $data['meta']['name'] : $id;

	wp_delete_file( $file_path );
	if ( file_exists( $file_path ) ) {
		return array(
			'success' => false,
			'error'   => 'Failed to delete snippet file.',
		);
	}

	$file_based->snippetIndexData();

	$get_data = get_option( 'nxt-build-get-data' );
	if ( ! empty( $get_data ) && is_array( $get_data ) ) {
		$get_data['saved'] = time();
		update_option( 'nxt-build-get-data', $get_data, false );
	}

	return array(
		'success' => true,
		'message' => 'Snippet "' . $snippet_name . '" deleted successfully.',
	);
}
