/**
 * SEO - Technical - Instant Indexing (IndexNow).
 *
 * Three tabs: whether new and updated content is sent automatically, a box to
 * send a batch of URLs by hand, and the log of what was sent. Only the first
 * is a setting, so only it has the save bar; the other two act immediately.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows, NxEmpty, NxConfirm } from '../../../components/nx-feedback';
import { NxTableCard, NxTable, NxTableFooter } from '../../../components/nx-data-table';
import { NxCheckCard } from '../../../components/nx-form';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, SeoTabs, useSeoTabs, useSeo } from '../seo-context';
import { seoConfig } from '../seo-state';
import useSeoSettings from '../parts/use-seo-settings';
import { runBulkIndex, getIndexingLogs, deleteIndexingLogs } from '../seo-api';

const TABS = [
	{ value: 'settings', label: __( 'Settings', 'nexter-extension' ), legacy: [ 'instant-indexing-settings' ] },
	{ value: 'submit', label: __( 'Submit URLs', 'nexter-extension' ) },
	{ value: 'logs', label: __( 'Logs', 'nexter-extension' ), legacy: [ 'instant-indexing-logs' ] },
];

const MAX_URLS = 100;

/* IndexNow error codes, in words. */
const ERRORS = {
	InvalidRequestParameters: __( 'The request was invalid - check the URLs.', 'nexter-extension' ),
	InvalidFormat: __( 'The request format was invalid.', 'nexter-extension' ),
	InvalidKey: __( 'The IndexNow key is invalid.', 'nexter-extension' ),
	InvalidKeyLocation: __( 'The IndexNow key file was not found on your site.', 'nexter-extension' ),
	KeyNotFound: __( 'The IndexNow key file was not found on your site.', 'nexter-extension' ),
	UrlsNotAccepted: __( 'Some URLs were not accepted - they may be on another domain.', 'nexter-extension' ),
	TooManyRequests: __( 'Too many requests. Wait a moment and try again.', 'nexter-extension' ),
	Forbidden: __( 'The request was refused. Check the key and where it is stored.', 'nexter-extension' ),
};

/* Responses can be nested JSON (a WP_Error wrapping the IndexNow body); dig
   out one readable sentence. */
const readable = ( raw, depth = 0 ) => {
	if ( null === raw || undefined === raw || '' === raw ) return '';
	const s = String( raw ).trim();
	if ( depth < 4 && /^[{[]/.test( s ) ) {
		try {
			const j = JSON.parse( s );
			if ( j && 'object' === typeof j ) {
				if ( ERRORS[ j.errorCode ] ) return ERRORS[ j.errorCode ];
				for ( const k of [ 'message', 'error', 'detail', 'title', 'errorCode' ] ) {
					if ( 'string' === typeof j[ k ] && j[ k ].trim() ) return readable( j[ k ], depth + 1 );
				}
			}
		} catch ( e ) {}
	}
	return s;
};

const when = ( ts ) => ( ts ? new Date( ts * 1000 ).toLocaleString( undefined, { dateStyle: 'medium', timeStyle: 'short' } ) : '—' );

/* ---- Submit ------------------------------------------------------------------ */

const SubmitTab = ( { siteHost } ) => {
	const { toast } = useSeo();
	const [ text, setText ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState( null );

	/* Sorted as you type, so the count under the box is what will be sent. */
	const parsed = useMemo( () => {
		const lines = text.split( /\n/ ).map( ( u ) => u.trim() ).filter( Boolean );
		const ok = [];
		const bad = [];
		lines.forEach( ( u ) => {
			try {
				const p = new URL( u );
				if ( ! /^https?:$/.test( p.protocol ) || ( siteHost && p.host.toLowerCase() !== siteHost ) ) bad.push( u );
				else ok.push( u );
			} catch ( e ) {
				bad.push( u );
			}
		} );
		return { lines, ok, bad };
	}, [ text, siteHost ] );

	const tooMany = parsed.lines.length > MAX_URLS;

	const submit = () => {
		setBusy( true );
		setResult( null );
		runBulkIndex( parsed.ok, 'update' )
			.then( ( res ) => {
				const sent = res?.submitted ?? parsed.ok.length;
				setResult( { tone: 'success', sent, skipped: parsed.bad.length + ( res?.skipped || 0 ), excluded: res?.excluded || 0 } );
				toast( { tone: 'success', title: sprintf( /* translators: %d: number of URLs */ _n( '%d URL sent', '%d URLs sent', sent, 'nexter-extension' ), sent ) } );
			} )
			.catch( ( e ) => setResult( { tone: 'danger', message: readable( e?.message ) || __( 'The request failed.', 'nexter-extension' ), code: e?.status } ) )
			.finally( () => setBusy( false ) );
	};

	return (
		<NxSettingsGroup
			title={ __( 'Send URLs now', 'nexter-extension' ) }
			description={ __( 'One URL per line, up to 100 at a time. Only addresses on this site can be sent.', 'nexter-extension' ) }
		>
			<div className="nxt_setting">
				<textarea
					className="nx-input nx-textarea nxt_code_area nxt_urls_area"
					rows={ 10 }
					value={ text }
					placeholder={ `https://${ siteHost || 'example.com' }/a-new-post/\nhttps://${ siteHost || 'example.com' }/an-updated-page/` }
					onChange={ ( e ) => setText( e.target.value ) }
					aria-label={ __( 'URLs to submit', 'nexter-extension' ) }
					spellCheck={ false }
				/>
				<div className="nxt_urls_bar">
					<span className="nxt_urls_count">
						<span className={ `nx-badge nx-badge--sm${ parsed.ok.length ? ' nx-badge--success' : '' }` }>
							{ sprintf( /* translators: %d: count */ _n( '%d ready', '%d ready', parsed.ok.length, 'nexter-extension' ), parsed.ok.length ) }
						</span>
						{ parsed.bad.length > 0 &&
							<span className="nx-badge nx-badge--sm nx-badge--warning" title={ __( 'Not a web address on this site', 'nexter-extension' ) }>
								{ sprintf( /* translators: %d: count */ _n( '%d will be skipped', '%d will be skipped', parsed.bad.length, 'nexter-extension' ), parsed.bad.length ) }
							</span>
						}
						{ tooMany &&
							<span className="nx-badge nx-badge--sm nx-badge--danger">
								{ /* translators: 1: entered, 2: maximum */ sprintf( __( '%1$d of %2$d max', 'nexter-extension' ), parsed.lines.length, MAX_URLS ) }
							</span>
						}
					</span>
					<NxButton variant="primary" icon={ busy ? null : <NxIcon.upload size={ 18 } /> } loading={ busy } disabled={ ! parsed.ok.length || tooMany } onClick={ submit }>
						{ __( 'Submit', 'nexter-extension' ) }
					</NxButton>
				</div>
				{ result && 'success' === result.tone &&
					<Alert variant="success">
						{ sprintf( /* translators: %d: count */ _n( '%d URL was sent to IndexNow.', '%d URLs were sent to IndexNow.', result.sent, 'nexter-extension' ), result.sent ) }
						{ result.skipped > 0 && ' ' + sprintf( /* translators: %d: count */ _n( '%d was skipped because it is not on this site.', '%d were skipped because they are not on this site.', result.skipped, 'nexter-extension' ), result.skipped ) }
						{ result.excluded > 0 && ' ' + sprintf( /* translators: %d: count */ _n( '%d belongs to an excluded content type.', '%d belong to excluded content types.', result.excluded, 'nexter-extension' ), result.excluded ) }
					</Alert>
				}
				{ result && 'danger' === result.tone &&
					<Alert variant="danger">
						{ result.code ? `${ result.code }: ` : '' }{ result.message } { __( 'The Logs tab has the details.', 'nexter-extension' ) }
					</Alert>
				}
			</div>
		</NxSettingsGroup>
	);
};

/* ---- Logs -------------------------------------------------------------------- */

const PER_PAGE = 15;

const LogsTab = () => {
	const { toast } = useSeo();
	const [ items, setItems ] = useState( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ page, setPage ] = useState( 1 );
	const [ sort, setSort ] = useState( { by: 'time', dir: 'desc' } );
	const [ loading, setLoading ] = useState( true );
	const [ confirming, setConfirming ] = useState( false );
	const [ clearing, setClearing ] = useState( false );

	const load = useCallback( () => {
		setLoading( true );
		return getIndexingLogs( { page, per_page: PER_PAGE, orderby: sort.by, order: sort.dir } )
			.then( ( d ) => {
				setItems( d.items || [] );
				setTotal( 'number' === typeof d.total ? d.total : 0 );
			} )
			.catch( () => {
				setItems( [] );
				setTotal( 0 );
			} )
			.finally( () => setLoading( false ) );
	}, [ page, sort ] );

	useEffect( () => {
		load();
	}, [ load ] );

	const head = ( key, label ) => (
		<button type="button" className="nx-table__sort nxt_sort_btn" onClick={ () => {
			setSort( ( s ) => ( s.by === key ? { by: key, dir: 'asc' === s.dir ? 'desc' : 'asc' } : { by: key, dir: 'time' === key ? 'desc' : 'asc' } ) );
			setPage( 1 );
		} } aria-label={ /* translators: %s: column */ sprintf( __( 'Sort by %s', 'nexter-extension' ), label ) }>
			{ label }
			{ sort.by === key ? ( 'asc' === sort.dir ? <NxIcon.chevUp size={ 12 } /> : <NxIcon.chevDown size={ 12 } /> ) : null }
		</button>
	);

	const clearAll = () => {
		setClearing( true );
		deleteIndexingLogs()
			.then( () => {
				setPage( 1 );
				toast( { tone: 'success', title: __( 'Logs cleared', 'nexter-extension' ) } );
				return load();
			} )
			.finally( () => {
				setClearing( false );
				setConfirming( false );
			} );
	};

	return (
		<>
			<NxTableCard
				actions={ <NxButton size="sm" variant="plain" icon={ <NxIcon.trash size={ 16 } /> } disabled={ ! total } onClick={ () => setConfirming( true ) }>{ __( 'Clear logs', 'nexter-extension' ) }</NxButton> }
				filters={ <span className="nx-caption">{ __( 'Every URL sent to IndexNow, newest first.', 'nexter-extension' ) }</span> }
				footer={ total > PER_PAGE ? <NxTableFooter page={ page } perPage={ PER_PAGE } total={ total } onPage={ setPage } /> : null }
			>
				<NxTable
					loading={ loading }
					rows={ items }
					rowKey={ ( r ) => `${ r.time }-${ r.url }` }
					columns={ [
						{ key: 'time', label: head( 'time', __( 'Sent', 'nexter-extension' ) ), width: '200px', render: ( r ) => <span className="nx-muted">{ when( r.time ) }</span> },
						{ key: 'url', label: head( 'url', __( 'URL', 'nexter-extension' ) ), render: ( r ) => <a className="nx-link nxt_table__link" href={ r.url } target="_blank" rel="noopener noreferrer">{ r.url }</a> },
						{
							key: 'response',
							label: head( 'response', __( 'Result', 'nexter-extension' ) ),
							render: ( r ) => (
								<span className={ `nx-badge nx-badge--sm nx-badge--${ r.ok ? 'success' : 'danger' } nxt_badge_wrap` }>
									{ readable( r.response ) || ( r.code ? String( r.code ) : ( r.ok ? __( 'Accepted', 'nexter-extension' ) : __( 'Failed', 'nexter-extension' ) ) ) }
								</span>
							),
						},
					] }
					empty={
						<NxEmpty
							compact
							icon={ <NxIcon.file size={ 20 } /> }
							title={ __( 'Nothing sent yet', 'nexter-extension' ) }
							description={ __( 'URLs appear here once they are sent, automatically or from Submit URLs.', 'nexter-extension' ) }
						/>
					}
				/>
			</NxTableCard>
			<NxConfirm
				open={ confirming }
				title={ __( 'Clear all indexing logs?', 'nexter-extension' ) }
				body={ __( 'This removes the history of submitted URLs. It does not undo any submission.', 'nexter-extension' ) }
				confirmLabel={ __( 'Clear logs', 'nexter-extension' ) }
				busy={ clearing }
				onConfirm={ clearAll }
				onCancel={ () => setConfirming( false ) }
			/>
		</>
	);
};

/* ---- Screen ---------------------------------------------------------------------- */

const InstantIndexing = () => {
	const [ tab, setTab ] = useSeoTabs( TABS );
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const postTypes = seoConfig()?.postTypes || [];
	const exclude = settings.indexnow_exclude_types && 'object' === typeof settings.indexnow_exclude_types ? settings.indexnow_exclude_types : {};

	const siteHost = useMemo( () => {
		for ( const c of [ settings?.preview_data?.[ '%site_url%' ], settings?.robots_txt_url ] ) {
			try {
				if ( c ) return new URL( c ).host.toLowerCase();
			} catch ( e ) {}
		}
		return window.location.host.toLowerCase();
	}, [ settings ] );

	return (
		<SeoPage narrow head={ <SeoTabs tabs={ TABS } value={ tab } onChange={ setTab } label={ __( 'Instant indexing', 'nexter-extension' ) } /> }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ 'settings' === tab && ( loading
				? <NxSkeletonRows rows={ 2 } />
				: (
					<>
						<NxSettingsGroup title={ __( 'Automatic submission', 'nexter-extension' ) } description={ __( 'IndexNow tells Bing, Yandex, Seznam and other engines the moment a page changes.', 'nexter-extension' ) }>
							<NxSettingRow
								label={ __( 'Send changes automatically', 'nexter-extension' ) }
								description={ __( 'Publishing or updating content sends its URL. Turn off to send only from Submit URLs.', 'nexter-extension' ) }
								control={ <NxSwitch checked={ !! settings.enable_indexnow } onChange={ ( v ) => update( 'enable_indexnow', v ) } label={ __( 'Send changes automatically', 'nexter-extension' ) } /> }
							/>
						</NxSettingsGroup>
						{ postTypes.length > 0 &&
							<NxSettingsGroup title={ __( 'Content types', 'nexter-extension' ) } description={ __( 'Ticked types are sent. Untick any you never want submitted.', 'nexter-extension' ) }>
								<div className="nxt_setting">
									<div className="nxt_check_grid">
										{ postTypes.map( ( pt ) => (
											<NxCheckCard
												key={ pt.slug }
												label={ pt.label }
												checked={ ! exclude[ pt.slug ] }
												onChange={ ( v ) => {
													const next = { ...exclude };
													if ( v ) delete next[ pt.slug ];
													else next[ pt.slug ] = true;
													update( 'indexnow_exclude_types', next );
												} }
											/>
										) ) }
									</div>
								</div>
							</NxSettingsGroup>
						}
						<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } />
					</>
				)
			) }

			{ 'submit' === tab && <SubmitTab siteHost={ siteHost } /> }
			{ 'logs' === tab && <LogsTab /> }
		</SeoPage>
	);
};

export default InstantIndexing;
