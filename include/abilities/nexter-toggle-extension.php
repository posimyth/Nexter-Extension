<?php
/**
 * Ability: Toggle a Nexter Extension module on/off.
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
	'nexter/toggle-extension',
	array(
		'label'               => __( 'Toggle Nexter Extension', 'nexter-extension' ),
		'description'         => __(
			'Enables or disables a specific Nexter Extension module by key name. Use nexter/list-extensions to see available module keys.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'key'     => array(
					'type'        => 'string',
					'description' => 'The extension module key (from nexter/list-extensions).',
					'minLength'   => 1,
				),
				'enabled' => array(
					'type'        => 'boolean',
					'description' => 'Set to true to enable, false to disable. Omit to toggle.',
				),
			),
			'required'             => array( 'key' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'    => array( 'type' => 'boolean' ),
				'new_status' => array( 'type' => 'string' ),
				'message'    => array( 'type' => 'string' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_toggle_extension',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Toggles a Nexter Extension module on or off.',
						'The key must match one from nexter/list-extensions.',
						'CAUTION: Disabling some modules may affect site functionality.',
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
 * Nexter mcp toggle extension.
 *
 * @param array $input Input.
 */
function nexter_mcp_toggle_extension( array $input ): array {
	$key = sanitize_text_field( $input['key'] ?? '' );

	if ( empty( $key ) ) {
		return array(
			'success' => false,
			'error'   => 'Extension key is required.',
		);
	}

	$options = get_option( 'nexter_extra_ext_options', array() );
	if ( ! is_array( $options ) ) {
		$options = array();
	}

	if ( ! array_key_exists( $key, $options ) ) {
		return array(
			'success' => false,
			'error'   => 'Unknown extension key: ' . $key . '. Use nexter/list-extensions to see available keys.',
		);
	}

	// Some modules store an array (switch plus saved values). Only its switch may change:
	// replacing the entry would drop flags such as the snippet migration marker.
	$is_structured = is_array( $options[ $key ] );
	$current       = $is_structured
		? ! empty( $options[ $key ]['switch'] )
		: ( $options[ $key ] === '1' || $options[ $key ] === 1 || $options[ $key ] === true );

	if ( isset( $input['enabled'] ) ) {
		$new_enabled = (bool) $input['enabled'];
	} else {
		$new_enabled = ! $current;
	}

	if ( $is_structured ) {
		$options[ $key ]['switch'] = $new_enabled;
	} else {
		$options[ $key ] = $new_enabled ? '1' : '';
	}
	update_option( 'nexter_extra_ext_options', $options );

	$status_label = $new_enabled ? 'enabled' : 'disabled';

	return array(
		'success'    => true,
		'new_status' => $new_enabled ? '1' : '0',
		'message'    => 'Extension "' . $key . '" ' . $status_label . ' successfully.',
	);
}
