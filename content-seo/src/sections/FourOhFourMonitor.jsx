/**
 * Content SEO – 404 Monitor (paginated log viewer).
 *
 * @package Nexter_Extension
 * @since 4.7.1
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { __ } from '../utils/i18n';
import {
	Button,
	Spinner,
	Container,
	Typography,
	Toggle,
	Tooltip,
	Search,
	Table,
	Pagination,
	ConfirmButton,
	Toast,
} from 'nexter-ui-component';
import {
	get404Log,
	patch404LogSettings,
	delete404LogRow,
	clear404Log,
} from '../api/settingsApi';

const PER_PAGE = 20;
// Load the whole log in one request (server caps the table at this many rows), so the
// search filter and pagination can run entirely client-side — no API call per keystroke.
const FETCH_ALL = 5000;

const InfoIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="10" />
		<path d="M12 16v-4M12 8h.01" />
	</svg>
);

const TrashIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
		<path stroke="currentColor" strokeLinecap="round" strokeWidth="1.33" d="m13 3.668-.413 6.683c-.106 1.708-.159 2.562-.586 3.176-.212.303-.484.56-.8.752-.64.389-1.495.389-3.206.389-1.713 0-2.57 0-3.209-.39a2.7 2.7 0 0 1-.8-.754c-.428-.614-.48-1.47-.583-3.18L3 3.669M2 3.665h12m-3.296 0-.455-.938c-.303-.624-.454-.936-.715-1.13a1.3 1.3 0 0 0-.183-.115c-.288-.15-.635-.15-1.328-.15-.71 0-1.066 0-1.36.156a1.3 1.3 0 0 0-.185.12c-.264.202-.41.525-.706 1.172l-.403.885M6.333 11V7M9.667 11V7" />
	</svg>
);

const RedirectIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
		<path stroke="currentColor" strokeWidth="1.33" strokeLinecap="round" strokeLinejoin="round" d="m9 3 4 4-4 4M13 7H6.5A3.5 3.5 0 0 0 3 10.5V13" />
	</svg>
);

// sessionStorage key used to hand a 404 URL to the Redirect Manager's Add-New form.
const REDIRECT_PREFILL_KEY = 'nxtSeoRedirectPrefillFrom';

// Visually-hidden text so icon-only buttons still expose an accessible name to screen readers.
const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

let toastId = 0;
function useToasts() {
	const [ toasts, setToasts ] = useState( [] );
	const push = useCallback( ( message, type = 'success' ) => {
		const id = ++toastId;
		setToasts( ( prev ) => [ ...prev, { id, message, type } ] );
		window.setTimeout( () => {
			setToasts( ( prev ) => prev.filter( ( t ) => t.id !== id ) );
		}, 4500 );
	}, [] );
	const dismiss = useCallback( ( id ) => {
		setToasts( ( prev ) => prev.filter( ( t ) => t.id !== id ) );
	}, [] );
	return { toasts, push, dismiss };
}

function ToastStack( { toasts, onDismiss } ) {
	if ( typeof document === 'undefined' || ! toasts.length ) return null;
	return createPortal(
		<div
			aria-live="polite"
			style={ { position: 'fixed', bottom: 20, right: 20, zIndex: 99999, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380 } }
		>
			{ toasts.map( ( t ) => (
				<Toast
					key={ t.id }
					variant={ t.type === 'error' ? 'error' : 'success' }
					title={ t.message }
					onClose={ () => onDismiss( t.id ) }
				/>
			) ) }
		</div>,
		document.body
	);
}

function formatDateTime( raw ) {
	if ( ! raw ) return '';
	// Server returns GMT "YYYY-MM-DD HH:MM:SS" — parse as UTC then display in local time.
	const parts = String( raw ).split( /[-\s:]/ ).map( ( n ) => parseInt( n, 10 ) );
	if ( parts.length < 6 || parts.some( Number.isNaN ) ) {
		return raw;
	}
	const d = new Date( Date.UTC( parts[ 0 ], parts[ 1 ] - 1, parts[ 2 ], parts[ 3 ], parts[ 4 ], parts[ 5 ] ) );
	if ( Number.isNaN( d.getTime() ) ) return raw;
	try {
		return d.toLocaleString();
	} catch {
		return raw;
	}
}

export default function FourOhFourMonitor( { headingLabel, subTabItems, activeItemId, onSubTabClick } ) {
	const [ loading, setLoading ]     = useState( true );
	const [ enabled, setEnabled ]     = useState( true );
	const [ rows, setRows ]           = useState( [] );
	const [ page, setPage ]           = useState( 1 );
	const [ search, setSearch ]       = useState( '' );
	const [ orderby, setOrderby ]     = useState( 'last_seen' );
	const [ order, setOrder ]         = useState( 'desc' );
	const [ clearing, setClearing ]   = useState( false );
	const { toasts, push, dismiss } = useToasts();

	// Load the full log once (sorted server-side). Search + pagination run client-side below,
	// so typing in the filter never triggers another API call / loading spinner.
	const load = useCallback( ( { silent = false } = {} ) => {
		if ( ! silent ) setLoading( true );
		get404Log( { page: 1, per_page: FETCH_ALL, orderby, order } )
			.then( ( data ) => {
				setEnabled( !! data?.enabled );
				setRows( Array.isArray( data?.rows ) ? data.rows : [] );
			} )
			.catch( () => push( __( 'Could not load 404 log.', 'nexter-extension' ), 'error' ) )
			.finally( () => setLoading( false ) );
	}, [ orderby, order, push ] );

	useEffect( () => {
		load();
	}, [ load ] );

	// Instant client-side filter over the already-loaded rows (URL + referrer).
	const filteredRows = useMemo( () => {
		const q = search.trim().toLowerCase();
		if ( ! q ) return rows;
		return rows.filter( ( r ) =>
			( r.url || '' ).toLowerCase().includes( q ) ||
			( r.referrer || '' ).toLowerCase().includes( q )
		);
	}, [ rows, search ] );

	const totalPages = useMemo(
		() => Math.max( 1, Math.ceil( filteredRows.length / PER_PAGE ) ),
		[ filteredRows ]
	);

	// Keep the current page in range when the filter shrinks the result set.
	useEffect( () => {
		if ( page > totalPages ) {
			setPage( totalPages );
		}
	}, [ page, totalPages ] );

	// Current page slice (client-side pagination).
	const pagedRows = useMemo(
		() => filteredRows.slice( ( page - 1 ) * PER_PAGE, page * PER_PAGE ),
		[ filteredRows, page ]
	);

	const onToggleEnabled = ( next ) => {
		setEnabled( next );
		patch404LogSettings( next )
			.then( () => {
				push(
					next
						? __( '404 monitoring enabled', 'nexter-extension' )
						: __( '404 monitoring disabled', 'nexter-extension' )
				);
			} )
			.catch( () => {
				setEnabled( ! next );
				push( __( 'Could not update 404 monitor setting.', 'nexter-extension' ), 'error' );
			} );
	};

	const onSort = ( col ) => {
		if ( orderby === col ) {
			setOrder( ( o ) => ( o === 'asc' ? 'desc' : 'asc' ) );
		} else {
			setOrderby( col );
			setOrder( 'desc' );
		}
		setPage( 1 );
	};

	const onClearAll = () => {
		if ( ! rows.length ) return;
		setClearing( true );
		clear404Log()
			.then( () => {
				push( __( '404 log cleared.', 'nexter-extension' ) );
				setPage( 1 );
				load();
			} )
			.catch( () => push( __( 'Could not clear 404 log.', 'nexter-extension' ), 'error' ) )
			.finally( () => setClearing( false ) );
	};

	const onDelete = ( row ) => {
		delete404LogRow( row.id )
			.then( () => {
				push( __( 'Entry deleted.', 'nexter-extension' ) );
				load( { silent: true } );
			} )
			.catch( () => push( __( 'Could not delete entry.', 'nexter-extension' ), 'error' ) );
	};

	// Hand this 404's URL to the Redirect Manager and switch to it; the Add-New form opens
	// pre-filled with this path as the source (see LinkRedirects mount effect).
	const onCreateRedirect = ( row ) => {
		try {
			window.sessionStorage.setItem( REDIRECT_PREFILL_KEY, row.url || '' );
		} catch ( e ) {
			// sessionStorage unavailable — fall through; the manager just opens empty.
		}
		window.location.hash = '#/redirects/redirection-manager';
	};

	const sortIcon = ( col ) => {
		if ( orderby !== col ) return '⇅';
		return order === 'asc' ? '↑' : '↓';
	};

	const sortHeader = ( col, text ) => (
		<Button variant="ghost" size="sm" className="nxp-title-label" onClick={ () => onSort( col ) }>
			{ text } <span aria-hidden="true">{ sortIcon( col ) }</span>
		</Button>
	);

	const columns = [
		{ key: 'url', label: sortHeader( 'url', __( 'URL', 'nexter-extension' ) ) },
		{ key: 'hits', label: sortHeader( 'hits', __( 'Hits', 'nexter-extension' ) ) },
		{ key: 'referrer', label: <span className="nxp-weight-medium">{ __( 'Referrer', 'nexter-extension' ) }</span> },
		{ key: 'first_seen', label: sortHeader( 'first_seen', __( 'First Seen', 'nexter-extension' ) ) },
		{ key: 'last_seen', label: sortHeader( 'last_seen', __( 'Last Seen', 'nexter-extension' ) ) },
	];

	const tableRows = pagedRows.map( ( r ) => ( {
		__row: r,
		url: <Typography variant="sm" className="nxp-m-0" title={ r.url } style={ { maxWidth: 230, display: 'block',wordWrap: 'break-word' } }>{ r.url }</Typography>,
		hits: (
			<span className="nxp-rounded-full nxp-px-8 nxp-py-4 nxp-weight-medium nxp-text-error" style={ { display: 'inline-block', background: '#fef2f2',marginLeft: '1.3em' } }>
				{ Number( r.hits ) || 1 }
			</span>
		),
		referrer: r.referrer ? (
			<a href={ r.referrer } className="nxp-text-primary" target="_blank" rel="noreferrer noopener" title={ r.referrer } style={ { display: 'inline-block', maxWidth: 220,wordWrap: 'break-word' } }>
				{ r.referrer }
			</a>
		) : (
			<Typography variant="sm" className="nxp-text-faint nxp-m-0">—</Typography>
		),
		first_seen: <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ formatDateTime( r.first_seen ) }</Typography>,
		last_seen: <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ formatDateTime( r.last_seen ) }</Typography>,
	} ) );

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( '404 Monitor', 'nexter-extension' ) }</h3>
				<Button
					variant="destructive"
					onClick={ onClearAll }
					loading={ clearing }
					disabled={ clearing || rows.length === 0 }
					size="md"
				>
					{ ! clearing && <TrashIcon /> }
					{ clearing ? __( 'Clearing…', 'nexter-extension' ) : __( 'Clear All', 'nexter-extension' ) }
				</Button>
			</Container>

			{/* { subTabItems && (
				<Container className="nxp-section-cover nxp-p-10" align="center" wrap="wrap" gap="xs">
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
			) } */}

			<ToastStack toasts={ toasts } onDismiss={ dismiss } />

			<Container direction="column" gap="lg" className="nxp-section-cover">
				<Container justify="between" align="center" wrap="wrap" gap="md">
					<Container gap="xs" align="center">
						<div className="nxp-subheading">{ __( '404 Log', 'nexter-extension' ) }</div>
						{ filteredRows.length > 0 && (
							<span className="nxp-rounded-full nxp-px-8 nxp-py-4 nxp-text-sm nxp-weight-medium nxp-text-success" style={ { display: 'inline-block', background: '#ecfdf5' } }>
								{ filteredRows.length }
							</span>
						) }
					</Container>

					<Container align="center" wrap="wrap" gap="md">
						<Search
							value={ search }
							onChange={ ( v ) => { setSearch( v ); setPage( 1 ); } }
							placeholder={ __( 'Search URL or referrer…', 'nexter-extension' ) }
							className='nxp-w-auto'
						/>
						<Container gap="xs" align="center">
							<Toggle checked={ enabled } onChange={ onToggleEnabled } aria-label={ __( 'Monitor 404s', 'nexter-extension' ) } />
							<div className='nxp-title-label'>{ __( 'Monitor 404s', 'nexter-extension' ) }</div>
							<Tooltip content={ __( 'Log all 404 errors, including missing pages and files like images or scripts, so you can track and fix them.', 'nexter-extension' ) } position="left"/>
						</Container>
					</Container>
				</Container>

				{/* <Container gap="xs" align="center" className="nxp-text-muted">
					<InfoIcon />
					<Typography variant="sm" className="nxp-text-muted nxp-m-0">
						{ __( 'Privacy: only the referring domain is stored (e.g. https://example.com), never the full referrer URL — so no personal data from a referrer’s path or query string is logged. Entries are capped and older rows are pruned automatically.', 'nexter-extension' ) }
					</Typography>
				</Container> */}

				{ filteredRows.length === 0 ? (
					<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
						{ search
							? __( 'No 404s match your search.', 'nexter-extension' )
							: __( 'No 404 hits have been logged yet. Real visitor 404s will appear here automatically.', 'nexter-extension' ) }
					</Typography>
				) : (
					<>
						<Table
							columns={ columns }
							rows={ tableRows }
							actions={ ( row ) => (
								<Container gap="xs" align="center">
									<Button
										variant="link"
										size="sm"
										title={ __( 'Create a redirect from this URL', 'nexter-extension' ) }
										aria-label={ __( 'Create redirect from this URL', 'nexter-extension' ) }
										onClick={ () => onCreateRedirect( row.__row ) }
									>
										<RedirectIcon />
									</Button>
									<ConfirmButton
										variant="link"
										size="sm"
										message={ __( 'Delete this 404 entry?', 'nexter-extension' ) }
										confirmText={ __( 'Remove', 'nexter-extension' ) }
										cancelText={ __( 'Cancel', 'nexter-extension' ) }
										onConfirm={ () => onDelete( row.__row ) }
									>
										<TrashIcon />
										<span style={ SR_ONLY }>{ __( 'Delete 404 entry', 'nexter-extension' ) }</span>
									</ConfirmButton>
								</Container>
							) }
						/>

						{ totalPages > 1 && (
							<Container justify="between" align="center" wrap="wrap" gap="sm">
								<Typography variant="sm" className="nxp-text-muted nxp-m-0">
									{ __( 'Page', 'nexter-extension' ) } <strong>{ page }</strong> { __( 'of', 'nexter-extension' ) } <strong>{ totalPages }</strong>
									{ ' · ' }
									{ filteredRows.length } { __( 'entries', 'nexter-extension' ) }
								</Typography>
								<Pagination page={ page } totalPages={ totalPages } onChange={ setPage } />
							</Container>
						) }
					</>
				) }
			</Container>
		</Container>
	);
}
