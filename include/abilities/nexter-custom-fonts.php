<?php
/**
 * Abilities: Get/Update Custom Font Upload settings.
 *
 * @package Nexter Extensions
 */

declare(strict_types=1);
if ( ! defined( 'ABSPATH' ) ) {
	exit(); }

// The Abilities API arrived in WordPress 6.9; older sites skip this file.
if ( ! function_exists( 'wp_register_ability' ) ) {
	return;
}

wp_register_ability(
	'nexter/get-custom-fonts',
	array(
		'label'               => __( 'Get Custom Fonts Settings', 'nexter-extension' ),
		'description'         => __( 'Retrieves uploaded custom fonts configuration including font names, file IDs, and weight variations.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_get_custom_fonts',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'read',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => 'Returns custom uploaded fonts with names, media attachment IDs, and weight/style variations (400, 700, 400i, etc.).',
				'readonly'     => true,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

wp_register_ability(
	'nexter/update-custom-fonts',
	array(
		'label'               => __( 'Update Custom Fonts Settings', 'nexter-extension' ),
		'description'         => __( 'Updates custom font upload feature: enable/disable and configure font families with weight variations.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'enabled' => array(
					'type'        => 'boolean',
					'description' => 'Enable/disable custom font upload feature.',
				),
				'fonts'   => array(
					'type'        => 'array',
					'description' => 'Array of font configurations. Each font has simplefont and/or variablefont data.',
					'items'       => array( 'type' => 'object' ),
				),
			),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_update_custom_fonts',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => 'Updates custom fonts. Font files must be uploaded to Media Library first (WOFF2/TTF/OTF). Pass attachment IDs in the fonts array.',
				'readonly'     => false,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

/**
 * Nexter mcp get custom fonts.
 *
 * @param array $input Input.
 */
function nexter_mcp_get_custom_fonts( array $input ): array { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
	$ext = get_option( 'nexter_extra_ext_options', array() );
	if ( ! is_array( $ext ) ) {
		$ext = array(); }

	$feature = $ext['custom-upload-font'] ?? array();

	return array(
		'success' => true,
		'enabled' => ! empty( $feature['switch'] ),
		'fonts'   => $feature['values'] ?? array(),
	);
}

/**
 * Nexter mcp update custom fonts.
 *
 * @param array $input Input.
 */
function nexter_mcp_update_custom_fonts( array $input ): array {
	$ext = get_option( 'nexter_extra_ext_options', array() );
	if ( ! is_array( $ext ) ) {
		$ext = array(); }

	if ( ! isset( $ext['custom-upload-font'] ) ) {
		$ext['custom-upload-font'] = array(
			'switch' => false,
			'values' => array(),
		);
	}

	if ( isset( $input['enabled'] ) ) {
		$ext['custom-upload-font']['switch'] = (bool) $input['enabled'];
	}
	if ( isset( $input['fonts'] ) ) {
		$ext['custom-upload-font']['values'] = $input['fonts'];
	}

	update_option( 'nexter_extra_ext_options', $ext );

	return array(
		'success' => true,
		'message' => 'Custom font settings updated.',
	);
}
