/**
 * The SEO product inside the dashboard: picks the screen for the current
 * /seo path and owns what every SEO screen shares.
 *
 * Each screen draws its own NxPage, because each has different actions in its
 * title bar; SeoPage below fills in the title from the route so they cannot
 * disagree with the sidebar.
 */
import React, { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { NxToasts, useNxToasts } from '../../components/nx-toast';
import { resolveSeoPath } from './seo-routes';
import { SeoContext } from './seo-context';
import { SAVE_TOAST_EVENT } from './seo-api';
import SeoHome from './pages/home';
import SiteAudit from './pages/site-audit';
import MetaTemplate from './pages/meta-template';
import Social from './pages/social';
import HomePage from './pages/home-page';
import ArchivePages from './pages/archive-pages';
import ImageSeo from './pages/image-seo';
import Schema from './pages/schema';
import Sitemaps from './pages/sitemaps';
import Robots from './pages/robots';
import RobotsTxt from './pages/robots-txt';
import InstantIndexing from './pages/instant-indexing';
import Llms from './pages/llms';
import SiteVerification from './pages/site-verification';
import Advanced from './pages/advanced';
import Redirects from './pages/redirects';
import Monitor404 from './pages/monitor-404';
import ImportExport from './pages/import-export';
import SeoImport from './pages/seo-import';
import './seo.scss';

const PAGES = {
	dashboard: SeoHome,
	'site-audit': SiteAudit,
	'meta-template': MetaTemplate,
	social: Social,
	'home-page': HomePage,
	'archive-pages': ArchivePages,
	'image-seo': ImageSeo,
	schema: Schema,
	sitemaps: Sitemaps,
	'robots-instructions': Robots,
	'robots-txt-editor': RobotsTxt,
	'instant-indexing': InstantIndexing,
	llms: Llms,
	'site-verification': SiteVerification,
	'redirection-manager': Redirects,
	'404-monitor': Monitor404,
	'seo-import': SeoImport,
	'import-export': ImportExport,
	advanced: Advanced,
};

const SeoApp = () => {
	const location = useLocation();
	const route = useMemo( () => resolveSeoPath( location.pathname ), [ location.pathname ] );
	const toasts = useNxToasts();

	/* The SEO REST client announces every settings save on the window; turn
	   those into the design system's notifications. */
	useEffect( () => {
		const onToast = ( e ) => {
			const { type, title, description } = e.detail || {};
			toasts.push( { tone: 'error' === type ? 'error' : 'success', title, body: description } );
		};
		window.addEventListener( SAVE_TOAST_EVENT, onToast );
		return () => window.removeEventListener( SAVE_TOAST_EVENT, onToast );
	}, [ toasts.push ] ); // eslint-disable-line react-hooks/exhaustive-deps

	const ctx = useMemo( () => ( { route, toast: toasts.push } ), [ route, toasts.push ] );
	const Screen = PAGES[ route.page || route.section ] || SeoHome;

	return (
		<SeoContext.Provider value={ ctx }>
			<Screen key={ `${ route.section }/${ route.page || '' }` } route={ route } />
			<NxToasts items={ toasts.items } dismiss={ toasts.dismiss } />
		</SeoContext.Provider>
	);
};

export default SeoApp;
