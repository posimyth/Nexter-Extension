/**
 * Content SEO – Dashboard with Site SEO Audit.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, {
	useState,
	useCallback,
	useEffect,
	useMemo,
	forwardRef,
	useImperativeHandle,
	useRef,
	useId,
} from 'react';
import { __, sprintf } from '../../utils/i18n';
import {
	runSeoAudit,
	getLastSeoAudit,
	fixSeoAuditIssue,
	getSeoDashboardSummary,
	saveAuditSchedule,
} from '../../api/settingsApi';
import {
	Button,
	Badge,
	Spinner,
	Alert,
	Progress,
	Modal,
	RadioGroup,
	Field,
	Checkbox,
	Input,
	EmptyState,
	Segmented,
	Dropdown,
	Tag,
	Tooltip,
	Separator,
	IconBox,
	Container,
	Typography,
} from 'nexter-ui-component';

// White-label aware product name (Pro): the brand label ("<brand> SEO") when a White Label brand
// is set, else "Nexter SEO". Sourced from the same localized config the header/panel read, so the
// empty-state welcome headings never leak "Nexter" on a rebranded site.
const NXT_SEO_BRAND = ( typeof nxtContentSeoConfig !== 'undefined' && nxtContentSeoConfig?.whiteLabelData?.brandname )
	? nxtContentSeoConfig.whiteLabelData.brandname
	: __( 'Nexter SEO', 'nexter-extension' );

// ── Utilities ─────────────────────────────────────────────────────────────────

function downloadText( content, filename, mime ) {
	const blob = new Blob( [ content ], { type: mime || 'text/plain;charset=utf-8' } );
	const url  = URL.createObjectURL( blob );
	const a    = document.createElement( 'a' );
	a.href     = url;
	a.download = filename;
	a.rel      = 'noopener';
	document.body.appendChild( a );
	a.click();
	a.remove();
	URL.revokeObjectURL( url );
}

function ScheduleIcon( { size = 14 } ) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={ size }
			height={ size }
			viewBox="0 0 14 14"
			fill="none"
			aria-hidden="true"
			className="nxp-shrink-0"
		>
			<circle cx="7" cy="7" r="6.25" stroke="currentColor" strokeWidth="1.3" />
			<path
				d="M7 4v3.25l2.25 1.35"
				stroke="currentColor"
				strokeWidth="1.3"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

function CronIcon( { size = 12 } ) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={ size }
			height={ size }
			viewBox="0 0 16 16"
			fill="none"
			aria-hidden="true"
			className="nxp-shrink-0"
		>
			<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
			<path d="M13.7 2.3v3h-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

function RunIcon( { size = 12 } ) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={ size }
			height={ size }
			viewBox="0 0 16 16"
			fill="none"
			aria-hidden="true"
			className="nxp-shrink-0"
		>
			<path d="M5 3.5v9l7-4.5-7-4.5z" fill="currentColor" />
		</svg>
	);
}

function ModuleIcon( { id, size = 28 } ) {
	const svgProps = {
		xmlns: 'http://www.w3.org/2000/svg',
		width: size,
		height: size,
		viewBox: '0 0 24 24',
		fill: 'none',
		'aria-hidden': true,
		className: 'nxp-shrink-0',
	};
	const s = {
		stroke: 'currentColor',
		strokeWidth: 1.5,
		strokeLinecap: 'round',
		strokeLinejoin: 'round',
	};

	switch ( id ) {
		case 'meta-template':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
					<path { ...s } d="M14 2v6h6" />
					<path { ...s } d="M8 13h8M8 17h5" />
				</svg>
			);
		case 'social':
			return (
				<svg { ...svgProps }>
					<circle { ...s } cx="12" cy="12" r="9" />
					<path { ...s } d="M2 12h20M12 2a14 14 0 0 1 0 20M12 2a14 14 0 0 0 0 20" />
				</svg>
			);
		case 'schema':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M4 7l8-4 8 4-8 4-8-4z" />
					<path { ...s } d="M4 12l8 4 8-4M4 17l8 4 8-4" />
				</svg>
			);
		case 'image-seo':
			return (
				<svg { ...svgProps }>
					<rect { ...s } x="3" y="5" width="18" height="14" rx="2" />
					<circle { ...s } cx="9" cy="10" r="2" />
					<path { ...s } d="M3 16l5-5 4 4 3-3 6 6" />
				</svg>
			);
		case 'home-page':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M3 11.5L12 4l9 7.5" />
					<path { ...s } d="M5 10v9h14v-9" />
					<path { ...s } d="M10 19v-6h4v6" />
				</svg>
			);
		case 'archive-pages':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M4 7h16v12H4z" />
					<path { ...s } d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
					<path { ...s } d="M8 12h8M8 16h5" />
				</svg>
			);
		case 'sitemaps':
			return (
				<svg { ...svgProps }>
					<circle { ...s } cx="12" cy="5" r="2" />
					<path { ...s } d="M12 7v3M8 14H6a2 2 0 0 1-2-2v-1M16 14h2a2 2 0 0 0 2-2v-1" />
					<circle { ...s } cx="6" cy="17" r="2" />
					<circle { ...s } cx="18" cy="17" r="2" />
					<path { ...s } d="M10 10H8M14 10h2" />
				</svg>
			);
		case 'robots-instructions':
			return (
				<svg { ...svgProps }>
					<rect { ...s } x="6" y="8" width="12" height="11" rx="2" />
					<path { ...s } d="M9 8V6a3 3 0 0 1 6 0v2" />
					<circle { ...s } cx="10" cy="13" r="1" fill="currentColor" stroke="none" />
					<circle { ...s } cx="14" cy="13" r="1" fill="currentColor" stroke="none" />
					<path { ...s } d="M10 17h4" />
				</svg>
			);
		case 'robots-txt-editor':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
					<path { ...s } d="M14 2v6h6" />
					<path { ...s } d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h4" />
				</svg>
			);
		case 'instant-indexing':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M13 3L5 14h6l-1 7 8-12h-6l1-6z" />
				</svg>
			);
		case 'llms':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M8 4a4 4 0 0 0-4 4v2a4 4 0 0 0 4 4" />
					<path { ...s } d="M16 4a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4" />
					<path { ...s } d="M8 20v-2a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4v2" />
					<circle { ...s } cx="12" cy="12" r="2" />
				</svg>
			);
		case 'validation':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z" />
					<path { ...s } d="M9 12l2 2 4-4" />
				</svg>
			);
		case 'redirection-manager':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M7 7h6a3 3 0 0 1 0 6H9" />
					<path { ...s } d="M9 5L7 7l2 2M17 17h-6a3 3 0 0 1 0-6h4" />
					<path { ...s } d="M15 19l2-2-2-2" />
				</svg>
			);
		case '404-monitor':
			return (
				<svg { ...svgProps }>
					<path { ...s } d="M12 9v4" />
					<circle { ...s } cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
					<path { ...s } d="M10.3 4.5h3.4L20 20H4L10.3 4.5z" />
				</svg>
			);
		default:
			return (
				<svg { ...svgProps }>
					<circle { ...s } cx="12" cy="12" r="9" />
					<path { ...s } d="M12 8v4M12 16h.01" />
				</svg>
			);
	}
}

function statusBadgeVariant( status ) {
	if ( status === 'critical' ) return 'error';
	if ( status === 'warning' || status === 'suggestion' ) return 'warning';
	if ( status === 'passed' ) return 'success';
	return 'default';
}

function statusPillLabel( status ) {
	switch ( status ) {
		case 'critical':   return __( 'Critical', 'nexter-extension' );
		case 'warning':    return __( 'Warning', 'nexter-extension' );
		case 'suggestion': return __( 'Suggestion', 'nexter-extension' );
		default:           return __( 'Passed', 'nexter-extension' );
	}
}

function stateStatusVariant( state ) {
	if ( state === 'issues' ) return 'error';
	if ( state === 'active' || state === 'ready' ) return 'success';
	if ( state === 'set' ) return 'brand';
	if ( state === 'off' ) return 'warning';
	return 'default';
}

const MODULE_GRID_COLS = { sm: 1, md: 2, lg: 3 };

function goToSiteAudit() {
	if ( typeof window !== 'undefined' ) {
		window.location.hash = '#site-audit';
	}
}

// A non-fixable audit issue ("Open" button) should take the user to the settings screen where
// the issue is actually resolved, not back to the Site Audit list. Map each check id to its
// relevant settings tab; checks with no corresponding setting (e.g. h1_count, thin_content,
// https) fall back to Site Audit where the full detail lives.
const CHECK_SETTINGS_HASH = {
	title_length:           '#/on-page/meta-template',
	meta_description:       '#/on-page/meta-template',
	duplicate_titles:       '#/on-page/meta-template',
	duplicate_descriptions: '#/on-page/meta-template',
	canonical:              '#/on-page/meta-template',
	image_alt:              '#/on-page/image-seo',
	xml_sitemap:            '#/technical/sitemaps',
	robots_txt:             '#/technical/robots-txt-editor',
	noindex_content:        '#/technical/robots-instructions',
	www_redirect:           '#/redirects/redirection-manager',
};

function openCheckSettings( check ) {
	const target = check && CHECK_SETTINGS_HASH[ check.id ];
	if ( target && typeof window !== 'undefined' ) {
		window.location.hash = target;
		return;
	}
	goToSiteAudit();
}

const PILL_LABELS = {
	active:  __( 'Active', 'nexter-extension' ),
	set:     __( 'Set', 'nexter-extension' ),
	setup:   __( 'Setup', 'nexter-extension' ),
	issues:  __( 'Issues', 'nexter-extension' ),
	off:     __( 'Off', 'nexter-extension' ),
	default: __( 'Default', 'nexter-extension' ),
	ready:   __( 'Ready', 'nexter-extension' ),
};

const CTA_LABELS = {
	active:  __( 'Configure', 'nexter-extension' ),
	set:     __( 'Edit', 'nexter-extension' ),
	setup:   __( 'Set Up', 'nexter-extension' ),
	issues:  __( 'Fix Now', 'nexter-extension' ),
	off:     __( 'Enable', 'nexter-extension' ),
	default: __( 'Configure', 'nexter-extension' ),
	ready:   __( 'Run', 'nexter-extension' ),
};

const MODULE_GROUPS = [
	{
		id: 'on-page',
		label: __( 'On-Page', 'nexter-extension' ),
		modules: [
			{ id: 'meta-template',  label: __( 'Meta Template', 'nexter-extension' ),  description: __( 'Manage SEO titles & meta descriptions for posts, pages, archives.', 'nexter-extension' ) },
			{ id: 'social',         label: __( 'Social', 'nexter-extension' ),         description: __( 'Configure Open Graph & Twitter cards for social media previews.', 'nexter-extension' ) },
			{ id: 'schema',         label: __( 'Schema', 'nexter-extension' ),         description: __( 'Add structured data markup for rich results in Google.', 'nexter-extension' ) },
			{ id: 'image-seo',      label: __( 'Image SEO', 'nexter-extension' ),      description: __( 'Optimize ALT text, filenames & lazy loading.', 'nexter-extension' ) },
			{ id: 'home-page',      label: __( 'Home Page', 'nexter-extension' ),      description: __( 'Set SEO title, description & social preview for home.', 'nexter-extension' ) },
			{ id: 'archive-pages',  label: __( 'Archive Pages', 'nexter-extension' ),  description: __( 'Control SEO for category, tag, author archive pages.', 'nexter-extension' ) },
		],
	},
	{
		id: 'technical',
		label: __( 'Technical', 'nexter-extension' ),
		modules: [
			{ id: 'sitemaps',            label: __( 'Sitemaps', 'nexter-extension' ),        description: __( 'Auto-generate XML sitemaps for posts, pages, images.', 'nexter-extension' ) },
			{ id: 'robots-instructions', label: __( 'Robots Instructions', 'nexter-extension' ),    description: __( 'Control which pages search engines can index.', 'nexter-extension' ) },
			{ id: 'robots-txt-editor',   label: __( 'Robots.txt', 'nexter-extension' ),      description: __( 'Edit robots.txt directly from the dashboard.', 'nexter-extension' ) },
			{ id: 'instant-indexing',    label: __( 'Instant Indexing', 'nexter-extension' ), description: __( 'Submit URLs to Bing, Yandex & other IndexNow engines.', 'nexter-extension' ) },
			{ id: 'llms',                label: __( 'LLMs.txt', 'nexter-extension' ),        description: __( 'Control AI crawler (ChatGPT, Claude, Perplexity) access.', 'nexter-extension' ) },
			{ id: 'validation',          label: __( 'Site Verification', 'nexter-extension' ), description: __( 'Add Google, Bing, Pinterest & Facebook site verification codes.', 'nexter-extension' ) },
		],
	},
	{
		id: 'redirects',
		label: __( 'Redirects', 'nexter-extension' ),
		modules: [
			{ id: 'redirection-manager', label: __( 'Redirection', 'nexter-extension' ), description: __( 'Create 301/302 redirects to fix broken URLs.', 'nexter-extension' ) },
			{ id: '404-monitor',         label: __( '404 Monitor', 'nexter-extension' ), description: __( 'Track 404 errors & missing pages on your site.', 'nexter-extension' ) },
		],
	},
];

function moduleSpaHash( id ) {
	switch ( id ) {
		case 'meta-template':
		case 'social':
		case 'schema':
		case 'home-page':
		case 'archive-pages':
		case 'image-seo':
			return `#/on-page/${ id }`;
		case 'sitemaps':
		case 'robots-instructions':
		case 'robots-txt-editor':
		case 'instant-indexing':
		case 'llms':
			return `#/technical/${ id }`;
		case 'validation':
			// Module id stays 'validation' (matches the PHP status key); the route slug is the
			// clearer 'site-verification' to match the page label.
			return '#/technical/site-verification';
		case 'redirection-manager':
			return '#/redirects/redirection-manager';
		case '404-monitor':
			return '#/redirects/404-monitor';
		default:
			return `#${ id }`;
	}
}

function pillTextFor( state, count, moduleId ) {
	if ( state === 'issues' ) return sprintf( /* translators: %d: number of issues */ __( '%d issues', 'nexter-extension' ), count || 0 );
	if ( moduleId === 'redirection-manager' && state === 'active' ) return sprintf( /* translators: %d: number of redirect rules */ __( '%d rules', 'nexter-extension' ), count || 0 );
	if ( moduleId === 'redirection-manager' && state === 'setup' ) return __( '0 rules', 'nexter-extension' );
	if ( moduleId === '404-monitor' && count > 0 ) return sprintf( /* translators: %d: number of 404 hits */ __( '%d hits', 'nexter-extension' ), count );
	return PILL_LABELS[ state ] || state;
}

function moduleStateFor( id, statuses, isFreshInstall ) {
	if ( isFreshInstall ) return { state: 'setup', count: 0 };
	const s = statuses?.[ id ];
	if ( ! s ) return { state: 'setup', count: 0 };
	return { state: s.state || 'setup', count: typeof s.count === 'number' ? s.count : 0 };
}

function getAuditHealthSummary( checks ) {
	let critical = 0, warning = 0, suggestion = 0, passed = 0;
	for ( const c of checks ) {
		switch ( c.status ) {
			case 'critical':   critical++;   break;
			case 'warning':    warning++;    break;
			case 'suggestion': suggestion++; break;
			default:           passed++;
		}
	}
	const warnTotal = warning + suggestion;
	const total     = checks.length;
	return {
		critical, warning: warnTotal, passed, total,
		pctCritical: total ? ( critical   / total ) * 100 : 0,
		pctWarning:  total ? ( warnTotal  / total ) * 100 : 0,
		pctPassed:   total ? ( passed     / total ) * 100 : 0,
	};
}

function relativeTime( ts ) {
	if ( ! ts ) return '';
	const diff = Math.floor( Date.now() / 1000 ) - ts;
	if ( diff < 60 )    return __( 'just now', 'nexter-extension' );
	if ( diff < 3600 )  return sprintf( /* translators: %d: number of minutes */ __( '%dm ago', 'nexter-extension' ), Math.floor( diff / 60 ) );
	if ( diff < 86400 ) return sprintf( /* translators: %d: number of hours */ __( '%dh ago', 'nexter-extension' ), Math.floor( diff / 3600 ) );
	return sprintf( /* translators: %d: number of days */ __( '%d days ago', 'nexter-extension' ), Math.floor( diff / 86400 ) );
}

function formatLocal( ts ) {
	if ( ! ts ) return '';
	return new Date( ts * 1000 ).toLocaleString( undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } );
}

function FREQUENCY_LABEL( freq ) {
	switch ( freq ) {
		case 'daily':   return __( 'Every day', 'nexter-extension' );
		case 'weekly':  return __( 'Every 7 days', 'nexter-extension' );
		case 'monthly': return __( 'Every month', 'nexter-extension' );
		default:        return __( 'Off', 'nexter-extension' );
	}
}

function scoreLabelFor( score ) {
	if ( score === null || score === undefined ) return '';
	if ( score >= 90 ) return __( 'Excellent', 'nexter-extension' );
	if ( score >= 75 ) return __( 'Good', 'nexter-extension' );
	if ( score >= 50 ) return __( 'Needs work', 'nexter-extension' );
	return __( 'Poor', 'nexter-extension' );
}

const SEVERITY_RANK = { critical: 0, warning: 1, suggestion: 2, passed: 3 };

// Maps a stat tile's severity to the existing nxp-* colour tokens/utilities — no new CSS.
const STAT_TILE_TONE = {
	error:   { border: 'var(--nxp-color-error)',   bg: 'nxp-bg-error',   text: 'nxp-text-error' },
	warning: { border: 'var(--nxp-color-warning)', bg: 'nxp-bg-warning', text: 'nxp-text-warning' },
	success: { border: 'var(--nxp-color-success)', bg: 'nxp-bg-success', text: 'nxp-text-success' },
};

// ── Layout helpers ────────────────────────────────────────────────────────────

function PageHeader( { title, subtitle, actions } ) {
	return (
		<Container
			className="nxp-section-cover nxp-sticky"
			justify="between"
			align="start"
			wrap="wrap"
			gap="md"
		>
			<Container direction="column" gap="xs">
				{ typeof title === 'string'
					? <h3 className="nxp-subheading">{ title }</h3>
					: title }
				{ subtitle && (
					typeof subtitle === 'string'
					? <p className="nxp-body">{ subtitle }</p>
						: subtitle
				) }
			</Container>
			{ actions }
		</Container>
	);
}

function ModuleGrid( { children } ) {
	const items = React.Children.toArray( children );
	return (
		<Container containerType="grid" cols={ MODULE_GRID_COLS } gap="20">
			{ items.map( ( child ) => (
				<Container.Item key={ child.key } className="nxp-grid">{ child }</Container.Item>
			) ) }
		</Container>
	);
}

function auditBarClass( status ) {
	if ( status === 'critical' ) return 'nxp-bg-error';
	if ( status === 'passed' ) return 'nxp-bg-success';
	return 'nxp-bg-warning';
}

// ── ModuleCard ────────────────────────────────────────────────────────────────
function ModuleCard( { m, statuses, isFreshInstall } ) {
	const { state, count } = moduleStateFor( m.id, statuses, isFreshInstall );
	const pillText         = pillTextFor( state, count, m.id );
	const hasIssue         = state === 'issues';

	return (
		<IconBox
			topline={ <Tag variant={ stateStatusVariant( state ) }>{ pillText }</Tag> }
			icon={ <ModuleIcon id={ m.id } /> }
			title={ m.label }
			description={ m.description }
			cta={ CTA_LABELS[ state ] || CTA_LABELS.setup }
			href={ moduleSpaHash( m.id ) }
			className={ hasIssue ? 'nxp-border-error' : '' }
			variant='underline'
		/>
	);
}

// ── DashboardModules ──────────────────────────────────────────────────────────
export function DashboardModules( { isFreshInstall, statuses } ) {
	const urgentModules  = [];
	const filteredGroups = MODULE_GROUPS.map( ( group ) => ( {
		...group,
		modules: group.modules.filter( ( m ) => {
			const { state } = moduleStateFor( m.id, statuses, isFreshInstall );
			if ( state === 'issues' ) { urgentModules.push( m ); return false; }
			return true;
		} ),
	} ) ).filter( ( g ) => g.modules.length > 0 );

	return (
		<section aria-label={ __( 'Modules', 'nexter-extension' ) } className="nxp-section-cover">
			<Container direction="column" gap="md" className="nxp-mb-20">
				<h4 className="nxp-subheading">{ __( 'Modules', 'nexter-extension' ) }</h4>
				{ isFreshInstall && (
					<p className="nxp-body">{ __( 'Set up your modules while the first audit runs', 'nexter-extension' ) }</p>
				) }
			</Container>

			<Container direction="column" gap="xl">
				{ urgentModules.length > 0 && (
					<Container direction="column" gap="md">
						<Container
							align="center"
							gap="sm"
							className="nxp-pb-8 nxp-border-b"
						>
							<Container align="center" gap="sm" className="nxp-flex-1">
								<span
									className="nxp-rounded-full nxp-bg-error nxp-shrink-0"
									style={{ width: 6, height: 6 }}
									aria-hidden="true"
								/>
								<Typography variant="small" color="error" className="nxp-weight-medium">
									{ __( 'Needs Attention', 'nexter-extension' ) }
								</Typography>
							</Container>
							<Badge variant="error">{ urgentModules.length }</Badge>
						</Container>
						<ModuleGrid>
							{ urgentModules.map( ( m ) => (
								<ModuleCard key={ m.id } m={ m } statuses={ statuses } isFreshInstall={ isFreshInstall } />
							) ) }
						</ModuleGrid>
					</Container>
				) }

				{ filteredGroups.map( ( group ) => (
					<Container key={ group.id } direction="column" gap="lg">
						<Container
							align="center"
							gap="sm"
							justify='between'
							className="nxp-pb-8 nxp-border-b nxp-w-full"
						>
							<div className='nxp-title-label'>
								{ group.label }
							</div>
							<p className='nxp-body nxp-weight-bold'>
								{ sprintf( /* translators: %d: number of modules */ __( '%d modules', 'nexter-extension' ), group.modules.length ) }
							</p>
						</Container>
						<ModuleGrid>
							{ group.modules.map( ( m ) => (
								<ModuleCard key={ m.id } m={ m } statuses={ statuses } isFreshInstall={ isFreshInstall } />
							) ) }
						</ModuleGrid>
					</Container>
				) ) }
			</Container>
		</section>
	);
}

// ── ScoreGauge ────────────────────────────────────────────────────────────────
function ScoreGauge( { score } ) {
	const R         = 66;
	const CX        = 80, CY = 84;
	const arcLength = Math.PI * R;
	const pct       = Math.max( 0, Math.min( 100, score || 0 ) );
	const dashOffset = arcLength * ( 1 - pct / 100 );
	const ringColor  = score >= 75 ? 'var(--nxp-success)' : score >= 50 ? 'var(--nxp-warning)' : 'var(--nxp-error)';
	// Ticks sit inside the arc band [R-5, R+5] (strokeWidth 10) so they divide the arc without
	// poking past its inner/outer edge. Inset 1px each side keeps them fully "on" the progress.
	const TICK_INNER = R - 4; // 62
	const TICK_OUTER = R + 4; // 70
	const ticks      = [ 0, 25, 50, 75, 100 ].map( ( t ) => {
		const a = Math.PI * ( 1 - t / 100 );
		return {
			x1: CX + TICK_INNER * Math.cos( a ), y1: CY - TICK_INNER * Math.sin( a ),
			x2: CX + TICK_OUTER * Math.cos( a ), y2: CY - TICK_OUTER * Math.sin( a ),
		};
	} );

	return (
		<div className="nxp-relative nxp-shrink-0" style={{ width: 160, height: 96 }} aria-hidden="true">
			{ /* overflow visible so the 10px stroke + round end-caps aren't clipped at the SVG edge. */ }
			<svg width="160" height="96" viewBox="0 0 160 96" overflow="visible" style={{ overflow: 'visible' }}>
				<path d="M 14 84 A 66 66 0 0 1 146 84" stroke="var(--nxp-border)" strokeWidth="10" fill="none" strokeLinecap="round" />
				<path
					d="M 14 84 A 66 66 0 0 1 146 84"
					stroke={ ringColor }
					strokeWidth="10"
					fill="none"
					strokeLinecap="round"
					strokeDasharray={ arcLength }
					strokeDashoffset={ dashOffset }
					style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.4,0,0.2,1)' }}
				/>
				{ ticks.map( ( tk, i ) => (
					<line key={ i } x1={ tk.x1 } y1={ tk.y1 } x2={ tk.x2 } y2={ tk.y2 } stroke="var(--nxp-border-strong)" strokeWidth="1.5" strokeLinecap="round" />
				) ) }
			</svg>
			<div
				className="nxp-absolute nxp-text-center"
				style={{ bottom: 4, left: 0, right: 0, lineHeight: 1 }}
			>
				<Typography variant="h3" className="nxp-weight-bold nxp-m-0">{ score ?? '—' }</Typography>
				<Typography variant="muted" className="nxp-text-xs"> / 100</Typography>
			</div>
		</div>
	);
}

// ── ScoreHero ─────────────────────────────────────────────────────────────────
function ScoreHero( { score, previousScore, counts, scanInfo } ) {
	const hasTrend   = typeof previousScore === 'number' && previousScore !== null && previousScore !== score;
	const trendDelta = hasTrend ? score - previousScore : 0;
	const status     = scoreLabelFor( score );
	const statusVar  = score >= 75 ? 'success' : score >= 50 ? 'warning' : 'error';

	const lastRunType = scanInfo?.last_run_type || scanInfo?.runType || '';
	const schedule    = scanInfo?.schedule || {};
	const auditsCount = scanInfo?.audits_count || 0;

	// Clickable stat tiles — one data source instead of three near-duplicate blocks. Each is a
	// full-width, keyboard-accessible ghost Button built from Container + Typography + Tag
	// (nxp-* utilities only, no StatCard): a status-tinted action pill above a big count, with
	// the tile's border/background/count colour matching its severity so all three read
	// differently at a glance instead of looking like identical blue boxes.
	const statTiles = [
		{
			key:        'critical',
			label:      __( 'Critical', 'nexter-extension' ),
			value:      counts.critical,
			tone:       counts.critical > 0 ? 'error' : 'success',
			tagVariant: counts.critical > 0 ? 'error' : 'success',
			meta:       counts.critical > 0 ? __( 'Fix Now', 'nexter-extension' ) : __( 'All clear', 'nexter-extension' ),
		},
		{
			key:        'warnings',
			label:      __( 'Warnings', 'nexter-extension' ),
			value:      counts.warnings,
			tone:       counts.warnings > 0 ? 'warning' : 'success',
			tagVariant: counts.warnings > 0 ? 'warning' : 'success',
			meta:       counts.warnings > 0 ? __( 'Review', 'nexter-extension' ) : __( 'All clear', 'nexter-extension' ),
		},
		{
			key:        'passed',
			label:      __( 'Passed', 'nexter-extension' ),
			value:      counts.passed,
			tone:       'success',
			tagVariant: 'success',
			meta:       __( 'View', 'nexter-extension' ),
		},
	];

	return (
		<Container className="nxp-section-cover nxp-sm-flex-col" wrap="wrap" align="stretch" gap="md">
			<Container
				direction="column"
				align="center"
				gap="sm"
				className="nxp-shrink-0 nxp-pr-24"
			>
				<ScoreGauge score={ score } />
				{ status && (
					<Tag variant={ statusVar }>{ status }</Tag>
				) }
			</Container>

			<Separator orientation="vertical" />

			<Container direction="column" gap="md" className="nxp-flex-1 nxp-min-w-0 nxp-pl-24">
				<Container justify="between" align="center" wrap="wrap" gap="sm">
					<Container direction="column" gap="xs">
						<h4 className="nxp-subheading">{ __( 'Site Health Score', 'nexter-extension' ) }</h4>
						{ hasTrend && (
							<Tag variant={ trendDelta > 0 ? 'success' : 'error' }>
								{ trendDelta > 0 ? '▲' : '▼' }{ ' ' }
								{ sprintf(
									/* translators: 1: up/down direction, 2: number of points */ __( '%1$s %2$d pts since last scan', 'nexter-extension' ),
									trendDelta > 0 ? __( 'up', 'nexter-extension' ) : __( 'down', 'nexter-extension' ),
									Math.abs( trendDelta )
								) }
							</Tag>
						) }
					</Container>
					{ scanInfo?.run_at && (
						<Tooltip content={ formatLocal( scanInfo.run_at ) }>
							<Tag variant="default">
								<span className="nxp-inline-flex nxp-items-center nxp-gap-4">
									{ lastRunType === 'cron' ? <CronIcon /> : <RunIcon /> }
									<span>
										{ relativeTime( scanInfo.run_at ) }
										{ schedule.frequency && schedule.frequency !== 'off' && ` · ${ FREQUENCY_LABEL( schedule.frequency ) }` }
										{ auditsCount > 0 && ` · ${ sprintf( /* translators: %d: number of audits */ __( '%d audits', 'nexter-extension' ), auditsCount ) }` }
									</span>
								</span>
							</Tag>
						</Tooltip>
					) }
				</Container>

				<Container containerType="grid" cols={ MODULE_GRID_COLS } gap="md">
					{ statTiles.map( ( tile ) => {
						const tone = STAT_TILE_TONE[ tile.tone ];
						return (
							<Container.Item key={ tile.key }>
								<Button
									variant="ghost"
									className={ `nxp-w-full nxp-h-full nxp-rounded-md ${ tone.bg } nxp-bg-hover-default` }
									style={{ border: `1px solid ${ tone.border }` }}
									onClick={ goToSiteAudit }
								>
									<Container direction="column" align="start" gap="0" className="nxp-w-full">
											<Container justify="between" align="center" gap="sm" className="nxp-w-full">
												<div className="nxp-title-label">
													{ tile.label }
												</div>
												<Tag variant={ tile.tagVariant }>{ tile.meta }</Tag>
											</Container>
											<div className={ `nxp-heading nxp-weight-semibold ${ tone.text }` }>
												{ tile.value }
											</div>
										</Container>
								</Button>
							</Container.Item>
						);
					} ) }
				</Container>
			</Container>
		</Container>
	);
}

// ── HealthBar ─────────────────────────────────────────────────────────────────
function HealthBar( { health } ) {
	// Legend uses the same design-system Tag pills as the Dashboard's Site Health Score section.
	const legend = [
		{ key: 'critical', variant: 'error',   label: __( 'Critical', 'nexter-extension' ), count: health.critical },
		{ key: 'warning',  variant: 'warning', label: __( 'Warnings', 'nexter-extension' ), count: health.warning  },
		{ key: 'passed',   variant: 'success', label: __( 'Passed',   'nexter-extension' ), count: health.passed   },
	];
	return (
		<Container className="nxp-section-cover" direction="column" gap="md">
			<Container justify="between" align="center" wrap="wrap" gap="sm">
				<h4 className="nxp-subheading">{ __( 'Site Health', 'nexter-extension' ) }</h4>
				<Tag variant="default">
					{ sprintf( /* translators: %d: total number of checks */ __( '%d Checks Total', 'nexter-extension' ), health.total ) }
				</Tag>
			</Container>
			<div
				className="nxp-flex nxp-overflow-hidden nxp-rounded-sm nxp-bg-muted"
				role="presentation"
				style={{ height: 6 }}
			>
				{ health.critical > 0 && (
					<div className="nxp-bg-color-error" style={{ width: `${ health.pctCritical }%` }} />
				) }
				{ health.warning > 0 && (
					<div className="nxp-bg-warning-light" style={{ width: `${ health.pctWarning }%` }} />
				) }
				{ health.passed > 0 && (
					<div className="nxp-bg-color-success" style={{ width: `${ health.pctPassed }%` }} />
				) }
			</div>
			<Container direction="row" wrap="wrap" gap="sm">
				{ legend.map( ( item ) => (
					<Tag key={ item.key } variant={ item.variant }>{ item.count }{ ' ' }{ item.label }</Tag>
				) ) }
			</Container>
		</Container>
	);
}

// ── TopFixes ──────────────────────────────────────────────────────────────────
function TopFixes( { checks, fixingId, onFix, onSeeAll } ) {
	const issues = ( checks || [] )
		.filter( ( c ) => c.status !== 'passed' )
		.sort( ( a, b ) => ( SEVERITY_RANK[ a.status ] ?? 9 ) - ( SEVERITY_RANK[ b.status ] ?? 9 ) );
	const top = issues.slice( 0, 4 );
	if ( ! top.length ) return null;

	return (
		<div className="nxp-section-cover">
			<Container direction="column" gap="md">
				<Container justify="between" align="start" wrap="wrap" gap="sm">
					<Container direction="column" gap="xs">
						<h4 className="nxp-subheading">{ __( 'Top Fixes', 'nexter-extension' ) }</h4>
						<p className="nxp-body">{ __( 'Highest-impact issues to resolve first', 'nexter-extension' ) }</p>
					</Container>
					<Button variant="outline" size="sm" onClick={ onSeeAll }>
						{ sprintf( /* translators: %d: total number of items */ __( 'See all %d →', 'nexter-extension' ), issues.length ) }
					</Button>
				</Container>

				<Container direction="column" gap="none">
					{ top.map( ( c, i ) => {
						const canFix   = c.fix_available && c.fix_issue_id;
						const isFixing = fixingId === c.fix_issue_id;
						return (
							<Container
								key={ c.id }
								align="center"
								gap="md"
								className={ `nxp-py-12${ i > 0 ? ' nxp-border-t' : '' }` }
							>
								<Tag variant={ c.status === 'critical' ? 'error' : 'warning' }>
									{ statusPillLabel( c.status ) }
								</Tag>
								<Container direction="column" gap="xs" className="nxp-flex-1 nxp-min-w-0">
									<h5 className="nxp-title-label">
										{ c.title || c.id }
									</h5>
									<p className="nxp-body">
										{ c.message }
									</p>
								</Container>
								<Button
									variant={ canFix ? 'primary' : 'secondary' }
									size="sm"
									loading={ canFix && isFixing }
									disabled={ canFix && isFixing }
									onClick={ () => onFix( c ) }
									style={{minWidth: '70px'}}
								>
									{ canFix
										? ( isFixing ? __( 'Applying…', 'nexter-extension' ) : __( 'Fix Now', 'nexter-extension' ) )
										: __( 'Open', 'nexter-extension' ) }
								</Button>
							</Container>
						);
					} ) }
				</Container>
			</Container>
		</div>
	);
}

// ── ScheduleModal ─────────────────────────────────────────────────────────────
function ScheduleModal( { open, initial, nextRunAt, onClose, onSaved } ) {
	const timeFieldId  = useId();
	const emailFieldId = useId();

	const [ frequency,    setFrequency    ] = useState( initial?.frequency     || 'off' );
	const [ time,         setTime         ] = useState( initial?.time          || '17:00' );
	const [ day,          setDay          ] = useState( initial?.day           || 'sun' );
	const [ monthDay,     setMonthDay     ] = useState( initial?.month_day     || 1 );
	const [ emailEnabled, setEmailEnabled ] = useState( !! initial?.email_enabled );
	const [ emailTo,      setEmailTo      ] = useState( initial?.email_to      || '' );
	const [ saving,       setSaving       ] = useState( false );
	const [ error,        setError        ] = useState( null );
	const [ emailError,   setEmailError   ] = useState( null );

	useEffect( () => {
		if ( ! open ) return;
		setFrequency( initial?.frequency  || 'off' );
		setTime(      initial?.time       || '17:00' );
		setDay(       initial?.day        || 'sun' );
		setMonthDay(  initial?.month_day  || 1 );
		setEmailEnabled( !! initial?.email_enabled );
		setEmailTo(   initial?.email_to   || '' );
		setError( null );
		setEmailError( null );
	}, [ open, initial ] );

	const dayOptions = useMemo( () => [
		{ value: 'sun', label: __( 'Sunday',    'nexter-extension' ) },
		{ value: 'mon', label: __( 'Monday',    'nexter-extension' ) },
		{ value: 'tue', label: __( 'Tuesday',   'nexter-extension' ) },
		{ value: 'wed', label: __( 'Wednesday', 'nexter-extension' ) },
		{ value: 'thu', label: __( 'Thursday',  'nexter-extension' ) },
		{ value: 'fri', label: __( 'Friday',    'nexter-extension' ) },
		{ value: 'sat', label: __( 'Saturday',  'nexter-extension' ) },
	], [] );

	const monthDayOptions = useMemo( () => {
		const opts = [];
		for ( let d = 1; d <= 28; d++ ) {
			opts.push( { value: d, label: String( d ) } );
		}
		opts.push( { value: 'last', label: __( 'Last day of month', 'nexter-extension' ) } );
		return opts;
	}, [] );

	const freqOptions = useMemo( () => [
		{ value: 'off',     label: __( 'Off — disabled', 'nexter-extension' ) },
		{ value: 'daily',   label: __( 'Every day', 'nexter-extension' ) },
		{
			value: 'weekly',
			label: __( 'Every 7 days', 'nexter-extension' ),
			tooltip: __( 'Pick a day and time; scans repeat each week.', 'nexter-extension' ),
		},
		{
			value: 'monthly',
			label: __( 'Every month', 'nexter-extension' ),
			tooltip: __( 'Runs on the same day each month at the chosen time.', 'nexter-extension' ),
		},
	], [] );

	const scheduleHint = useMemo( () => {
		if ( frequency === 'off' ) {
			return __( 'Automatic scans are disabled until you choose a frequency.', 'nexter-extension' );
		}
		if ( nextRunAt ) {
			return sprintf(
				/* translators: %s: formatted date/time of the next scan */ __( 'Next scheduled scan: %s (site timezone).', 'nexter-extension' ),
				formatLocal( nextRunAt )
			);
		}
		return __( 'Uses your WordPress site timezone.', 'nexter-extension' );
	}, [ frequency, nextRunAt ] );

	const handleSave = () => {
		const trimmedEmail = emailTo.trim();
		if ( emailEnabled && trimmedEmail && ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( trimmedEmail ) ) {
			setEmailError( __( 'Enter a valid email address.', 'nexter-extension' ) );
			return;
		}

		setSaving( true );
		setError( null );
		setEmailError( null );
		saveAuditSchedule( {
			frequency,
			time,
			day,
			month_day: monthDay,
			email_enabled: emailEnabled,
			email_to: trimmedEmail,
		} )
			.then( ( res ) => { onSaved?.( res ); onClose?.(); } )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => setSaving( false ) );
	};

	return (
		<Modal
			open={ open }
			onClose={ onClose }
			title={ __( 'Schedule Auto-Scan', 'nexter-extension' ) }
			byline={ __( 'Automatically run the SEO audit on a schedule and get notified by email.', 'nexter-extension' ) }
			footer={
				<Container className="nxp-w-full" justify="end" gap="sm">
					<Button variant="secondary" onClick={ onClose } disabled={ saving }>
						{ __( 'Cancel', 'nexter-extension' ) }
					</Button>
					<Button variant="primary" onClick={ handleSave } loading={ saving }>
						{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
					</Button>
				</Container>
			}
		>
			<Container direction="column" gap="20">
				<Field
					label={ __( 'Frequency', 'nexter-extension' ) }
					hint={ scheduleHint }
				>
					<RadioGroup
						options={ freqOptions }
						value={ frequency }
						onChange={ setFrequency }
						className="nxp-sm-flex-col"
					/>
				</Field>

				{ frequency !== 'off' && (
					<Container gap="md" wrap="wrap">
						<Field
							label={ __( 'Time', 'nexter-extension' ) }
							htmlFor={ timeFieldId }
							hint={ __( '24-hour format in your site timezone.', 'nexter-extension' ) }
						>
							<Input
								id={ timeFieldId }
								type="time"
								value={ time }
								onChange={ ( e ) => setTime( e.target.value ) }
							/>
						</Field>
						{ frequency === 'weekly' && (
							<Field label={ __( 'Day of week', 'nexter-extension' ) }>
								<Dropdown
									value={ day }
									onChange={ setDay }
									options={ dayOptions }
									placeholder={ __( 'Select a day', 'nexter-extension' ) }
									size="lg"
								/>
							</Field>
						) }
						{ frequency === 'monthly' && (
							<Field label={ __( 'Day of month', 'nexter-extension' ) }>
								<Dropdown
									value={ monthDay }
									onChange={ setMonthDay }
									options={ monthDayOptions }
									placeholder={ __( 'Select a day', 'nexter-extension' ) }
									size="lg"
									maxHeight="200px"
								/>
							</Field>
						) }
					</Container>
				) }

				<Separator />

				<Container direction="column" gap="md">
					<Checkbox
						checked={ emailEnabled }
						onChange={ ( checked ) => {
							setEmailEnabled( checked );
							if ( ! checked ) {
								setEmailError( null );
							}
						} }
						label={ __( 'Email report when scan completes', 'nexter-extension' ) }
					/>
					{ emailEnabled && (
						<Field
							label={ __( 'Email address', 'nexter-extension' ) }
							htmlFor={ emailFieldId }
							hint={ __( 'Leave empty to use the WordPress admin email.', 'nexter-extension' ) }
							error={ emailError }
						>
							<Input
								id={ emailFieldId }
								type="email"
								value={ emailTo }
								invalid={ !! emailError }
								onChange={ ( e ) => {
									setEmailTo( e.target.value );
									if ( emailError ) {
										setEmailError( null );
									}
								} }
								placeholder={ __( 'name@example.com', 'nexter-extension' ) }
								autoComplete="email"
							/>
						</Field>
					) }
				</Container>

				{ error && <Alert variant="error">{ error }</Alert> }
			</Container>
		</Modal>
	);
}

// ── SiteAudit ─────────────────────────────────────────────────────────────────
export const SiteAudit = forwardRef( function SiteAudit( { onRunningChange, onFreshInstallChange }, ref ) {
	const [ loading,      setLoading      ] = useState( true );
	const [ running,      setRunning      ] = useState( false );
	const onRunningChangeRef       = useRef( onRunningChange );
	const onFreshInstallChangeRef  = useRef( onFreshInstallChange );

	useEffect( () => { onRunningChangeRef.current      = onRunningChange;      }, [ onRunningChange ] );
	useEffect( () => { onFreshInstallChangeRef.current = onFreshInstallChange; }, [ onFreshInstallChange ] );
	useEffect( () => { onRunningChangeRef.current?.( running ); },              [ running ] );

	const [ result,       setResult       ] = useState( null );
	const [ error,        setError        ] = useState( null );
	const [ filter,       setFilter       ] = useState( 'all' );
	const [ expanded,     setExpanded     ] = useState( {} );
	const [ dismissedIds, setDismissedIds ] = useState( {} );
	const [ fixingId,     setFixingId     ] = useState( '' );

	// Async-run polling state (see run() below).
	const auditPollRef    = useRef( null );
	const auditMountedRef = useRef( true );
	const auditRunAtRef   = useRef( 0 );

	useEffect( () => {
		auditMountedRef.current = true;
		return () => {
			auditMountedRef.current = false;
			if ( auditPollRef.current ) {
				clearTimeout( auditPollRef.current );
				auditPollRef.current = null;
			}
		};
	}, [] );

	useEffect( () => {
		getLastSeoAudit()
			.then( ( data ) => {
				if ( data && data.checks ) {
					setResult( data );
					auditRunAtRef.current = Number( data.run_at || 0 );
				}
			} )
			.catch( () => {} )
			.finally( () => setLoading( false ) );
	}, [] );

	const checks  = useMemo( () => ( Array.isArray( result?.checks ) ? result.checks : [] ), [ result ] );
	const score   = typeof result?.score === 'number' ? result.score : null;
	const health  = useMemo( () => getAuditHealthSummary( checks ), [ checks ] );

	useEffect( () => {
		if ( loading ) return;
		onFreshInstallChangeRef.current?.( ! checks.length && ! running );
	}, [ loading, checks.length, running ] );

	const visibleChecks = useMemo( () => checks.filter( ( c ) => ! dismissedIds[ c.id ] ), [ checks, dismissedIds ] );

	const filtered = useMemo( () => {
		if ( filter === 'passed' ) return visibleChecks.filter( ( c ) => c.status === 'passed' );
		if ( filter === 'issues' ) return visibleChecks.filter( ( c ) => c.status !== 'passed' );
		return visibleChecks;
	}, [ visibleChecks, filter ] );

	const filterCounts = useMemo( () => {
		let issues = 0, passed = 0;
		for ( const c of visibleChecks ) {
			if ( c.status === 'passed' ) passed++;
			else issues++;
		}
		return { all: visibleChecks.length, issues, passed };
	}, [ visibleChecks ] );

	// The run endpoint queues the audit in the background and responds with the PREVIOUS snapshot
	// (null on a first run), so the response alone can never show fresh results — poll the stored
	// snapshot until its run_at advances past the baseline. Without this the panel stayed on
	// "Run First Audit" forever even after the audit completed.
	const run = useCallback( () => {
		setError( null );
		setRunning( true );

		const baseline = auditRunAtRef.current;
		const stopPoll = () => {
			if ( auditPollRef.current ) {
				clearTimeout( auditPollRef.current );
				auditPollRef.current = null;
			}
		};
		stopPoll();

		let polls = 0;
		const tick = () => {
			// Cap at 40 × 2s (~80s) so a failed/stalled run can never poll forever.
			if ( ! auditMountedRef.current || ++polls > 40 ) {
				stopPoll();
				if ( auditMountedRef.current ) setRunning( false );
				return;
			}
			getLastSeoAudit()
				.then( ( data ) => {
					if ( ! auditMountedRef.current ) return;
					const runAt = Number( data?.run_at || 0 );
					if ( data && data.checks && runAt > baseline ) {
						auditRunAtRef.current = runAt;
						setResult( data );
						setRunning( false );
						stopPoll();
					} else {
						auditPollRef.current = setTimeout( tick, 2000 );
					}
				} )
				.catch( () => {
					if ( auditMountedRef.current ) auditPollRef.current = setTimeout( tick, 2000 );
				} );
		};

		runSeoAudit()
			.then( ( data ) => {
				if ( ! auditMountedRef.current ) return;
				// A synchronous/cached response that is already newer than the baseline finishes now.
				const runAt = Number( data?.run_at || 0 );
				if ( data && data.checks && runAt > baseline ) {
					auditRunAtRef.current = runAt;
					setResult( data );
					setRunning( false );
					stopPoll();
				}
			} )
			.catch( ( e ) => {
				if ( ! auditMountedRef.current ) return;
				setError( e.message || String( e ) );
				setRunning( false );
				stopPoll();
			} );

		auditPollRef.current = setTimeout( tick, 2000 );
	}, [] );

	useImperativeHandle( ref, () => ( { run } ), [ run ] );

	const refreshAudit = useCallback( () => runSeoAudit().then( setResult ), [] );

	const toggleRow = useCallback( ( id ) => {
		setExpanded( ( prev ) => ( { ...prev, [ id ]: ! prev[ id ] } ) );
	}, [] );

	const dismissRow = useCallback( ( id ) => {
		setDismissedIds( ( prev ) => ( { ...prev, [ id ]: true } ) );
		setExpanded( ( prev ) => { const next = { ...prev }; delete next[ id ]; return next; } );
	}, [] );

	const applyFix = useCallback( ( fixIssueId ) => {
		if ( ! fixIssueId ) return;
		setFixingId( fixIssueId );
		setError( null );
		fixSeoAuditIssue( fixIssueId )
			.then( ( data ) => {
				if ( data?.redirect && typeof window !== 'undefined' ) { window.location.href = data.redirect; return; }
				if ( data?.spa_hash && typeof window !== 'undefined' ) {
					const sh = data.spa_hash;
					window.location.hash = sh.startsWith( '#' ) ? sh : `#${ sh }`;
					return;
				}
				return refreshAudit();
			} )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => setFixingId( '' ) );
	}, [ refreshAudit ] );

	const exportJson = useCallback( () => {
		if ( ! result ) return;
		downloadText( JSON.stringify( result, null, 2 ), `nexter-seo-audit-${ new Date().toISOString().slice( 0, 10 ) }.json`, 'application/json' );
	}, [ result ] );

	const exportCsv = useCallback( () => {
		if ( ! checks.length ) return;
		// One row per affected item, so the export locates the content instead of only counting
		// it. A check with nothing to list still emits its single summary row.
		const cell = ( v ) => JSON.stringify( v === undefined || v === null ? '' : String( v ) );
		const head = [
			'id', 'status', 'title', 'message', 'fix_available', 'fix_issue_id',
			'item_id', 'item_type', 'item_title', 'item_url', 'item_edit_url', 'item_shared',
		].join( ',' );
		const rows = [ head ];
		checks.forEach( ( c ) => {
			const base = [
				c.id, c.status,
				cell( c.title ),
				cell( c.message ),
				c.fix_available ? '1' : '0',
				c.fix_issue_id || '',
			];
			if ( ! c.items?.length ) {
				rows.push( [ ...base, '', '', '', '', '', '' ].join( ',' ) );
				return;
			}
			c.items.forEach( ( it ) => {
				rows.push( [
					...base,
					it.id || '',
					cell( it.type ),
					cell( it.title ),
					cell( it.url ),
					cell( it.edit ),
					cell( it.shared ),
				].join( ',' ) );
			} );
		} );
		downloadText( rows.join( '\n' ), `nexter-seo-audit-${ new Date().toISOString().slice( 0, 10 ) }.csv`, 'text/csv' );
	}, [ checks ] );

	if ( loading ) {
		return (
			<div className="nxp-section-cover nxp-w-full nxp-flex-center" style={{ padding: '48px 0' }}>
				<Spinner size="lg" />
			</div>
		);
	}

	const isFreshInstall = ! checks.length && ! running;

	return (
		<Container direction="column" gap="20">
			{ ! isFreshInstall && (
				<Container direction="column" gap="md">
					{ ( checks.length > 0 || running ) && (
						checks.length > 0
							? <HealthBar health={ health } />
							: <div className="nxp-section-cover nxp-p-16"><Progress value={ 0 } /></div>
					) }
				</Container>
			) }

			{ error && <Alert variant="error">{ error }</Alert> }

			{ ! checks.length && ! running && (
				<div className="nxp-section-cover">
				<EmptyState
					icon={
						<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--nxp-brand)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
							<circle cx="11" cy="11" r="7" />
							<line x1="21" y1="21" x2="16.65" y2="16.65" />
						</svg>
					}
					title={ sprintf( /* translators: %s: product name, e.g. Nexter SEO */ __( 'Welcome to %s', 'nexter-extension' ), NXT_SEO_BRAND ) }
					description={ __( 'Run your first site audit to see your SEO score and get personalized recommendations.', 'nexter-extension' ) }
					action={
						<Container direction="column" align="center" gap="sm">
							<Button variant="primary" onClick={ run }>
								{ __( 'Run First Audit', 'nexter-extension' ) }
							</Button>
							<Typography variant="muted">
								{ __( 'Takes ~10 seconds · Checks 15 SEO signals', 'nexter-extension' ) }
							</Typography>
						</Container>
					}
				/>
				</div>
			) }

			{ !! checks.length && (
				<div className="nxp-section-cover">
					<Container direction="column" gap="md">
						<Container justify="between" align="center" wrap="wrap" gap="sm">
							<Container align="center" wrap="wrap" gap="sm">
								<Segmented
									options={ [
										{ value: 'all',    label: sprintf( /* translators: %d: total number of checks */ __( 'All (%d)', 'nexter-extension' ), filterCounts.all ) },
										{ value: 'issues', label: sprintf( /* translators: %d: number of open issues */ __( 'Issues (%d)', 'nexter-extension' ), filterCounts.issues ) },
										{ value: 'passed', label: sprintf( /* translators: %d: number of passed checks */ __( 'Passed (%d)', 'nexter-extension' ), filterCounts.passed ) },
									] }
									value={ filter }
									onChange={ setFilter }
								/>
								{ score !== null && (
									<Badge variant={ score >= 75 ? 'success' : score >= 50 ? 'warning' : 'error' }>
										{ sprintf( /* translators: %d: SEO score */ __( 'Score: %d', 'nexter-extension' ), score ) }
									</Badge>
								) }
								{ result?.run_at && (
									<p className="nxp-body">
										{ __( 'Last run:', 'nexter-extension' ) }{ ' ' }{ new Date( result.run_at * 1000 ).toLocaleString() }
									</p>
								) }
							</Container>
							<Container gap="sm">
								<Button variant="secondary" size="sm" onClick={ exportJson }>{ __( 'Export JSON', 'nexter-extension' ) }</Button>
								<Button variant="secondary" size="sm" onClick={ exportCsv }>{ __( 'Export CSV', 'nexter-extension' ) }</Button>
							</Container>
						</Container>

						<Container
							direction="column"
							gap="none"
							className="nxp-border nxp-rounded-md nxp-overflow-hidden"
						>
							{ ! filtered.length && (
								<div className="nxp-p-24 nxp-text-center">
									<Typography variant="muted">
										{ filter === 'issues'
											? __( 'No open issues — nice work!', 'nexter-extension' )
											: filter === 'passed'
												? __( 'No passed checks to show yet.', 'nexter-extension' )
												: __( 'No checks to show.', 'nexter-extension' ) }
									</Typography>
								</div>
							) }
							{ filtered.map( ( c, i ) => {
								const isOpen   = !! expanded[ c.id ];
								const isPassed = c.status === 'passed';
								const hasRec   = !! c.recommendation;
								const canFix   = c.fix_available && c.fix_issue_id;
								return (
									<Container
										key={ c.id }
										direction="column"
										gap="none"
										className={ i > 0 ? 'nxp-border-t' : '' }
									>
										<Container
											align="center"
											gap="md"
											className={ `nxp-p-12 nxp-px-16${ isOpen ? ' nxp-bg-muted' : '' }` }
										>
											<span
												className={ `nxp-shrink-0 nxp-rounded-xs ${ auditBarClass( c.status ) }` }
												style={{ width: 3, height: 32 }}
												aria-hidden="true"
											/>
											<Tag variant={ statusBadgeVariant( c.status ) }>
												{ statusPillLabel( c.status ) }
											</Tag>
											<Container direction="column" gap="xs" className="nxp-flex-1 nxp-min-w-0">
												{ c.title && (
													<Typography variant="small" className="nxp-weight-medium nxp-truncate">
														{ c.title }
													</Typography>
												) }
												<Typography variant="muted">
													{ c.message }
												</Typography>
											</Container>
											<Container align="center" gap="sm">
												{ isPassed ? (
													<>
														<Container align="center" gap="xs">
															<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--nxp-success)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
																<polyline points="20 6 9 17 4 12" />
															</svg>
															<Typography variant="small" color="success" className="nxp-weight-medium">
																{ __( 'Fixed', 'nexter-extension' ) }
															</Typography>
														</Container>
														{ hasRec && (
															<Button variant="ghost" size="sm" icon onClick={ () => toggleRow( c.id ) } aria-label={ isOpen ? __( 'Hide details', 'nexter-extension' ) : __( 'Show details', 'nexter-extension' ) } aria-expanded={ isOpen }>
																<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
																	{ isOpen
																		? <polyline points="18 15 12 9 6 15" />
																		: <polyline points="6 9 12 15 18 9" />
																	}
																</svg>
															</Button>
														) }
													</>
												) : (
													<>
														{ canFix && (
															<Button
																variant="primary"
																size="sm"
																loading={ fixingId === c.fix_issue_id }
																disabled={ fixingId === c.fix_issue_id }
																onClick={ () => applyFix( c.fix_issue_id ) }
															>
																{ fixingId === c.fix_issue_id ? __( 'Applying…', 'nexter-extension' ) : __( 'Fix Now', 'nexter-extension' ) }
															</Button>
														) }
														<Button variant="secondary" size="sm" icon onClick={ () => dismissRow( c.id ) } aria-label={ __( 'Dismiss from list', 'nexter-extension' ) }>
															<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
																<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
															</svg>
														</Button>
														{c.recommendation &&
															<Button variant="secondary" size="sm" icon onClick={ () => toggleRow( c.id ) } aria-label={ isOpen ? __( 'Hide details', 'nexter-extension' ) : __( 'Show details', 'nexter-extension' ) } aria-expanded={ isOpen }>
																<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
																	{ isOpen
																		? <polyline points="18 15 12 9 6 15" />
																		: <polyline points="6 9 12 15 18 9" />
																	}
																</svg>
															</Button>
														}
													</>
												) }
											</Container>
										</Container>
										{ isOpen && c.recommendation && (
											<div className="nxp-p-12 nxp-px-16">
												<strong>{ __( 'Recommendation', 'nexter-extension' ) }:</strong>{ ' ' }{ c.recommendation }
											</div>
										) }
										{ isOpen && !! c.items?.length && (
											<AffectedItems items={ c.items } total={ c.items_total } />
										) }
									</Container>
								);
							} ) }
						</Container>
					</Container>
				</div>
			) }
		</Container>
	);
} );

// Which items a finding actually covers. The audit already knows; this just shows it.
function AffectedItems( { items, total } ) {
	const shown  = items.length;
	const capped = typeof total === 'number' && total > shown;

	return (
		<div className="nxp-p-12 nxp-px-16">
			<strong>{ __( 'Affected items', 'nexter-extension' ) }</strong>
			{ capped && (
				<span className="nxp-text-sm nxp-text-muted">
					{ ' ' }
										{ /* translators: 1: number of items listed, 2: total number of affected items */ sprintf( __( '(showing %1$d of %2$d)', 'nexter-extension' ), shown, total ) }
				</span>
			) }
			<ul className="nxp-m-0" style={ { listStyle: 'none', padding: 0, marginTop: '8px' } }>
				{ items.map( ( it, idx ) => (
					<li key={ `${ it.id || 'x' }-${ idx }` } style={ { padding: '6px 0', borderTop: idx ? '1px solid var(--nxp-color-border)' : 'none' } }>
						<div className="nxp-flex nxp-items-center nxp-gap-8 nxp-flex-wrap">
							<span>{ it.title }</span>
							{ !! it.url && (
								<a href={ it.url } target="_blank" rel="noreferrer" className="nxp-text-sm">
									{ __( 'View', 'nexter-extension' ) }
								</a>
							) }
							{ !! it.edit && (
								<a href={ it.edit } className="nxp-text-sm">
									{ __( 'Edit', 'nexter-extension' ) }
								</a>
							) }
							{ typeof it.words === 'number' && (
								<span className="nxp-text-sm nxp-text-muted">
																		{ /* translators: %d: word count */ sprintf( __( '%d words', 'nexter-extension' ), it.words ) }
								</span>
							) }
							{ !! it.status && (
								<span className="nxp-text-sm nxp-text-muted">
																		{ /* translators: %d: HTTP status code */ sprintf( __( 'HTTP %d', 'nexter-extension' ), it.status ) }
								</span>
							) }
						</div>
						{ !! it.shared && (
							<div className="nxp-text-sm nxp-text-muted" style={ { opacity: 0.8 } }>
																{ /* translators: %s: what the pages share */ sprintf( __( 'shares: %s', 'nexter-extension' ), it.shared ) }
							</div>
						) }
					</li>
				) ) }
			</ul>
		</div>
	);
}

// ── SiteAuditPage ─────────────────────────────────────────────────────────────
export function SiteAuditPage() {
	const auditRef                         = useRef( null );
	const [ auditRunning, setAuditRunning ] = useState( false );

	return (
		<div className="nxp-w-full nxp-u-stack nxp-gap-20">
			<PageHeader
				title={ __( 'Site SEO Audit', 'nexter-extension' ) }
				subtitle={ __( 'Deep-scan your site for technical & on-page SEO issues', 'nexter-extension' ) }
				actions={
					<Button
						variant="primary"
						loading={ auditRunning }
						onClick={ () => auditRef.current?.run?.() }
					>
						{ auditRunning ? __( 'Checking...', 'nexter-extension' ) : __( 'Run Checks', 'nexter-extension' ) }
					</Button>
				}
			/>
			<SiteAudit ref={ auditRef } onRunningChange={ setAuditRunning } />
		</div>
	);
}

// ── Dashboard (default export) ────────────────────────────────────────────────
export default function Dashboard() {
	const [ summary,      setSummary      ] = useState( null );
	const [ loading,      setLoading      ] = useState( true );
	const [ running,      setRunning      ] = useState( false );
	const [ error,        setError        ] = useState( null );
	const [ fixingId,     setFixingId     ] = useState( '' );
	const [ scheduleOpen, setScheduleOpen ] = useState( false );

	// run_at of the audit result currently shown — used to detect when a NEWER result arrives
	// (from this tab's run or one triggered on the Site Audit tab) so the score auto-updates.
	const lastRunAtRef = useRef( 0 );
	const mountedRef   = useRef( true );
	const pollRef      = useRef( null );

	useEffect( () => () => {
		mountedRef.current = false;
		if ( pollRef.current ) { clearTimeout( pollRef.current ); }
	}, [] );

	const refresh = useCallback( () => {
		return getSeoDashboardSummary()
			.then( ( s ) => {
				if ( ! mountedRef.current ) { return s; }
				setSummary( s );
				const ra = s?.audit?.run_at;
				if ( typeof ra === 'number' ) { lastRunAtRef.current = ra; }
				return s;
			} )
			.catch( ( e ) => { if ( mountedRef.current ) { setError( e.message || String( e ) ); } } );
	}, [] );

	useEffect( () => { refresh().finally( () => { if ( mountedRef.current ) { setLoading( false ); } } ); }, [ refresh ] );

	// Re-read the shared audit result when the user returns to this tab/window: the audit may have
	// completed on the Site Audit tab, so the Dashboard card must not keep showing stale "— / 100".
	useEffect( () => {
		const onFocus = () => { if ( typeof document === 'undefined' || ! document.hidden ) { refresh(); } };
		window.addEventListener( 'focus', onFocus );
		if ( typeof document !== 'undefined' ) { document.addEventListener( 'visibilitychange', onFocus ); }
		return () => {
			window.removeEventListener( 'focus', onFocus );
			if ( typeof document !== 'undefined' ) { document.removeEventListener( 'visibilitychange', onFocus ); }
		};
	}, [ refresh ] );

	const audit         = summary?.audit || null;
	const checks        = useMemo( () => Array.isArray( audit?.checks ) ? audit.checks : [], [ audit ] );
	const score         = typeof audit?.score === 'number' ? audit.score : null;
	const previousScore = typeof audit?.previous_score === 'number' ? audit.previous_score : null;
	const scanInfo      = useMemo( () => ( {
		...( summary?.scan_info || {} ),
		run_at:        audit?.run_at,
		last_run_type: audit?.run_type,
	} ), [ summary?.scan_info, audit ] );
	const moduleStatuses = summary?.module_statuses || {};

	const counts = useMemo( () => {
		let critical = 0, warnings = 0, passed = 0;
		for ( const c of checks ) {
			if ( c.status === 'critical' )                                   critical++;
			else if ( c.status === 'warning' || c.status === 'suggestion' ) warnings++;
			else                                                             passed++;
		}
		return { critical, warnings, passed };
	}, [ checks ] );

	const isFreshInstall = ! checks.length && ! running;

	const triggerRunChecks = useCallback( () => {
		const baseline = lastRunAtRef.current;
		setRunning( true );
		setError( null );

		const stopPoll = () => { if ( pollRef.current ) { clearTimeout( pollRef.current ); pollRef.current = null; } };

		// Safety net for the slow-run / cross-tab case: poll the SHARED summary endpoint until a
		// newer audit result appears (run_at advances), then adopt it and stop the spinner. Bounded
		// (~80s) so it can never poll forever. This is what makes the score auto-update even when the
		// run finishes after the user switched to the Site Audit tab, instead of orphaning "— / 100".
		let polls = 0;
		const tick = () => {
			if ( ! mountedRef.current || ++polls > 40 ) {
				stopPoll();
				if ( mountedRef.current ) { setRunning( false ); }
				return;
			}
			getSeoDashboardSummary()
				.then( ( s ) => {
					if ( ! mountedRef.current ) { return; }
					const ra = s?.audit?.run_at;
					if ( typeof ra === 'number' && ra > baseline ) {
						setSummary( s );
						lastRunAtRef.current = ra;
						setRunning( false );
						stopPoll();
					} else {
						pollRef.current = setTimeout( tick, 2000 );
					}
				} )
				.catch( () => { if ( mountedRef.current ) { pollRef.current = setTimeout( tick, 2000 ); } } );
		};

		runSeoAudit()
			.then( () => refresh() )
			.then( () => { if ( mountedRef.current && lastRunAtRef.current > baseline ) { setRunning( false ); stopPoll(); } } )
			.catch( ( e ) => { if ( mountedRef.current ) { setError( e.message || String( e ) ); setRunning( false ); } stopPoll(); } );

		stopPoll();
		pollRef.current = setTimeout( tick, 2000 );
	}, [ refresh ] );

	const handleFix = useCallback( ( check ) => {
		if ( check.fix_available && check.fix_issue_id ) {
			setFixingId( check.fix_issue_id );
			fixSeoAuditIssue( check.fix_issue_id )
				.then( ( data ) => {
					if ( data?.redirect && typeof window !== 'undefined' ) { window.location.href = data.redirect; return; }
					if ( data?.spa_hash && typeof window !== 'undefined' ) {
						const sh = data.spa_hash;
						window.location.hash = sh.startsWith( '#' ) ? sh : `#${ sh }`;
					}
					return refresh();
				} )
				.catch( ( e ) => setError( e.message || String( e ) ) )
				.finally( () => setFixingId( '' ) );
			return;
		}
		openCheckSettings( check );
	}, [ refresh ] );

	const handleSeeAll = useCallback( () => {
		goToSiteAudit();
	}, [] );

	if ( loading ) {
		return (
			<div className="nxp-section-cover nxp-w-full nxp-flex-center" style={{ padding: '48px 0' }}>
				<Spinner size="lg" />
			</div>
		);
	}

	return (
		<div className="nxp-w-full nxp-u-stack nxp-gap-20">
			<PageHeader
				title={ __( 'Dashboard', 'nexter-extension' ) }
				subtitle={
					isFreshInstall
						? __( 'Welcome! Run your first audit to get started.', 'nexter-extension' )
						: __( 'Your SEO overview — score, issues, and module status at a glance.', 'nexter-extension' )
				}
				actions={
					<Container align="center" gap="sm">
						{ ! isFreshInstall && (
							<Tooltip content={ __( 'Set up automatic audit scheduling', 'nexter-extension' ) } position="bottom">
								<Button variant="secondary" onClick={ () => setScheduleOpen( true ) }>
									<span className="nxp-inline-flex nxp-items-center nxp-gap-8">
										<ScheduleIcon />
										{ __( 'Schedule', 'nexter-extension' ) }
									</span>
								</Button>
							</Tooltip>
						) }
						<Button variant="primary" loading={ running } onClick={ triggerRunChecks }>
							{ running
								? __( 'Checking...', 'nexter-extension' )
								: ( isFreshInstall ? __( 'Run First Audit →', 'nexter-extension' ) : __( 'Run Audit', 'nexter-extension' ) ) }
						</Button>
					</Container>
				}
			/>

			{ error && (
				<div className="nxp-mb-20">
					<Alert variant="error">{ error }</Alert>
				</div>
			) }

			<Container direction="column" gap="xl">
				{ isFreshInstall ? (
					<>
					<div className="nxp-section-cover">
						<EmptyState
							icon={
								<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--nxp-brand)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
									<circle cx="11" cy="11" r="7" />
									<line x1="21" y1="21" x2="16.65" y2="16.65" />
								</svg>
							}
							title={ sprintf( /* translators: %s: product name, e.g. Nexter SEO */ __( 'Welcome to %s', 'nexter-extension' ), NXT_SEO_BRAND ) }
							description={ __( 'Run your first site audit to see your SEO score and get personalized recommendations.', 'nexter-extension' ) }
							action={
								<Container direction="column" align="center" gap="sm">
									<Button variant="primary" loading={ running } onClick={ triggerRunChecks }>
										{ __( 'Run First Audit →', 'nexter-extension' ) }
									</Button>
									<Typography variant="muted">
										{ __( 'Takes ~10 seconds · Checks 15 SEO signals', 'nexter-extension' ) }
									</Typography>
								</Container>
							}
						/>
						</div>
						<DashboardModules isFreshInstall statuses={ moduleStatuses } />
					</>
				) : (
					<>
						<ScoreHero
							score={ score }
							previousScore={ previousScore }
							counts={ counts }
							scanInfo={ scanInfo }
						/>
						<TopFixes
							checks={ checks }
							fixingId={ fixingId }
							onFix={ handleFix }
							onSeeAll={ handleSeeAll }
						/>
						<DashboardModules isFreshInstall={ false } statuses={ moduleStatuses } />
					</>
				) }
			</Container>

			<ScheduleModal
				open={ scheduleOpen }
				initial={ scanInfo?.schedule }
				nextRunAt={ scanInfo?.next_run_at }
				onClose={ () => setScheduleOpen( false ) }
				onSaved={ () => refresh() }
			/>
		</div>
	);
}
