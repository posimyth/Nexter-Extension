/**
 * Content SEO – REST API and AJAX helpers.
 * Uses nxtContentSeoConfig from PHP (restUrl, nonce, postId).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

const config = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : { restUrl: '', restNonce: '', postId: 0, ajaxurl: '', ajaxNonce: '' };

export { config };

function getRestUrl( path ) {
	const base = ( config.restUrl || '' ).replace( /\/$/, '' );
	return base ? `${ base }/${ path }` : '';
}

function restHeaders() {
	const headers = { 'Content-Type': 'application/json' };
	if ( config.restNonce ) {
		headers[ 'X-WP-Nonce' ] = config.restNonce;
	}
	return headers;
}

/**
 * GET SEO data for a post.
 *
 * @param {number} postId
 * @returns {Promise<Object>}
 */
export function fetchSeoData( postId ) {
	const url = getRestUrl( `seo/post/${ postId }` );
	if ( ! url ) {
		return Promise.reject( new Error( 'REST URL not configured' ) );
	}
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( ( r ) => {
			if ( ! r.ok ) return r.json().then( ( b ) => { throw new Error( b?.message || `HTTP ${ r.status }` ); } );
			return r.json();
		} )
		.then( ( json ) => {
			const data = json?.data ?? json;
			if ( json && typeof json.global_default === 'object' && json.global_default !== null ) {
				return { ...data, global_default: json.global_default };
			}
			return data;
		} );
}

/**
 * Analyze content (keyword, readability, score). POST to /nexter/v1/seo/analyze
 *
 * @param {number} postId
 * @param {Object} params - { content, title, metaDescription, focusKeyword }
 * @returns {Promise<Object>} { score, keyword_density, readability, suggestions, checklist }
 */
export function analyzeSeo( postId, params ) {
	const url = getRestUrl( 'seo/analyze' );
	if ( ! url ) {
		return Promise.reject( new Error( 'REST URL not configured' ) );
	}
	const body = {
		post_id: postId,
		content: params?.content ?? '',
		title: params?.title ?? '',
		meta_description: params?.metaDescription ?? params?.meta_description ?? '',
		focus_keyword: params?.focusKeyword ?? params?.focus_keyword ?? '',
	};
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( body ),
	} )
		.then( ( r ) => {
			if ( ! r.ok ) return r.json().then( ( b ) => { throw new Error( b?.message || `HTTP ${ r.status }` ); } );
			return r.json();
		} )
		.then( ( res ) => res?.data ?? res );
}

/**
 * Save SEO meta (title, description, focus keyword, social, advanced) via REST.
 *
 * @param {number} postId
 * @param {Object} data - { meta_title, meta_description, focus_keyword, fb_title, fb_description, fb_image, tw_title, tw_description, noindex, nofollow, noarchive, canonical_url, schema_type }
 * @returns {Promise<Object>}
 */
export function saveSeoMeta( postId, data ) {
	const url = getRestUrl( `seo/post/${ postId }` );
	if ( ! url ) {
		return Promise.reject( new Error( 'REST URL not configured' ) );
	}
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( data ),
	} )
		.then( ( r ) => {
			if ( ! r.ok ) return r.json().then( ( b ) => { throw new Error( b?.message || `HTTP ${ r.status }` ); } );
			return r.json();
		} )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET SEO data for a taxonomy term.
 *
 * @param {number} termId
 * @param {string} taxonomy
 * @returns {Promise<Object>}
 */
export function fetchSeoTermData( termId, taxonomy ) {
	const base = getRestUrl( `seo/term/${ termId }` );
	if ( ! base ) {
		return Promise.reject( new Error( 'REST URL not configured' ) );
	}
	const url = `${ base }?taxonomy=${ encodeURIComponent( taxonomy ) }`;
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( ( r ) => {
			if ( ! r.ok ) return r.json().then( ( b ) => { throw new Error( b?.message || `HTTP ${ r.status }` ); } );
			return r.json();
		} )
		.then( ( json ) => {
			const data = json?.data ?? json;
			if ( json && typeof json.global_default === 'object' && json.global_default !== null ) {
				return { ...data, global_default: json.global_default };
			}
			return data;
		} );
}

/**
 * Save term SEO meta via REST.
 *
 * @param {number} termId
 * @param {string} taxonomy
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export function saveSeoTermMeta( termId, taxonomy, data ) {
	const base = getRestUrl( `seo/term/${ termId }` );
	if ( ! base ) {
		return Promise.reject( new Error( 'REST URL not configured' ) );
	}
	const url = `${ base }?taxonomy=${ encodeURIComponent( taxonomy ) }`;
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( data ),
	} )
		.then( ( r ) => {
			if ( ! r.ok ) return r.json().then( ( b ) => { throw new Error( b?.message || `HTTP ${ r.status }` ); } );
			return r.json();
		} )
		.then( ( res ) => res?.data ?? res );
}
