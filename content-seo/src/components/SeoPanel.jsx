/**
 * Content SEO – editor sidebar (Optimize / Analyze, accordions, Save).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { __, sprintf } from '../utils/i18n';
import { store } from '../store';
import { setError } from '../store/seoStore';
import { saveSeoMeta, saveSeoTermMeta } from '../api/seoApi';
import { buildDirtySeoPayload, applyEditorMetaPatch } from '../utils/seoPayload';
import SeoChecklist from './SeoChecklist';
import KeywordAnalyzer from './KeywordAnalyzer';
import { SeoSocialSection, SeoAdvancedSection } from './SeoSocialAdvanced';
import PostSchemaSection from './PostSchemaSection';
import { HtmlContent } from './ui/Field';
import { Button, Container, Typography, NxpAccordion, Alert, Modal, Segmented } from 'nexter-ui-component';

const ACCORDIONS_ALL = [
	{ id: 'general', label: __( 'General', 'nexter-extension' ) },
	{ id: 'social', label: __( 'Social', 'nexter-extension' ) },
	{ id: 'advanced', label: __( 'Advanced', 'nexter-extension' ) },
	{ id: 'schema', label: __( 'Schema', 'nexter-extension' ) },
];

const ChartIcon = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
		<path d="M3 3v18h18" />
		<path d="M7 14l3-3 4 4 5-6" />
	</svg>
);

function getChecklistHealth( checklist ) {
	let critical = 0;
	let warning = 0;
	let passed = 0;
	const list = Array.isArray( checklist ) ? checklist : [];
	for ( const c of list ) {
		switch ( c?.status ) {
			case 'error':
				critical++;
				break;
			case 'warning':
				warning++;
				break;
			case 'pass':
			case 'passed':
				passed++;
				break;
			default:
				break;
		}
	}
	const total = critical + warning + passed;
	const pct = ( n ) => ( total ? ( n * 100 ) / total : 0 );
	return {
		critical,
		warning,
		passed,
		total,
		pctCritical: pct( critical ),
		pctWarning: pct( warning ),
		pctPassed: pct( passed ),
	};
}

function LegendItem( { colorClass, count, label } ) {
	return (
		<Container gap="xs" align="center" style={ { display: 'inline-flex' } }>
			<span className={ colorClass } style={ { width: 8, height: 8, borderRadius: '50%', display: 'inline-block' } } aria-hidden="true" />
			<Typography variant="sm" className="nxp-m-0"><strong>{ count }</strong> { label }</Typography>
		</Container>
	);
}

function PageAuditSummary() {
	const checklist = useSelector( ( s ) => s.seo.seoChecklist );
	const health = useMemo( () => getChecklistHealth( checklist ), [ checklist ] );
	const hasData = Array.isArray( checklist ) && checklist.length > 0;

	return (
		<Container direction="column" gap="lg">
			<div className="nxp-subheading">{ __( 'Page SEO Audit', 'nexter-extension' ) }</div>

			{ hasData && (
				<Container direction="column" gap="xs" aria-label={ __( 'Page SEO audit health summary', 'nexter-extension' ) }>
					<Container justify="between" align="center">
						<div className="nxp-title-label">{ __( 'Site health', 'nexter-extension' ) }</div>
						<Typography variant="sm" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: total number of checks */ __( '%d Total', 'nexter-extension' ), health.total ) }
						</Typography>
					</Container>
					<div
						className='nxp-flex nxp-rounded-full nxp-overflow-hidden' role="presentation"
						style={ { height: 8, background: 'var(--nxp-border)' } }
					>
						{ health.critical > 0 && <div className="nxp-bg-color-error" style={ { width: `${ health.pctCritical }%` } } /> }
						{ health.warning > 0 && <div className="nxp-bg-warning-light" style={ { width: `${ health.pctWarning }%` } } /> }
						{ health.passed > 0 && <div className="nxp-bg-color-success" style={ { width: `${ health.pctPassed }%` } } /> }
					</div>
					<Container gap="md" wrap="wrap" align="center">
						<LegendItem colorClass="nxp-bg-color-error" count={ health.critical } label={ __( 'Critical', 'nexter-extension' ) } />
						<LegendItem colorClass="nxp-bg-warning-light" count={ health.warning } label={ __( 'Warnings', 'nexter-extension' ) } />
						<LegendItem colorClass="nxp-bg-color-success" count={ health.passed } label={ __( 'Passed', 'nexter-extension' ) } />
					</Container>
				</Container>
			) }
		</Container>
	);
}

/**
 * On taxonomy term edit (`context === 'term'`), General/Social use term tokens from REST; Schema includes
 * default WebSite, WebPage, Organization, and SearchAction rows for that term archive.
 *
 * @param {Object} props
 * @param {() => Promise<void>} [props.onSaved] Reload SEO from server after save (updates baseline).
 * @param {boolean} [props.lazyLoadSeo] When true, call onLazyLoad the first time the drawer opens (term archive editor).
 * @param {() => void|Promise<void>} [props.onLazyLoad] Fetch SEO data on first drawer open.
 */
export default function SeoPanel( { onSaved, lazyLoadSeo = false, onLazyLoad } ) {
	const dispatch = useDispatch();
	const error = useSelector( ( s ) => s.seo.error );
	const postId = useSelector( ( s ) => s.seo.postId );

	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	// White-label aware product name (Pro): resolves to the brand name when set, else "Nexter SEO".
	const brandName = cfg?.whiteLabelData?.brandname || __( 'Nexter SEO', 'nexter-extension' );
	const isTermSurface = cfg.context === 'term' && cfg.termId && cfg.taxonomy;
	const termIdNum = cfg.termId ? parseInt( cfg.termId, 10 ) : 0;
	const termTaxonomy = cfg.taxonomy || '';
	const ACCORDIONS = ACCORDIONS_ALL;

	const [ drawerOpen, setDrawerOpen ] = useState( false );
	const [ tab, setTab ] = useState( 'optimize' );
	const [ openAccordion, setOpenAccordion ] = useState( 'general' );
	const [ saving, setSaving ] = useState( false );
	// Brief "Saved" confirmation, since the panel now stays open after saving.
	const [ justSaved, setJustSaved ] = useState( false );
	const lazyFetchedRef = useRef( false );

	useEffect( () => {
		if ( ! justSaved ) return undefined;
		const t = setTimeout( () => setJustSaved( false ), 2500 );
		return () => clearTimeout( t );
	}, [ justSaved ] );

	useEffect( () => {
		if ( ! drawerOpen || ! lazyLoadSeo || typeof onLazyLoad !== 'function' || lazyFetchedRef.current ) {
			return;
		}
		lazyFetchedRef.current = true;
		onLazyLoad();
	}, [ drawerOpen, lazyLoadSeo, onLazyLoad ] );

	const handleChecklistHelpFix = useCallback( ( { fixSection } ) => {
		setTab( 'optimize' );
		if ( fixSection ) {
			setOpenAccordion( fixSection );
		}
	}, [] );

	// UI-10: confirm before "Go to SEO Settings" navigates away when the user
	// has unsaved meta edits in the modal. Reuses the same dirty-payload helper
	// the Save button uses, so "dirty" means exactly "would Save send a patch".
	const handleSettingsLinkClick = useCallback( ( e ) => {
		if ( ! cfg.adminUrl ) {
			e.preventDefault();
			return;
		}
		const s = store.getState().seo;
		const patch = buildDirtySeoPayload( s, s.seoBaseline );
		if ( Object.keys( patch ).length > 0 ) {
			const proceed = typeof window !== 'undefined' && typeof window.confirm === 'function'
				? window.confirm( __( 'You have unsaved SEO changes on this page. Leave without saving?', 'nexter-extension' ) )
				: true;
			if ( ! proceed ) {
				e.preventDefault();
			}
		}
	}, [ cfg.adminUrl ] );

	const handleSave = useCallback( async () => {
		const s = store.getState().seo;
		const patch = buildDirtySeoPayload( s, s.seoBaseline );
		if ( ! Object.keys( patch ).length ) {
			setDrawerOpen( false );
			return;
		}
		if ( isTermSurface ) {
			if ( ! termIdNum || ! termTaxonomy ) {
				dispatch( setError( __( 'Taxonomy term data is missing. Reload the page and try again.', 'nexter-extension' ) ) );
				return;
			}
		} else if ( ! postId ) {
			dispatch( setError( __( 'Save the post first to store SEO data.', 'nexter-extension' ) ) );
			return;
		}
		setSaving( true );
		dispatch( setError( null ) );
		try {
			if ( isTermSurface ) {
				await saveSeoTermMeta( termIdNum, termTaxonomy, patch );
			} else {
				await saveSeoMeta( postId, patch );
				applyEditorMetaPatch( patch );
			}
			if ( onSaved ) {
				// Re-reads the post's SEO data, so the checklist/score below now reflect what was
				// just saved.
				await onSaved();
			}
			// Deliberately stay open. Closing here meant the panel never appeared to react to its
			// own save: the refreshed checks had loaded, but the user had to reopen the modal to see
			// them (e.g. a focus keyword they just entered kept showing "Add a focus keyword").
			setJustSaved( true );
		} catch ( e ) {
			dispatch( setError( e.message || __( 'Failed to save', 'nexter-extension' ) ) );
		} finally {
			setSaving( false );
		}
	}, [ postId, dispatch, onSaved, isTermSurface, termIdNum, termTaxonomy ] );

	const accordionItems = ACCORDIONS.map( ( acc ) => ( {
		id: acc.id,
		title: acc.label,
		content: (
			<>
				{ acc.id === 'general' && <KeywordAnalyzer /> }
				{ acc.id === 'social' && <SeoSocialSection /> }
				{ acc.id === 'advanced' && <SeoAdvancedSection /> }
				{ acc.id === 'schema' && <PostSchemaSection /> }
			</>
		),
	} ) );

	const saveDisabled = saving || ( isTermSurface ? ( ! termIdNum || ! termTaxonomy ) : ! postId );

	return (
		<Container className="nxp-w-full">
			<Container>
				<Button variant="primary" onClick={ () => setDrawerOpen( true ) }>
					{ isTermSurface && <ChartIcon /> }
					{ brandName }
				</Button>
			</Container>

			{ error && ! drawerOpen && (
				<Alert variant="error"><HtmlContent html={ error } /></Alert>
			) }

			<Modal
				open={ drawerOpen }
				onClose={ () => setDrawerOpen( false ) }
				size="lg"
				title={ brandName }
				byline={ __( 'Edit the SEO title, meta description, social previews, and schema for this content. Use the Edit SEO tab to fill in fields, and the SEO Audit tab to review the on-page SEO checklist.', 'nexter-extension' ) }
				footer={
					<Container justify="between" align="center" wrap="wrap" gap="md" className="nxp-w-full">
						<Button
							href={ cfg.adminUrl || '#' }
							variant="underline"
							onClick={ handleSettingsLinkClick }
						>
							{ __( 'Go to SEO Settings', 'nexter-extension' ) }
						</Button>
						<Button variant="primary" onClick={ handleSave } loading={ saving } disabled={ saveDisabled }>
							{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
						</Button>
					</Container>
				}
			>
				<Container direction="column" gap="md" className='nxp-scroll-area' style={{ maxHeight: '45vh', paddingRight: '10px'}}>
					<Segmented
						options={ [
							{ value: 'optimize', label: __( 'Edit SEO', 'nexter-extension' ) },
							{ value: 'analyze', label: __( 'SEO Audit', 'nexter-extension' ) },
						] }
						value={ tab }
						onChange={ setTab }
					/>

					{ error && (
						<Alert variant="error"><HtmlContent html={ error } /></Alert>
					) }

					{ ! error && justSaved && (
						<Alert variant="success">
							{ __( 'Saved. Checks below have been refreshed.', 'nexter-extension' ) }
						</Alert>
					) }

					{ tab === 'optimize' && (
						<NxpAccordion
							items={ accordionItems }
							active={ openAccordion }
							onChange={ setOpenAccordion }
						/>
					) }

					{ tab === 'analyze' && (
						<Container direction="column" gap="md">
							<PageAuditSummary />
							<SeoChecklist onHelpFix={ handleChecklistHelpFix } />
						</Container>
					) }
				</Container>
			</Modal>
		</Container>
	);
}
