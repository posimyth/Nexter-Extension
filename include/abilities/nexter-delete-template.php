<?php // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.ShortPrefixPassed -- nxt is the plugin's established prefix.
/**
 * Ability: Delete a Nexter Theme Builder template.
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
	'nexter/delete-template-builder',
	array(
		'label'               => __( 'Delete Theme Builder Template', 'nexter-extension' ),
		'description'         => __(
			'Permanently deletes a Nexter Theme Builder template by post ID. This action cannot be undone.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'id' => array(
					'type'        => 'integer',
					'description' => 'The template post ID to delete.',
					'minimum'     => 1,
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
		'execute_callback'    => 'nexter_mcp_delete_template_builder',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => true,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Permanently deletes a theme builder template.',
						'WARNING: This cannot be undone. The template and all its meta data will be removed.',
						'Use nexter/list-templates-builder to find the template ID first.',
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
 * Nexter mcp delete template builder.
 *
 * @param array $input Input.
 */
function nexter_mcp_delete_template_builder( array $input ): array {
	$post_id = (int) ( $input['id'] ?? 0 );

	$post = get_post( $post_id );
	if ( ! $post || $post->post_type !== 'nxt_builder' ) {
		return array(
			'success' => false,
			'error'   => 'Template not found with ID: ' . $post_id,
		);
	}

	$title = $post->post_title;

	$deleted = wp_delete_post( $post_id, true );
	if ( ! $deleted ) {
		return array(
			'success' => false,
			'error'   => 'Failed to delete template.',
		);
	}

	// Update cache.
	$get_data = get_option( 'nxt-build-get-data', array() );
	if ( ! is_array( $get_data ) ) {
		$get_data = array();
	}
	$get_data['saved'] = time();
	update_option( 'nxt-build-get-data', $get_data, false );

	return array(
		'success' => true,
		'message' => 'Template "' . $title . '" deleted permanently.',
	);
}
