/**
 * Migrate from ACF / Meta Box / Pods — four-step wizard.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Button, Alert } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';
import { toast } from '../../utils/toast';
import {
	fetchImportSources,
	scanImportSource,
	runImport,
	startImport,
	stepImport,
	fetchImportJob,
	cancelImportJob,
	rollbackImport,
	cleanupImportBackups,
	fetchBootstrap,
} from '../../api';
import { setItems, setLoading, setError as setStoreError } from '../../slices/contentTypesSlice';
import SourceCards from './SourceCards';
import ScanPlan from './ScanPlan';
import RunOptions from './RunOptions';
import RunProgress from './RunProgress';
import RunResult from './RunResult';
import { useBasePath } from '../../App';

import { __ } from '@wordpress/i18n';

// Objects per request. Small enough to stay far inside any host's limit, large enough that a
// 10k-object site does not make 10k round trips.
const STEP_LIMIT = 25;

const STEPS = [
	__( 'Choose source', 'nexter-extension' ),
	__( 'Review plan', 'nexter-extension' ),
	__( 'Options', 'nexter-extension' ),
	__( 'Result', 'nexter-extension' ),
];

/**
 * The job carries its definition counts under `defs`; RunResult reads the flat report shape that
 * /import/run returns. Normalising here keeps one result renderer for both paths.
 *
 * @param {object} job Job state.
 * @return {object} Report-shaped object.
 */
function reportFromJob( job ) {
	const empty = { created: 0, failed: 0 };
	const defs = job.defs || {};
	return {
		source: job.source,
		post_types: defs.post_types || empty,
		taxonomies: defs.taxonomies || empty,
		groups: defs.groups || empty,
		values: job.values || {},
		disabled: job.disabled || 0,
		errors: job.errors || [],
		warnings: job.warnings || [],
	};
}

function StepBar( { step } ) {
	return (
		<Container align="center" gap="sm" wrap="wrap" className="nxt_cf_w100">
			{ STEPS.map( ( label, i ) => {
				const n = i + 1;
				const done = n < step;
				const current = n === step;
				return (
					<Container key={ label } align="center" gap="sm">
						<span
							className={ `nxt_cf_step${ current || done ? ' is-active' : '' }` }
							aria-current={ current ? 'step' : undefined }
						>
							{ n }
						</span>
						<span className={ current ? 'nxt_cf_label' : 'nx-muted' }>{ label }</span>
						{ n < STEPS.length && <span className="nx-muted" aria-hidden="true">›</span> }
					</Container>
				);
			} ) }
		</Container>
	);
}

export default function MigrateWizard() {
	const navigate = useNavigate();
	const basePath = useBasePath();
	const dispatch = useDispatch();

	const [ step, setStep ] = useState( 1 );
	const [ sources, setSources ] = useState( null );
	const [ sourcesError, setSourcesError ] = useState( '' );
	const [ selected, setSelected ] = useState( '' );

	const [ plan, setPlan ] = useState( null );
	const [ planLoading, setPlanLoading ] = useState( false );
	const [ planError, setPlanError ] = useState( '' );
	// Key renames the user accepted in the plan, as { cpt: {old:new}, taxonomy: {old:new} }.
	const [ keyMap, setKeyMap ] = useState( {} );

	const [ importValues, setImportValues ] = useState( true );
	const [ disableSource, setDisableSource ] = useState( false );
	const [ confirmed, setConfirmed ] = useState( false );

	const [ running, setRunning ] = useState( false );
	const [ job, setJob ] = useState( null );
	const [ pausing, setPausing ] = useState( false );
	const [ pendingJob, setPendingJob ] = useState( null );
	const [ report, setReport ] = useState( null );
	const [ runError, setRunError ] = useState( '' );
	const [ resultBusy, setResultBusy ] = useState( '' );

	// Set when the operator asks to pause; the stepping loop checks it between requests. A ref
	// rather than state because the loop must see the change without re-rendering into a new closure.
	const pauseRef = useRef( false );
	// Guards against a step response landing after the component has gone.
	const aliveRef = useRef( true );
	useEffect( () => {
		aliveRef.current = true;
		return () => {
			aliveRef.current = false;
			pauseRef.current = true;
		};
	}, [] );

	// Always re-fetch: the memoized list may predate data added since the page loaded.
	const loadSources = useCallback( () => {
		setSources( null );
		setSourcesError( '' );
		fetchImportSources( true )
			.then( ( data ) => {
				if ( ! aliveRef.current ) {
					return;
				}
				const list = ( data && data.sources ) || [];
				setSources( list );
				if ( list.length === 1 ) {
					setSelected( list[ 0 ].slug );
				}
			} )
			.catch( ( err ) => {
				if ( aliveRef.current ) {
					setSources( [] );
					setSourcesError( err?.message || __( 'Could not check for field plugins.', 'nexter-extension' ) );
				}
			} );
	}, [] );

	useEffect( () => {
		loadSources();
	}, [ loadSources ] );

	// A migration that was interrupted (tab closed, network dropped) is still on the server. Offer
	// it back rather than silently starting a second one over the top.
	useEffect( () => {
		if ( ! selected || running ) {
			return undefined;
		}
		let alive = true;
		fetchImportJob( selected )
			.then( ( data ) => {
				if ( alive ) {
					setPendingJob( data && data.job && ! data.job.finished ? data.job : null );
				}
			} )
			.catch( () => {} );
		return () => {
			alive = false;
		};
	}, [ selected, running ] );

	const refreshDefinitions = useCallback( () => {
		dispatch( setLoading( true ) );
		return fetchBootstrap()
			.then( ( data ) => {
				const cptTax = data?.cpt_tax_items || [];
				const groupItems = data?.field_group_items || [];
				dispatch( setItems( [ ...cptTax, ...groupItems ] ) );
			} )
			.catch( ( err ) => dispatch( setStoreError( err.message || 'Failed to load' ) ) );
	}, [ dispatch ] );

	const goToPlan = useCallback( () => {
		if ( ! selected ) {
			return;
		}
		setStep( 2 );
		setPlan( null );
		setPlanError( '' );
		setPlanLoading( true );
		// A re-scan may resolve or re-key the clash, so stale accepted renames must not carry over.
		setKeyMap( {} );
		scanImportSource( selected )
			.then( ( data ) => setPlan( data ) )
			.catch( ( err ) => setPlanError( err?.message || __( 'Could not read the source plugin.', 'nexter-extension' ) ) )
			.finally( () => setPlanLoading( false ) );
	}, [ selected ] );

	/**
	 * Drive a job to completion, one page at a time.
	 *
	 * @param {object} initial Job returned by start (or an existing job being resumed).
	 * @return {Promise<object|null>} Finished job, or null if paused.
	 */
	const pump = useCallback( async ( initial ) => {
		let current = initial;
		setJob( current );
		while ( current && ! current.finished ) {
			if ( pauseRef.current || ! aliveRef.current ) {
				return null;
			}
			// eslint-disable-next-line no-await-in-loop
			current = await stepImport( selected, STEP_LIMIT );
			if ( ! aliveRef.current ) {
				return null;
			}
			setJob( current );
		}
		return current;
	}, [ selected ] );

	const settle = useCallback( async ( finished ) => {
		setReport( reportFromJob( finished ) );
		setJob( null );
		setPendingJob( null );
		setStep( 4 );
		const v = finished.values || {};
		const failed =
			( finished.defs?.post_types?.failed || 0 ) +
			( finished.defs?.taxonomies?.failed || 0 ) +
			( finished.defs?.groups?.failed || 0 ) +
			( v.failed || 0 );
		if ( failed || ( finished.errors || [] ).length ) {
			toast.warning( __( 'Migration finished with some items skipped.', 'nexter-extension' ) );
		} else {
			toast.success( __( 'Migration finished.', 'nexter-extension' ) );
		}
		await refreshDefinitions();
	}, [ refreshDefinitions ] );

	const handleRunError = useCallback( ( err ) => {
		const msg =
			err?.status === 409
				? __( 'Tick the confirmation box before running the migration.', 'nexter-extension' )
				: err?.message || __( 'Migration failed.', 'nexter-extension' );
		setRunError( msg );
		toast.error( msg );
	}, [] );

	const toggleKey = useCallback( ( kind, from, to ) => {
		setKeyMap( ( prev ) => {
			const next = { ...prev, [ kind ]: { ...( prev[ kind ] || {} ) } };
			if ( to ) {
				next[ kind ][ from ] = to;
			} else {
				delete next[ kind ][ from ];
			}
			return next;
		} );
	}, [] );

	const doRun = useCallback( async () => {
		setRunning( true );
		setRunError( '' );
		pauseRef.current = false;
		try {
			if ( ! importValues ) {
				// Nothing to page through — definitions are a handful of writes.
				const rep = await runImport( selected, { importValues: false, disableSource, confirm: confirmed, keyMap } );
				setReport( rep );
				setStep( 4 );
				toast.success( __( 'Migration finished.', 'nexter-extension' ) );
				await refreshDefinitions();
				return;
			}
			const started = await startImport( selected, { disableSource, confirm: confirmed, keyMap } );
			const finished = await pump( started );
			if ( finished ) {
				await settle( finished );
			}
		} catch ( err ) {
			handleRunError( err );
		} finally {
			if ( aliveRef.current ) {
				setRunning( false );
			}
		}
	}, [ selected, importValues, disableSource, confirmed, keyMap, pump, settle, handleRunError, refreshDefinitions ] );

	const doResume = useCallback( async () => {
		if ( ! pendingJob ) {
			return;
		}
		setStep( 3 );
		setRunning( true );
		setRunError( '' );
		pauseRef.current = false;
		try {
			const finished = await pump( pendingJob );
			if ( finished ) {
				await settle( finished );
			}
		} catch ( err ) {
			handleRunError( err );
		} finally {
			if ( aliveRef.current ) {
				setRunning( false );
			}
		}
	}, [ pendingJob, pump, settle, handleRunError ] );

	const doPause = useCallback( () => {
		// Stops the loop only.
		pauseRef.current = true;
		setPausing( true );
		toast.info( __( 'Migration paused. It can be resumed from this screen.', 'nexter-extension' ) );
	}, [] );

	useEffect( () => {
		if ( ! running && pausing ) {
			setPausing( false );
			setPendingJob( job );
			setStep( 1 );
		}
	}, [ running, pausing, job ] );

	const doDiscardJob = useCallback( () => {
		// eslint-disable-next-line no-alert
		if ( typeof window !== 'undefined' && ! window.confirm( __( 'Discard the unfinished migration? Anything it already imported stays — use Undo on the result screen to remove that.', 'nexter-extension' ) ) ) {
			return;
		}
		cancelImportJob( selected )
			.then( () => {
				setPendingJob( null );
				toast.success( __( 'Unfinished migration discarded.', 'nexter-extension' ) );
			} )
			.catch( ( err ) => toast.error( err?.message || __( 'Could not discard it.', 'nexter-extension' ) ) );
	}, [ selected ] );

	const doRollback = useCallback( () => {
		// eslint-disable-next-line no-alert
		if ( typeof window !== 'undefined' && ! window.confirm( __( 'Remove everything this migration created and re-enable the source plugin’s definitions?', 'nexter-extension' ) ) ) {
			return;
		}
		setResultBusy( 'rollback' );
		rollbackImport( selected )
			.then( () => {
				toast.success( __( 'Migration undone.', 'nexter-extension' ) );
				setReport( null );
				setConfirmed( false );
				setStep( 1 );
				return refreshDefinitions();
			} )
			.catch( ( err ) => toast.error( err?.message || __( 'Could not undo the migration.', 'nexter-extension' ) ) )
			.finally( () => setResultBusy( '' ) );
	}, [ selected, refreshDefinitions ] );

	const doCleanup = useCallback( () => {
		// eslint-disable-next-line no-alert
		if ( typeof window !== 'undefined' && ! window.confirm( __( 'Delete the value backups? Undo will no longer be possible.', 'nexter-extension' ) ) ) {
			return;
		}
		setResultBusy( 'cleanup' );
		cleanupImportBackups( selected )
			.then( ( data ) => toast.success( data?.message || __( 'Backups removed.', 'nexter-extension' ) ) )
			.catch( ( err ) => toast.error( err?.message || __( 'Could not remove the backups.', 'nexter-extension' ) ) )
			.finally( () => setResultBusy( '' ) );
	}, [ selected ] );

	const planIsEmpty =
		!! plan &&
		! ( plan.post_types || [] ).length &&
		! ( plan.taxonomies || [] ).length &&
		! ( plan.groups || [] ).length;

	return (
		<Container direction="column" gap="md" className="nxt_cf_toolbar" style={ { maxWidth: '1100px' } }>
			<Container justify="between" align="center" gap="md" wrap="wrap">
				<Container direction="column" gap="0">
					<h2 className="nxt_cf_heading nxt_cf_m0">
						{ __( 'Migrate to Content Fields', 'nexter-extension' ) }
					</h2>
					<span className="nx-muted">
						{ __( 'Bring post types, taxonomies, field groups and values across from ACF, Meta Box or Pods.', 'nexter-extension' ) }
					</span>
				</Container>
				<Button variant="link" className="nxt_cf_link" onClick={ () => navigate( basePath + '/' ) } disabled={ running }>
					{ __( '← Back to list', 'nexter-extension' ) }
				</Button>
			</Container>

			<Container direction="column" gap="md" className="nxt_cf_card">
				<StepBar step={ step } />

				{ step === 1 && (
					<>
						{ pendingJob && (
							<Alert variant="warning">
								<Container justify="between" align="center" gap="md" wrap="wrap">
									<span className="nxt_cf_text">
										{ `${ __( 'An unfinished migration is waiting', 'nexter-extension' ) } — ${ pendingJob.processed || 0 }/${ pendingJob.total || 0 } ${ __( 'objects done.', 'nexter-extension' ) }` }
									</span>
									<Container gap="sm" wrap="wrap">
										<Button variant="primary" onClick={ doResume }>
											{ __( 'Resume', 'nexter-extension' ) }
										</Button>
										<Button variant="ghost" onClick={ doDiscardJob }>
											{ __( 'Discard', 'nexter-extension' ) }
										</Button>
									</Container>
								</Container>
							</Alert>
						) }
						<SourceCards
							sources={ sources }
							loading={ sources === null }
							error={ sourcesError }
							selected={ selected }
							onSelect={ setSelected }
						/>
						<Container justify="end">
							<Button
								variant="primary"
								onClick={ selected ? goToPlan : loadSources }
								disabled={ sources === null }
							>
								{ __( 'Scan for changes', 'nexter-extension' ) }
							</Button>
						</Container>
					</>
				) }

				{ step === 2 && (
					<>
						<ScanPlan plan={ plan } loading={ planLoading } error={ planError } keyMap={ keyMap } onToggleKey={ toggleKey } />
						{ planIsEmpty && ! planLoading && (
							<Alert variant="info">
								{ __( 'There is nothing to import from this source.', 'nexter-extension' ) }
							</Alert>
						) }
						<Container justify="between" gap="sm" wrap="wrap">
							<Button variant="secondary" onClick={ () => setStep( 1 ) }>
								{ __( 'Back', 'nexter-extension' ) }
							</Button>
							<Button
								variant="primary"
								size="md"
								onClick={ () => setStep( 3 ) }
								disabled={ planLoading || !! planError || ! plan || planIsEmpty }
							>
								{ __( 'Continue', 'nexter-extension' ) }
							</Button>
						</Container>
					</>
				) }

				{ step === 3 && running && importValues && (
					<RunProgress job={ job } stopping={ pausing } onStop={ doPause } />
				) }

				{ step === 3 && ! ( running && importValues ) && (
					<>
						<RunOptions
							plan={ plan }
							importValues={ importValues }
							onImportValuesChange={ setImportValues }
							disableSource={ disableSource }
							onDisableSourceChange={ setDisableSource }
							confirmed={ confirmed }
							onConfirmedChange={ setConfirmed }
							busy={ running }
						/>
						{ runError && <Alert variant="error">{ runError }</Alert> }
						<Container justify="between" gap="sm" wrap="wrap">
							<Button variant="secondary" onClick={ () => setStep( 2 ) } disabled={ running }>
								{ __( 'Back to plan', 'nexter-extension' ) }
							</Button>
							<Button variant="primary" onClick={ doRun } disabled={ ! confirmed || running } loading={ running }>
								{ running ? __( 'Migrating…', 'nexter-extension' ) : __( 'Run migration', 'nexter-extension' ) }
							</Button>
						</Container>
					</>
				) }

				{ step === 4 && (
					<RunResult
						report={ report }
						busy={ resultBusy }
						onRollback={ doRollback }
						onCleanup={ doCleanup }
						onDone={ () => navigate( basePath + '/' ) }
					/>
				) }
			</Container>
		</Container>
	);
}
