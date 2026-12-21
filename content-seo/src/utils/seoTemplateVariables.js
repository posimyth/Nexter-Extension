/**
 * SEO title/description template variables – shared by global settings (General) and per-post overrides (KeywordAnalyzer).
 * Editor uses `@key` tokens; REST/API uses `%key%`.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { __ } from './i18n';

const VARIABLE_LABELS = {
	site_name: __( 'Site Name', 'nexter-extension' ),
	tagline: __( 'Tagline', 'nexter-extension' ),
	term_title: __( 'Term Title', 'nexter-extension' ),
	post_title: __( 'Post Title', 'nexter-extension' ),
	post_excerpt: __( 'Post Excerpt', 'nexter-extension' ),
	post_content: __( 'Post Content', 'nexter-extension' ),
	term_description: __( 'Term Description', 'nexter-extension' ),
	date_published: __( 'Date Published', 'nexter-extension' ),
	date_modified: __( 'Date Modified', 'nexter-extension' ),
	post_url: __( 'Post URL', 'nexter-extension' ),
	current_date: __( 'Current Date', 'nexter-extension' ),
	current_day: __( 'Current Day', 'nexter-extension' ),
	current_month: __( 'Current Month', 'nexter-extension' ),
	current_year: __( 'Current Year', 'nexter-extension' ),
	current_time: __( 'Current Time', 'nexter-extension' ),
	organization_name: __( 'Organization Name', 'nexter-extension' ),
	organization_logo: __( 'Organization Logo', 'nexter-extension' ),
	organization_url: __( 'Organization URL', 'nexter-extension' ),
	post_author_name: __( 'Post Author Name', 'nexter-extension' ),
};

const TEMPLATE_VARIABLE_KEYS = Object.keys( VARIABLE_LABELS );

/** @type { { label: string, value: string }[] } */
export const VARIABLE_TOKENS = TEMPLATE_VARIABLE_KEYS.map( ( key ) => ( {
	label: VARIABLE_LABELS[ key ],
	value: `{${ key }}`,
} ) );

/** Convert %key% (API) → {key} (editor). */
export function templateForEditor( value ) {
	if ( ! value || typeof value !== 'string' ) return value || '';
	return value.replace( /%([\w-]+)%/g, ( _, key ) =>
		VARIABLE_LABELS[ key ] ? `{${ key }}` : `%${ key }%`
	);
}

/** Convert {key} (editor) → %key% (API / post meta). */
export function templateForApi( value ) {
	if ( ! value || typeof value !== 'string' ) return value || '';
	return value.replace( /\{([\w-]+)\}/g, ( _, key ) =>
		VARIABLE_LABELS[ key ] ? `%${ key }%` : `{${ key }}`
	);
}

/** True when saved API string matches global template (post meta can be cleared). */
export function matchesGlobalTemplate( apiValue, globalTemplate ) {
	return String( apiValue ?? '' ).trim() === String( globalTemplate ?? '' ).trim();
}
