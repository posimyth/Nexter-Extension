<?php
/**
 * Ability: List all Nexter Extension code snippets.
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
	'nexter/list-snippets',
	array(
		'label'               => __( 'List Code Snippets', 'nexter-extension' ),
		'description'         => __(
			'Lists all Nexter Extension code snippets with metadata including name, type (php/css/javascript/html), status (active/inactive), tags, description, insertion location, and priority. Returns snippets sorted newest-first.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'type'   => array(
					'type'        => 'string',
					'description' => 'Filter by code type: php, css, javascript, or htmlmixed. Leave empty for all.',
					'enum'        => array( 'php', 'css', 'javascript', 'htmlmixed', '' ),
				),
				'status' => array(
					'type'        => 'string',
					'description' => 'Filter by activation status: active (enabled), inactive (disabled), or all.',
					'enum'        => array( 'active', 'inactive', 'all', '' ),
				),
			),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'  => array( 'type' => 'boolean' ),
				'total'    => array(
					'type'        => 'integer',
					'description' => 'Total number of snippets returned.',
				),
				'snippets' => array(
					'type'  => 'array',
					'items' => array(
						'type'       => 'object',
						'properties' => array(
							'id'           => array( 'type' => 'string' ),
							'name'         => array( 'type' => 'string' ),
							'description'  => array( 'type' => 'string' ),
							'type'         => array( 'type' => 'string' ),
							'tags'         => array(
								'type'  => 'array',
								'items' => array( 'type' => 'string' ),
							),
							'status'       => array(
								'type'        => 'integer',
								'description' => '1 = active, 0 = inactive',
							),
							'code_execute' => array(
								'type'        => 'string',
								'description' => 'Execution scope: global, front-end, admin, etc.',
							),
							'priority'     => array( 'type' => 'integer' ),
							'last_updated' => array( 'type' => 'string' ),
						),
					),
				),
			),
		),
		'execute_callback'    => 'nexter_mcp_list_snippets',
		'permission_callback' => 'nexter_mcp_snippet_permission_callback',
		'meta'                => array(
			'mode'           => 'read',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Returns all Nexter Extension code snippets.',
						'Each snippet includes: id, name, description, type, tags, status (1=active, 0=inactive), code_execute scope, priority, and last_updated.',
						'Use the snippet id with nexter/get-snippet to retrieve full code content.',
					)
				),
				'readonly'     => true,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

/**
 * Nexter mcp list snippets.
 *
 * @param array $input Input.
 */
function nexter_mcp_list_snippets( array $input ): array {
	if ( ! class_exists( 'Nexter_Code_Snippets_File_Based' ) ) {
		return array(
			'success'  => false,
			'total'    => 0,
			'snippets' => array(),
			'error'    => 'Nexter Extension code snippets not available.',
		);
	}

	$file_based   = new Nexter_Code_Snippets_File_Based();
	$all_snippets = $file_based->getListCode( true );

	$type_filter   = isset( $input['type'] ) ? trim( (string) $input['type'] ) : '';
	$status_filter = isset( $input['status'] ) ? trim( (string) $input['status'] ) : '';

	$result = array();
	foreach ( $all_snippets as $snippet ) {
		if ( ! empty( $type_filter ) && isset( $snippet['type'] ) && $snippet['type'] !== $type_filter ) {
			continue;
		}

		$is_active = isset( $snippet['status'] ) ? (int) $snippet['status'] : 0;
		if ( $status_filter === 'active' && $is_active !== 1 ) {
			continue;
		}
		if ( $status_filter === 'inactive' && $is_active !== 0 ) {
			continue;
		}

		$result[] = array(
			'id'           => $snippet['id'] ?? '',
			'name'         => $snippet['name'] ?? '',
			'description'  => $snippet['description'] ?? '',
			'type'         => $snippet['type'] ?? '',
			'tags'         => $snippet['tags'] ?? array(),
			'status'       => $is_active,
			'code_execute' => $snippet['code-execute'] ?? 'global',
			'priority'     => $snippet['priority'] ?? 10,
			'last_updated' => $snippet['last_updated'] ?? '',
		);
	}

	return array(
		'success'  => true,
		'total'    => count( $result ),
		'snippets' => $result,
	);
}
