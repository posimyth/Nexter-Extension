/**
 * Where every SEO screen lives, in one place.
 *
 * The SEO settings used to be a separate admin page with its own sidebar and
 * its own hash routes (#/on-page/social). They now sit inside the Nexter
 * dashboard under /seo, and while someone is in there the dashboard's sidebar
 * is replaced by this menu. The menu, the router and the old-link translation
 * all read SEO_SECTIONS, so a screen added here appears in all three.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxIcon } from '../../components/nx-ui-icons';

export const SEO_BASE = '/seo';

const k = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const glyph = ( children ) => (
	<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ children }</svg>
);

export const SEO_ICONS = {
	dashboard: glyph( <><rect x="3" y="3" width="7.5" height="7.5" rx="1.5" { ...k } /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" { ...k } /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" { ...k } /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" { ...k } /></> ),
	audit: glyph( <><circle cx="11" cy="11" r="7" { ...k } /><path d="m20 20-4-4" { ...k } /><path d="m8 11 2 2 4-4" { ...k } /></> ),
	onPage: glyph( <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" { ...k } /><path d="M14 2v6h6" { ...k } /><path d="M8 13h8M8 17h5" { ...k } /></> ),
	technical: glyph( <><path d="m8 7-5 5 5 5M16 7l5 5-5 5" { ...k } /><path d="m13.5 4-3 16" { ...k } /></> ),
	redirects: glyph( <><path d="M4 7h11a4 4 0 0 1 0 8H9" { ...k } /><path d="m7 4-3 3 3 3" { ...k } /><path d="m12 12-3 3 3 3" { ...k } /></> ),
	tools: glyph( <><path d="M13.5 14.5 7.3 20.7a2.8 2.8 0 0 1-4-4L9.5 10.5" { ...k } /><path d="M9.5 11.5v-6a3 3 0 0 1 3-3H19l-3.8 3.8a1.8 1.8 0 0 0 2.5 2.5L21.5 5v6.5a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z" { ...k } /></> ),
};

/**
 * Sections and their screens. `id` is the URL segment; `legacy` lists ids the
 * old SEO app used for the same screen, so bookmarks keep working.
 */
export const SEO_SECTIONS = [
	{ id: 'dashboard', label: __( 'Dashboard', 'nexter-extension' ), icon: SEO_ICONS.dashboard },
	{ id: 'site-audit', label: __( 'Site Audit', 'nexter-extension' ), icon: SEO_ICONS.audit },
	{
		id: 'on-page',
		label: __( 'On-Page', 'nexter-extension' ),
		icon: SEO_ICONS.onPage,
		pages: [
			{ id: 'meta-template', label: __( 'Meta Template', 'nexter-extension' ) },
			{ id: 'social', label: __( 'Social', 'nexter-extension' ) },
			{ id: 'schema', label: __( 'Schema', 'nexter-extension' ) },
			{ id: 'home-page', label: __( 'Home Page', 'nexter-extension' ) },
			{ id: 'archive-pages', label: __( 'Archive Pages', 'nexter-extension' ) },
			{ id: 'image-seo', label: __( 'Image SEO', 'nexter-extension' ) },
		],
	},
	{
		id: 'technical',
		label: __( 'Technical', 'nexter-extension' ),
		icon: SEO_ICONS.technical,
		pages: [
			{ id: 'sitemaps', label: __( 'Sitemaps', 'nexter-extension' ) },
			{ id: 'robots-instructions', label: __( 'Robots Instructions', 'nexter-extension' ) },
			{ id: 'robots-txt-editor', label: __( 'Robots.txt Editor', 'nexter-extension' ) },
			{ id: 'instant-indexing', label: __( 'Instant Indexing', 'nexter-extension' ) },
			{ id: 'llms', label: __( 'LLMs.txt', 'nexter-extension' ) },
			{ id: 'site-verification', label: __( 'Site Verification', 'nexter-extension' ), legacy: [ 'validation' ] },
			{ id: 'advanced', label: __( 'Advanced', 'nexter-extension' ) },
		],
	},
	{
		id: 'redirects',
		label: __( 'Redirects', 'nexter-extension' ),
		icon: SEO_ICONS.redirects,
		pages: [
			{ id: 'redirection-manager', label: __( 'Redirection Manager', 'nexter-extension' ) },
			{ id: '404-monitor', label: __( '404 Monitor', 'nexter-extension' ) },
		],
	},
	{
		id: 'tools',
		label: __( 'Tools', 'nexter-extension' ),
		icon: SEO_ICONS.tools,
		pages: [
			{ id: 'seo-import', label: __( 'Migrate From Plugins', 'nexter-extension' ) },
			{ id: 'import-export', label: __( 'Import / Export', 'nexter-extension' ) },
		],
	},
];

/** Router path for a screen: seoPath( 'technical', 'sitemaps' ) → /seo/technical/sitemaps */
export const seoPath = ( section, page, item ) => {
	if ( ! section || 'dashboard' === section ) return SEO_BASE;
	return [ SEO_BASE, section, page, item ].filter( Boolean ).join( '/' );
};

/** The same, as a hash a plain <a href> or window.location can use. */
export const seoHref = ( section, page, item ) => `#${ seoPath( section, page, item ) }`;

/**
 * Resolve a router pathname to { section, page, item } with defaults filled
 * in - /seo/technical lands on its first screen, an unknown page on the
 * section's first, an unknown section on the dashboard.
 */
export const resolveSeoPath = ( pathname = '' ) => {
	const parts = pathname.replace( /^\/+/, '' ).split( '/' ).filter( Boolean );
	if ( 'seo' !== parts[ 0 ] ) return { section: 'dashboard', page: null, item: null };

	const sectionId = parts[ 1 ] || 'dashboard';
	const section = SEO_SECTIONS.find( ( s ) => s.id === sectionId );
	if ( ! section ) return { section: 'dashboard', page: null, item: null };
	if ( ! section.pages ) return { section: section.id, page: null, item: parts[ 2 ] || null };

	const pageId = parts[ 2 ];
	const page = section.pages.find( ( p ) => p.id === pageId || ( p.legacy || [] ).includes( pageId ) ) || section.pages[ 0 ];
	return { section: section.id, page: page.id, item: parts[ 3 ] || null };
};

/** Label of the current screen, for the title bar. */
export const seoTitle = ( { section, page } ) => {
	const s = SEO_SECTIONS.find( ( x ) => x.id === section );
	if ( ! s ) return __( 'SEO', 'nexter-extension' );
	if ( ! page || ! s.pages ) return s.label;
	const p = s.pages.find( ( x ) => x.id === page );
	return p ? p.label : s.label;
};

/**
 * Translate a hash the old SEO app produced (#/on-page/social, #site-audit,
 * #dashboard) into a dashboard path. Anything already under /seo passes through.
 */
export const legacySeoHashToPath = ( hash = '' ) => {
	const raw = String( hash ).replace( /^#/, '' ).replace( /^\/+/, '' );
	if ( ! raw ) return SEO_BASE;
	if ( raw.startsWith( 'seo' ) ) return `/${ raw }`;
	if ( 'dashboard' === raw ) return SEO_BASE;
	return `${ SEO_BASE }/${ raw }`;
};

/** Navigate to an SEO screen from anywhere, including from an old-style hash. */
export const goSeo = ( hashOrPath ) => {
	if ( typeof window === 'undefined' ) return;
	const path = String( hashOrPath ).startsWith( '/seo' ) ? String( hashOrPath ) : legacySeoHashToPath( hashOrPath );
	window.location.hash = `#${ path }`;
};

/**
 * The sidebar menu shown while inside /seo, in the shape the package's
 * VerticalNavigationMenu takes. The first row leads back out to the main
 * dashboard menu.
 */
export const buildSeoMenu = () => {
	const items = [
		{ key: 'seo-back', label: __( 'Main menu', 'nexter-extension' ), to: '/', icon: <NxIcon.arrowLeft size={ 18 } /> },
		{ key: 'seo-div-0', type: 'divider' },
		{ key: 'seo-sec', type: 'section', label: <span className="nxt-nav__section-title">{ __( 'SEO', 'nexter-extension' ) }</span> },
	];

	SEO_SECTIONS.forEach( ( s ) => {
		if ( ! s.pages ) {
			items.push( { key: `seo:${ s.id }`, label: s.label, to: seoPath( s.id ), icon: s.icon } );
			return;
		}
		items.push( {
			key: `seo:${ s.id }`,
			label: s.label,
			icon: s.icon,
			children: s.pages.map( ( p ) => ( {
				key: `seo:${ s.id }/${ p.id }`,
				label: p.label,
				to: seoPath( s.id, p.id ),
			} ) ),
		} );
	} );

	return items;
};

/** Active test for the SEO menu: exact screens, with /seo matching only the dashboard. */
export const createSeoIsActive = ( pathname ) => {
	const cur = resolveSeoPath( pathname );
	return ( item ) => {
		if ( ! item.to || '/' === item.to ) return false;
		const target = resolveSeoPath( item.to );
		return target.section === cur.section && ( ! target.page || target.page === cur.page );
	};
};
