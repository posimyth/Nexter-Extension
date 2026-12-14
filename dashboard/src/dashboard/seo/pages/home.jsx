/**
 * SEO - Dashboard.
 *
 * The site's SEO at a glance: the health score from the last audit, the fixes
 * worth doing first, and where each module stands. Five states, each drawn
 * deliberately rather than falling out of the data:
 *
 *   loading        skeletons in the shape of what is coming
 *   first run      no audit yet - one clear action, and the modules to set up
 *   first audit    the audit is running and there is nothing to show yet
 *   results        score, top fixes, modules
 *   re-scanning    results stay on screen while the next audit runs
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import NxSwitch from '../../../components/nx-switch';
import { NxTip } from '../../../components/nx-form';
import { NxConfirm, NxEmpty } from '../../../components/nx-feedback';
import NxFeatureCard from '../../../components/nx-feature-card';
import { NxFeatureGrid, NxSection } from '../../../components/nx-page';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { seoHref, goSeo } from '../seo-routes';
import { seoBrand, setSeoModule } from '../seo-state';
import { getSeoDashboardSummary, runSeoAudit, fixSeoAuditIssue } from '../seo-api';
import SchedulePanel from '../parts/schedule-panel';
import { ModuleIcon } from '../parts/module-icons';
import ScoreRing, { scoreTone, scoreLabel } from '../parts/score-ring';
import { severityLabel, severityTone, relativeTime, formatLocal, frequencyLabel, openCheck, SEVERITY_RANK } from '../parts/audit-utils';

/* ---- Modules ------------------------------------------------------------ */

const MODULE_GROUPS = [
	{
		id: 'on-page',
		label: __( 'On-Page', 'nexter-extension' ),
		modules: [
			{ id: 'meta-template', page: 'meta-template', label: __( 'Meta Template', 'nexter-extension' ), description: __( 'SEO titles and meta descriptions for posts, pages and archives.', 'nexter-extension' ) },
			{ id: 'social', page: 'social', label: __( 'Social', 'nexter-extension' ), description: __( 'Open Graph and X cards for link previews.', 'nexter-extension' ) },
			{ id: 'schema', page: 'schema', label: __( 'Schema', 'nexter-extension' ), description: __( 'Structured data for rich results in Google.', 'nexter-extension' ) },
			{ id: 'image-seo', page: 'image-seo', label: __( 'Image SEO', 'nexter-extension' ), description: __( 'Alt text, titles and image filenames.', 'nexter-extension' ) },
			{ id: 'home-page', page: 'home-page', label: __( 'Home Page', 'nexter-extension' ), description: __( 'Title, description and preview for the home page.', 'nexter-extension' ) },
			{ id: 'archive-pages', page: 'archive-pages', label: __( 'Archive Pages', 'nexter-extension' ), description: __( 'SEO for category, tag, author and date archives.', 'nexter-extension' ) },
		],
	},
	{
		id: 'technical',
		label: __( 'Technical', 'nexter-extension' ),
		modules: [
			{ id: 'sitemaps', page: 'sitemaps', label: __( 'Sitemaps', 'nexter-extension' ), description: __( 'XML sitemaps for posts, pages and images.', 'nexter-extension' ) },
			{ id: 'robots-instructions', page: 'robots-instructions', label: __( 'Robots Instructions', 'nexter-extension' ), description: __( 'Which content search engines may index.', 'nexter-extension' ) },
			{ id: 'robots-txt-editor', page: 'robots-txt-editor', label: __( 'Robots.txt', 'nexter-extension' ), description: __( 'Edit robots.txt from the dashboard.', 'nexter-extension' ) },
			{ id: 'instant-indexing', page: 'instant-indexing', label: __( 'Instant Indexing', 'nexter-extension' ), description: __( 'Submit URLs to Bing, Yandex and other IndexNow engines.', 'nexter-extension' ) },
			{ id: 'llms', page: 'llms', label: __( 'LLMs.txt', 'nexter-extension' ), description: __( 'What AI crawlers like ChatGPT and Claude may read.', 'nexter-extension' ) },
			{ id: 'validation', page: 'site-verification', label: __( 'Site Verification', 'nexter-extension' ), description: __( 'Google, Bing, Pinterest and other verification codes.', 'nexter-extension' ) },
		],
	},
	{
		id: 'redirects',
		label: __( 'Redirects', 'nexter-extension' ),
		modules: [
			{ id: 'redirection-manager', page: 'redirection-manager', label: __( 'Redirection', 'nexter-extension' ), description: __( '301 and 302 redirects for moved or broken URLs.', 'nexter-extension' ) },
			{ id: '404-monitor', page: '404-monitor', label: __( '404 Monitor', 'nexter-extension' ), description: __( 'Track the missing pages visitors hit.', 'nexter-extension' ) },
		],
	},
];

const STATE_LABEL = {
	active: __( 'Active', 'nexter-extension' ),
	set: __( 'Set', 'nexter-extension' ),
	setup: __( 'Not set up', 'nexter-extension' ),
	issues: __( 'Issues', 'nexter-extension' ),
	off: __( 'Off', 'nexter-extension' ),
	default: __( 'Default', 'nexter-extension' ),
	ready: __( 'Ready', 'nexter-extension' ),
};

const STATE_TONE = { active: 'success', ready: 'success', set: 'primary', issues: 'danger', off: 'warning' };

const STATE_CTA = {
	active: __( 'Configure', 'nexter-extension' ),
	set: __( 'Edit', 'nexter-extension' ),
	setup: __( 'Set up', 'nexter-extension' ),
	issues: __( 'Fix issues', 'nexter-extension' ),
	off: __( 'Turn on', 'nexter-extension' ),
	default: __( 'Configure', 'nexter-extension' ),
	ready: __( 'Open', 'nexter-extension' ),
};

const moduleState = ( id, statuses, fresh ) => {
	if ( fresh ) return { state: 'setup', count: 0 };
	const s = statuses?.[ id ];
	if ( ! s ) return { state: 'setup', count: 0 };
	return { state: s.state || 'setup', count: 'number' === typeof s.count ? s.count : 0 };
};

const stateText = ( state, count, id ) => {
	if ( 'issues' === state ) {
		return sprintf( /* translators: %d: number of issues */ __( '%d issues', 'nexter-extension' ), count || 0 );
	}
	if ( 'redirection-manager' === id && 'active' === state ) {
		return sprintf( /* translators: %d: number of redirect rules */ __( '%d rules', 'nexter-extension' ), count || 0 );
	}
	if ( '404-monitor' === id && count > 0 ) {
		return sprintf( /* translators: %d: number of 404 hits */ __( '%d hits', 'nexter-extension' ), count );
	}
	return STATE_LABEL[ state ] || state;
};

const sectionOf = ( page ) => MODULE_GROUPS.find( ( g ) => g.modules.some( ( m ) => m.page === page ) )?.id;

const ModuleCard = ( { m, statuses, fresh } ) => {
	const { state, count } = moduleState( m.id, statuses, fresh );
	const tone = STATE_TONE[ state ];
	return (
		<NxFeatureCard
			icon={ <ModuleIcon id={ m.id } /> }
			title={ m.label }
			description={ m.description }
			topEnd={ <span className={ `nx-badge nx-badge--sm${ tone ? ` nx-badge--${ tone }` : '' }` }>{ stateText( state, count, m.id ) }</span> }
			linkHref={ seoHref( sectionOf( m.page ), m.page ) }
			linkLabel={ STATE_CTA[ state ] || STATE_CTA.setup }
		/>
	);
};

const Modules = ( { statuses, fresh } ) => {
	const urgent = [];
	const groups = MODULE_GROUPS.map( ( g ) => ( {
		...g,
		modules: g.modules.filter( ( m ) => {
			if ( 'issues' === moduleState( m.id, statuses, fresh ).state ) {
				urgent.push( m );
				return false;
			}
			return true;
		} ),
	} ) ).filter( ( g ) => g.modules.length );

	return (
		<>
			{ urgent.length > 0 &&
				<NxSection
					title={ __( 'Needs attention', 'nexter-extension' ) }
					description={ __( 'Modules the last audit found problems in.', 'nexter-extension' ) }
					actions={ <span className="nx-badge nx-badge--danger">{ urgent.length }</span> }
				>
					<NxFeatureGrid>
						{ urgent.map( ( m ) => <ModuleCard key={ m.id } m={ m } statuses={ statuses } fresh={ fresh } /> ) }
					</NxFeatureGrid>
				</NxSection>
			}
			{ groups.map( ( g ) => (
				<NxSection
					key={ g.id }
					title={ g.label }
					actions={
						<span className="nx-caption">
							{ /* translators: %d: number of modules */ sprintf( __( '%d modules', 'nexter-extension' ), g.modules.length ) }
						</span>
					}
				>
					<NxFeatureGrid>
						{ g.modules.map( ( m ) => <ModuleCard key={ m.id } m={ m } statuses={ statuses } fresh={ fresh } /> ) }
					</NxFeatureGrid>
				</NxSection>
			) ) }
		</>
	);
};

/* ---- Score -------------------------------------------------------------- */

const StatTile = ( { label, value, tone, hint, onClick } ) => (
	<button type="button" className="nx-card nx-card--hover nxt_seo_stat" onClick={ onClick }>
		<span className="nx-card__body nx-stat">
			<span className="nxt_seo_stat__head">
				<span className="nx-stat__label">{ label }</span>
				<span className={ `nx-badge nx-badge--sm nx-badge--${ tone }` }>{ hint }</span>
			</span>
			<span className="nx-stat__value">{ value }</span>
		</span>
	</button>
);

const ScoreCard = ( { score, previousScore, counts, scanInfo, rescanning } ) => {
	const hasTrend = 'number' === typeof previousScore && previousScore !== score;
	const delta = hasTrend ? score - previousScore : 0;
	const schedule = scanInfo?.schedule || {};
	const goAudit = ( filter ) => goSeo( `/seo/site-audit${ filter ? `/${ filter }` : '' }` );

	return (
		<div className="nx-card nxt_seo_score">
			{ rescanning && <div className="nx-progress nx-progress--indeterminate nxt_seo_score__progress"><div className="nx-progress__bar" /></div> }
			<div className="nxt_seo_score__inner">
			<div className="nxt_seo_score__gauge">
				<ScoreRing score={ score } />
				<span className={ `nx-badge nx-badge--${ scoreTone( score ) }` }>{ scoreLabel( score ) }</span>
			</div>

			<div className="nxt_seo_score__main">
				<div className="nxt_seo_score__head">
					<div className="nxt_seo_score__heading">
						<h4 className="nxt_settings__title">{ __( 'Site health score', 'nexter-extension' ) }</h4>
						{ hasTrend &&
							<span className={ `nx-stat__delta ${ delta > 0 ? 'nx-stat__delta--up' : 'nx-stat__delta--down' }` }>
								{ delta > 0 ? <NxIcon.chevUp size={ 14 } /> : <NxIcon.chevDown size={ 14 } /> }
								{ /* translators: %d: change in score, in points */ sprintf( __( '%d points since the last scan', 'nexter-extension' ), Math.abs( delta ) ) }
							</span>
						}
					</div>
					{ scanInfo?.run_at &&
						<NxTip content={ formatLocal( scanInfo.run_at ) } position="bottom">
							<span className="nx-badge nx-badge--outline nxt_seo_score__when" tabIndex={ 0 }>
								<NxIcon.clock size={ 14 } />
								{ rescanning ? __( 'Scanning now…', 'nexter-extension' ) : relativeTime( scanInfo.run_at ) }
								{ schedule.frequency && 'off' !== schedule.frequency && ` · ${ frequencyLabel( schedule.frequency ) }` }
							</span>
						</NxTip>
					}
				</div>

				<div className="nxt_seo_score__stats">
					<StatTile
						label={ __( 'Critical', 'nexter-extension' ) }
						value={ counts.critical }
						tone={ counts.critical ? 'danger' : 'success' }
						hint={ counts.critical ? __( 'Fix now', 'nexter-extension' ) : __( 'All clear', 'nexter-extension' ) }
						onClick={ () => goAudit( 'issues' ) }
					/>
					<StatTile
						label={ __( 'Warnings', 'nexter-extension' ) }
						value={ counts.warnings }
						tone={ counts.warnings ? 'warning' : 'success' }
						hint={ counts.warnings ? __( 'Review', 'nexter-extension' ) : __( 'All clear', 'nexter-extension' ) }
						onClick={ () => goAudit( 'issues' ) }
					/>
					<StatTile
						label={ __( 'Passed', 'nexter-extension' ) }
						value={ counts.passed }
						tone="success"
						hint={ __( 'View', 'nexter-extension' ) }
						onClick={ () => goAudit( 'passed' ) }
					/>
				</div>
			</div>
			</div>
		</div>
	);
};

/* ---- Top fixes ---------------------------------------------------------- */

const TopFixes = ( { checks, fixingId, onFix } ) => {
	const issues = checks
		.filter( ( c ) => 'passed' !== c.status )
		.sort( ( a, b ) => ( SEVERITY_RANK[ a.status ] ?? 9 ) - ( SEVERITY_RANK[ b.status ] ?? 9 ) );

	return (
		<NxSection
			title={ __( 'Top fixes', 'nexter-extension' ) }
			description={ __( 'The highest-impact issues, worst first.', 'nexter-extension' ) }
			actions={ issues.length > 0 &&
				<NxButton size="sm" href={ seoHref( 'site-audit', 'issues' ) } iconEnd={ <NxIcon.arrowRight size={ 16 } /> }>
					{ /* translators: %d: number of open issues */ sprintf( __( 'See all %d', 'nexter-extension' ), issues.length ) }
				</NxButton>
			}
		>
			<div className="nx-card nxt_settings__card">
				{ ! issues.length
					? (
						<NxEmpty
							compact
							icon={ <NxIcon.checkCircle size={ 22 } /> }
							title={ __( 'No issues found', 'nexter-extension' ) }
							description={ __( 'Every check in the last audit passed. Run it again after big content changes.', 'nexter-extension' ) }
						/>
					)
					: issues.slice( 0, 4 ).map( ( c ) => {
						const canFix = c.fix_available && c.fix_issue_id;
						const fixing = fixingId === c.fix_issue_id;
						return (
							<div className="nxt_setting" key={ c.id }>
								<div className="nxt_setting__main">
									<div className="nxt_seo_issue">
										<span className={ `nx-badge nx-badge--sm nx-badge--${ severityTone( c.status ) }` }>{ severityLabel( c.status ) }</span>
										<div className="nxt_setting__text">
											<span className="nxt_setting__label">{ c.title || c.id }</span>
											<p className="nxt_setting__desc">{ c.message }</p>
										</div>
									</div>
									<div className="nxt_setting__control">
										<NxButton
											size="sm"
											variant={ canFix ? 'primary' : 'secondary' }
											loading={ canFix && fixing }
											onClick={ () => onFix( c ) }
										>
											{ canFix ? __( 'Fix now', 'nexter-extension' ) : __( 'Open', 'nexter-extension' ) }
										</NxButton>
									</div>
								</div>
							</div>
						);
					} )
				}
			</div>
		</NxSection>
	);
};

/* ---- First run ------------------------------------------------------------ */

const WelcomeCard = ( { running, onRun } ) => (
	<div className="nx-card nxt_seo_welcome">
		{ running
			? (
				<div className="nxt_seo_welcome__running" aria-live="polite">
					<span className="nx-empty__art"><span className="nx-spinner nx-spinner--lg" /></span>
					<p className="nxt_empty__title">{ __( 'Running your first audit…', 'nexter-extension' ) }</p>
					<p className="nx-caption">{ __( 'Checking titles, descriptions, sitemaps, robots rules, HTTPS and more. This takes about ten seconds.', 'nexter-extension' ) }</p>
					<div className="nx-progress nx-progress--indeterminate nxt_seo_welcome__bar"><div className="nx-progress__bar" /></div>
				</div>
			)
			: (
				<NxEmpty
					icon={ <NxIcon.search size={ 22 } /> }
					title={ sprintf( /* translators: %s: product name, e.g. Nexter SEO */ __( 'Welcome to %s', 'nexter-extension' ), seoBrand() ) }
					description={ __( 'Run your first site audit to get an SEO score and a list of what to fix first.', 'nexter-extension' ) }
					actions={
						<NxButton variant="primary" icon={ <NxIcon.play size={ 18 } /> } onClick={ onRun }>
							{ __( 'Run first audit', 'nexter-extension' ) }
						</NxButton>
					}
					footnote={ __( 'Takes about 10 seconds · checks 15 SEO signals', 'nexter-extension' ) }
				/>
			)
		}
	</div>
);

const HomeSkeleton = () => (
	<div className="nx-card nxt_seo_score" aria-busy="true" aria-label={ __( 'Loading', 'nexter-extension' ) }>
		<div className="nxt_seo_score__inner">
		<div className="nxt_seo_score__gauge">
			<div className="nx-skeleton nx-skeleton--circle nxt_seo_skel_ring" />
		</div>
		<div className="nxt_seo_score__main">
			<div className="nx-skeleton nx-skeleton--text nxt_skel_text__a" />
			<div className="nxt_seo_score__stats">
				{ [ 0, 1, 2 ].map( ( i ) => <div key={ i } className="nx-skeleton nxt_seo_skel_tile" /> ) }
			</div>
		</div>
		</div>
	</div>
);

/* ---- Screen ----------------------------------------------------------------- */

const SeoHome = () => {
	const { toast } = useSeo();
	const [ summary, setSummary ] = useState( null );
	const [ loading, setLoading ] = useState( true );
	const [ running, setRunning ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ fixingId, setFixingId ] = useState( '' );
	const [ scheduleOpen, setScheduleOpen ] = useState( false );
	const [ confirmOff, setConfirmOff ] = useState( false );
	const [ turningOff, setTurningOff ] = useState( false );

	const lastRunAt = useRef( 0 );
	const mounted = useRef( true );
	const poll = useRef( null );

	useEffect( () => () => {
		mounted.current = false;
		clearTimeout( poll.current );
	}, [] );

	const refresh = useCallback( () => getSeoDashboardSummary()
		.then( ( s ) => {
			if ( ! mounted.current ) return s;
			setSummary( s );
			if ( 'number' === typeof s?.audit?.run_at ) lastRunAt.current = s.audit.run_at;
			return s;
		} )
		.catch( ( e ) => mounted.current && setError( e.message || String( e ) ) ), [] );

	useEffect( () => {
		refresh().finally( () => mounted.current && setLoading( false ) );
	}, [ refresh ] );

	/* An audit run from the Site Audit screen, or another tab, lands here too. */
	useEffect( () => {
		const onFocus = () => ! document.hidden && refresh();
		window.addEventListener( 'focus', onFocus );
		document.addEventListener( 'visibilitychange', onFocus );
		return () => {
			window.removeEventListener( 'focus', onFocus );
			document.removeEventListener( 'visibilitychange', onFocus );
		};
	}, [ refresh ] );

	const audit = summary?.audit || null;
	const checks = useMemo( () => ( Array.isArray( audit?.checks ) ? audit.checks : [] ), [ audit ] );
	const score = 'number' === typeof audit?.score ? audit.score : null;
	const scanInfo = useMemo( () => ( { ...( summary?.scan_info || {} ), run_at: audit?.run_at, last_run_type: audit?.run_type } ), [ summary?.scan_info, audit ] );
	const counts = useMemo( () => {
		let critical = 0, warnings = 0, passed = 0;
		checks.forEach( ( c ) => {
			if ( 'critical' === c.status ) critical++;
			else if ( 'warning' === c.status || 'suggestion' === c.status ) warnings++;
			else passed++;
		} );
		return { critical, warnings, passed };
	}, [ checks ] );

	const hasResults = checks.length > 0;

	/* The run endpoint queues the audit and answers with the previous result,
	   so poll the summary until its run_at moves past where it was. Capped at
	   about 80 seconds so a stalled run cannot spin forever. */
	const runAudit = useCallback( () => {
		const baseline = lastRunAt.current;
		setRunning( true );
		setError( null );
		clearTimeout( poll.current );

		let polls = 0;
		const tick = () => {
			if ( ! mounted.current ) return;
			if ( ++polls > 40 ) {
				setRunning( false );
				setError( __( 'The audit is taking longer than expected. It will keep running in the background; check back in a minute.', 'nexter-extension' ) );
				return;
			}
			getSeoDashboardSummary()
				.then( ( s ) => {
					if ( ! mounted.current ) return;
					if ( 'number' === typeof s?.audit?.run_at && s.audit.run_at > baseline ) {
						setSummary( s );
						lastRunAt.current = s.audit.run_at;
						setRunning( false );
						toast( { tone: 'success', title: __( 'Audit complete', 'nexter-extension' ) } );
					} else {
						poll.current = setTimeout( tick, 2000 );
					}
				} )
				.catch( () => {
					poll.current = setTimeout( tick, 2000 );
				} );
		};

		runSeoAudit()
			.then( () => {
				poll.current = setTimeout( tick, 1500 );
			} )
			.catch( ( e ) => {
				if ( ! mounted.current ) return;
				setError( e.message || String( e ) );
				setRunning( false );
			} );
	}, [ toast ] );

	const fix = useCallback( ( check ) => {
		if ( ! ( check.fix_available && check.fix_issue_id ) ) {
			openCheck( check );
			return;
		}
		setFixingId( check.fix_issue_id );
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
				return refresh();
			} )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => mounted.current && setFixingId( '' ) );
	}, [ refresh, toast ] );

	const turnOff = async () => {
		setTurningOff( true );
		const ok = await setSeoModule( false, '#/seo' );
		if ( ! ok && mounted.current ) {
			setTurningOff( false );
			setConfirmOff( false );
			toast( { tone: 'error', title: __( 'Could not turn SEO off', 'nexter-extension' ), body: __( 'Please try again.', 'nexter-extension' ) } );
		}
	};

	const actions = (
		<>
			{ hasResults &&
				<NxButton icon={ <NxIcon.clock size={ 18 } /> } onClick={ () => setScheduleOpen( true ) } data-nxt-panel-keep>
					{ __( 'Schedule', 'nexter-extension' ) }
				</NxButton>
			}
			{ ( hasResults || running ) &&
				<NxButton variant="primary" icon={ running ? null : <NxIcon.refresh size={ 18 } /> } loading={ running } onClick={ runAudit }>
					{ running ? __( 'Running audit…', 'nexter-extension' ) : __( 'Run audit', 'nexter-extension' ) }
				</NxButton>
			}
			<span className="nxt_module_power" >
				<span className="nxt_module_power__label" aria-hidden="true">{ __( 'SEO', 'nexter-extension' ) }</span>
				<NxSwitch checked onChange={ () => setConfirmOff( true ) } label={ __( 'SEO module', 'nexter-extension' ) } />
			</span>
		</>
	);

	return (
		<SeoPage actions={ actions }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading && <HomeSkeleton /> }

			{ ! loading && ! hasResults &&
				<>
					<WelcomeCard running={ running } onRun={ runAudit } />
					<Modules statuses={ summary?.module_statuses || {} } fresh />
				</>
			}

			{ ! loading && hasResults &&
				<>
					<ScoreCard score={ score } previousScore={ 'number' === typeof audit?.previous_score ? audit.previous_score : null } counts={ counts } scanInfo={ scanInfo } rescanning={ running } />
					<TopFixes checks={ checks } fixingId={ fixingId } onFix={ fix } />
					<Modules statuses={ summary?.module_statuses || {} } fresh={ false } />
				</>
			}

			<SchedulePanel
				open={ scheduleOpen }
				initial={ scanInfo?.schedule }
				nextRunAt={ scanInfo?.next_run_at }
				onClose={ () => setScheduleOpen( false ) }
				onSaved={ () => {
					toast( { tone: 'success', title: __( 'Schedule saved', 'nexter-extension' ) } );
					refresh();
				} }
			/>

			<NxConfirm
				open={ confirmOff }
				tone="warning"
				title={ __( 'Turn off SEO?', 'nexter-extension' ) }
				body={ __( 'Your titles, meta descriptions, sitemaps, schema and redirects stop being output until you turn SEO back on. Your settings are kept.', 'nexter-extension' ) }
				confirmLabel={ __( 'Turn off', 'nexter-extension' ) }
				busy={ turningOff }
				onConfirm={ turnOff }
				onCancel={ () => setConfirmOff( false ) }
			/>
		</SeoPage>
	);
};

export default SeoHome;
