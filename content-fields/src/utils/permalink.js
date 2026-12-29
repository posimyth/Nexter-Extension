/**
 * Live permalink preview for the URL Slug fields.
 */

import { __, sprintf } from '@wordpress/i18n';
import { config } from '../api';

/**
 * Trim slashes from both ends of a path segment.
 *
 * @param {string} value Raw value.
 * @return {string} Value without leading/trailing slashes.
 */
function trimSlashes( value ) {
	return String( value || '' ).replace( /^\/+|\/+$/g, '' );
}

/**
 * Build the permalink preview string shown under a URL Slug field.
 *
 * @param {Object}  args             Preview inputs.
 * @param {string}  args.slug        The slug the admin typed (may be empty).
 * @param {string}  args.fallback    Post type / taxonomy key used when the slug is blank.
 * @param {boolean} args.rewrite     Whether pretty rewriting is enabled for this object.
 * @param {boolean} args.withFront   Whether the site permalink front is prepended.
 * @param {string}  args.queryVar    Query var used in the plain-permalink form (post_type/taxonomy).
 * @return {string} A human-readable preview sentence.
 */
export function permalinkPreview( { slug, fallback, rewrite = true, withFront = false, queryVar = 'post_type' } ) {
	const home = String( config.homeUrl || '' ).replace( /\/+$/, '' );
	const key = trimSlashes( slug ) || trimSlashes( fallback );
	// Nothing to preview yet — the admin hasn't named the type and hasn't typed a slug.
	const shown = key || '{slug}';

	// Plain permalinks, or rewriting switched off: WordPress serves the query-string form, so showing
	// a pretty URL here would be a promise the site can't keep.
	if ( ! rewrite || ! config.prettyPermalinks ) {
		return sprintf(
			/* translators: %s: the URL this post type or taxonomy will use. */
			__( 'Permalink preview: %s', 'nexter-extension' ),
			`${ home }/?${ queryVar }=${ shown }`
		);
	}

	const front = withFront ? trimSlashes( config.permalinkFront || '' ) : '';
	const path = [ front, shown ].filter( Boolean ).join( '/' );

	return sprintf(
		/* translators: %s: the URL this post type or taxonomy will use. */
		__( 'Permalink preview: %s', 'nexter-extension' ),
		`${ home }/${ path }/`
	);
}
