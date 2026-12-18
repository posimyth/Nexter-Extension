<?php
/**
 * Ability: Get a single Nexter Theme Builder template with all settings.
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
	'nexter/get-template-builder',
	array(
		'label'               => __( 'Get Theme Builder Template', 'nexter-extension' ),
		'description'         => __(
			'Retrieves a single Nexter Theme Builder template by ID with all settings including display rules, conditions, type-specific options, and edit URL.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'id' => array(
					'type'        => 'integer',
					'description' => 'The template post ID.',
					'minimum'     => 1,
				),
			),
			'required'             => array( 'id' ),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'  => array( 'type' => 'boolean' ),
				'template' => array( 'type' => 'object' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_get_template_builder',
		'permission_callback' => 'nexter_mcp_permission_callback',
		'meta'                => array(
			'mode'           => 'read',
			'targets_object' => true,
			'show_in_rest'   => true,
			'mcp'            => array( 'public' => true ),
			'annotations'    => array(
				'instructions' => implode(
					"\n",
					array(
						'Returns full details of a theme builder template.',
						'Includes all meta keys, display/exclude rules, and type-specific settings.',
						'Use nexter/list-templates-builder first to discover available IDs.',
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
 * Nexter mcp get template builder.
 *
 * @param array $input Input.
 */
function nexter_mcp_get_template_builder( array $input ): array {
	$post_id = (int) ( $input['id'] ?? 0 );

	$post = get_post( $post_id );
	if ( ! $post || $post->post_type !== 'nxt_builder' ) {
		return array(
			'success' => false,
			'error'   => 'Template not found with ID: ' . $post_id,
		);
	}

	$sections     = get_post_meta( $post_id, 'nxt-hooks-layout-sections', true );
	$build_status = get_post_meta( $post_id, 'nxt_build_status', true );

	$template = array(
		'id'           => $post->ID,
		'title'        => $post->post_title,
		'type'         => $sections ?: 'unknown', // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		'post_status'  => $post->post_status,
		'build_status' => (int) ( $build_status ?: 0 ), // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		'created'      => $post->post_date,
		'modified'     => $post->post_modified,
		'edit_url'     => get_edit_post_link( $post->ID, 'raw' ),
	);

	// Display rules.
	$template['display_rules']    = get_post_meta( $post_id, 'nxt-add-display-rule', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
	$template['exclude_rules']    = get_post_meta( $post_id, 'nxt-exclude-display-rule', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
	$template['include_specific'] = get_post_meta( $post_id, 'nxt-hooks-layout-specific', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
	$template['exclude_specific'] = get_post_meta( $post_id, 'nxt-hooks-layout-exclude-specific', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.

	// Conditional rules.
	foreach ( array( '', 'exclude-' ) as $prefix ) {
		$key_prefix                                = $prefix ? 'exclude_' : 'include_';
		$template[ $key_prefix . 'day_rules' ]     = get_post_meta( $post_id, 'nxt-hooks-layout-' . $prefix . 'set-day', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$template[ $key_prefix . 'os_rules' ]      = get_post_meta( $post_id, 'nxt-hooks-layout-' . $prefix . 'os', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$template[ $key_prefix . 'browser_rules' ] = get_post_meta( $post_id, 'nxt-hooks-layout-' . $prefix . 'browser', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$template[ $key_prefix . 'login_rules' ]   = get_post_meta( $post_id, 'nxt-hooks-layout-' . $prefix . 'login-status', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
		$template[ $key_prefix . 'role_rules' ]    = get_post_meta( $post_id, 'nxt-hooks-layout-' . $prefix . 'user-roles', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
	}

	// Type-specific settings.
	switch ( $sections ) {
		case 'header':
			$template['sticky_header']      = get_post_meta( $post_id, 'nxt-normal-sticky-header', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['transparent_header'] = get_post_meta( $post_id, 'nxt-transparent-header', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;

		case 'footer':
			$template['footer_style']    = get_post_meta( $post_id, 'nxt-hooks-footer-style', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['footer_bg_color'] = get_post_meta( $post_id, 'nxt-hooks-footer-smart-bgcolor', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;

		case 'hooks':
			$template['hook_action'] = get_post_meta( $post_id, 'nxt-display-hooks-action', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['priority']    = get_post_meta( $post_id, 'nxt-hooks-priority', true ) ?: '10'; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;

		case 'page-404':
			$template['disable_header'] = get_post_meta( $post_id, 'nxt-404-disable-header', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['disable_footer'] = get_post_meta( $post_id, 'nxt-404-disable-footer', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;

		case 'singular':
			$template['singular_group'] = get_post_meta( $post_id, 'nxt-singular-group', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['preview_type']   = get_post_meta( $post_id, 'nxt-singular-preview-type', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['preview_id']     = get_post_meta( $post_id, 'nxt-singular-preview-id', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;

		case 'archives':
			$template['archive_group'] = get_post_meta( $post_id, 'nxt-archive-group', true ) ?: array(); // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['preview_type']  = get_post_meta( $post_id, 'nxt-archive-preview-type', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			$template['preview_id']    = get_post_meta( $post_id, 'nxt-archive-preview-id', true ) ?: ''; // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			break;
	}

	return array(
		'success'  => true,
		'template' => $template,
	);
}
