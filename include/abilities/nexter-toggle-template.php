<?php
/**
 * Ability: Toggle a Nexter Theme Builder template active/inactive.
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
	'nexter/toggle-template-builder',
	array(
		'label'               => __( 'Toggle Theme Builder Template', 'nexter-extension' ),
		'description'         => __(
			'Enables or disables a Nexter Theme Builder template. Can explicitly set active/inactive or toggle current state.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'id'     => array(
					'type'        => 'integer',
					'description' => 'The template post ID.',
					'minimum'     => 1,
				),
				'status' => array(
					'type'        => 'integer',
					'description' => 'Set explicit status: 1 = active, 0 = inactive. Omit to toggle.',
					'enum'        => array( 0, 1 ),
				),
			),
			'required'             => array( 'id' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'    => array( 'type' => 'boolean' ),
				'new_status' => array( 'type' => 'integer' ),
				'message'    => array( 'type' => 'string' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_toggle_template_builder',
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
						'Toggles a template between active (1) and inactive (0).',
						'Pass status=1 to activate, status=0 to deactivate, or omit to toggle.',
						'CAUTION: Activating a header/footer template affects the live site.',
					)
				),
				'readonly'     => false,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

/**
 * Nexter mcp toggle template builder.
 *
 * @param array $input Input.
 */
function nexter_mcp_toggle_template_builder( array $input ): array {
	$post_id = (int) ( $input['id'] ?? 0 );

	$post = get_post( $post_id );
	if ( ! $post || $post->post_type !== 'nxt_builder' ) {
		return array(
			'success' => false,
			'error'   => 'Template not found with ID: ' . $post_id,
		);
	}

	$current = (int) ( get_post_meta( $post_id, 'nxt_build_status', true ) ?: 0 ); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.

	if ( isset( $input['status'] ) ) {
		$new_status = (int) $input['status'];
	} else {
		$new_status = ( $current === 1 ) ? 0 : 1;
	}

	update_post_meta( $post_id, 'nxt_build_status', (string) $new_status );

	// Update cache.
	$get_data = get_option( 'nxt-build-get-data', array() );
	if ( ! is_array( $get_data ) ) {
		$get_data = array();
	}
	$get_data['saved'] = time();
	update_option( 'nxt-build-get-data', $get_data, false );

	$status_label = ( $new_status === 1 ) ? 'activated' : 'deactivated';

	return array(
		'success'    => true,
		'new_status' => $new_status,
		'message'    => 'Template "' . $post->post_title . '" ' . $status_label . ' successfully.',
	);
}
