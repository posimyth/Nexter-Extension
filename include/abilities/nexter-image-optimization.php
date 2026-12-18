<?php
/**
 * Abilities: Get/Update Image Optimization settings.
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
	'nexter/get-image-optimization',
	array(
		'label'               => __( 'Get Image Optimization Settings', 'nexter-extension' ),
		'description'         => __( 'Retrieves Nexter Extension image optimization/compression settings including format, quality, resize, and exclusion rules.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_get_image_optimization',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'read',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => 'Returns image optimization config: format (webp/avif/original/smart), quality_mode (balanced/lossless/aggressive), max dimensions, EXIF handling, exclusion paths, and more.',
				'readonly'     => true,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

wp_register_ability(
	'nexter/update-image-optimization',
	array(
		'label'               => __( 'Update Image Optimization Settings', 'nexter-extension' ),
		'description'         => __( 'Updates Nexter Extension image optimization settings. Only provided fields are changed.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'enabled'           => array(
					'type'        => 'boolean',
					'description' => 'Enable/disable image optimization.',
				),
				'image_format'      => array(
					'type'        => 'string',
					'description' => 'Output format.',
					'enum'        => array( 'webp', 'original', 'smart', 'avif' ),
				),
				'quality_mode'      => array(
					'type'        => 'string',
					'description' => 'Quality preset.',
					'enum'        => array( 'balanced', 'lossless', 'aggressive' ),
				),
				'max_width'         => array(
					'type'        => 'integer',
					'description' => 'Max image width in pixels.',
					'minimum'     => 100,
				),
				'max_height'        => array(
					'type'        => 'integer',
					'description' => 'Max image height in pixels.',
					'minimum'     => 100,
				),
				'auto_convert'      => array(
					'type'        => 'boolean',
					'description' => 'Auto convert on upload.',
				),
				'exif_data'         => array(
					'type'        => 'string',
					'description' => 'EXIF data handling.',
					'enum'        => array( 'strip', 'keep' ),
				),
				'resize_large'      => array(
					'type'        => 'boolean',
					'description' => 'Resize oversized images.',
				),
				'processing_speed'  => array(
					'type'        => 'string',
					'description' => 'Processing speed.',
					'enum'        => array( 'fast', 'balanced', 'slow' ),
				),
				'avoid_larger'      => array(
					'type'        => 'boolean',
					'description' => 'Skip if optimized is larger.',
				),
				'exclude_paths'     => array(
					'type'        => 'array',
					'description' => 'Paths to exclude.',
					'items'       => array( 'type' => 'string' ),
				),
				'run_in_background' => array(
					'type'        => 'boolean',
					'description' => 'Process in background.',
				),
				'exclude_png_webp'  => array(
					'type'        => 'boolean',
					'description' => 'Exclude PNG from WebP conversion.',
				),
				'exclude_png_avif'  => array(
					'type'        => 'boolean',
					'description' => 'Exclude PNG from AVIF conversion.',
				),
			),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_update_image_optimization',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'write',
			'targets_object' => false,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => 'Updates image optimization settings. Only fields you provide are changed. Use nexter/get-image-optimization to see current values first.',
				'readonly'     => false,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

/**
 * Nexter mcp get image optimization.
 *
 * @param array $input Input.
 */
function nexter_mcp_get_image_optimization( array $input ): array { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
	$perf = get_option( 'nexter_site_performance', array() );
	if ( ! is_array( $perf ) ) {
		$perf = array(); }

	$feature = $perf['image-upload-optimize'] ?? array();
	$enabled = ! empty( $feature['switch'] );
	$values  = $feature['values'] ?? array();

	return array(
		'success'  => true,
		'enabled'  => $enabled,
		'settings' => array(
			'image_format'      => $values['image_format'] ?? 'webp',
			'quality_mode'      => $values['quality_mode'] ?? 'balanced',
			'max_width'         => (int) ( $values['max_width'] ?? 1920 ),
			'max_height'        => (int) ( $values['max_height'] ?? 1920 ),
			'auto_convert'      => ! empty( $values['auto_convert'] ),
			'exif_data'         => $values['exif_data'] ?? 'strip',
			'resize_large'      => ! empty( $values['resize_large'] ),
			'processing_speed'  => $values['processing_speed'] ?? 'fast',
			'avoid_larger'      => ! empty( $values['avoid_larger'] ),
			'exclude_paths'     => $values['exclude_paths'] ?? array(),
			'run_in_background' => ! empty( $values['run_in_background'] ),
			'exclude_png_webp'  => ! empty( $values['exclude_png_webp'] ),
			'exclude_png_avif'  => ! empty( $values['exclude_png_avif'] ),
		),
	);
}

/**
 * Nexter mcp update image optimization.
 *
 * @param array $input Input.
 */
function nexter_mcp_update_image_optimization( array $input ): array {
	$perf = get_option( 'nexter_site_performance', array() );
	if ( ! is_array( $perf ) ) {
		$perf = array(); }

	if ( ! isset( $perf['image-upload-optimize'] ) ) {
		$perf['image-upload-optimize'] = array(
			'switch' => false,
			'values' => array(),
		);
	}

	if ( isset( $input['enabled'] ) ) {
		$perf['image-upload-optimize']['switch'] = (bool) $input['enabled'];
	}

	$values = $perf['image-upload-optimize']['values'] ?? array();

	$string_keys = array( 'image_format', 'quality_mode', 'exif_data', 'processing_speed' );
	$int_keys    = array( 'max_width', 'max_height' );
	$bool_keys   = array( 'auto_convert', 'resize_large', 'avoid_larger', 'run_in_background', 'exclude_png_webp', 'exclude_png_avif' );

	foreach ( $string_keys as $k ) {
		if ( isset( $input[ $k ] ) ) {
			$values[ $k ] = sanitize_text_field( $input[ $k ] ); }
	}
	foreach ( $int_keys as $k ) {
		if ( isset( $input[ $k ] ) ) {
			$values[ $k ] = (int) $input[ $k ]; }
	}
	foreach ( $bool_keys as $k ) {
		if ( isset( $input[ $k ] ) ) {
			$values[ $k ] = (bool) $input[ $k ]; }
	}
	if ( isset( $input['exclude_paths'] ) ) {
		$values['exclude_paths'] = array_map( 'sanitize_text_field', $input['exclude_paths'] );
	}

	$perf['image-upload-optimize']['values'] = $values;
	update_option( 'nexter_site_performance', $perf );

	return array(
		'success' => true,
		'message' => 'Image optimization settings updated.',
	);
}
