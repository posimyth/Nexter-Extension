/**
 * SEO - Redirects - 404 Monitor.
 *
 * The addresses visitors asked for that do not exist, most hit first. Each
 * row leads straight to a fix: Redirect opens the Redirection Manager with the
 * address filled in.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow } from '../../../components/nx-settings';
import { NxEmpty, NxConfirm } from '../../../components/nx-feedback';
import { NxTableCard, NxTable, NxTableFooter } from '../../../components/nx-data-table';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxTip } from '../../../components/nx-form';
import { NxIcon } from '../../../components/nx-ui-icons';
import { SeoPage, useSeo } from '../seo-context';
import { goSeo } from '../seo-routes';
import { get404Log, patch404LogSettings, delete404LogRow, clear404Log } from '../seo-api';
import { shortUrl } from '../parts/audit-utils';

const PER_PAGE = 20;

const host = ( url ) => {
	try {
		return new URL( url ).host || url;
	} catch ( e ) {
		return url;
	}
};

/* Stored as UTC "Y-m-d H:i:s"; shown in the reader's own time. */
const when = ( raw ) => {
	const p = String( raw || '' ).split( /[-\s:]/ ).map( ( n ) => parseInt( n, 10 ) );
	if ( p.length < 6 || p.some( Number.isNaN ) ) return raw || '—';
	const d = new Date( Date.UTC( p[ 0 ], p[ 1 ] - 1, p[ 2 ], p[ 3 ], p[ 4 ], p[ 5 ] ) );
	return Number.isNaN( d.getTime() ) ? raw : d.toLocaleString( undefined, { dateStyle: 'medium', timeStyle: 'short' } );
};

const Monitor404 = () => {
	const { toast } = useSeo();
	const [ loading, setLoading ] = useState( true );
	const [ enabled, setEnabled ] = useState( true );
	const [ rows, setRows ] = useState( [] );
	const [ query, setQuery ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ sort, setSort ] = useState( { by: 'hits', dir: 'desc' } );
	const [ selected, setSelected ] = useState( [] );
	const [ confirm, setConfirm ] = useState( null ); // 'clear' | [ids]
	const [ busy, setBusy ] = useState( false );

	const load = useCallback( () => get404Log( { page: 1, per_page: 5000, orderby: sort.by, order: sort.dir } )
		.then( ( d ) => {
			setEnabled( !! d?.enabled );
			setRows( Array.isArray( d?.rows ) ? d.rows : [] );
		} )
		.catch( () => toast( { tone: 'error', title: __( 'Could not load the 404 log.', 'nexter-extension' ) } ) )
		.finally( () => setLoading( false ) ), [ sort, toast ] );

	useEffect( () => {
		load();
	}, [ load ] );

	const visible = useMemo( () => {
		const q = query.trim().toLowerCase();
		return q ? rows.filter( ( r ) => `${ r.url } ${ r.referrer }`.toLowerCase().includes( q ) ) : rows;
	}, [ rows, query ] );

	useEffect( () => {
		setPage( 1 );
		setSelected( [] );
	}, [ query, sort ] );

	const pageRows = visible.slice( ( page - 1 ) * PER_PAGE, page * PER_PAGE );
	const totalHits = useMemo( () => rows.reduce( ( n, r ) => n + ( Number( r.hits ) || 1 ), 0 ), [ rows ] );

	const toggleMonitor = ( v ) => {
		setEnabled( v );
		patch404LogSettings( v )
			.then( () => toast( { tone: 'success', title: v ? __( '404 monitoring on', 'nexter-extension' ) : __( '404 monitoring off', 'nexter-extension' ) } ) )
			.catch( () => {
				setEnabled( ! v );
				toast( { tone: 'error', title: __( 'Could not change the setting.', 'nexter-extension' ) } );
			} );
	};

	const redirect = ( r ) => {
		try {
			window.sessionStorage.setItem( 'nxtSeoRedirectPrefillFrom', r.url || '' );
		} catch ( e ) {}
		goSeo( '/seo/redirects/redirection-manager' );
	};

	const doConfirm = async () => {
		setBusy( true );
		if ( 'clear' === confirm ) {
			await clear404Log().catch( () => toast( { tone: 'error', title: __( 'Could not clear the log.', 'nexter-extension' ) } ) );
			toast( { tone: 'success', title: __( '404 log cleared', 'nexter-extension' ) } );
		} else {
			const ids = confirm || [];
			await Promise.allSettled( ids.map( ( id ) => delete404LogRow( id ) ) );
			toast( { tone: 'success', title: sprintf( /* translators: %d: count */ _n( '%d entry removed', '%d entries removed', ids.length, 'nexter-extension' ), ids.length ) } );
		}
		setBusy( false );
		setConfirm( null );
		setSelected( [] );
		load();
	};

	const head = ( key, label ) => (
		<button type="button" className="nx-table__sort nxt_sort_btn" onClick={ () => setSort( ( s ) => ( s.by === key ? { by: key, dir: 'asc' === s.dir ? 'desc' : 'asc' } : { by: key, dir: 'desc' } ) ) }>
			{ label }
			{ sort.by === key ? ( 'asc' === sort.dir ? <NxIcon.chevUp size={ 12 } /> : <NxIcon.chevDown size={ 12 } /> ) : null }
		</button>
	);

	const columns = [
		{
			key: 'url',
			label: head( 'url', __( 'Missing address', 'nexter-extension' ) ),
			render: ( r ) => (
				<span className="nxt_table__primary">
					<strong className="nx-mono nxt_redir_url" title={ r.url }>{ shortUrl( r.url ) }</strong>
					{ r.referrer
						? <a className="nxt_table__sub nxt_table__sublink" href={ r.referrer } title={ r.referrer } target="_blank" rel="noreferrer noopener">{ /* translators: %s: referring site */ sprintf( __( 'from %s', 'nexter-extension' ), host( r.referrer ) ) }</a>
						: <span className="nxt_table__sub">{ __( 'Direct visit or unknown referrer', 'nexter-extension' ) }</span> }
				</span>
			),
		},
		{ key: 'hits', label: head( 'hits', __( 'Hits', 'nexter-extension' ) ), width: '96px', align: 'right', render: ( r ) => <span className="nx-badge nx-badge--sm nx-badge--danger">{ Number( r.hits ) || 1 }</span> },
		{ key: 'last', label: head( 'last_seen', __( 'Last hit', 'nexter-extension' ) ), width: '180px', render: ( r ) => <NxTip content={ /* translators: %s: date */ sprintf( __( 'First hit %s', 'nexter-extension' ), when( r.first_seen ) ) }><span className="nx-muted" tabIndex={ 0 }>{ when( r.last_seen ) }</span></NxTip> },
		{
			key: 'actions',
			label: <span className="screen-reader-text">{ __( 'Actions', 'nexter-extension' ) }</span>,
			align: 'right',
			width: '150px',
			render: ( r ) => (
				<span className="nxt_table__rowactions">
					<NxButton size="xs" icon={ <NxIcon.arrowRight size={ 14 } /> } onClick={ () => redirect( r ) }>{ __( 'Redirect', 'nexter-extension' ) }</NxButton>
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ () => setConfirm( [ r.id ] ) } aria-label={ /* translators: %s: address */ sprintf( __( 'Remove %s from the log', 'nexter-extension' ), r.url ) }><NxIcon.trash size={ 16 } /></button>
				</span>
			),
		},
	];

	const actions = (
		<NxButton icon={ <NxIcon.trash size={ 18 } /> } disabled={ ! rows.length } onClick={ () => setConfirm( 'clear' ) }>
			{ __( 'Clear log', 'nexter-extension' ) }
		</NxButton>
	);

	return (
		<SeoPage narrow actions={ actions }>
			<NxSettingsGroup>
				<NxSettingRow
					label={ __( 'Log missing pages', 'nexter-extension' ) }
					description={ __( 'Records every “not found” request - pages, images and files - with where the visitor came from.', 'nexter-extension' ) }
					control={ <NxSwitch checked={ enabled } disabled={ loading } onChange={ toggleMonitor } label={ __( 'Log missing pages', 'nexter-extension' ) } /> }
				/>
			</NxSettingsGroup>

			<NxTableCard
				search={ query }
				onSearch={ rows.length || query ? setQuery : undefined }
				searchPlaceholder={ __( 'Search addresses', 'nexter-extension' ) }
				actions={ rows.length > 0 &&
					<span className="nx-caption">
						{ /* translators: 1: number of addresses, 2: number of hits */ sprintf( __( '%1$d addresses · %2$d hits', 'nexter-extension' ), rows.length, totalHits ) }
					</span>
				}
				selectedCount={ selected.length }
				onClearSelection={ () => setSelected( [] ) }
				bulkActions={ <NxButton size="sm" variant="danger" icon={ <NxIcon.trash size={ 16 } /> } disabled={ busy } onClick={ () => setConfirm( [ ...selected ] ) }>{ __( 'Remove from log', 'nexter-extension' ) }</NxButton> }
				footer={ visible.length > PER_PAGE ? <NxTableFooter page={ page } perPage={ PER_PAGE } total={ visible.length } onPage={ setPage } /> : null }
			>
				<NxTable
					loading={ loading }
					columns={ columns }
					rows={ pageRows }
					selectable
					selected={ selected }
					onSelect={ setSelected }
					empty={ query
						? <NxEmpty compact icon={ <NxIcon.search size={ 20 } /> } title={ __( 'Nothing matches that', 'nexter-extension' ) } actions={ <NxButton size="sm" onClick={ () => setQuery( '' ) }>{ __( 'Clear search', 'nexter-extension' ) }</NxButton> } />
						: (
							<NxEmpty
								icon={ <NxIcon.checkCircle size={ 20 } /> }
								title={ enabled ? __( 'No missing pages so far', 'nexter-extension' ) : __( 'Logging is off', 'nexter-extension' ) }
								description={ enabled
									? __( 'When a visitor hits an address that does not exist, it shows up here with a one-click redirect.', 'nexter-extension' )
									: __( 'Turn on logging above to start recording missing pages.', 'nexter-extension' ) }
							/>
						)
					}
				/>
			</NxTableCard>

			<NxConfirm
				open={ !! confirm }
				title={ 'clear' === confirm
					? __( 'Clear the whole 404 log?', 'nexter-extension' )
					: sprintf( /* translators: %d: count */ _n( 'Remove %d entry?', 'Remove %d entries?', ( confirm || [] ).length, 'nexter-extension' ), ( confirm || [] ).length ) }
				body={ __( 'Only the record goes. If the address is still missing, it is logged again the next time someone visits it.', 'nexter-extension' ) }
				confirmLabel={ 'clear' === confirm ? __( 'Clear log', 'nexter-extension' ) : __( 'Remove', 'nexter-extension' ) }
				busy={ busy }
				onConfirm={ doConfirm }
				onCancel={ () => setConfirm( null ) }
			/>
		</SeoPage>
	);
};

export default Monitor404;
