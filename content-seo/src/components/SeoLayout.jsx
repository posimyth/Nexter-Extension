import React, { useEffect, useState } from 'react';
import { __ } from '../utils/i18n';
import ContentSeoDashboardHeader from './ContentSeoDashboardHeader';
import GlobalSaveToast from './GlobalSaveToast';
import SettingsLayout from './SettingsLayout';
import { getSettings } from '../api/settingsApi';
import Dashboard, { SiteAuditPage } from './top/Dashboard';
import OnPageTopSection from './top/General';
import TechnicalTopSection from './top/Advanced';
import RedirectsTopSection from './top/Redirects';
import ToolsTopSection from './top/ImportExport';

const DEFAULT_SECTION = 'dashboard';

// Visually-hidden style for the page <h1> — semantically present for screen readers / heading
// hierarchy (WCAG 1.3.1 / 2.4.6) without changing the visible design.
const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

// Screen-reader page title per top-level section, so every screen has a single <h1>.
const SECTION_H1 = {
	'dashboard':  __( 'Nexter SEO — Dashboard', 'nexter-extension' ),
	'site-audit': __( 'Nexter SEO — Site Audit', 'nexter-extension' ),
	'on-page':    __( 'Nexter SEO — On-Page', 'nexter-extension' ),
	'technical':  __( 'Nexter SEO — Technical', 'nexter-extension' ),
	'redirects':  __( 'Nexter SEO — Redirects', 'nexter-extension' ),
	'tools':      __( 'Nexter SEO — Tools', 'nexter-extension' ),
};

function getSectionFromHash() {
	if ( typeof window === 'undefined' ) {
		return DEFAULT_SECTION;
	}
	const raw = ( window.location.hash || '' ).replace( /^#/, '' ).trim();
	const path = raw.startsWith( '/' ) ? raw.slice( 1 ) : raw;
	const segment = path.split( '/' )[ 0 ];
	return segment || raw || DEFAULT_SECTION;
}

export default function SeoLayout() {
	const [ section, setSection ] = useState( () => getSectionFromHash() );

	useEffect( () => {
		const handleHashChange = () => {
			setSection( getSectionFromHash() );
		};
		window.addEventListener( 'hashchange', handleHashChange );
		return () => window.removeEventListener( 'hashchange', handleHashChange );
	}, [] );

	// Warm the shared settings cache in the background on mount, so the first sub-tab click renders
	// instantly instead of waiting on a 2–3s fetch. All settings sub-tabs read this one option.
	useEffect( () => {
		getSettings().catch( () => {} );
	}, [] );

	const handleChangeSection = ( next ) => {
		setSection( next );
		if ( typeof window !== 'undefined' ) {
			const hash = window.location.hash || '';
			const isSubmenuRoute = hash.startsWith( `#/${ next }/` );
			if ( ! isSubmenuRoute && hash !== `#${ next }` ) {
				window.location.hash = `#${ next }`;
			}
		}
	};

	let SectionComponent = SettingsLayout;
	switch ( section ) {
		case 'dashboard':
			SectionComponent = Dashboard;
			break;
		case 'site-audit':
			SectionComponent = SiteAuditPage;
			break;
		case 'on-page':
			SectionComponent = OnPageTopSection;
			break;
		case 'technical':
			SectionComponent = TechnicalTopSection;
			break;
		case 'redirects':
			SectionComponent = RedirectsTopSection;
			break;
		case 'tools':
			SectionComponent = ToolsTopSection;
			break;
		default:
			SectionComponent = OnPageTopSection;
	}

	return (
		<div className="nxt-seo-app">
			<div className="nxtext_seo_navigation_cover">
				<ContentSeoDashboardHeader activeSection={ section } onChangeSection={ handleChangeSection } />
			</div>
			{/*<h1 style={ SR_ONLY }>{ SECTION_H1[ section ] || SECTION_H1.dashboard }</h1>*/}
			<SectionComponent />
			<GlobalSaveToast />
		</div>
	);
}

