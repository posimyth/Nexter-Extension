<?php
/**
 * Ability: List all Nexter Extension modules and their status.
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
	'nexter/list-extensions',
	array(
		'label'               => __( 'List Nexter Extensions', 'nexter-extension' ),
		'description'         => __(
			'Lists all available Nexter Extension modules with their activation status, showing which features are enabled or disabled.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'status' => array(
					'type'        => 'string',
					'description' => 'Filter by status: "active", "inactive", or empty for all.',
					'enum'        => array( '', 'active', 'inactive' ),
				),
			),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'    => array( 'type' => 'boolean' ),
				'total'      => array( 'type' => 'integer' ),
				'extensions' => array( 'type' => 'object' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_list_extensions',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'read',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Lists all Nexter Extension modules and their enabled/disabled status.',
						'The extension options are stored in the nexter_extra_ext_options option.',
						'Use nexter/toggle-extension to enable or disable specific modules.',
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
 * Nexter mcp list extensions.
 *
 * @param array $input Input.
 */
function nexter_mcp_list_extensions( array $input ): array {
	$options = get_option( 'nexter_extra_ext_options', array() );

	if ( ! is_array( $options ) ) {
		$options = array();
	}

	$status_filter = $input['status'] ?? '';

	if ( ! empty( $status_filter ) ) {
		$filtered = array();
		foreach ( $options as $key => $value ) {
			$is_active = ( $value === '1' || $value === 1 || $value === true );
			if ( $status_filter === 'active' && $is_active ) {
				$filtered[ $key ] = $value;
			} elseif ( $status_filter === 'inactive' && ! $is_active ) {
				$filtered[ $key ] = $value;
			}
		}
		$options = $filtered;
	}

	return array(
		'success'    => true,
		'total'      => count( $options ),
		'extensions' => $options,
	);
}
