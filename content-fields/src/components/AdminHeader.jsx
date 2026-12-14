/**
 * Admin header: matches code-snippets snippetheader structure and classes.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { memo, useCallback, useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from '../utils/toast';
import { Alert } from 'nxt-dashboard/components/nx-controls';
import NxSwitch from 'nxt-dashboard/components/nx-switch';
import { NxConfirm } from 'nxt-dashboard/components/nx-feedback';
import { NxTip } from 'nxt-dashboard/components/nx-form';
import { Container, Button } from './ui/fields';
import { fetchBootstrap, importDefinitions, fetchImportSources } from '../api';
import { setItems, setLoading } from '../slices/contentTypesSlice';
import ImportFileModal from './ImportFileModal';
import { useBasePath } from '../App';

import { __, sprintf } from '@wordpress/i18n';

const dashboardUrl = ( typeof nxt_code_snippet_data !== 'undefined' && nxt_code_snippet_data.dashboard_url )
	? nxt_code_snippet_data.dashboard_url
	: ( typeof nexter_admin_config !== 'undefined' && nexter_admin_config?.admin_url )
		? nexter_admin_config.admin_url + 'admin.php?page=nexter_welcome'
		: '#';

const SettingsIcon = memo( function SettingsIcon() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 12 12" aria-hidden="true">
			<g stroke="currentColor" clipPath="url(#nxt-ct-settings-clip)">
				<path strokeLinecap="round" d="m10.659 3.57-.247-.428c-.187-.324-.28-.485-.439-.55s-.338-.014-.697.088l-.61.172a1 1 0 0 1-.68-.085l-.168-.097a1 1 0 0 1-.394-.484l-.167-.498c-.11-.33-.165-.495-.296-.59s-.304-.094-.651-.094h-.557c-.348 0-.521 0-.652.094-.13.095-.185.26-.295.59l-.167.498a1 1 0 0 1-.394.484l-.169.097a1 1 0 0 1-.679.085l-.61-.172c-.36-.102-.539-.153-.698-.088s-.252.226-.438.55l-.247.429c-.175.303-.263.455-.246.617s.134.292.369.552l.515.576c.126.16.216.438.216.688s-.09.528-.216.687l-.515.577c-.235.26-.352.39-.369.552s.07.313.246.617l.247.428c.186.324.28.486.438.55.16.065.339.014.698-.087l.61-.172a1 1 0 0 1 .68.084l.168.098a1 1 0 0 1 .394.483l.167.5c.11.33.164.494.295.589s.304.094.652.094h.557c.347 0 .52 0 .651-.094.131-.095.186-.26.296-.59l.167-.499a1 1 0 0 1 .394-.483l.168-.098a1 1 0 0 1 .68-.084l.61.172c.359.101.538.152.697.088.159-.065.252-.227.439-.55l.247-.429c.175-.304.262-.455.245-.617s-.134-.292-.368-.552l-.516-.577c-.126-.16-.215-.437-.215-.687s.09-.528.215-.688l.516-.576c.234-.26.351-.39.368-.552s-.07-.314-.245-.617Z" />
				<path d="M7.76 6a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Z" />
			</g>
			<defs>
				<clipPath id="nxt-ct-settings-clip">
					<path fill="#fff" d="M0 0h12v12H0z" />
				</clipPath>
			</defs>
		</svg>
	);
} );

/**
 * Newest export envelope schema this build understands. A file with a higher schema_version is
 * still attempted, but the user is warned it was made by a newer plugin version.
 */
const IMPORT_SUPPORTED_SCHEMA = 1;

/**
 * Normalize import JSON into a flat item array. Accepts the versioned envelope
 * ({ schema_version, items:[…] }), a bare array, or a single item (back-compat).
 *
 * @param {*} raw Parsed JSON.
 * @return {Array<object>}
 */
function normalizeImportRecords( raw ) {
	// Versioned envelope from export.
	if ( raw && typeof raw === 'object' && Array.isArray( raw.items ) ) {
		const ver = parseInt( raw.schema_version, 10 );
		if ( ver && ver > IMPORT_SUPPORTED_SCHEMA && typeof window !== 'undefined' && window.console ) {
			window.console.warn( 'Content Fields import: file schema_version ' + ver + ' is newer than supported ' + IMPORT_SUPPORTED_SCHEMA + '; importing best-effort.' );
		}
		return raw.items.filter( ( x ) => x && typeof x === 'object' );
	}
	// Legacy: bare array of rows.
	if ( Array.isArray( raw ) ) {
		return raw.filter( ( x ) => x && typeof x === 'object' );
	}
	// Legacy: single row object.
	if ( raw && typeof raw === 'object' && ( raw.kind || raw.data ) ) {
		return [ raw ];
	}
	throw new Error( __( 'Invalid file: expected a Content Fields export (or a content type object / array).', 'nexter-extension' ) );
}

function readFileAsText( file ) {
	return new Promise( ( resolve, reject ) => {
		const reader = new FileReader();
		reader.onload = () => resolve( typeof reader.result === 'string' ? reader.result : '' );
		reader.onerror = () => reject( new Error( __( 'Could not read file.', 'nexter-extension' ) ) );
		reader.readAsText( file, 'UTF-8' );
	} );
}

function AdminHeader() {
	const dispatch = useDispatch();
	const [ importOpen, setImportOpen ] = useState( false );
	const [ importing, setImporting ] = useState( false );
	const [ importSummary, setImportSummary ] = useState( null );
	// Only surfaced when ACF / Meta Box / Pods actually have data here, so sites that never used
	// them are not offered a migration that would find nothing.
	const [ migrateSources, setMigrateSources ] = useState( [] );
	const navigate = useNavigate();
	const basePath = useBasePath();
	const [ confirmOff, setConfirmOff ] = useState( false );
	const [ turningOff, setTurningOff ] = useState( false );

	// Same module switch as Code Snippets; off unloads the whole module on the next request.
	const turnOff = async () => {
		const cfg = typeof nxtContentTypesConfig !== 'undefined' ? nxtContentTypesConfig : {}; // eslint-disable-line no-undef
		setTurningOff( true );
		const form = new FormData();
		form.append( 'action', 'nexter_extra_ext_deactivate' );
		form.append( 'extension_type', 'fields' );
		form.append( 'active_deactive', 'deactive' );
		form.append( 'nexter_nonce', cfg.ajax_nonce || '' );
		try {
			const res = await fetch( cfg.ajaxurl || ajaxurl, { method: 'POST', body: form, credentials: 'same-origin' } ).then( ( r ) => r.json() ); // eslint-disable-line no-undef
			if ( res && false !== res.success ) {
				if ( basePath ) {
					window.location.hash = '#/content_fields';
					window.location.reload();
				} else {
					window.location.replace( ( cfg.adminUrl || '' ) + 'admin.php?page=nexter_welcome#/content_fields' );
				}
				return;
			}
		} catch ( e ) {
			// Falls through to the error below.
		}
		setTurningOff( false );
		setConfirmOff( false );
		toast.error( __( 'Could not turn Content Fields off. Please try again.', 'nexter-extension' ) );
	};

	useEffect( () => {
		let alive = true;
		fetchImportSources()
			.then( ( data ) => {
				if ( alive ) {
					setMigrateSources( ( data && data.sources ) || [] );
				}
			} )
			.catch( () => {
				// A failed probe just means no button; migration is still reachable at #/migrate.
			} );
		return () => {
			alive = false;
		};
	}, [] );

	const runContentTypesImport = useCallback( async ( file ) => {
		setImporting( true );
		try {
			// #17: reject a runaway file before reading it into memory (field-group exports are tiny),
			// and surface a friendly message for non-JSON instead of a raw SyntaxError.
			const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
			if ( file && typeof file.size === 'number' && file.size > MAX_IMPORT_BYTES ) {
				throw new Error( __( 'Import file is too large (maximum 5 MB).', 'nexter-extension' ) );
			}
			const text = await readFileAsText( file );
			let raw;
			try {
				raw = JSON.parse( text );
			} catch ( parseErr ) {
				throw new Error( __( 'That file is not valid JSON — please choose a Content Fields export file.', 'nexter-extension' ) );
			}
			const records = normalizeImportRecords( raw );
			if ( records.length === 0 ) {
				throw new Error( __( 'No content types found in file.', 'nexter-extension' ) );
			}
			// Server-side key-based upsert: existing keys update in place, new ones are created,
			// so re-importing the same file never duplicates definitions.
			const result = await importDefinitions( records );
			const created = ( result && result.created ) || 0;
			const updated = ( result && result.updated ) || 0;
			const errors = ( result && Array.isArray( result.errors ) ) ? result.errors : [];
			// Per-item outcomes for the summary panel (created|updated|skipped|failed). Older
			// servers only return created/updated/errors — derive counts from those as a fallback.
			const itemResults = ( result && Array.isArray( result.results ) ) ? result.results : [];
			const skipped = ( result && typeof result.skipped === 'number' ) ? result.skipped : 0;
			const failed = ( result && typeof result.failed === 'number' )
				? result.failed
				: ( skipped ? Math.max( 0, errors.length - skipped ) : errors.length );

			dispatch( setLoading( true ) );
			try {
				const data = await fetchBootstrap();
				const cptTax = data?.cpt_tax_items || [];
				const groupItems = data?.field_group_items || [];
				dispatch( setItems( [ ...cptTax, ...groupItems ] ) );
			} catch {
				dispatch( setLoading( false ) );
				toast.warning( __( 'Items were saved but the list could not be refreshed. Reload the page.', 'nexter-extension' ) );
				return;
			}
			// Persist a full, per-item summary so the user always knows exactly what succeeded vs
			// failed — even on a partial import — instead of a transient counts-only toast.
			setImportSummary( { created, updated, skipped, failed, results: itemResults } );

			/* translators: 1: number created, 2: number updated */
			const summary = sprintf( __( 'Import complete: %1$d added, %2$d updated.', 'nexter-extension' ), created, updated );
			if ( failed || skipped ) {
				/* translators: 1: number failed, 2: number skipped */
				toast.warning( summary + ' ' + sprintf( __( '%1$d failed, %2$d skipped — see summary below.', 'nexter-extension' ), failed, skipped ) );
			} else {
				toast.success( summary );
			}
		} catch ( err ) {
			const msg = err && err.message ? err.message : __( 'Import failed.', 'nexter-extension' );
			toast.error( msg );
			throw err;
		} finally {
			setImporting( false );
		}
	}, [ dispatch ] );

	const problemItems = importSummary
		? ( importSummary.results || [] ).filter( ( r ) => r && ( r.status === 'failed' || r.status === 'skipped' ) )
		: [];

	return (
		<>
		<Container justify="between" align="center" wrap="wrap" gap="md" className="nxt_cf_header">
			<Container align="center" gap="md" wrap="wrap">
				<a
					href={ '#' === dashboardUrl ? '#' : `${ dashboardUrl }#${ basePath || '/' }` }
					className="nxt_cf_brand"
					onClick={ ( e ) => {
						// Back to the Content Fields list, not the dashboard home; modified clicks still open a tab.
						if ( e.metaKey || e.ctrlKey || e.shiftKey || 1 === e.button ) {
							return;
						}
						e.preventDefault();
						navigate( basePath || '/' );
					} }
				>
					<span className="nxt_cf_brand__title">{ __( 'Content Fields', 'nexter-extension' ) }</span>
				</a>
				<Button
					variant="secondary"
					onClick={ () => setImportOpen( true ) }
					disabled={ importing }
				>
					{ __( 'Import Data', 'nexter-extension' ) }
				</Button>
				{ migrateSources.length > 0 && (
					<Button
						variant="secondary"
						onClick={ () => navigate( basePath + '/migrate' ) }
					>
						{ __( 'Migrate', 'nexter-extension' ) }
					</Button>
				) }
			</Container>
			<span className="nxt_module_power">
				<span className="nxt_module_power__label" aria-hidden="true">{ __( 'Content Fields', 'nexter-extension' ) }</span>
				<NxTip content={ __( 'Turn Content Fields off', 'nexter-extension' ) } position="bottom">
					<NxSwitch checked onChange={ () => setConfirmOff( true ) } label={ __( 'Content Fields module', 'nexter-extension' ) } />
				</NxTip>
			</span>
			<NxConfirm
				open={ confirmOff }
				tone="warning"
				title={ __( 'Turn off Content Fields?', 'nexter-extension' ) }
				body={ __( 'Your custom post types, taxonomies and field groups stop loading until you turn Content Fields back on. Nothing is deleted.', 'nexter-extension' ) }
				confirmLabel={ __( 'Turn off', 'nexter-extension' ) }
				busy={ turningOff }
				onConfirm={ turnOff }
				onCancel={ () => setConfirmOff( false ) }
			/>
			<ImportFileModal
				open={ importOpen }
				onClose={ () => {
					if ( ! importing ) {
						setImportOpen( false );
					}
				} }
				title={ __( 'Import Data', 'nexter-extension' ) }
				description={ __(
					'Choose a Content Fields JSON file (Post Types, Taxonomies, and Field Groups) to add them to this site.',
					'nexter-extension'
				) }
				fileFieldLabel={ __( 'Choose JSON File', 'nexter-extension' ) }
				onImport={ runContentTypesImport }
				isBusy={ importing }
			/>
		</Container>
		{ importSummary && (
			<div className="nxt_cf_toolbar">
				<Alert className="nxt_cf_import_summary" variant={ ( importSummary.failed || importSummary.skipped ) ? 'warning' : 'success' }>
					<Container direction="column" gap="sm">
						<Container justify="between" align="center" gap="md" wrap="wrap">
							<strong>
								{ __( 'Import summary', 'nexter-extension' ) }
								{ ': ' }
								{ `${ importSummary.created } ${ __( 'added', 'nexter-extension' ) }, ${ importSummary.updated } ${ __( 'updated', 'nexter-extension' ) }, ${ importSummary.failed } ${ __( 'failed', 'nexter-extension' ) }, ${ importSummary.skipped } ${ __( 'skipped', 'nexter-extension' ) }` }
							</strong>
							<Button variant="secondary" size="sm" onClick={ () => setImportSummary( null ) }>
								{ __( 'Dismiss', 'nexter-extension' ) }
							</Button>
						</Container>
						{ problemItems.length > 0 && (
							<ul style={ { margin: 0, paddingInlineStart: '18px' } }>
								{ problemItems.map( ( r, i ) => (
									<li key={ `${ r.index }-${ i }` }>
										<strong>{ r.title || r.key || `#${ r.index }` }</strong>
										{ r.kind ? ` (${ r.kind })` : '' }
										{ ' — ' }
										{ r.status === 'failed' ? __( 'failed', 'nexter-extension' ) : __( 'skipped', 'nexter-extension' ) }
										{ r.message ? `: ${ r.message }` : '' }
									</li>
								) ) }
							</ul>
						) }
					</Container>
				</Alert>
			</div>
		) }
		</>
	);
}

export default memo( AdminHeader );
