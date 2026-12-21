/**
 * Content SEO – REST API for global settings, schema, sitemap, indexing.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { __ } from '../utils/i18n';
import { emitSaveToast } from '../utils/saveToast';

const config = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : { restUrl: '', restNonce: '' };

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

function handleResponse( r ) {
	if ( ! r.ok ) {
		return r.text().then( ( text ) => {
			let b = {};
			if ( text ) {
				try {
					b = JSON.parse( text );
				} catch {
					b = {};
				}
			}
			const err = new Error( b?.message || ( text && text.slice( 0, 240 ).trim() ) || `HTTP ${ r.status }` );
			if ( b?.code ) {
				err.code = b.code;
			}
			if ( b?.data && typeof b.data.status !== 'undefined' ) {
				err.status = b.data.status;
			} else {
				err.status = r.status;
			}
			throw err;
		} );
	}
	return r.json();
}

/**
 * GET global SEO settings.
 * @returns {Promise<Object>}
 */
// All 14 settings sub-tabs read the SAME full settings option. Cache it so navigating between
// sub-tabs is instant instead of re-fetching (and re-showing a 2–3s spinner) on every click.
// Always hand out a deep clone so a section mutating its local copy can't corrupt the cache.
let settingsCache = null;

function cloneSettings( s ) {
	try {
		return ( typeof structuredClone === 'function' ) ? structuredClone( s ) : JSON.parse( JSON.stringify( s ) );
	} catch ( e ) {
		return s;
	}
}

/**
 * GET global SEO settings (cached after the first call).
 *
 * @param {{ force?: boolean }} [opts] Pass { force: true } to bypass the cache and refetch.
 * @returns {Promise<Object>}
 */
export function getSettings( opts = {} ) {
	if ( ! opts.force && settingsCache ) {
		return Promise.resolve( cloneSettings( settingsCache ) );
	}
	const url = getRestUrl( 'seo/settings' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => {
			const data = res?.data ?? res;
			if ( data && typeof data === 'object' ) {
				settingsCache = cloneSettings( data );
			}
			return cloneSettings( data );
		} );
}

/**
 * POST update global SEO settings.
 * @param {Object} settings Settings object to merge and save.
 * @returns {Promise<Object>}
 */
export function updateSettings( settings ) {
	const url = getRestUrl( 'seo/settings' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { settings } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res )
		.then( ( data ) => {
			// Keep the shared cache warm with the authoritative saved settings so the next sub-tab
			// navigation stays instant (and never serves pre-save stale data).
			if ( data && typeof data === 'object' && data?.saved === true ) {
				settingsCache = cloneSettings( settings );
			} else {
				settingsCache = null; // Unknown response shape — refetch next time to be safe.
			}
			// Success feedback for every settings sub-tab's Save button (rendered globally by
			// SeoLayout). Previously a successful save gave no visible confirmation.
			emitSaveToast( 'success', __( 'Settings saved.', 'nexter-extension' ) );
			return data;
		} )
		.catch( ( err ) => {
			emitSaveToast( 'error', __( 'Could not save settings.', 'nexter-extension' ), err?.message );
			throw err; // Re-throw so callers still handle / inline-display the error.
		} );
}

/**
 * POST export SEO bundle (JSON) with selected groups.
 *
 * @param {{ global?: boolean, schema?: boolean, required_resources?: boolean }} include
 * @returns {Promise<Object>} Bundle object (version, source, global, schema, required_resources, …).
 */
export function exportSeoBundle( include ) {
	const url = getRestUrl( 'seo/import-export/export' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { include: include || {} } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST import SEO bundle from another site.
 *
 * @param {Object} bundle Parsed JSON from export file.
 * @returns {Promise<Object>}
 */
export function importSeoBundle( bundle ) {
	const url = getRestUrl( 'seo/import-export/import' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { bundle } ),
	} )
		.then( handleResponse )
		.then( ( res ) => {
			// An import rewrites settings wholesale — drop the cache so sub-tabs refetch fresh data.
			settingsCache = null;
			return res?.data ?? res;
		} );
}

/**
 * POST run full Site SEO Audit.
 * @returns {Promise<{ run_at: number, checks: object[], score: number }>}
 */
export function runSeoAudit() {
	const url = getRestUrl( 'seo/audit/run' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( {} ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST one bulk alt-text batch. Fills alt on existing images that have none, `limit` at a time.
 * Returns { scanned, updated, remaining, done }; loop until `done` is true.
 *
 * @param {number} limit Batch size.
 */
export function bulkImageAlt( limit = 50 ) {
	const url = getRestUrl( 'seo/image/bulk-alt' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { limit } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET last stored audit snapshot (may be null).
 */
export function getLastSeoAudit() {
	const url = getRestUrl( 'seo/audit/last' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET aggregated dashboard summary (audit + scan info + module statuses).
 */
export function getSeoDashboardSummary() {
	const url = getRestUrl( 'seo/dashboard' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET auto-scan schedule (frequency, time, day, email + computed next_run_at).
 */
export function getAuditSchedule() {
	const url = getRestUrl( 'seo/audit/schedule' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST save auto-scan schedule.
 * @param {{ frequency: 'off'|'daily'|'weekly'|'monthly', time: string, day: string, email_enabled: boolean, email_to: string }} schedule
 */
export function saveAuditSchedule( schedule ) {
	const url = getRestUrl( 'seo/audit/schedule' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( schedule || {} ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST apply fix for an audit issue id (matches PHP fix_issue_id).
 * @param {string} issueId
 */
export function fixSeoAuditIssue( issueId ) {
	const url = getRestUrl( 'seo/audit/fix' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { issue_id: issueId } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET schema config.
 * @returns {Promise<Object>}
 */
export function getSchema() {
	const url = getRestUrl( 'seo/schema' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST save schema.
 * @param {Object} schema Schema config.
 * @returns {Promise<Object>}
 */
export function saveSchema( schema ) {
	const url = getRestUrl( 'seo/schema' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { schema } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST schema display-conditions popup HTML (Include In / Exclude From).
 *
 * @param {{ show_on?: { rules?: string[] }, not_show_on?: { rules?: string[] } }} body
 * @returns {Promise<{ html: string }>}
 */
export function fetchSchemaConditionsMarkup( body ) {
	const url = getRestUrl( 'seo/schema/conditions-markup' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( body || {} ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET sitemap config.
 * @returns {Promise<Object>}
 */
export function getSitemap() {
	const url = getRestUrl( 'seo/sitemap' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST regenerate sitemap (flush rewrite rules, clear cache).
 * @returns {Promise<Object>}
 */
export function regenerateSitemap() {
	const url = getRestUrl( 'seo/sitemap/regenerate' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST bulk index URLs.
 * @param {string[]} urls URLs to submit.
 * @param {string} action 'update' | 'remove'
 * @returns {Promise<Object>}
 */
export function runBulkIndex( urls, action = 'update' ) {
	const url = getRestUrl( 'seo/indexing' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { urls, action } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET IndexNow / indexing logs (paginated).
 * @param {{ page?: number, per_page?: number, orderby?: string, order?: string }} query
 * @returns {Promise<{ items: object[], total: number, page: number, per_page: number }>}
 */
export function getIndexingLogs( query = {} ) {
	const params = new URLSearchParams();
	params.set( 'page', String( query.page ?? 1 ) );
	params.set( 'per_page', String( query.per_page ?? 15 ) );
	if ( query.orderby ) {
		params.set( 'orderby', query.orderby );
	}
	if ( query.order ) {
		params.set( 'order', query.order );
	}
	const path = `seo/indexing/logs?${ params.toString() }`;
	const url = getRestUrl( path );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * DELETE all indexing logs.
 * @returns {Promise<object>}
 */
export function deleteIndexingLogs() {
	const url = getRestUrl( 'seo/indexing/logs' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'DELETE',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET redirection rules + auto_redirect flag.
 * @returns {Promise<{ auto_redirect: boolean, rules: object[] }>}
 */
export function getRedirection() {
	const url = getRestUrl( 'redirection' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * PATCH master Auto Redirect switch.
 * @param {boolean} autoRedirect
 */
export function patchRedirectionAuto( autoRedirect ) {
	const url = getRestUrl( 'redirection/settings' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'PATCH',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { auto_redirect: !! autoRedirect } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST new redirect rule.
 * @param {object} rule
 */
export function createRedirectionRule( rule ) {
	const url = getRestUrl( 'redirection/rules' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( rule ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * PUT update rule by id.
 * @param {string} id
 * @param {object} rule
 */
export function updateRedirectionRule( id, rule ) {
	const url = getRestUrl( `redirection/rules/${ encodeURIComponent( id ) }` );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'PUT',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( rule ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * PATCH rule (e.g. enabled only).
 * @param {string} id
 * @param {object} patch
 */
export function patchRedirectionRule( id, patch ) {
	const url = getRestUrl( `redirection/rules/${ encodeURIComponent( id ) }` );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'PATCH',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( patch ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * DELETE rule.
 * @param {string} id
 */
export function deleteRedirectionRule( id ) {
	const url = getRestUrl( `redirection/rules/${ encodeURIComponent( id ) }` );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'DELETE',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET paginated 404 monitor log.
 * @param {{ page?: number, per_page?: number, orderby?: string, order?: 'asc'|'desc', search?: string }} query
 * @returns {Promise<{ enabled: boolean, rows: object[], total: number }>}
 */
export function get404Log( query = {} ) {
	const params = new URLSearchParams();
	params.set( 'page', String( query.page ?? 1 ) );
	params.set( 'per_page', String( query.per_page ?? 20 ) );
	if ( query.orderby ) params.set( 'orderby', query.orderby );
	if ( query.order ) params.set( 'order', query.order );
	if ( query.search ) params.set( 'search', query.search );
	const url = getRestUrl( `seo/404-log?${ params.toString() }` );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers: restHeaders() } )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * PATCH 404 monitor enable flag.
 * @param {boolean} enabled
 */
export function patch404LogSettings( enabled ) {
	const url = getRestUrl( 'seo/404-log/settings' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'PATCH',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { enabled: !! enabled } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * DELETE a single 404 log row by id.
 * @param {number} id
 */
export function delete404LogRow( id ) {
	const url = getRestUrl( `seo/404-log/${ encodeURIComponent( id ) }` );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'DELETE',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * DELETE all 404 log rows.
 */
export function clear404Log() {
	const url = getRestUrl( 'seo/404-log' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'DELETE',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * GET which other SEO plugins have data on this site.
 *
 * @returns {Promise<{ sources: Array<{ source: string, label: string, detected: boolean, counts?: { posts_remaining: number, terms_remaining: number, redirections: number, has_settings: boolean, plugin_active: boolean }, state?: Object }> }>}
 */
export function detectImportSources() {
	const url = getRestUrl( 'seo/import/detect' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'GET',
		credentials: 'same-origin',
		headers: restHeaders(),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST preview an import. Writes nothing.
 *
 * @param {string} source Source slug, e.g. 'yoast'.
 * @returns {Promise<{ counts: Object, settings_diff: Object, postmeta_coverage: Object, skipped: Array<{ key: string, count: number, reason: string }>, unknown_variables: Object }>}
 */
export function dryRunImport( source ) {
	const url = getRestUrl( 'seo/import/dry-run' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { source } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST one slice of an import. Call again while `done` is false.
 *
 * @param {string}   source     Source slug.
 * @param {string[]} categories Any of settings, postmeta, termmeta, redirections.
 * @param {number}   batchSize  Objects per request, 1-500.
 * @param {boolean}  retry      Clear the recorded failure counts before running.
 * @returns {Promise<{ done: boolean, imported: Object, failed: Object, remaining: { posts: number, terms: number } }>}
 */
export function runImportBatch( source, categories, batchSize, retry ) {
	const url = getRestUrl( 'seo/import/run' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	const body = { source };
	if ( Array.isArray( categories ) && categories.length ) {
		body.categories = categories;
	}
	if ( batchSize ) {
		body.batch_size = batchSize;
	}
	if ( retry ) {
		body.retry = true;
	}
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( body ),
	} )
		.then( handleResponse )
		.then( ( res ) => {
			// Settings may have been rewritten by this slice; make sub-tabs refetch.
			settingsCache = null;
			return res?.data ?? res;
		} );
}

/**
 * POST re-read a sample of imported objects and confirm the values actually landed.
 *
 * @param {string} source Source slug.
 * @param {number} sample Objects to check, 1-200.
 * @returns {Promise<{ objects: number, checked: number, matched: number, verified: boolean, issues: Array<{ id: number, title: string, missing: string[] }> }>}
 */
export function verifyImport( source, sample ) {
	const url = getRestUrl( 'seo/import/verify' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { source, sample: sample || 50 } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}

/**
 * POST clear the per-object markers so the source can be imported again.
 * Imported values are left alone; a re-run overwrites them.
 *
 * @param {string} source Source slug.
 * @returns {Promise<{ reset: boolean }>}
 */
export function resetImport( source ) {
	const url = getRestUrl( 'seo/import/reset' );
	if ( ! url ) return Promise.reject( new Error( 'REST URL not configured' ) );
	return fetch( url, {
		method: 'POST',
		credentials: 'same-origin',
		headers: restHeaders(),
		body: JSON.stringify( { source } ),
	} )
		.then( handleResponse )
		.then( ( res ) => res?.data ?? res );
}
