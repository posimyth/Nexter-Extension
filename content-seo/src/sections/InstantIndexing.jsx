/**
 * Content SEO – Instant Indexing (IndexNow): settings, bulk URLs, logs.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { __, sprintf } from '../utils/i18n';
import { getSettings, updateSettings, runBulkIndex, getIndexingLogs, deleteIndexingLogs } from '../api/settingsApi';
import { Button, Spinner, Container, Typography, Toggle, MultiSelect, Textarea, Toast, Table, Pagination, Field, Alert } from 'nexter-ui-component';

const LOG_ITEM_IDS = new Set( [ 'instant-indexing-logs' ] );

const TrashIcon = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
		<path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />
	</svg>
);

function getPostTypes() {
	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	return Array.isArray( cfg.postTypes ) ? cfg.postTypes : [];
}

function formatLogTime( ts ) {
	if ( ! ts ) {
		return '—';
	}
	try {
		return new Date( ts * 1000 ).toLocaleString( undefined, { dateStyle: 'long', timeStyle: 'medium' } );
	} catch ( e ) {
		return String( ts );
	}
}

// Friendly text for known IndexNow / Bing error codes.
const INDEXNOW_ERROR_MESSAGES = {
	InvalidRequestParameters: __( 'Invalid request — please check the submitted URLs.', 'nexter-extension' ),
	InvalidFormat: __( 'The request format was invalid.', 'nexter-extension' ),
	InvalidKey: __( 'The IndexNow API key is invalid.', 'nexter-extension' ),
	InvalidKeyLocation: __( 'The IndexNow key file could not be found on your site.', 'nexter-extension' ),
	KeyNotFound: __( 'The IndexNow key file could not be found on your site.', 'nexter-extension' ),
	UrlsNotAccepted: __( 'Some URLs were not accepted (they may be off-domain or invalid).', 'nexter-extension' ),
	TooManyRequests: __( 'Too many requests — please wait a moment and try again.', 'nexter-extension' ),
	Forbidden: __( 'The request was rejected (403). Verify your key and its location.', 'nexter-extension' ),
};

/**
 * IndexNow / REST errors often arrive as a JSON body (sometimes a WP_Error envelope whose
 * `message` is itself nested JSON). Surface a single human-readable message — the same one shown
 * in the Logs tab — never the raw JSON. Recurses through nested JSON and maps known error codes.
 *
 * @param {string|number|undefined|null} raw
 * @param {number} depth Recursion guard.
 * @returns {string}
 */
function formatIndexNowResponseText( raw, depth = 0 ) {
	if ( raw == null || raw === '' ) {
		return '';
	}
	const s = typeof raw === 'string' ? raw.trim() : String( raw ).trim();
	if ( ! s ) {
		return '';
	}
	const looksJson = ( s.startsWith( '{' ) && s.includes( '"' ) ) || ( s.startsWith( '[' ) && s.includes( '"' ) );
	if ( looksJson && depth < 4 ) {
		try {
			const j = JSON.parse( s );
			if ( j && typeof j === 'object' ) {
				// Known IndexNow/Bing error code → friendly sentence.
				if ( typeof j.errorCode === 'string' && INDEXNOW_ERROR_MESSAGES[ j.errorCode ] ) {
					return INDEXNOW_ERROR_MESSAGES[ j.errorCode ];
				}
				// Otherwise prefer a human field; recurse in case it is itself JSON (e.g. the
				// WP_Error envelope's `message` containing the raw IndexNow body).
				for ( const key of [ 'message', 'error', 'detail', 'title', 'errorCode' ] ) {
					if ( typeof j[ key ] === 'string' && j[ key ].trim() ) {
						return formatIndexNowResponseText( j[ key ].trim(), depth + 1 );
					}
				}
			}
		} catch ( e ) {
			// keep raw string
		}
	}
	return s;
}

function IndexingLogsPanel() {
	const [ items, setItems ] = useState( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ page, setPage ] = useState( 1 );
	const [ orderby, setOrderby ] = useState( 'time' );
	const [ order, setOrder ] = useState( 'desc' );
	const [ loading, setLoading ] = useState( true );
	const [ deleting, setDeleting ] = useState( false );
	const perPage = 15;

	const fetchLogs = useCallback( () => {
		setLoading( true );
		getIndexingLogs( { page, per_page: perPage, orderby, order } )
			.then( ( data ) => {
				setItems( data.items || [] );
				setTotal( typeof data.total === 'number' ? data.total : 0 );
			} )
			.catch( () => {
				setItems( [] );
				setTotal( 0 );
			} )
			.finally( () => setLoading( false ) );
	}, [ page, orderby, order ] );

	useEffect( () => {
		fetchLogs();
	}, [ fetchLogs ] );

	const totalPages = Math.max( 1, Math.ceil( total / perPage ) );

	const handleSort = ( col ) => {
		if ( orderby === col ) {
			setOrder( ( o ) => ( o === 'asc' ? 'desc' : 'asc' ) );
		} else {
			setOrderby( col );
			setOrder( col === 'time' ? 'desc' : 'asc' );
		}
		setPage( 1 );
	};

	const handleDeleteAll = () => {
		if ( ! window.confirm( __( 'Delete all indexing logs? This cannot be undone.', 'nexter-extension' ) ) ) {
			return;
		}
		setDeleting( true );
		deleteIndexingLogs()
			.then( () => getIndexingLogs( { page: 1, per_page: perPage, orderby, order } ) )
			.then( ( data ) => {
				setItems( data.items || [] );
				setTotal( typeof data.total === 'number' ? data.total : 0 );
				setPage( 1 );
			} )
			.catch( () => {
				setItems( [] );
				setTotal( 0 );
				setPage( 1 );
			} )
			.finally( () => setDeleting( false ) );
	};

	const sortHeader = ( col, text ) => (
		<Button variant="ghost" size="sm" className="nxp-title-label" onClick={ () => handleSort( col ) }>
			{ text }
			<span aria-hidden="true">⇅</span>
		</Button>
	);

	const columns = [
		{ key: 'time', label: sortHeader( 'time', __( 'Time', 'nexter-extension' ) ) },
		{ key: 'url', label: sortHeader( 'url', __( 'URL', 'nexter-extension' ) ) },
		{ key: 'response', label: sortHeader( 'response', __( 'Response', 'nexter-extension' ) ) },
	];

	const tableRows = items.map( ( row ) => ( {
		time: formatLogTime( row.time ),
		url: (
			<a href={ row.url } target="_blank" rel="noopener noreferrer" className="nxp-text-primary">
				{ row.url }
			</a>
		),
		response: (
			<span
				className={ `nxp-rounded-sm nxp-px-8 nxp-py-4 nxp-weight-medium ${ row.ok ? 'nxp-text-success' : 'nxp-text-error' }` }
				style={ { display: 'inline-block', background: row.ok ? '#ecfdf5' : '#fef2f2' } }
			>
				{ formatIndexNowResponseText( row.response ) ||
					( row.code != null && row.code !== '' ? String( row.code ) : '—' ) }
			</span>
		),
	} ) );

	return (
		<Container direction="column" gap="md">
			<Container justify="between" align="center" wrap="wrap" gap="sm">
				<div className="nxp-subheading">{ __( 'Logs', 'nexter-extension' ) }</div>
				<Button
					size="sm"
					variant="destructive"
					onClick={ handleDeleteAll }
					loading={ deleting }
					disabled={ deleting || total === 0 }
				>
					{ ! deleting && <TrashIcon /> }
					{ __( 'Delete Logs', 'nexter-extension' ) }
				</Button>
			</Container>

			{ loading ? (
				<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
					{ __( 'Loading…', 'nexter-extension' ) }
				</Typography>
			) : items.length === 0 ? (
				<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
					{ __( 'No log entries yet.', 'nexter-extension' ) }
				</Typography>
			) : (
				<>
					<Table columns={ columns } rows={ tableRows } />
					{ total > 0 && (
						<Container justify="between" align="center" wrap="wrap" gap="sm">
							<Typography variant="sm" className="nxp-text-muted nxp-m-0">
								{ sprintf(
									/* translators: 1: current page, 2: total pages */
									__( 'Page %1$d out of %2$d', 'nexter-extension' ),
									page,
									totalPages
								) }
							</Typography>
							<Pagination page={ page } totalPages={ totalPages } onChange={ setPage } />
						</Container>
					) }
				</>
			) }
		</Container>
	);
}

/** Exclude post types via the library MultiSelect (tags + dropdown). */
function ExcludePostTypesField( { excludeMap, postTypes, onChange } ) {
	const excludedSlugs = useMemo(
		() => Object.keys( excludeMap || {} ).filter( ( slug ) => excludeMap[ slug ] ),
		[ excludeMap ]
	);

	if ( postTypes.length === 0 ) {
		return <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ __( 'No post types available.', 'nexter-extension' ) }</Typography>;
	}

	return (
		<MultiSelect
			options={ postTypes.map( ( pt ) => ( { value: pt.slug, label: pt.label } ) ) }
			value={ excludedSlugs }
			placeholder={ __( 'Select post types to exclude…', 'nexter-extension' ) }
			searchable={ postTypes.length > 6 }
			onChange={ ( vals ) => {
				const next = {};
				( vals || [] ).forEach( ( slug ) => { if ( slug ) next[ slug ] = true; } );
				onChange( next );
			} }
		/>
	);
}

export default function InstantIndexing( {
	activeItemId = 'instant-indexing-settings',
	subTabItems,
	headingLabel,
	onSubTabClick,
} ) {
	const isLogsView = LOG_ITEM_IDS.has( activeItemId );

	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ urls, setUrls ] = useState( '' );
	const [ bulkSubmitting, setBulkSubmitting ] = useState( false );
	const [ toast, setToast ] = useState( null );

	const postTypes = useMemo( () => getPostTypes(), [] );

	// Resolve the site's host so different-domain URLs can be rejected before we ever hit the
	// API. IndexNow only accepts URLs on the site's exact host, and a single off-domain URL
	// makes it reject the whole batch — so we must not accept other domains.
	const siteHost = useMemo( () => {
		const candidates = [ settings?.preview_data?.[ '%site_url%' ], settings?.robots_txt_url ];
		for ( const c of candidates ) {
			if ( typeof c === 'string' && c ) {
				try {
					return new URL( c ).host.toLowerCase();
				} catch ( e ) {
					// try next candidate
				}
			}
		}
		if ( typeof window !== 'undefined' && window.location ) {
			return window.location.host.toLowerCase();
		}
		return '';
	}, [ settings ] );

	useEffect( () => {
		if ( isLogsView ) {
			setLoading( false );
			return undefined;
		}
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
		return undefined;
	}, [ isLogsView ] );

	useEffect( () => {
		if ( ! toast ) {
			return undefined;
		}
		const t = window.setTimeout( () => setToast( null ), 3000 );
		return () => window.clearTimeout( t );
	}, [ toast ] );

	const update = useCallback( ( key, value ) => {
		setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );
	}, [] );

	const save = useCallback( () => {
		setSaving( true );
		updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } );
	}, [ settings ] );

	const handleBulkSubmit = useCallback( () => {
		const entries = urls.split( /\n/ ).map( ( u ) => u.trim() ).filter( Boolean );
		if ( ! entries.length ) {
			return;
		}

		// Enforce the 100-URL ceiling instead of silently truncating with .slice(). Previously
		// entering more than 100 URLs quietly dropped the extras and submitted the first 100, so
		// the "max 100" rule appeared not to work — now we block and tell the user to trim.
		const MAX_URLS = 100;
		if ( entries.length > MAX_URLS ) {
			setToast( {
				type: 'error',
				title: sprintf(
					/* translators: 1: number entered, 2: maximum allowed */
					__( 'You entered %1$d URLs, but a maximum of %2$d can be submitted at once.', 'nexter-extension' ),
					entries.length,
					MAX_URLS
				),
				hint: __( 'Please remove some URLs and try again.', 'nexter-extension' ),
			} );
			return;
		}
		const list = entries;

		// Reject different-domain (and malformed / non-http) URLs up front so they are never
		// accepted. IndexNow only indexes URLs on this site's exact host; other domains are
		// dropped here and the user is told, rather than being silently swallowed by the API.
		const sameDomain = [];
		const offDomain  = [];
		list.forEach( ( u ) => {
			let parsed;
			try {
				parsed = new URL( u );
			} catch ( e ) {
				offDomain.push( u );
				return;
			}
			const scheme = parsed.protocol.replace( ':', '' ).toLowerCase();
			if ( scheme !== 'http' && scheme !== 'https' ) {
				offDomain.push( u );
				return;
			}
			if ( siteHost && parsed.host.toLowerCase() !== siteHost ) {
				offDomain.push( u );
				return;
			}
			sameDomain.push( u );
		} );

		if ( ! sameDomain.length ) {
			setToast( {
				type: 'error',
				title: __( 'No same-domain URLs to submit.', 'nexter-extension' ),
				hint: siteHost
					? sprintf(
						/* translators: %s: site host */
						__( 'IndexNow only accepts URLs on %s — different domains are not allowed.', 'nexter-extension' ),
						siteHost
					)
					: __( 'Only http(s) URLs on this site are allowed.', 'nexter-extension' ),
			} );
			return;
		}

		setToast( null );
		setBulkSubmitting( true );
		runBulkIndex( sameDomain, 'update' )
			.then( ( res ) => {
				const n = res?.submitted ?? sameDomain.length;
				const dropped = offDomain.length + ( typeof res?.skipped === 'number' ? res.skipped : 0 );
				const excluded = typeof res?.excluded === 'number' ? res.excluded : 0;
				const hints = [];
				if ( dropped > 0 ) {
					hints.push( sprintf(
						/* translators: %d: number of skipped URLs */
						__( 'Skipped %d URL(s) on a different domain — only URLs on this site can be submitted.', 'nexter-extension' ),
						dropped
					) );
				}
				if ( excluded > 0 ) {
					hints.push( sprintf(
						/* translators: %d: number of URLs skipped for excluded post type */
						__( 'Skipped %d URL(s) (excluded post type).', 'nexter-extension' ),
						excluded
					) );
				}
				setToast( {
					type: 'success',
					title: n > 0
						? sprintf(
							/* translators: %d: number of URLs */
							__( 'Successfully submitted %d URL(s).', 'nexter-extension' ),
							n
						)
						: __( 'No URLs submitted.', 'nexter-extension' ),
					hint: hints.length ? hints.join( ' ' ) : undefined,
				} );
			} )
			.catch( ( e ) => {
				const code = typeof e?.status === 'number' ? e.status : null;
				const rawMsg = e?.message || __( 'Request failed.', 'nexter-extension' );
				const msg = formatIndexNowResponseText( rawMsg ) || rawMsg;
				setToast( {
					type: 'error',
					title:
						code != null
							? sprintf(
								/* translators: 1: HTTP or API code, 2: message */
								__( 'Code: %1$d, Message: %2$s', 'nexter-extension' ),
								code,
								msg
							)
							: msg,
					hint: __( 'Please check the logs for more details or try again.', 'nexter-extension' ),
				} );
			} )
			.finally( () => setBulkSubmitting( false ) );
	}, [ urls, siteHost ] );

	const renderSubTabs = () => (
		subTabItems && (
			<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center" wrap="wrap" gap="md">
				{ subTabItems.map( ( item ) => (
					<Button
						key={ item.id }
						type="button"
						variant={ activeItemId === item.id ? 'primary' : 'secondary' }
						onClick={ () => onSubTabClick?.( item ) }
						className="nxp-px-12 nxp-py-10 nxp-weight-regular"
						style={ { minWidth: '50px' } }
					>
						{ item.label }
					</Button>
				) ) }
			</Container>
		)
	);

	if ( isLogsView ) {
		return (
			<Container direction="column" gap="20" className="nxp-w-full">
				<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md" style={{minHeight:'80px'}}>
					<h3 className="nxp-subheading">{ headingLabel || __( 'Instant Indexing', 'nexter-extension' ) }</h3>
				</Container>
				{ renderSubTabs() }
				<Container direction="column" gap="20" className="nxp-section-cover" role="tabpanel">
					<IndexingLogsPanel />
				</Container>
			</Container>
		);
	}

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	const excludeMap = settings.indexnow_exclude_types && typeof settings.indexnow_exclude_types === 'object'
		? settings.indexnow_exclude_types
		: {};

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( 'Instant Indexing', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			{ renderSubTabs() }

			{ toast && typeof document !== 'undefined' && createPortal(
				<div aria-live="polite" style={ { position: 'fixed', bottom: 20, right: 20, zIndex: 99999, maxWidth: 380 } }>
					<Toast
						variant={ toast.type === 'error' ? 'error' : 'success' }
						title={ toast.title }
						description={ toast.hint }
						onClose={ () => setToast( null ) }
					/>
				</div>,
				document.body
			) }

			<Container direction="column" gap="20" className="nxp-section-cover" role="tabpanel">
				<Container direction="column" gap="md">
					<div className="nxp-subheading">{ __( 'General Settings', 'nexter-extension' ) }</div>
					<Container wrap="wrap" gap="20" align="stretch">
						<Container
							className="nxp-border nxp-rounded-md nxp-p-16"
							justify="between"
							align="center"
							gap="md"
							style={ { flex: '1 1 320px' } }
						>
							<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
								<div className="nxp-title-label">
									{ __( 'Enable Automatic Indexing', 'nexter-extension' ) }
								</div>
								<p className="nxp-body">
									{ __( 'Automatically send indexing requests when you publish or update content. Turn off to submit manually.', 'nexter-extension' ) }
								</p>
							</Container>
							<Toggle
								checked={ !! settings.enable_indexnow }
								onChange={ ( next ) => update( 'enable_indexnow', next ) }
							/>
						</Container>

						<Container
							className="nxp-border nxp-rounded-md nxp-p-16"
							direction="column"
							gap="sm"
							style={ { flex: '1 1 320px' } }
						>
							<div className="nxp-title-label">
								{ __( 'Exclude Post Types', 'nexter-extension' ) }
							</div>
							<ExcludePostTypesField
								excludeMap={ excludeMap }
								postTypes={ postTypes }
								onChange={ ( next ) => update( 'indexnow_exclude_types', next ) }
							/>
						</Container>
					</Container>
				</Container>

				<Container direction="column" gap="md">
					<div className="nxp-subheading">{ __( 'Bulk Indexing', 'nexter-extension' ) }</div>
					<Container className="nxp-border nxp-rounded-md nxp-p-16" direction="column" gap="sm">
						<Field label={ __( 'Submit URLs For Indexing', 'nexter-extension' ) } htmlFor="nxt-seo-indexnow-bulk-urls" hint={__( 'Enter one URL per line to submit them to IndexNow (max 100 URLs)', 'nexter-extension' )}>
							<Textarea
								id="nxt-seo-indexnow-bulk-urls"
								name="indexnow_bulk_urls"
								rows={ 10 }
								value={ urls }
								placeholder={ __( 'Enter Your URLs', 'nexter-extension' ) }
								onChange={ ( e ) => setUrls( e.target.value ) }
							/>
						</Field>
						<div>
							<Button variant="primary" onClick={ handleBulkSubmit } loading={ bulkSubmitting } disabled={ bulkSubmitting }>
								{ bulkSubmitting ? __( 'Submitting…', 'nexter-extension' ) : __( 'Submit URLs', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				</Container>
			</Container>
		</Container>
	);
}
