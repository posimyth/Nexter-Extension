/**
 * SEO - Site Audit.
 *
 * Every check from the last audit, filterable to issues or passes, each with
 * its fix or the screen where it is fixed. States:
 *
 *   loading        skeleton rows
 *   never run      one action: run the first audit
 *   first audit    progress, nothing else to show yet
 *   results        tabs + list; a re-run keeps the list and shows progress
 *   empty filter   "no open issues" when everything passed
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import NxButton from '../../../components/nx-button';
import NxMenuButton from '../../../components/nx-menu';
import { NxIcon } from '../../../components/nx-ui-icons';
import { NxEmpty, NxSkeletonRows } from '../../../components/nx-feedback';
import { NxTableCard, NxSearch } from '../../../components/nx-data-table';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { goSeo, seoPath } from '../seo-routes';
import { runSeoAudit, getLastSeoAudit, fixSeoAuditIssue } from '../seo-api';
import { severityLabel, severityTone, formatLocal, openCheck, downloadText, shortUrl, SEVERITY_RANK } from '../parts/audit-utils';
import { scoreTone } from '../parts/score-ring';

const FILTERS = [ 'all', 'issues', 'passed' ];

/* The pages behind a finding, each with a View and an Edit link. */
const AffectedItems = ( { items, total } ) => {
	const count = Number( total ) || items.length;
	return (
		<div className="nxt_audit_items">
			<p className="nxt_audit_items__title">
				{ __( 'Affected items', 'nexter-extension' ) }
				{ count > items.length &&
					<span className="nx-caption">
						{ ' ' }
						{ /* translators: 1: number of items listed, 2: total number of affected items */ sprintf( __( '(showing %1$d of %2$d)', 'nexter-extension' ), items.length, count ) }
					</span>
				}
			</p>
			<ul className="nxt_audit_items__list">
				{ items.map( ( it, i ) => {
					const note = [
						'number' === typeof it.words ? /* translators: %d: word count */ sprintf( __( '%d words', 'nexter-extension' ), it.words ) : '',
						it.status ? /* translators: %d: HTTP status code */ sprintf( __( 'HTTP %d', 'nexter-extension' ), it.status ) : '',
						it.shared ? /* translators: %s: what the pages share */ sprintf( __( 'shares: %s', 'nexter-extension' ), it.shared ) : '',
					].filter( Boolean );
					return (
						<li key={ `${ it.id }-${ i }` } className="nxt_audit_items__row">
							<span className="nxt_audit_items__text">
								<span className="nxt_audit_items__name">{ it.title || shortUrl( it.url ) }</span>
								{ ( it.url || note.length > 0 ) &&
									<span className="nx-caption nxt_audit_items__sub">{ [ it.title && it.url ? shortUrl( it.url ) : '', ...note ].filter( Boolean ).join( ' · ' ) }</span>
								}
							</span>
							<span className="nxt_audit_items__meta">
								{ !! it.url && <NxButton size="sm" href={ it.url } target="_blank" rel="noreferrer">{ __( 'View', 'nexter-extension' ) }</NxButton> }
								{ !! it.edit && <NxButton size="sm" href={ it.edit } target="_blank" rel="noreferrer">{ __( 'Edit', 'nexter-extension' ) }</NxButton> }
							</span>
						</li>
					);
				} ) }
			</ul>
		</div>
	);
};

const CheckRow = ( { check, open, onToggle, onFix, fixing, onDismiss } ) => {
	const passed = 'passed' === check.status;
	const canFix = ! passed && check.fix_available && check.fix_issue_id;
	const items = Array.isArray( check.items ) ? check.items : [];
	const hasMore = !! check.recommendation || items.length > 0;

	return (
		<div className={ `nxt_setting nxt_audit_row is-${ severityTone( check.status ) }` }>
			<div className="nxt_setting__main">
				<div className="nxt_seo_issue">
					<span className={ `nx-badge nx-badge--sm nx-badge--${ severityTone( check.status ) }` }>{ severityLabel( check.status ) }</span>
					<div className="nxt_setting__text">
						<span className="nxt_setting__label">{ check.title || check.id }</span>
						<p className="nxt_setting__desc">{ check.message }</p>
					</div>
				</div>
				<div className="nxt_setting__control nxt_audit_row__actions">
					{ canFix &&
						<NxButton size="sm" variant="primary" loading={ fixing } onClick={ () => onFix( check ) }>
							{ __( 'Fix now', 'nexter-extension' ) }
						</NxButton>
					}
					{ ! passed && ! canFix &&
						<NxButton size="sm" onClick={ () => openCheck( check ) }>{ __( 'Open', 'nexter-extension' ) }</NxButton>
					}
					{ hasMore &&
						<button
							type="button"
							className="nx-iconbtn nx-iconbtn--sm"
							aria-expanded={ open }
							aria-label={ open ? __( 'Hide details', 'nexter-extension' ) : __( 'Show details', 'nexter-extension' ) }
							onClick={ onToggle }
						>
							{ open ? <NxIcon.chevUp size={ 16 } /> : <NxIcon.chevDown size={ 16 } /> }
						</button>
					}
					{ ! passed &&
						<button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={ __( 'Hide from this list', 'nexter-extension' ) } onClick={ onDismiss }>
							<NxIcon.x size={ 16 } />
						</button>
					}
				</div>
			</div>
			{ open && hasMore &&
				<div className="nxt_setting__below">
					{ !! check.recommendation &&
						<div className="nx-alert nx-alert--info">
							<span className="nx-alert__icon"><NxIcon.info size={ 18 } /></span>
							<div>
								<p className="nx-alert__title">{ __( 'Recommendation', 'nexter-extension' ) }</p>
								<div className="nx-alert__body">{ check.recommendation }</div>
							</div>
						</div>
					}
					{ items.length > 0 && <AffectedItems items={ items } total={ check.items_total } /> }
				</div>
			}
		</div>
	);
};

const SiteAudit = ( { route } ) => {
	const { toast } = useSeo();
	const filter = FILTERS.includes( route?.item ) ? route.item : 'all';

	const [ loading, setLoading ] = useState( true );
	const [ running, setRunning ] = useState( false );
	const [ result, setResult ] = useState( null );
	const [ error, setError ] = useState( null );
	const [ expanded, setExpanded ] = useState( {} );
	const [ dismissed, setDismissed ] = useState( {} );
	const [ fixingId, setFixingId ] = useState( '' );
	const [ query, setQuery ] = useState( '' );

	const mounted = useRef( true );
	const poll = useRef( null );
	const runAt = useRef( 0 );

	useEffect( () => () => {
		mounted.current = false;
		clearTimeout( poll.current );
	}, [] );

	const load = useCallback( () => getLastSeoAudit()
		.then( ( data ) => {
			if ( ! mounted.current ) return;
			if ( data && data.checks ) {
				setResult( data );
				runAt.current = Number( data.run_at || 0 );
			}
		} ), [] );

	useEffect( () => {
		load().catch( () => {} ).finally( () => mounted.current && setLoading( false ) );
	}, [ load ] );

	const checks = useMemo( () => ( Array.isArray( result?.checks ) ? result.checks : [] ), [ result ] );
	const visible = useMemo( () => checks.filter( ( c ) => ! dismissed[ c.id ] ), [ checks, dismissed ] );
	const counts = useMemo( () => {
		const issues = visible.filter( ( c ) => 'passed' !== c.status ).length;
		return { all: visible.length, issues, passed: visible.length - issues };
	}, [ visible ] );

	const rows = useMemo( () => {
		const q = query.trim().toLowerCase();
		return visible
			.filter( ( c ) => ( 'issues' === filter ? 'passed' !== c.status : 'passed' === filter ? 'passed' === c.status : true ) )
			.filter( ( c ) => ! q || `${ c.title } ${ c.message }`.toLowerCase().includes( q ) )
			.sort( ( a, b ) => ( SEVERITY_RANK[ a.status ] ?? 9 ) - ( SEVERITY_RANK[ b.status ] ?? 9 ) );
	}, [ visible, filter, query ] );

	const score = 'number' === typeof result?.score ? result.score : null;

	/* The run endpoint queues the audit and answers with the previous snapshot;
	   poll until run_at moves past it, for at most about 80 seconds. */
	const run = useCallback( () => {
		setError( null );
		setRunning( true );
		clearTimeout( poll.current );
		const baseline = runAt.current;
		let polls = 0;

		const finish = ( data ) => {
			runAt.current = Number( data.run_at );
			setResult( data );
			setRunning( false );
			setDismissed( {} );
			toast( { tone: 'success', title: __( 'Audit complete', 'nexter-extension' ) } );
		};

		const tick = () => {
			if ( ! mounted.current ) return;
			if ( ++polls > 40 ) {
				setRunning( false );
				setError( __( 'The audit is taking longer than expected. It will keep running in the background; check back in a minute.', 'nexter-extension' ) );
				return;
			}
			getLastSeoAudit()
				.then( ( data ) => {
					if ( ! mounted.current ) return;
					if ( data && data.checks && Number( data.run_at || 0 ) > baseline ) finish( data );
					else poll.current = setTimeout( tick, 2000 );
				} )
				.catch( () => {
					poll.current = setTimeout( tick, 2000 );
				} );
		};

		runSeoAudit()
			.then( ( data ) => {
				if ( ! mounted.current ) return;
				if ( data && data.checks && Number( data.run_at || 0 ) > baseline ) finish( data );
				else poll.current = setTimeout( tick, 1500 );
			} )
			.catch( ( e ) => {
				if ( ! mounted.current ) return;
				setError( e.message || String( e ) );
				setRunning( false );
			} );
	}, [ toast ] );

	const fix = useCallback( ( check ) => {
		setFixingId( check.fix_issue_id );
		setError( null );
		fixSeoAuditIssue( check.fix_issue_id )
			.then( ( data ) => {
				if ( data?.redirect ) {
					window.location.href = data.redirect;
					return undefined;
				}
				if ( data?.spa_hash ) {
					goSeo( data.spa_hash );
					return undefined;
				}
				toast( { tone: 'success', title: __( 'Fixed', 'nexter-extension' ), body: check.title } );
				return runSeoAudit().then( ( d ) => d && d.checks && setResult( d ) );
			} )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => mounted.current && setFixingId( '' ) );
	}, [ toast ] );

	const stamp = new Date().toISOString().slice( 0, 10 );
	const exportJson = () => downloadText( JSON.stringify( result, null, 2 ), `nexter-seo-audit-${ stamp }.json`, 'application/json' );
	/* One row per affected page; a check with none gets a single summary row. */
	const exportCsv = () => downloadText(
		[
			[ 'id', 'status', 'title', 'message', 'fix_available', 'fix_issue_id', 'item_id', 'item_type', 'item_title', 'item_url', 'item_edit_url', 'item_shared' ].join( ',' ),
			...checks.flatMap( ( c ) => {
				const base = [ c.id, c.status, JSON.stringify( c.title || '' ), JSON.stringify( c.message || '' ), c.fix_available ? '1' : '0', c.fix_issue_id || '' ];
				const list = Array.isArray( c.items ) && c.items.length ? c.items : [ null ];
				return list.map( ( it ) => [
					...base,
					it ? it.id ?? '' : '',
					it ? it.type || '' : '',
					JSON.stringify( it ? it.title || '' : '' ),
					JSON.stringify( it ? it.url || '' : '' ),
					JSON.stringify( it ? it.edit || '' : '' ),
					JSON.stringify( it ? it.shared || '' : '' ),
				].join( ',' ) );
			} ),
		].join( '\n' ),
		`nexter-seo-audit-${ stamp }.csv`,
		'text/csv'
	);

	const hasResults = checks.length > 0;

	const actions = (
		<>
			{ hasResults &&
				<NxMenuButton
					label={ __( 'Export', 'nexter-extension' ) }
					size="md"
					icon={ <NxIcon.download size={ 18 } /> }
					items={ [
						{ label: __( 'Export as CSV', 'nexter-extension' ), onClick: exportCsv },
						{ label: __( 'Export as JSON', 'nexter-extension' ), onClick: exportJson },
					] }
				/>
			}
			{ ( hasResults || running ) &&
				<NxButton variant="primary" loading={ running } icon={ running ? null : <NxIcon.refresh size={ 18 } /> } onClick={ run }>
					{ running ? __( 'Running audit…', 'nexter-extension' ) : __( 'Run audit', 'nexter-extension' ) }
				</NxButton>
			}
		</>
	);

	return (
		<SeoPage actions={ actions }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading && <NxSkeletonRows rows={ 5 } /> }

			{ ! loading && ! hasResults &&
				<div className="nx-card nxt_seo_welcome">
					{ running
						? (
							<div className="nxt_seo_welcome__running" aria-live="polite">
								<span className="nx-empty__art"><span className="nx-spinner nx-spinner--lg" /></span>
								<p className="nxt_empty__title">{ __( 'Running the audit…', 'nexter-extension' ) }</p>
								<p className="nx-caption">{ __( 'This takes about ten seconds.', 'nexter-extension' ) }</p>
								<div className="nx-progress nx-progress--indeterminate nxt_seo_welcome__bar"><div className="nx-progress__bar" /></div>
							</div>
						)
						: (
							<NxEmpty
								icon={ <NxIcon.search size={ 22 } /> }
								title={ __( 'No audit yet', 'nexter-extension' ) }
								description={ __( 'The audit scans your site for technical and on-page SEO problems and tells you what to fix first.', 'nexter-extension' ) }
								actions={ <NxButton variant="primary" icon={ <NxIcon.play size={ 18 } /> } onClick={ run }>{ __( 'Run first audit', 'nexter-extension' ) }</NxButton> }
							/>
						)
					}
				</div>
			}

			{ ! loading && hasResults &&
				<NxTableCard
					tabs={ [
						{ value: 'all', label: __( 'All checks', 'nexter-extension' ), count: counts.all },
						{ value: 'issues', label: __( 'Issues', 'nexter-extension' ), count: counts.issues },
						{ value: 'passed', label: __( 'Passed', 'nexter-extension' ), count: counts.passed },
					] }
					tab={ filter }
					onTab={ ( v ) => goSeo( seoPath( 'site-audit', 'all' === v ? null : v ) ) }
					filters={
						<NxSearch value={ query } onChange={ setQuery } placeholder={ __( 'Search checks', 'nexter-extension' ) } />
					}
					actions={
						<span className="nxt_audit_meta">
							{ null !== score &&
								<span className={ `nx-badge nx-badge--${ scoreTone( score ) }` }>
									{ /* translators: %d: SEO score out of 100 */ sprintf( __( 'Score %d', 'nexter-extension' ), score ) }
								</span>
							}
							{ result?.run_at &&
								<span className="nx-caption">
									{ /* translators: %s: date and time */ sprintf( __( 'Last run %s', 'nexter-extension' ), formatLocal( result.run_at ) ) }
								</span>
							}
						</span>
					}
				>
					{ running && <div className="nx-progress nx-progress--indeterminate nxt_audit_progress"><div className="nx-progress__bar" /></div> }
					{ rows.length
						? rows.map( ( c ) => (
							<CheckRow
								key={ c.id }
								check={ c }
								open={ !! expanded[ c.id ] }
								onToggle={ () => setExpanded( ( p ) => ( { ...p, [ c.id ]: ! p[ c.id ] } ) ) }
								onFix={ fix }
								fixing={ fixingId === c.fix_issue_id }
								onDismiss={ () => setDismissed( ( p ) => ( { ...p, [ c.id ]: true } ) ) }
							/>
						) )
						: (
							<NxEmpty
								compact
								icon={ 'issues' === filter ? <NxIcon.checkCircle size={ 22 } /> : <NxIcon.search size={ 22 } /> }
								title={ query
									? __( 'No checks match your search', 'nexter-extension' )
									: ( 'issues' === filter ? __( 'No open issues', 'nexter-extension' ) : __( 'Nothing here yet', 'nexter-extension' ) ) }
								description={ query
									? __( 'Try a different word, or clear the search.', 'nexter-extension' )
									: ( 'issues' === filter ? __( 'Every check passed in the last audit.', 'nexter-extension' ) : __( 'No checks have passed yet.', 'nexter-extension' ) ) }
								actions={ query && <NxButton size="sm" onClick={ () => setQuery( '' ) }>{ __( 'Clear search', 'nexter-extension' ) }</NxButton> }
							/>
						)
					}
				</NxTableCard>
			}
		</SeoPage>
	);
};

export default SiteAudit;
