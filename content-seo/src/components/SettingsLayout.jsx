/**
 * Content SEO – standalone settings page: tabs + active section.
 *
 * Sections are loaded with React.lazy() so only the active section's chunk
 * is fetched, cutting initial JS from ~491 KB to ~120 KB.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { SEO_TABS, getTabById } from '../routes';
import { getGroupsForSection } from './SideMenu';
import { Spinner, Container } from 'nexter-ui-component';
const LoadingFallback = () => (
	<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
		<Spinner size="lg" />
	</Container>
);

const SECTION_MAP = {
	General:          lazy( () => import( '../sections/General' ) ),
	Social:           lazy( () => import( '../sections/Social' ) ),
	Homepage:         lazy( () => import( '../sections/Homepage' ) ),
	Archives:         lazy( () => import( '../sections/Archives' ) ),
	Sitemaps:         lazy( () => import( '../sections/Sitemaps' ) ),
	Robots:           lazy( () => import( '../sections/Robots' ) ),
	RobotsTxt:        lazy( () => import( '../sections/RobotsTxt' ) ),
	ImageSEO:         lazy( () => import( '../sections/ImageSEO' ) ),
	InstantIndexing:  lazy( () => import( '../sections/InstantIndexing' ) ),
	Analytics:        lazy( () => import( '../sections/Analytics' ) ),
	Crawling:         lazy( () => import( '../sections/Crawling' ) ),
	Validation:       lazy( () => import( '../sections/Validation' ) ),
	Schema:           lazy( () => import( '../sections/Schema' ) ),
	LLMs:             lazy( () => import( '../sections/LLMs' ) ),
	LinkRedirects:    lazy( () => import( '../sections/LinkRedirects' ) ),
	FourOhFourMonitor:lazy( () => import( '../sections/FourOhFourMonitor' ) ),
	Advanced:         lazy( () => import( '../sections/Advanced' ) ),
	SeoImport:        lazy( () => import( '../sections/SeoImport' ) ),
	ImportExport:     lazy( () => import( '../sections/ImportExport' ) ),
};

const FallbackGeneral = SECTION_MAP.General;

function getActiveFromHashPath( activeSection, hash ) {
	if ( ! hash || typeof window === 'undefined' ) return null;
	const raw = hash.replace( /^#/, '' ).trim();
	const path = raw.startsWith( '/' ) ? raw.slice( 1 ) : raw;
	const segments = path.split( '/' ).filter( Boolean );
	if ( segments[ 0 ] !== activeSection || segments.length < 2 ) return null;
	// Map renamed slugs so old bookmarks keep working (e.g. the former #/technical/validation).
	const LEGACY_GROUP_SLUGS = { validation: 'site-verification' };
	const groupId = LEGACY_GROUP_SLUGS[ segments[ 1 ] ] || segments[ 1 ];
	const groups = getGroupsForSection( activeSection );
	const group = groups.find( ( g ) => g.id === groupId && g.items && g.items.length > 0 );
	if ( ! group ) return null;
	const item = segments[ 2 ] ? group.items.find( ( i ) => i.id === segments[ 2 ] ) : group.items[ 0 ];
	return item ? { tabId: item.tabId, itemId: item.id } : null;
}

const SECTION_FALLBACK = {
	'on-page':   { tabId: 'general',           itemId: 'meta-template' },
	'technical': { tabId: 'sitemaps',          itemId: 'sitemaps' },
	'redirects': { tabId: 'link-redirects',    itemId: 'redirection-manager-main' },
	'tools':     { tabId: 'import-export',     itemId: 'import-export' },
};

function getDefaultActive( activeSection = 'on-page' ) {
	const fallback = SECTION_FALLBACK[ activeSection ] || SECTION_FALLBACK[ 'on-page' ];
	if ( typeof window === 'undefined' ) {
		return fallback;
	}
	const raw = ( window.location.hash || '' ).replace( /^#/, '' ).trim();
	const path = raw.startsWith( '/' ) ? raw.slice( 1 ) : raw;
	const section = path.split( '/' ).filter( Boolean )[ 0 ] || '';
	if ( section ) {
		const fromHash = getActiveFromHashPath( section, window.location.hash );
		if ( fromHash ) return fromHash;
	}
	return fallback;
}

export default function SettingsLayout( { activeSection = 'on-page' } ) {
	const [ active, setActive ] = useState( () => getDefaultActive( activeSection ) );
	const activeTab = useMemo( () => getTabById( active.tabId ), [ active.tabId ] );
	const SectionComponent = ( activeTab && SECTION_MAP[ activeTab.component ] )
		? SECTION_MAP[ activeTab.component ]
		: FallbackGeneral;

	useEffect( () => {
		const syncFromHash = () => {
			const fromHash = getActiveFromHashPath( activeSection, window.location.hash );
			if ( fromHash ) {
				setActive( fromHash );
			}
		};
		syncFromHash();
		window.addEventListener( 'hashchange', syncFromHash );
		return () => window.removeEventListener( 'hashchange', syncFromHash );
	}, [ activeSection ] );

	const groups = useMemo( () => getGroupsForSection( activeSection ), [ activeSection ] );
	const currentGroup = useMemo(
		() => groups.find( ( g ) => g.items && g.items.some( ( it ) => it.tabId === active.tabId ) ),
		[ groups, active.tabId ]
	);
	const subTabItems = currentGroup?.items?.length > 1 ? currentGroup.items : null;
	const headingLabel = useMemo( () => {
		return activeTab?.label ?? '';
	}, [ subTabItems, active.itemId, activeTab?.label ] );

	const handleSubTabClick = ( item ) => {
		setActive( { tabId: item.tabId, itemId: item.id } );
		if ( typeof window !== 'undefined' && currentGroup ) {
			window.location.hash = `#/${ activeSection }/${ currentGroup.id }/${ item.id }`;
		}
	};

	return (
		<div className="nexter-seo-wrapper">
			<Suspense fallback={ <LoadingFallback /> }>
				{ SectionComponent && (
					<SectionComponent
						activeItemId={ active.itemId }
						subTabItems={ subTabItems }
						headingLabel={ headingLabel }
						onSubTabClick={ handleSubTabClick }
					/>
				) }
			</Suspense>
		</div>
	);
}
