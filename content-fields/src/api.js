/**
 * API helpers for Custom Content Types (uses nxtContentTypesConfig from PHP).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { __, sprintf } from '@wordpress/i18n';

const config = typeof nxtContentTypesConfig !== 'undefined' ? nxtContentTypesConfig : { ajaxurl: '', ajax_nonce: '', restUrl: '', restNonce: '', postTypesList: [], taxonomiesList: [], userRolesList: [] };

export { config };

function httpErrorMessage( status ) {
	/* translators: %s: HTTP status code, e.g. 403 */
	return sprintf( __( 'Request failed (HTTP %s).', 'nexter-extension' ), String( status ) );
}

function restBaseUrl() {
	return ( config.restUrl || '' ).replace( /\/$/, '' );
}

/**
 * Join the REST base and a path, without opening a second query string.
 *
 * @param {string} path Path after the namespace, e.g. '/import/scan?source=acf'.
 * @return {string} Absolute URL, or '' when REST is not configured.
 */
function restUrlFor( path ) {
	const base = restBaseUrl();
	if ( ! base ) {
		return '';
	}
	const suffix = path.startsWith( '/' ) ? path : `/${ path }`;
	if ( base.includes( '?' ) && suffix.includes( '?' ) ) {
		// Only the FIRST '?' becomes '&' — any later ones already separate their own pairs.
		return `${ base }${ suffix.replace( '?', '&' ) }`;
	}
	return `${ base }${ suffix }`;
}

function restHeaders() {
	const headers = { 'Content-Type': 'application/json' };
	if ( config.restNonce ) {
		headers[ 'X-WP-Nonce' ] = config.restNonce;
	}
	return headers;
}

/**
 * GET JSON from Content Types REST namespace.
 *
 * @param {string} path Path after namespace, e.g. '/bootstrap' or '/location-choices?param=page'.
 * @return {Promise<any>}
 */
function restGet( path ) {
	const url = restUrlFor( path );
	if ( ! url ) {
		return Promise.reject( new Error( __( 'REST is not configured.', 'nexter-extension' ) ) );
	}
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( async ( r ) => {
			let payload = null;
			try {
				payload = await r.json();
			} catch ( e ) {
				if ( ! r.ok ) {
					throw new Error( httpErrorMessage( r.status ) );
				}
				return {};
			}
			if ( ! r.ok ) {
				throw new Error( payload?.message || payload?.data?.message || httpErrorMessage( r.status ) );
			}
			return payload;
		} );
}

/**
 * POST / PUT / PATCH / DELETE with JSON body.
 *
 * @param {string} method HTTP method.
 * @param {string} path Path after namespace.
 * @param {object|null} body Optional JSON body.
 * @return {Promise<any>}
 */
function restRequest( method, path, body = null ) {
	const url = restUrlFor( path );
	if ( ! url ) {
		return Promise.reject( new Error( __( 'REST is not configured.', 'nexter-extension' ) ) );
	}
	const opts = {
		method,
		credentials: 'same-origin',
		headers: restHeaders(),
	};
	if ( body != null && method !== 'GET' ) {
		opts.body = JSON.stringify( body );
	}
	return fetch( url, opts ).then( async ( r ) => {
		let payload = null;
		try {
			payload = await r.json();
		} catch ( e ) {
			if ( ! r.ok ) {
				throw new Error( httpErrorMessage( r.status ) );
			}
			return {};
		}
		if ( ! r.ok ) {
			const err = new Error( payload?.message || payload?.data?.message || httpErrorMessage( r.status ) );
			err.status = r.status;
			// The WordPress error code, e.g. nxt_ct_key_conflict. Without it a caller can only match
			// on the message text, which breaks the moment the message is translated.
			err.code = payload?.code || '';
			// Preserve the structured error body (e.g. requires_confirmation / content_count on the
			// delete content-impact guard) so callers can react instead of only seeing a message.
			err.data = payload?.data || null;
			throw err;
		}
		return payload;
	} );
}

/**
 * Initial admin load: one request, one DB pass — CPT/tax rows + field groups.
 */
export function fetchBootstrap() {
	return restGet( '/bootstrap' );
}

/**
 * Fetch a single definition (CPT / taxonomy / field group) by ID — used to populate the edit
 * form on a deep-link / refresh before the full list has loaded.
 *
 * @param {number} id Definition post ID.
 * @return {Promise<{id:number, kind:string, title:string, status:string, data:object}>}
 */
export function fetchDefinition( id ) {
	return restGet( `/definitions/${ parseInt( id, 10 ) }` );
}

// confirm=true acknowledges the server's content-impact guard, which currently covers deactivating a
// CPT/taxonomy that still has content (409 requires_confirmation + a count).
export function saveCpt( id, data, confirm = false ) {
	return restRequest( 'POST', '/cpt', { id: id || 0, data, confirm: !! confirm } );
}

export function saveTaxonomy( id, data, confirm = false ) {
	return restRequest( 'POST', '/taxonomy', { id: id || 0, data, confirm: !! confirm } );
}

/**
 * Definitions currently in the Trash. Same row shape as fetchBootstrap()'s cpt_tax_items, so the
 * existing table renders them without a separate format.
 */
export function fetchTrash() {
	return restGet( '/trash' );
}

/**
 * Restore a trashed definition.
 */
export function restoreItem( id ) {
	return restRequest( 'POST', `/definitions/${ parseInt( id, 10 ) }/restore` );
}

/** Irreversible counterpart to deleteItem(). Content stored under the type is left untouched. */
export function deleteItemPermanently( id ) {
	return restRequest( 'DELETE', `/definitions/${ parseInt( id, 10 ) }/permanent` );
}

export function deleteItem( id, confirm = false ) {
	// confirm=1 acknowledges the server's content-impact guard (hiding posts/terms stored under a
	// CPT/taxonomy being deleted). Without it the server refuses the delete with a 409 + count.
	const q = confirm ? '?confirm=1' : '';
	return restRequest( 'DELETE', `/definitions/${ id }${ q }` );
}

/**
 * Update active status for a content type (CPT or taxonomy).
 * Sends full item.data with active toggled.
 */
export function updateItemActive( item, active, confirm = false ) {
	const data = item.data && typeof item.data === 'object' ? { ...item.data, active } : { active };
	if ( item.kind === 'taxonomy' ) {
		return saveTaxonomy( item.id, data, confirm );
	}
	if ( item.kind === 'group_fields' ) {
		return saveFieldGroup( item.id, data );
	}
	return saveCpt( item.id, data, confirm );
}

/**
 * Field groups list.
 */
export function fetchFieldGroups() {
	if ( ! ( config.restUrl || '' ).trim() ) {
		return Promise.resolve( { items: [] } );
	}
	return restGet( '/field-groups' );
}

/**
 * Create or update field group via REST.
 */
export function saveFieldGroup( id, data ) {
	if ( id ) {
		return restRequest( 'PUT', `/field-groups/${ id }`, { data } );
	}
	return restRequest( 'POST', '/field-groups', { data } );
}

/**
 * Batch import definitions with server-side key-based upsert.
 * @param {Array} items Exported list rows [ { kind, data, title? }, … ].
 * @return {Promise<{created:number, updated:number, errors:Array}>}
 */
export function importDefinitions( items ) {
	return restRequest( 'POST', '/import', { items } );
}

// Third-party migration (ACF / Meta Box / Pods).
// Distinct from importDefinitions(): that reads a Nexter export file, this reads another plugin's live data.

// Two separate components ask "is there anything to migrate?" on mount (the header button and the
// empty state). Memoizing the in-flight promise means they share one request instead of racing two.
let importSourcesPromise = null;

/**
 * Sources that actually have data on this site. Only installed plugins come back.
 *
 * @param {boolean} force Re-fetch instead of reusing the memoized result.
 * @return {Promise<{sources: Array<{slug:string,label:string}>}>}
 */
export function fetchImportSources( force = false ) {
	if ( force ) {
		importSourcesPromise = null;
	}
	if ( ! importSourcesPromise ) {
		importSourcesPromise = restGet( '/import/sources' ).catch( ( err ) => {
			// Never memoize a failure — a transient error would otherwise disable migration for
			// the rest of the page session.
			importSourcesPromise = null;
			throw err;
		} );
	}
	return importSourcesPromise;
}

/**
 * Dry run. Writes nothing; reports exactly what a real run would create, degrade or skip.
 *
 * @param {string} slug Source slug.
 * @return {Promise<object>} Plan.
 */
export function scanImportSource( slug ) {
	return restGet( `/import/scan?source=${ encodeURIComponent( slug ) }` );
}

/**
 * Perform the import.
 *
 * @param {string} slug Source slug.
 * @param {object} opts { importValues, disableSource, confirm, keyMap }.
 * @return {Promise<object>} Report.
 */
export function runImport( slug, opts = {} ) {
	const { importValues = true, disableSource = false, confirm = false, keyMap = {} } = opts;
	return restRequest( 'POST', '/import/run', {
		source: slug,
		import_values: !! importValues,
		disable_source: !! disableSource,
		confirm: !! confirm,
		key_map: keyMap,
	} );
}

/**
 * Begin a batched migration: creates the definitions and returns a job to step through.
 *
 * Same `confirm` contract as runImport() — batching must not become the route that skips the plan.
 *
 * @param {string} slug Source slug.
 * @param {object} opts { disableSource, confirm, keyMap }.
 * @return {Promise<object>} Job state.
 */
export function startImport( slug, opts = {} ) {
	const { disableSource = false, confirm = false, keyMap = {} } = opts;
	return restRequest( 'POST', '/import/start', {
		source: slug,
		disable_source: !! disableSource,
		confirm: !! confirm,
		key_map: keyMap,
	} );
}

/**
 * Copy one page of values and advance the job.
 *
 * @param {string} slug  Source slug.
 * @param {number} limit Objects this request may process (server caps at 200).
 * @return {Promise<object>} Job state.
 */
export function stepImport( slug, limit = 0 ) {
	return restRequest( 'POST', '/import/step', { source: slug, limit } );
}

/**
 * The migration currently in progress for a source, if any. Used to offer a resume after the tab
 * was closed mid-run — the job lives on the server, so the work is not lost with the page.
 *
 * @param {string} slug Source slug.
 * @return {Promise<{job: object|null}>}
 */
export function fetchImportJob( slug ) {
	return restGet( `/import/job?source=${ encodeURIComponent( slug ) }` );
}

/**
 * Abandon a part-finished migration. Does NOT undo what it already wrote — that is rollback.
 *
 * @param {string} slug Source slug.
 * @return {Promise<{cancelled: boolean}>}
 */
export function cancelImportJob( slug ) {
	return restRequest( 'DELETE', '/import/job', { source: slug } );
}

/**
 * Undo an import: removes what it created and re-enables the source's own definitions.
 *
 * @param {string} slug Source slug.
 * @return {Promise<object>}
 */
export function rollbackImport( slug ) {
	return restRequest( 'POST', '/import/rollback', { source: slug } );
}

/**
 * Drop the value backups this importer wrote. Rollback stops being possible afterwards.
 *
 * @param {string} slug Source slug.
 * @return {Promise<{removed:number, message:string}>}
 */
export function cleanupImportBackups( slug ) {
	return restRequest( 'POST', '/import/cleanup', { source: slug } );
}

/**
 * Location rule dropdown options (GET, cacheable per param).
 *
 * @param {string} param Rule key, e.g. 'page', 'post_taxonomy'.
 * @return {Promise<{ items: Array, groups?: Array }>}
 */
export function fetchLocationChoices( param ) {
	return restGet( `/location-choices?param=${ encodeURIComponent( param ) }` );
}

/**
 * Terms list for Post Object field builder (taxonomy:term_id → label).
 */
export function fetchPostObjectTermChoices() {
	return restGet( '/post-object-terms' );
}

/**
 * Duplicate field group - creates new with (Copy) suffix.
 */
export function duplicateFieldGroup( item ) {
	const data = item.data && typeof item.data === 'object' ? { ...item.data } : {};
	const copyLabel = __( 'Copy', 'nexter-extension' );
	data.title = ( data.title || item.title || 'Field Group' ) + ' (' + copyLabel + ')';
	if ( data.key ) {
		data.key = data.key + '_copy';
	}
	return saveFieldGroup( 0, data );
}
