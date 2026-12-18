<?php
/**
 * Ability: List all Nexter Theme Builder templates.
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
	'nexter/list-templates-builder',
	array(
		'label'               => __( 'List Theme Builder Templates', 'nexter-extension' ),
		'description'         => __(
			'Lists all Nexter Extension Theme Builder templates (headers, footers, singular, archives, 404, hooks, breadcrumbs) with their type, status, and display rules.',
			'nexter-extension',
		),
		'category'            => 'nexter-extension',
		'input_schema'        => array(
			'type'                 => 'object',
			'properties'           => array(
				'type'   => array(
					'type'        => 'string',
					'description' => 'Filter by template type. Leave empty for all.',
					'enum'        => array( '', 'header', 'footer', 'breadcrumb', 'hooks', 'singular', 'archives', 'page-404', 'section' ),
				),
				'status' => array(
					'type'        => 'string',
					'description' => 'Filter by post status.',
					'enum'        => array( '', 'publish', 'draft' ),
				),
			),
			'additionalProperties' => false,
		),
		'output_schema'       => array(
			'type'       => 'object',
			'properties' => array(
				'success'   => array( 'type' => 'boolean' ),
				'total'     => array( 'type' => 'integer' ),
				'templates' => array( 'type' => 'array' ),
			),
		),
		'execute_callback'    => 'nexter_mcp_list_templates_builder',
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
						'Lists all theme builder templates with type, status, and display rules.',
						'Template types: header, footer, breadcrumb, hooks, singular, archives, page-404, section.',
						'Use this to discover template IDs before using get/update/delete abilities.',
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
 * Nexter mcp list templates builder.
 *
 * @param array $input Input.
 */
function nexter_mcp_list_templates_builder( array $input ): array {
	$args = array(
		'post_type'      => 'nxt_builder',
		'posts_per_page' => -1,
		'post_status'    => array( 'publish', 'draft' ),
		'orderby'        => 'date',
		'order'          => 'DESC',
	);

	$status_filter = $input['status'] ?? '';
	if ( ! empty( $status_filter ) ) {
		$args['post_status'] = array( $status_filter );
	}

	$type_filter = $input['type'] ?? '';

	$posts     = get_posts( $args );
	$templates = array();

	foreach ( $posts as $post ) {
		$sections = get_post_meta( $post->ID, 'nxt-hooks-layout-sections', true );

		if ( ! empty( $type_filter ) && $sections !== $type_filter ) {
			continue;
		}

		$build_status = get_post_meta( $post->ID, 'nxt_build_status', true );
		$display      = get_post_meta( $post->ID, 'nxt-add-display-rule', true );
		$exclude      = get_post_meta( $post->ID, 'nxt-exclude-display-rule', true );

		$template = array(
			'id'            => $post->ID,
			'title'         => $post->post_title,
			'type'          => $sections ?: 'unknown', // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			'post_status'   => $post->post_status,
			'build_status'  => (int) ( $build_status ?: 0 ), // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			'display_rules' => $display ?: array(), // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			'exclude_rules' => $exclude ?: array(), // phpcs:ignore Universal.Operators.DisallowShortTernary.Found -- Short ternary intended: falls back on any falsy value.
			'created'       => $post->post_date,
			'modified'      => $post->post_modified,
		);

		// Add type-specific info.
		if ( $sections === 'header' ) {
			$template['sticky_header']      = get_post_meta( $post->ID, 'nxt-normal-sticky-header', true );
			$template['transparent_header'] = get_post_meta( $post->ID, 'nxt-transparent-header', true );
		} elseif ( $sections === 'footer' ) {
			$template['footer_style']    = get_post_meta( $post->ID, 'nxt-hooks-footer-style', true );
			$template['footer_bg_color'] = get_post_meta( $post->ID, 'nxt-hooks-footer-smart-bgcolor', true );
		} elseif ( $sections === 'hooks' ) {
			$template['hook_action'] = get_post_meta( $post->ID, 'nxt-display-hooks-action', true );
			$template['priority']    = get_post_meta( $post->ID, 'nxt-hooks-priority', true );
		}

		$templates[] = $template;
	}

	return array(
		'success'   => true,
		'total'     => count( $templates ),
		'templates' => $templates,
	);
}
