/**
 * SEO - Tools - Migrate From Plugins.
 *
 * Four steps, shown in a stepper so the reader always knows where they are:
 * choose a source, review exactly what would change, run the import, see the
 * result. The run is driven from here because the server does one bounded
 * slice per request and reports where to resume (class-nxt-seo-importer.php),
 * so the loop, retries and stop button are the same as before - only the
 * screens around them are new.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow } from '../../../components/nx-settings';
import { NxEmpty, NxConfirm, NxSkeletonRows } from '../../../components/nx-feedback';
import { NxTable } from '../../../components/nx-data-table';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert, Spinner } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { seoBrand } from '../seo-state';
import { settingLabel } from '../parts/migrate-labels';
import { detectImportSources, dryRunImport, runImportBatch, resetImport, verifyImport } from '../seo-api';

/* Category ids the run endpoint accepts, in the order the server works. */
const CATEGORIES = [
	{ id: 'settings', label: __( 'Global settings', 'nexter-extension' ), description: __( 'Title templates, robots, sitemaps, social profiles and verification.', 'nexter-extension' ) },
	{ id: 'postmeta', label: __( 'Posts and pages', 'nexter-extension' ), description: __( 'Each item’s SEO title, description, focus keyword, social and robots values.', 'nexter-extension' ) },
	{ id: 'termmeta', label: __( 'Categories and tags', 'nexter-extension' ), description: __( 'The same values for each category, tag and custom term.', 'nexter-extension' ) },
	{ id: 'redirections', label: __( 'Redirects', 'nexter-extension' ), description: __( 'Redirect rules, added to the Redirection Manager.', 'nexter-extension' ) },
];

const STEPS = [
	__( 'Choose source', 'nexter-extension' ),
	__( 'Review', 'nexter-extension' ),
	__( 'Import', 'nexter-extension' ),
	__( 'Done', 'nexter-extension' ),
];
const STEP_INDEX = { detect: 0, preview: 1, running: 2, done: 3 };

const BATCH_SIZE = 100;
const RETRY_DELAYS = [ 0, 1000, 3000, 7000 ];
const PHASE_START = __( 'Preparing', 'nexter-extension' );
const PHASE_VERIFY = __( 'Checking the imported values', 'nexter-extension' );

const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );

const categoryCount = ( id, c ) => {
	if ( ! c ) return 0;
	switch ( id ) {
		case 'settings': return c.has_settings ? 1 : 0;
		case 'postmeta': return Number( c.posts_remaining ) || 0;
		case 'termmeta': return Number( c.terms_remaining ) || 0;
		case 'redirections': return Number( c.redirections ) || 0;
		default: return 0;
	}
};

const phaseLabel = ( res, live ) => {
	const left = res?.remaining || {};
	if ( Number( left.posts ) > 0 ) return __( 'Importing posts and pages', 'nexter-extension' );
	if ( Number( left.terms ) > 0 ) return __( 'Importing categories and tags', 'nexter-extension' );
	if ( live.redirectionsDone || live.settingsDone ) return __( 'Finishing up', 'nexter-extension' );
	return PHASE_START;
};

const summary = ( c = {} ) => {
	const bits = [];
	/* translators: %d: number of posts */
	if ( c.posts_remaining ) bits.push( sprintf( _n( '%d post', '%d posts', c.posts_remaining, 'nexter-extension' ), c.posts_remaining ) );
	if ( c.terms_remaining ) bits.push( sprintf( /* translators: %d: number of terms */ _n( '%d term', '%d terms', c.terms_remaining, 'nexter-extension' ), c.terms_remaining ) );
	if ( c.redirections ) bits.push( sprintf( /* translators: %d: number of redirects */ _n( '%d redirect', '%d redirects', c.redirections, 'nexter-extension' ), c.redirections ) );
	if ( c.has_settings ) bits.push( __( 'global settings', 'nexter-extension' ) );
	return bits;
};

const renderValue = ( v ) => {
	if ( null === v || undefined === v || '' === v ) return <span className="nx-muted">{ __( 'Empty', 'nexter-extension' ) }</span>;
	if ( 'boolean' === typeof v ) return v ? __( 'On', 'nexter-extension' ) : __( 'Off', 'nexter-extension' );
	/* Maps like { attachment: true, product: false } read as the list of what is on. */
	if ( Array.isArray( v ) ) return v.length ? v.join( ', ' ) : <span className="nx-muted">{ __( 'None', 'nexter-extension' ) }</span>;
	if ( 'object' === typeof v && Object.values( v ).every( ( x ) => 'boolean' === typeof x ) ) {
		const on = Object.keys( v ).filter( ( k ) => v[ k ] );
		return on.length ? on.join( ', ' ) : <span className="nx-muted">{ __( 'None', 'nexter-extension' ) }</span>;
	}
	const s = 'object' === typeof v ? JSON.stringify( v ) : String( v );
	const short = s.length > 90 ? `${ s.slice( 0, 90 ) }…` : s;
	return 'object' === typeof v ? <code className="nx-mono" title={ s }>{ short }</code> : <span title={ s }>{ short }</span>;
};

const pct = ( done, total ) => ( total > 0 ? Math.min( 100, Math.round( ( done / total ) * 100 ) ) : 0 );

const Progress = ( { value, tone } ) => (
	<div className={ `nx-progress${ tone ? ` nx-progress--${ tone }` : '' }` } role="progressbar" aria-valuenow={ value } aria-valuemin={ 0 } aria-valuemax={ 100 }>
		<div className="nx-progress__bar" style={ { width: `${ value }%` } } />
	</div>
);

/* The design system's stepper, with each step's name beside its dot. */
const Stepper = ( { step } ) => {
	const at = STEP_INDEX[ step ] || 0;
	return (
		<ol className="nx-stepper nxt_stepper" aria-label={ __( 'Migration steps', 'nexter-extension' ) }>
			{ STEPS.map( ( label, i ) => {
				const done = i < at || ( 3 === at && 3 === i );
				const state = done ? ' nx-stepper__step--done' : ( i === at ? ' nx-stepper__step--active' : '' );
				return (
					<React.Fragment key={ label }>
						{ i > 0 && <span className={ `nx-stepper__bar${ i <= at ? ' nx-stepper__bar--done' : '' }` } aria-hidden="true" /> }
						<li className={ `nx-stepper__step${ state }` } aria-current={ i === at ? 'step' : undefined }>
							<span className="nx-stepper__dot">{ done ? <NxIcon.check size={ 12 } /> : i + 1 }</span>
							<span className="nxt_stepper__label">{ label }</span>
						</li>
					</React.Fragment>
				);
			} ) }
		</ol>
	);
};

/* Step 1 - every plugin whose data was found. */
const Sources = ( { sources, busy, onChoose, onReset } ) => {
	if ( ! sources.length ) {
		return (
			<div className="nx-card">
				<NxEmpty
					icon={ <NxIcon.search size={ 20 } /> }
					title={ __( 'No other SEO plugin data found', 'nexter-extension' ) }
					description={ __( 'Nothing from Yoast SEO, Rank Math, SureRank or All in One SEO is on this site, so there is nothing to bring across.', 'nexter-extension' ) }
				/>
			</div>
		);
	}
	return (
		<NxSettingsGroup
			title={ __( 'Found on this site', 'nexter-extension' ) }
			description={ __( 'You see exactly what changes before anything is written, and the other plugin’s data is never deleted.', 'nexter-extension' ) }
		>
			{ sources.map( ( row ) => {
				const bits = summary( row.counts );
				const finished = ! bits.length;
				return (
					<NxSettingRow
						key={ row.source }
						label={ row.label }
						badge={ row.counts?.plugin_active
							? <span className="nx-badge nx-badge--sm nx-badge--success">{ __( 'Active', 'nexter-extension' ) }</span>
							: <span className="nx-badge nx-badge--sm">{ __( 'Inactive - data still here', 'nexter-extension' ) }</span> }
						description={ finished ? __( 'Everything from this plugin has already been imported.', 'nexter-extension' ) : bits.join( ' · ' ) }
						control={ finished
							? <NxButton icon={ <NxIcon.refresh size={ 18 } /> } disabled={ busy } onClick={ () => onReset( row ) }>{ __( 'Import again', 'nexter-extension' ) }</NxButton>
							: <NxButton variant="primary" iconEnd={ <NxIcon.arrowRight size={ 18 } /> } loading={ busy === row.source } disabled={ !! busy && busy !== row.source } onClick={ () => onChoose( row.source ) }>{ __( 'Review import', 'nexter-extension' ) }</NxButton> }
					/>
				);
			} ) }
		</NxSettingsGroup>
	);
};

/* Step 2 - what would change, and what to bring across. */
const Review = ( { preview, selected, onToggle } ) => {
	const counts = preview.counts || {};
	const diff = preview.settings_diff || {};
	const diffRows = Object.keys( diff ).map( ( k ) => ( { key: k, from: diff[ k ]?.from, to: diff[ k ]?.to } ) );
	const skipped = Array.isArray( preview.skipped ) ? preview.skipped : [];
	const notes = Array.isArray( preview.notes ) ? preview.notes : [];
	const unknown = preview.unknown_variables || {};
	const unknownKeys = Object.keys( unknown );

	return (
		<>
			<Alert variant="warning">
				{ __( 'Back up your site first. The import writes to your database and this screen cannot undo it.', 'nexter-extension' ) }{ ' ' }
				{ /* translators: %s: product name */ sprintf( __( 'Nothing you already set in %s is overwritten, and the other plugin’s data is left as it is.', 'nexter-extension' ), seoBrand() ) }
			</Alert>

			<NxSettingsGroup title={ __( 'What to import', 'nexter-extension' ) } description={ __( 'Nothing has been written yet.', 'nexter-extension' ) }>
				{ CATEGORIES.map( ( cat ) => {
					const n = categoryCount( cat.id, counts );
					if ( ! n ) return null;
					return (
						<NxSettingRow
							key={ cat.id }
							label={ cat.label }
							description={ cat.description }
							badge={ 'settings' !== cat.id && <span className="nx-badge nx-badge--sm">{ n }</span> }
							control={ <NxSwitch checked={ selected.includes( cat.id ) } onChange={ () => onToggle( cat.id ) } label={ cat.label } /> }
						/>
					);
				} ) }
			</NxSettingsGroup>

			{ diffRows.length > 0 &&
				<NxSettingsGroup
					title={ __( 'Settings that change', 'nexter-extension' ) }
					description={ __( 'Your current value and the one the import brings in.', 'nexter-extension' ) }
					actions={ <span className="nx-badge nx-badge--sm">{ diffRows.length }</span> }
				>
					<NxTable
						rowKey="key"
						rows={ diffRows }
						columns={ [
							{ key: 'key', label: __( 'Setting', 'nexter-extension' ), width: '34%', render: ( r ) => (
								<span className="nxt_table__primary">
									<strong>{ settingLabel( r.key ) }</strong>
									{ settingLabel( r.key ) !== r.key && <span className="nxt_table__sub nx-mono">{ r.key }</span> }
								</span>
							) },
							{ key: 'from', label: __( 'Now', 'nexter-extension' ), render: ( r ) => <span className="nxt_diff_cell">{ renderValue( r.from ) }</span> },
							{ key: 'to', label: __( 'After import', 'nexter-extension' ), render: ( r ) => <span className="nxt_diff_cell is-new">{ renderValue( r.to ) }</span> },
						] }
					/>
				</NxSettingsGroup>
			}

			{ notes.length > 0 &&
				<NxSettingsGroup title={ __( 'Imported, but stored differently', 'nexter-extension' ) }>
					{ notes.map( ( n, i ) => (
						<NxSettingRow key={ `${ n.key }-${ i }` } label={ settingLabel( n.key ) } description={ n.reason } badge={ n.count ? <span className="nx-badge nx-badge--sm">{ n.count }</span> : null } />
					) ) }
				</NxSettingsGroup>
			}

			{ skipped.length > 0 &&
				<NxSettingsGroup title={ __( 'Will be skipped', 'nexter-extension' ) }>
					{ skipped.map( ( s, i ) => (
						<NxSettingRow key={ `${ s.key }-${ i }` } label={ settingLabel( s.key ) } description={ s.reason } badge={ s.count ? <span className="nx-badge nx-badge--sm nx-badge--warning">{ s.count }</span> : null } />
					) ) }
				</NxSettingsGroup>
			}

			{ unknownKeys.length > 0 &&
				<Alert variant="warning">
					{ /* translators: %s: product name */ sprintf( __( 'These template variables have no %s equivalent and are dropped instead of showing as text:', 'nexter-extension' ), seoBrand() ) }{ ' ' }
					{ unknownKeys.map( ( k ) => `${ k } (${ unknown[ k ] })` ).join( ', ' ) }
				</Alert>
			}
		</>
	);
};

const PhaseRow = ( { label, done, value, total } ) => (
	<div className="nxt_phase">
		<span className={ `nxt_phase__mark${ done ? ' is-done' : '' }` } aria-hidden="true">{ done ? <NxIcon.check size={ 12 } /> : null }</span>
		<span className="nxt_phase__label">{ label }</span>
		<span className="nxt_phase__meta nx-caption">
			{ undefined !== total
				? `${ value } / ${ total }`
				: ( done ? __( 'Imported', 'nexter-extension' ) : __( 'Waiting', 'nexter-extension' ) ) }
		</span>
		{ undefined !== total && <div className="nxt_phase__bar"><Progress value={ pct( value, total ) } /></div> }
	</div>
);

/* Step 3 - the run. */
const Running = ( { totals, progress, categories, onStop, stopping } ) => {
	const wantSettings = categories.includes( 'settings' );
	const wantRedirects = categories.includes( 'redirections' );
	const units = ( wantSettings ? 1 : 0 ) + ( wantRedirects ? 1 : 0 ) + totals.posts + totals.terms;
	const done = ( progress.settingsDone ? 1 : 0 ) + ( progress.redirectionsDone ? 1 : 0 ) + progress.postsDone + progress.termsDone;
	const overall = pct( done, units );

	return (
		<>
			<NxSettingsGroup
				footer={ <NxButton loading={ stopping } onClick={ onStop }>{ stopping ? __( 'Stopping', 'nexter-extension' ) : __( 'Stop after this batch', 'nexter-extension' ) }</NxButton> }
			>
				<div className="nxt_setting nxt_run">
					<div className="nxt_run__head">
						<Spinner size="sm" />
						<strong className="nxt_run__phase">{ progress.phase || PHASE_START }</strong>
						{ progress.retries > 0 && <span className="nx-badge nx-badge--sm nx-badge--warning">{ /* translators: %d: retries */ sprintf( _n( '%d retry', '%d retries', progress.retries, 'nexter-extension' ), progress.retries ) }</span> }
						<span className="nxt_run__pct">{ `${ overall }%` }</span>
					</div>
					<Progress value={ overall } />
					{ progress.phase === PHASE_START &&
						<p className="nx-caption">{ __( 'Reading the other plugin’s data and importing global settings first. This first step can take a moment.', 'nexter-extension' ) }</p>
					}
				</div>
				<div className="nxt_setting nxt_phases">
					{ wantSettings && <PhaseRow label={ __( 'Global settings', 'nexter-extension' ) } done={ progress.settingsDone } /> }
					{ wantRedirects && <PhaseRow label={ __( 'Redirects', 'nexter-extension' ) } done={ progress.redirectionsDone } /> }
					{ totals.posts > 0 && <PhaseRow label={ __( 'Posts and pages', 'nexter-extension' ) } done={ progress.postsDone >= totals.posts } value={ progress.postsDone } total={ totals.posts } /> }
					{ totals.terms > 0 && <PhaseRow label={ __( 'Categories and tags', 'nexter-extension' ) } done={ progress.termsDone >= totals.terms } value={ progress.termsDone } total={ totals.terms } /> }
				</div>
			</NxSettingsGroup>

			{ progress.failed.length > 0 &&
				<Alert variant="warning">{ __( 'Some steps did not finish. The rest keeps running, and the details are listed when it stops.', 'nexter-extension' ) }</Alert>
			}
			<Alert variant="info">{ __( 'You can leave this page. Each item is marked as it is imported, so starting again picks up where it stopped.', 'nexter-extension' ) }</Alert>
		</>
	);
};

const verificationText = ( v ) => {
	const checked = Number( v.checked ) || 0;
	if ( v.verified ) {
		/* translators: 1: number of values checked, 2: product name */
		return sprintf( _n( 'Checked %1$d imported value - it is in %2$s.', 'Checked %1$d imported values - all of them are in %2$s.', checked, 'nexter-extension' ), checked, seoBrand() );
	}
	const missing = Math.max( 0, checked - ( Number( v.matched ) || 0 ) );
	if ( ! missing ) return v.reason || __( 'The import could not be checked.', 'nexter-extension' );
	return sprintf( /* translators: 1: number of values missing, 2: product name */ _n( '%1$d imported value is missing or different in %2$s. Open the affected post to check it.', '%1$d imported values are missing or different in %2$s. Open an affected post to check them.', missing, 'nexter-extension' ), missing, seoBrand() );
};

/* Step 4 - the result. */
const Done = ( { result, error, sourceLabel, pluginActive, verification, onRetry, onAgain, onBack } ) => {
	const failed = Array.isArray( result.failed ) ? result.failed : [];
	const parts = [];
	if ( result.settingsDone ) parts.push( __( 'global settings', 'nexter-extension' ) );
	if ( result.redirectionsDone ) parts.push( __( 'redirects', 'nexter-extension' ) );
	/* translators: %d: number of posts */
	if ( result.postsDone ) parts.push( sprintf( _n( '%d post', '%d posts', result.postsDone, 'nexter-extension' ), result.postsDone ) );
	if ( result.termsDone ) parts.push( sprintf( /* translators: %d: number of terms */ _n( '%d term', '%d terms', result.termsDone, 'nexter-extension' ), result.termsDone ) );

	return (
		<>
			<div className="nx-card">
				<NxEmpty
					className={ result.stopped ? 'nxt_empty--warning' : 'nxt_empty--success' }
					icon={ result.stopped ? <NxIcon.warning size={ 20 } /> : <NxIcon.checkCircle size={ 20 } /> }
					title={ result.stopped ? __( 'Import stopped', 'nexter-extension' ) : __( 'Import complete', 'nexter-extension' ) }
					description={ [
						result.stopped ? __( 'Nothing already imported was lost. Start again to continue from here.', 'nexter-extension' ) : '',
						/* translators: %s: list of imported things */
						parts.length ? sprintf( __( 'Brought across: %s.', 'nexter-extension' ), parts.join( ', ' ) ) : '',
						result.kept > 0
							? sprintf( /* translators: 1: number of values kept, 2: product name */ _n( '%1$d value you had already set in %2$s was kept as it was.', '%1$d values you had already set in %2$s were kept as they were.', result.kept, 'nexter-extension' ), result.kept, seoBrand() )
							: '',
					].filter( Boolean ).join( ' ' ) }
					actions={ <NxButton onClick={ onBack } icon={ <NxIcon.arrowLeft size={ 18 } /> }>{ __( 'Back to sources', 'nexter-extension' ) }</NxButton> }
				/>
			</div>

			{ error && <Alert variant="danger">{ error }</Alert> }
			{ verification && <Alert variant={ verification.verified ? 'success' : 'warning' }>{ verificationText( verification ) }</Alert> }
			{ pluginActive &&
				<Alert variant="warning">
					{ /* translators: %s: source plugin */ sprintf( __( '%s is still active. Two SEO plugins print two sets of meta tags, so turn it off once you have checked a few pages.', 'nexter-extension' ), sourceLabel ) }
				</Alert>
			}

			{ failed.length > 0 &&
				<NxSettingsGroup
					title={ __( 'Steps that did not finish', 'nexter-extension' ) }
					description={ __( 'Retrying continues from where it stopped. Everything already imported stays imported.', 'nexter-extension' ) }
					footer={ <NxButton variant="primary" icon={ <NxIcon.refresh size={ 18 } /> } onClick={ onRetry }>{ __( 'Retry failed steps', 'nexter-extension' ) }</NxButton> }
				>
					<NxTable
						rows={ failed.map( ( f, i ) => ( { ...f, id: `${ f.phase }-${ i }` } ) ) }
						columns={ [
							{ key: 'phase', label: __( 'Step', 'nexter-extension' ), width: '160px', render: ( f ) => <strong>{ CATEGORIES.find( ( c ) => c.id === f.phase )?.label || f.phase }</strong> },
							{ key: 'message', label: __( 'Error', 'nexter-extension' ), render: ( f ) => f.message },
							{ key: 'attempts', label: __( 'Attempts', 'nexter-extension' ), width: '96px', align: 'right', render: ( f ) => f.attempts },
						] }
					/>
				</NxSettingsGroup>
			}

			<NxSettingsGroup>
				<NxSettingRow
					label={ __( 'Import again', 'nexter-extension' ) }
					description={ __( 'Removes what this import wrote and clears its markers, so the whole source can be imported fresh. Values you set yourself and the other plugin’s data are kept.', 'nexter-extension' ) }
					control={ <NxButton icon={ <NxIcon.refresh size={ 18 } /> } onClick={ onAgain }>{ __( 'Reset and start over', 'nexter-extension' ) }</NxButton> }
				/>
			</NxSettingsGroup>
		</>
	);
};

const SeoImport = () => {
	const { toast } = useSeo();
	const [ step, setStep ] = useState( 'detect' );
	const [ loading, setLoading ] = useState( true );
	const [ busy, setBusy ] = useState( '' );
	const [ error, setError ] = useState( null );
	const [ sources, setSources ] = useState( [] );
	const [ source, setSource ] = useState( null );
	const [ preview, setPreview ] = useState( null );
	const [ selected, setSelected ] = useState( [] );
	const [ totals, setTotals ] = useState( { posts: 0, terms: 0 } );
	const [ progress, setProgress ] = useState( { postsDone: 0, termsDone: 0, kept: 0, settingsDone: false, redirectionsDone: false, retries: 0, failed: [], phase: '' } );
	const [ result, setResult ] = useState( null );
	const [ verification, setVerification ] = useState( null );
	const [ stopping, setStopping ] = useState( false );
	const [ resetFor, setResetFor ] = useState( null ); // { source, label }
	const [ resetting, setResetting ] = useState( false );

	const alive = useRef( true );
	const stopRef = useRef( false );
	useEffect( () => () => {
		alive.current = false;
	}, [] );

	const loadSources = useCallback( () => {
		setLoading( true );
		setError( null );
		detectImportSources()
			.then( ( res ) => alive.current && setSources( Array.isArray( res?.sources ) ? res.sources : [] ) )
			.catch( ( e ) => alive.current && setError( e.message ) )
			.finally( () => alive.current && setLoading( false ) );
	}, [] );

	useEffect( loadSources, [ loadSources ] );

	/* Leaving mid-run is safe, but a reload loses the live view - say so. */
	useEffect( () => {
		if ( 'running' !== step ) return undefined;
		const warn = ( e ) => {
			e.preventDefault();
			e.returnValue = '';
		};
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ step ] );

	const choose = ( slug ) => {
		setBusy( slug );
		setError( null );
		setSource( slug );
		dryRunImport( slug )
			.then( ( res ) => {
				if ( ! alive.current ) return;
				setPreview( res );
				setSelected( CATEGORIES.filter( ( c ) => categoryCount( c.id, res?.counts ) > 0 ).map( ( c ) => c.id ) );
				setStep( 'preview' );
			} )
			.catch( ( e ) => alive.current && setError( e.message ) )
			.finally( () => alive.current && setBusy( '' ) );
	};

	const toggle = ( id ) => setSelected( ( prev ) => ( prev.includes( id ) ? prev.filter( ( x ) => x !== id ) : [ ...prev, id ] ) );

	const start = useCallback( async ( { retryFailed = false } = {} ) => {
		const counts = preview?.counts || {};
		const startTotals = {
			posts: selected.includes( 'postmeta' ) ? Number( counts.posts_remaining ) || 0 : 0,
			terms: selected.includes( 'termmeta' ) ? Number( counts.terms_remaining ) || 0 : 0,
		};
		const live = { postsDone: 0, termsDone: 0, kept: 0, settingsDone: false, redirectionsDone: false, retries: 0, failed: [], phase: PHASE_START };

		setTotals( startTotals );
		setProgress( live );
		setError( null );
		setVerification( null );
		stopRef.current = false;
		setStopping( false );
		setStep( 'running' );

		let attempt = 0;
		let clearFailures = retryFailed;
		const runSlice = async () => {
			for ( ;; ) {
				try {
					const res = await runImportBatch( source, selected, BATCH_SIZE, clearFailures );
					clearFailures = false;
					attempt = 0;
					return res;
				} catch ( e ) {
					const status = Number( e?.status ) || 0;
					const retryable = 0 === status || 409 === status || 429 === status || status >= 500;
					attempt += 1;
					if ( ! retryable || attempt >= RETRY_DELAYS.length ) throw e;
					live.retries += 1;
					/* translators: %d: retry attempt number */
					live.phase = sprintf( __( 'Retrying after an error (attempt %d)', 'nexter-extension' ), attempt + 1 );
					setProgress( { ...live } );
					await sleep( RETRY_DELAYS[ attempt ] );
					if ( ! alive.current || stopRef.current ) throw e;
				}
			}
		};

		try {
			for ( ;; ) {
				const res = await runSlice();
				if ( ! alive.current ) return;
				const imported = res?.imported || {};
				if ( imported.settings ) live.settingsDone = true;
				if ( imported.redirections ) live.redirectionsDone = true;
				if ( imported.posts ) {
					live.postsDone += Number( imported.posts.imported ) || 0;
					live.kept += Number( imported.posts.kept_existing ) || 0;
				}
				if ( imported.terms ) {
					live.termsDone += Number( imported.terms.imported ) || 0;
					live.kept += Number( imported.terms.kept_existing ) || 0;
				}
				live.failed = Object.values( res?.failed || {} );
				live.phase = phaseLabel( res, live );
				setProgress( { ...live } );

				if ( res?.done ) {
					live.phase = PHASE_VERIFY;
					setProgress( { ...live } );
					const check = await verifyImport( source, 50 ).catch( () => null );
					if ( ! alive.current ) return;
					setVerification( check );
					setResult( { ...live, stopped: false } );
					setStep( 'done' );
					return;
				}
				if ( ( live.failed.length && ! imported.posts && ! imported.terms ) || stopRef.current ) {
					setResult( { ...live, stopped: true } );
					setStep( 'done' );
					return;
				}
			}
		} catch ( e ) {
			if ( alive.current ) {
				setError( e.message );
				setResult( { ...live, stopped: true } );
				setStep( 'done' );
			}
		}
	}, [ preview, selected, source ] );

	const back = () => {
		setStep( 'detect' );
		setPreview( null );
		setResult( null );
		loadSources();
	};

	const doReset = () => {
		setResetting( true );
		resetImport( resetFor.source )
			.then( () => {
				toast( { tone: 'success', title: __( 'Ready to import again', 'nexter-extension' ) } );
				back();
			} )
			.catch( ( e ) => toast( { tone: 'error', title: __( 'Could not reset', 'nexter-extension' ), body: e?.message } ) )
			.finally( () => {
				setResetting( false );
				setResetFor( null );
			} );
	};

	const current = sources.find( ( s ) => s.source === source ) || {};
	const detected = sources.filter( ( s ) => s.detected );

	const actions = 'preview' === step
		? (
			<>
				<NxButton icon={ <NxIcon.arrowLeft size={ 18 } /> } onClick={ back }>{ __( 'Back', 'nexter-extension' ) }</NxButton>
				<NxButton variant="primary" disabled={ ! selected.length } onClick={ () => start() }>{ __( 'Start import', 'nexter-extension' ) }</NxButton>
			</>
		)
		: null;

	return (
		<SeoPage narrow actions={ actions }>
			{ ! loading && detected.length > 0 && <div className="nx-card nxt_stepper_card"><Stepper step={ 'done' === step && result?.stopped ? 'running' : step } /></div> }

			{ error && 'done' !== step && <Alert variant="danger">{ error }</Alert> }

			{ loading && <NxSkeletonRows rows={ 3 } /> }

			{ ! loading && 'detect' === step &&
				<Sources sources={ detected } busy={ busy } onChoose={ choose } onReset={ ( row ) => setResetFor( { source: row.source, label: row.label } ) } />
			}
			{ 'preview' === step && preview && <Review preview={ preview } selected={ selected } onToggle={ toggle } /> }
			{ 'running' === step &&
				<Running totals={ totals } progress={ progress } categories={ selected } stopping={ stopping } onStop={ () => {
					stopRef.current = true;
					setStopping( true );
				} } />
			}
			{ 'done' === step && result &&
				<Done
					result={ result }
					error={ error }
					sourceLabel={ current.label || source }
					pluginActive={ !! current?.counts?.plugin_active }
					verification={ verification }
					onRetry={ () => start( { retryFailed: true } ) }
					onAgain={ () => setResetFor( { source, label: current.label || source } ) }
					onBack={ back }
				/>
			}

			<NxConfirm
				open={ !! resetFor }
				tone="warning"
				title={ /* translators: %s: plugin name */ sprintf( __( 'Import %s again?', 'nexter-extension' ), resetFor?.label || '' ) }
				body={ __( 'This removes the values the last import wrote and clears its markers, so everything can be imported fresh. Values you set yourself are kept, and the other plugin’s data is not touched.', 'nexter-extension' ) }
				confirmLabel={ __( 'Reset', 'nexter-extension' ) }
				busy={ resetting }
				onConfirm={ doReset }
				onCancel={ () => setResetFor( null ) }
			/>
		</SeoPage>
	);
};

export default SeoImport;
