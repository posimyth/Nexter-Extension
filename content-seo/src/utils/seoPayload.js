/**
 * Maps Redux SEO state to REST / block-editor meta (partial saves).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

/** @type {Array<[string, string]>} [reduxCamel, restSnake] */
export const SEO_FIELD_PAIRS = [
	[ 'focusKeyword', 'focus_keyword' ],
	[ 'metaTitle', 'meta_title' ],
	[ 'metaDescription', 'meta_description' ],
	[ 'fbTitle', 'fb_title' ],
	[ 'fbDescription', 'fb_description' ],
	[ 'fbImage', 'fb_image' ],
	[ 'twTitle', 'tw_title' ],
	[ 'twDescription', 'tw_description' ],
	[ 'twImage', 'tw_image' ],
	[ 'noindex', 'noindex' ],
	[ 'nofollow', 'nofollow' ],
	[ 'noarchive', 'noarchive' ],
	[ 'canonicalUrl', 'canonical_url' ],
	[ 'schemaType', 'schema_type' ],
];

/** REST API field => block editor meta key */
export const REST_TO_EDITOR_META = {
	focus_keyword: '_nxt_focus_keyword',
	meta_title: '_nxt_seo_title',
	meta_description: '_nxt_seo_description',
	fb_title: '_nxt_seo_fb_title',
	fb_description: '_nxt_seo_fb_desc',
	fb_image: '_nxt_seo_fb_image',
	tw_title: '_nxt_seo_tw_title',
	tw_description: '_nxt_seo_tw_desc',
	tw_image: '_nxt_seo_tw_image',
	noindex: '_nxt_seo_noindex',
	nofollow: '_nxt_seo_nofollow',
	noarchive: '_nxt_seo_noarchive',
	canonical_url: '_nxt_seo_canonical',
	schema_type: '_nxt_seo_schema_type',
};

function normStr( v ) {
	return String( v ?? '' ).trim();
}

function deepCloneJson( x ) {
	try {
		return JSON.parse( JSON.stringify( x ) );
	} catch {
		return x;
	}
}

function schemaRowsSignature( rows ) {
	return JSON.stringify( rows ?? [] );
}

/**
 * Build snapshot for baseline from GET /seo/post response.
 *
 * @param {Object} res API data
 * @returns {Object}
 */
export function snapshotFromSeoResponse( res ) {
	const inherited = Array.isArray( res?.schema_inherited_rows ) ? res.schema_inherited_rows : [];
	const custom = !! res?.schema_post_custom;
	const postRows = Array.isArray( res?.schema_post_rows ) ? res.schema_post_rows : [];
	const displayRows = custom ? deepCloneJson( postRows ) : deepCloneJson( inherited );
	return {
		focusKeyword: res?.focus_keyword ?? '',
		metaTitle: res?.meta_title ?? '',
		metaDescription: res?.meta_description ?? '',
		fbTitle: res?.fb_title ?? '',
		fbDescription: res?.fb_description ?? '',
		fbImage: res?.fb_image ?? '',
		twTitle: res?.tw_title ?? '',
		twDescription: res?.tw_description ?? '',
		twImage: res?.tw_image ?? '',
		noindex: !! res?.noindex,
		nofollow: !! res?.nofollow,
		noarchive: !! res?.noarchive,
		canonicalUrl: res?.canonical_url ?? '',
		schemaType: res?.schema_type ?? '',
		schemaPostCustom: custom,
		schemaPostRows: displayRows,
		schemaInheritedRows: deepCloneJson( inherited ),
	};
}

/**
 * Diff current Redux SEO fields vs baseline; only changed keys are sent (partial POST body).
 *
 * @param {Object} current Redux state.seo-shaped object
 * @param {Object|null} baseline Same shape from snapshotFromSeoResponse
 * @returns {Object} REST body fragment
 */
export function buildDirtySeoPayload( current, baseline ) {
	const out = {};
	if ( ! baseline ) {
		return out;
	}
	for ( const [ camel, snake ] of SEO_FIELD_PAIRS ) {
		const a = current[ camel ];
		const b = baseline[ camel ];
		if ( typeof a === 'boolean' ) {
			if ( a !== !! b ) {
				out[ snake ] = a;
			}
		} else if ( normStr( a ) !== normStr( b ) ) {
			out[ snake ] = a ?? '';
		}
	}

	const baseCustom = !! baseline.schemaPostCustom;
	const curCustom = !! current.schemaPostCustom;
	const rowsChanged =
		schemaRowsSignature( current.schemaPostRows ) !== schemaRowsSignature( baseline.schemaPostRows );
	if ( curCustom !== baseCustom || ( curCustom && rowsChanged ) ) {
		out.schema_post_custom = curCustom;
		if ( curCustom ) {
			out.schema_post_rows = Array.isArray( current.schemaPostRows ) ? current.schemaPostRows : [];
		}
	}
	return out;
}

/**
 * Apply REST-shaped patch to block editor post meta (only keys in patch).
 *
 * @param {Object} patch Partial REST body
 */
export function applyEditorMetaPatch( patch ) {
	if ( typeof wp === 'undefined' || ! wp.data || ! wp.data.dispatch ) {
		return;
	}
	const meta = {};
	for ( const [ restKey, val ] of Object.entries( patch ) ) {
		const mk = REST_TO_EDITOR_META[ restKey ];
		if ( ! mk ) {
			continue;
		}
		if ( val === '' || val === null ) {
			meta[ mk ] = '';
		} else if ( typeof val === 'boolean' ) {
			meta[ mk ] = val;
		} else {
			meta[ mk ] = val;
		}
	}
	if ( Object.keys( meta ).length ) {
		try {
			wp.data.dispatch( 'core/editor' ).editPost( { meta } );
		} catch ( e ) {
			// Editor not mounted.
		}
	}
}
