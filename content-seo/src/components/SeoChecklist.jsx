/**
 * Content SEO – “Page checks” list (aligned with Nxt_Seo_Analyzer checklist from REST).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { Container, Typography, Button } from 'nexter-ui-component';

/**
 * Checks whose result depends on the focus keyword.
 *
 * These are the only rows that go stale when the keyword field is edited without saving — the rest
 * (content length, images, headings…) are unaffected by the keyword and stay accurate.
 * Must match the keyword-dependent ids built by Nxt_Seo_Analyzer::build_seo_checklist().
 */
const KEYWORD_CHECK_IDS = new Set( [
	'keyword_density',
	'focus_title',
	'focus_meta',
	'url_slug_keyword',
] );

/** Audit status → text-color + soft-background pill styling. */
const PILL_STYLE = {
	critical: { className: 'nxp-text-error nxp-bg-error' },
	warning: { className: 'nxp-text-warning nxp-bg-warning' },
	passed: { className: 'nxp-text-success nxp-bg-success' },
};

function storageKey( postId ) {
	return `nxt_seo_page_checks_ignored_${ postId || '0' }`;
}

function readIgnored( postId ) {
	try {
		const raw = window.localStorage.getItem( storageKey( postId ) );
		const parsed = raw ? JSON.parse( raw ) : [];
		return new Set( Array.isArray( parsed ) ? parsed : [] );
	} catch {
		return new Set();
	}
}

function writeIgnored( postId, ids ) {
	try {
		window.localStorage.setItem( storageKey( postId ), JSON.stringify( [ ...ids ] ) );
	} catch {
		/* ignore quota */
	}
}

function IconClose() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 17 17" aria-hidden="true"><path fill="currentColor" d="M12.963 4.045a.705.705 0 0 0-1 0L8.5 7.5 5.036 4.038a.705.705 0 1 0-.998.998L7.5 8.5l-3.463 3.464a.705.705 0 1 0 .998.999L8.5 9.499l3.464 3.464a.705.705 0 1 0 .999-1L9.499 8.5l3.464-3.464a.71.71 0 0 0 0-.991"/></svg>
	);
}

function IconCheckSmall() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 12 12" aria-hidden="true" style={ { verticalAlign: 'middle' } }><g clipPath="url(#nxt-seo-check-page)"><path fill="currentColor" fillRule="evenodd" d="M5.11 11.945a7.3 7.3 0 0 0 1.785 0 6 6 0 0 0 1.75-.556 5.6 5.6 0 0 0 1.6-1.148 5.6 5.6 0 0 0 1.149-1.598c.206-.42.31-.696.422-1.118C11.964 6.96 12 6.654 12 6c0-.652-.036-.96-.184-1.523a5.4 5.4 0 0 0-.423-1.118 5.6 5.6 0 0 0-1.148-1.6 5.6 5.6 0 0 0-1.6-1.147A5.8 5.8 0 0 0 6.907.062 8 8 0 0 0 5.462.015 6.1 6.1 0 0 0 2.29 1.277C1.833 1.63 1.238 2.292.895 2.832a8 8 0 0 0-.54 1.106c-.115.314-.24.798-.3 1.172a7.3 7.3 0 0 0 0 1.784C.16 7.54.327 8.063.61 8.643c.31.631.632 1.08 1.149 1.598.519.517.968.838 1.6 1.148.58.284 1.102.45 1.75.556m.257-3.613a.56.56 0 0 1-.536-.003c-.102-.055-1.88-1.646-2.183-1.953a.58.58 0 0 1-.175-.434.556.556 0 0 1 .618-.57.7.7 0 0 1 .227.051c.064.03 1.25 1.1 1.635 1.468l.11.107 1.758-1.753c.966-.962 1.788-1.768 1.83-1.789a.6.6 0 0 1 .498-.033c.118.038.299.214.348.343a.65.65 0 0 1-.015.481c-.078.156-3.939 3.987-4.115 4.085" clipRule="evenodd"/></g><defs><clipPath id="nxt-seo-check-page"><path fill="#fff" d="M0 12h12V0H0z"/></clipPath></defs></svg>
	);
}

/**
 * Map the analyzer status to the audit-style pill status.
 *
 * @param {string} status
 * @returns {'critical'|'warning'|'passed'}
 */
function toAuditStatus( status ) {
	if ( status === 'error' ) return 'critical';
	if ( status === 'warning' ) return 'warning';
	return 'passed';
}

function pillLabel( status ) {
	switch ( status ) {
		case 'critical':
			return __( 'Critical', 'nexter-extension' );
		case 'warning':
			return __( 'Warning', 'nexter-extension' );
		case 'passed':
		default:
			return __( 'Passed', 'nexter-extension' );
	}
}

function statusRank( s ) {
	if ( s === 'error' ) return 0;
	if ( s === 'warning' ) return 1;
	return 2;
}

/**
 * @param {Object} props
 * @param {(payload: { fixSection?: string }) => void} [props.onHelpFix] Switch to Optimize and optional accordion.
 */
export default function SeoChecklist( { onHelpFix } ) {
	const postId = useSelector( ( s ) => s.seo.postId );
	const checklist = useSelector( ( s ) => s.seo.seoChecklist );
	// Current (possibly unsaved) focus keyword from the panel, used to correct the
	// "no focus keyword" message below.
	const typedKeyword = useSelector( ( s ) => ( s.seo.focusKeyword || '' ).trim() );
	// The keyword the server actually used when it built these checks (the value loaded from the
	// database). Comparing the two is how we know a check is stale.
	const analysedKeyword = useSelector( ( s ) => ( s.seo.seoBaseline?.focusKeyword || '' ).trim() );

	const [ ignored, setIgnored ] = useState( () => readIgnored( postId ) );

	useEffect( () => {
		setIgnored( readIgnored( postId ) );
	}, [ postId ] );

	const dismiss = useCallback( ( id ) => {
		if ( ! id ) return;
		setIgnored( ( prev ) => {
			const next = new Set( prev );
			next.add( id );
			writeIgnored( postId, next );
			return next;
		} );
	}, [ postId ] );

	const rows = useMemo( () => {
		const raw = Array.isArray( checklist ) ? checklist : [];
		let filtered = raw.filter( ( item ) => item.id && ! ignored.has( item.id ) );
		// The checks are computed server-side from SAVED post meta, so a focus keyword that has been
		// typed but not saved still reports as missing — which reads like the panel is ignoring the
		// input. Say what is actually true: the keyword is there, it just needs saving.
		if ( typedKeyword ) {
			filtered = filtered.map( ( item ) =>
				item.id === 'focus_keyword_missing'
					? {
						...item,
						text: __( 'Save to run the keyword checks for the focus keyword you entered.', 'nexter-extension' ),
						fix_hint: '',
					}
					: item
			);
		}

		// A keyword that was CHANGED but not saved is the more dangerous case: every keyword-based
		// check still holds the figure computed for the previously saved keyword, and nothing on
		// screen says so — a density of "3.70%" reads as though it applied to what was just typed.
		// Replace those values with the truth rather than showing a number for the wrong keyword.
		if ( typedKeyword && analysedKeyword && typedKeyword !== analysedKeyword ) {
			filtered = filtered.map( ( item ) =>
				KEYWORD_CHECK_IDS.has( item.id )
					? {
						...item,
						status: 'warning',
						text: __( 'Not yet calculated for the keyword you just entered — save to update this check.', 'nexter-extension' ),
						details: undefined,
						flagged_sentences: undefined,
						flagged_passive: undefined,
						fix_hint: '',
					}
					: item
			);
		}

		return [ ...filtered ].sort( ( a, b ) => {
			const ra = statusRank( a.status || 'pass' );
			const rb = statusRank( b.status || 'pass' );
			if ( ra !== rb ) return ra - rb;
			return String( a.id ).localeCompare( String( b.id ) );
		} );
	}, [ checklist, ignored, typedKeyword, analysedKeyword ] );

	const helpFix = useCallback( ( item ) => {
		if ( typeof onHelpFix !== 'function' ) return;
		const fixSection = item.fix_section || item.fixSection || 'general';
		onHelpFix( { fixSection } );
	}, [ onHelpFix ] );

	// "Fix Now" only makes sense for checks whose field lives in this panel. Content and permalink
	// issues are fixed in the editor, so navigating to a settings accordion was misleading — those
	// rows show their fix_hint inline instead.
	const isPanelFixable = useCallback( ( item ) => {
		const target = item.fix_target || item.fixTarget || 'panel';
		return target === 'panel';
	}, [] );

	if ( rows.length === 0 ) {
		return (
			<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
				{ Array.isArray( checklist ) && checklist.length > 0
					? __( 'All checks are hidden or ignored. Use “Ignore” only for items you accept.', 'nexter-extension' )
					: __( 'Save the post and reload SEO data, or run a live analysis to see page checks.', 'nexter-extension' ) }
			</Typography>
		);
	}

	return (
		<Container direction="column" gap="md" role="list">
			{ rows.map( ( item ) => {
				const status = toAuditStatus( item.status || 'pass' );
				const isPassed = status === 'passed';
				const canFix = ! isPassed && typeof onHelpFix === 'function' && isPanelFixable( item );
				const title = item.label || item.title || '';
				const message = item.text || item.message || '';
				const pill = PILL_STYLE[ status ];
				return (
					<Container
						key={ item.id }
						className="nxp-border nxp-rounded-md nxp-p-12"
						justify="between"
						align="center"
						gap="md"
						role="listitem"
					>
						<Container gap="sm" align="center" style={ { flex: 1, minWidth: 0 } }>
							<span
								className={ `nxp-rounded-md nxp-px-8 nxp-py-4 nxp-text-xs nxp-weight-medium ${ pill.className }` }
								style={ { display: 'inline-block', flexShrink: 0 } }
							>
								{ pillLabel( status ) }
							</span>
							<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
								{ title ? <div className='nxp-title-label'>{ title }</div> : null }
								{ message ? <p className='nxp-body'>{ message }</p> : null }
								{ /* What is actually wrong and where to fix it. Content-only checks (readability,
								     alt text, headings…) cannot be fixed from this panel, so we state the action
								     instead of navigating to an unrelated settings section. */ }
								{ ! isPassed && item.fix_hint ? (
									<p className='nxp-body nxp-text-muted nxp-m-0'>{ item.fix_hint }</p>
								) : null }
								{ ! isPassed && Array.isArray( item.details ) && item.details.length > 0 ? (
									<ul className='nxp-m-0' style={ { paddingInlineStart: '18px' } }>
										{ item.details.map( ( d, i ) => (
											<li key={ i } className='nxp-body nxp-text-muted'>{ d }</li>
										) ) }
									</ul>
								) : null }
								{ ! isPassed && Array.isArray( item.flagged_sentences ) && item.flagged_sentences.length > 0 ? (
									<details>
										<summary className='nxp-body nxp-text-muted' style={ { cursor: 'pointer' } }>
											{ __( 'Show the sentences to shorten', 'nexter-extension' ) }
										</summary>
										<ul className='nxp-m-0' style={ { paddingInlineStart: '18px' } }>
											{ item.flagged_sentences.map( ( s, i ) => (
												<li key={ i } className='nxp-body nxp-text-muted'>
													{ s.words ? `(${ s.words } ${ __( 'words', 'nexter-extension' ) }) ` : '' }
													{ s.text }
												</li>
											) ) }
										</ul>
									</details>
								) : null }
								{ ! isPassed && Array.isArray( item.flagged_passive ) && item.flagged_passive.length > 0 ? (
									<details>
										<summary className='nxp-body nxp-text-muted' style={ { cursor: 'pointer' } }>
											{ __( 'Show passive-voice sentences', 'nexter-extension' ) }
										</summary>
										<ul className='nxp-m-0' style={ { paddingInlineStart: '18px' } }>
											{ item.flagged_passive.map( ( s, i ) => (
												<li key={ i } className='nxp-body nxp-text-muted'>{ s.text }</li>
											) ) }
										</ul>
									</details>
								) : null }
							</Container>
						</Container>
						<Container gap="xs" align="center" style={ { flexShrink: 0 } }>
							{ isPassed ? (
								<Typography variant="md" className="nxp-flex-center nxp-gap-4 nxp-text-success nxp-weight-medium nxp-m-0" role="status" title={ __( 'Passed', 'nexter-extension' ) }>
									{ __( 'Fixed', 'nexter-extension' ) }
									{ ' ' }
									<IconCheckSmall />
								</Typography>
							) : (
								<>
									{ canFix ? (
										<Button variant="secondary" size="sm" onClick={ () => helpFix( item ) }>
											{ __( 'Fix Now', 'nexter-extension' ) }
										</Button>
									) : null }
									<Button
										variant="ghost"
										size="sm"
										icon
										aria-label={ __( 'Ignore check', 'nexter-extension' ) }
										onClick={ () => dismiss( item.id ) }
									>
										<IconClose />
									</Button>
								</>
							) }
						</Container>
					</Container>
				);
			} ) }
		</Container>
	);
}
