<?php
/**
 * Abilities: Get/Update all Performance settings.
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
	'nexter/get-performance-settings',
	array(
		'label'               => __( 'Get Performance Settings', 'nexter-extension' ),
		'description'         => __( 'Retrieves all Nexter performance settings including heartbeat control, lazy loading, preloading, minification, emoji/embed disabling, and more.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_get_performance_settings',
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
						'Returns ALL performance features from nexter_site_performance option.',
						'Each feature has a switch (enabled/disabled) and values (settings).',
						'Common features: heartbeat-control, image-upload-optimize, disable-emojis, etc.',
					)
				),
				'readonly'     => true,
				'destructive'  => false,
				'idempotent'   => true,
			),
		),
	)
);

wp_register_ability(
	'nexter/update-performance-settings',
	array(
		'label'               => __( 'Update Performance Settings', 'nexter-extension' ),
		'description'         => __( 'Updates Nexter performance settings. Can enable/disable features and change their values. Only provided features are modified.', 'nexter-extension' ),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'feature' => array(
					'type'        => 'string',
					'description' => 'Feature key to update (e.g. "heartbeat-control", "image-upload-optimize").',
					'minLength'   => 1,
				),
				'enabled' => array(
					'type'        => 'boolean',
					'description' => 'Enable or disable the feature.',
				),
				'values'  => array(
					'type'        => 'object',
					'description' => 'Feature-specific settings to merge.',
				),
			),
			'required'             => array( 'feature' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array( 'type' => 'object' ),
		'execute_callback'    => 'nexter_mcp_update_performance_settings',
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
						'Updates a single performance feature by key.',
						'Use nexter/get-performance-settings to see available feature keys and current values.',
						'The values object is merged with existing values (partial update).',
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
 * Nexter mcp get performance settings.
 *
 * @param array $input Input.
 */
function nexter_mcp_get_performance_settings( array $input ): array { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.Found -- Parameter required by the hook/callback signature.
	$perf = get_option( 'nexter_site_performance', array() );
	if ( ! is_array( $perf ) ) {
		$perf = array(); }

	// Also include performance-related features from ext options.
	$ext = get_option( 'nexter_extra_ext_options', array() );
	if ( ! is_array( $ext ) ) {
		$ext = array(); }

	$perf_ext_keys = array(
		'heartbeat-control',
		'disable-gutenberg',
		'post-revision-control',
		'disable-elementor-icons',
		'elementor-adfree',
		'local-google-font',
		'image-sizes',
		'svg-upload',
		'local-user-avatar',
	);

	$ext_features = array();
	foreach ( $perf_ext_keys as $key ) {
		if ( isset( $ext[ $key ] ) ) {
			$ext_features[ $key ] = array(
				'enabled' => ! empty( $ext[ $key ]['switch'] ),
				'values'  => $ext[ $key ]['values'] ?? array(),
				'source'  => 'nexter_extra_ext_options',
			);
		}
	}

	$perf_features = array();
	foreach ( $perf as $key => $feature ) {
		if ( is_array( $feature ) ) {
			$perf_features[ $key ] = array(
				'enabled' => ! empty( $feature['switch'] ),
				'values'  => $feature['values'] ?? array(),
				'source'  => 'nexter_site_performance',
			);
		}
	}

	return array(
		'success'  => true,
		'features' => array_merge( $perf_features, $ext_features ),
		'total'    => count( $perf_features ) + count( $ext_features ),
	);
}

/**
 * Nexter mcp update performance settings.
 *
 * @param array $input Input.
 */
function nexter_mcp_update_performance_settings( array $input ): array {
	$feature_key = sanitize_text_field( $input['feature'] ?? '' );
	if ( empty( $feature_key ) ) {
		return array(
			'success' => false,
			'error'   => 'Feature key is required.',
		);
	}

	// Determine which option stores this feature.
	$ext_keys = array(
		'heartbeat-control',
		'disable-gutenberg',
		'post-revision-control',
		'disable-elementor-icons',
		'elementor-adfree',
		'local-google-font',
		'image-sizes',
		'svg-upload',
		'local-user-avatar',
	);

	if ( in_array( $feature_key, $ext_keys, true ) ) {
		$option_name = 'nexter_extra_ext_options';
	} else {
		$option_name = 'nexter_site_performance';
	}

	$options = get_option( $option_name, array() );
	if ( ! is_array( $options ) ) {
		$options = array(); }

	if ( ! isset( $options[ $feature_key ] ) ) {
		$options[ $feature_key ] = array(
			'switch' => false,
			'values' => array(),
		);
	}

	if ( isset( $input['enabled'] ) ) {
		$options[ $feature_key ]['switch'] = (bool) $input['enabled'];
	}

	if ( isset( $input['values'] ) && is_array( $input['values'] ) ) {
		$existing = $options[ $feature_key ]['values'] ?? array();
		if ( ! is_array( $existing ) ) {
			$existing = array(); }
		$options[ $feature_key ]['values'] = array_merge( $existing, $input['values'] );
	}

	update_option( $option_name, $options );

	$status = ! empty( $options[ $feature_key ]['switch'] ) ? 'enabled' : 'disabled';
	return array(
		'success' => true,
		'message' => "Performance feature \"{$feature_key}\" updated ({$status}).",
	);
}
