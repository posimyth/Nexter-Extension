/**
 * Content SEO – tab routes for standalone settings page.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { __ } from './utils/i18n';

export const SEO_TABS = [
	{ id: 'general', label: __( 'Meta Template', 'nexter-extension' ), component: 'General' },
	{ id: 'social', label: __( 'Social', 'nexter-extension' ), component: 'Social' },
	{ id: 'homepage', label: __( 'Home Page', 'nexter-extension' ), component: 'Homepage' },
	{ id: 'archives', label: __( 'Archives', 'nexter-extension' ), component: 'Archives' },
	{ id: 'sitemaps', label: __( 'Sitemaps', 'nexter-extension' ), component: 'Sitemaps' },
	{ id: 'robots', label: __( 'Robots Instructions', 'nexter-extension' ), component: 'Robots' },
	{ id: 'robots-txt', label: __( 'Robots.txt Editor', 'nexter-extension' ), component: 'RobotsTxt' },
	{ id: 'image-seo', label: __( 'Image SEO', 'nexter-extension' ), component: 'ImageSEO' },
	{ id: 'instant-indexing', label: __( 'Instant Indexing', 'nexter-extension' ), component: 'InstantIndexing' },
	{ id: 'analytics', label: __( 'Analytics', 'nexter-extension' ), component: 'Analytics' },
	{ id: 'crawling', label: __( 'Crawling', 'nexter-extension' ), component: 'Crawling' },
	{ id: 'validation', label: __( 'Site Verification', 'nexter-extension' ), component: 'Validation' },
	{ id: 'schema', label: __( 'Schema', 'nexter-extension' ), component: 'Schema' },
	{ id: 'llms', label: __( 'LLMs.txt', 'nexter-extension' ), component: 'LLMs' },
	{ id: 'link-redirects', label: __( 'Redirection Manager', 'nexter-extension' ), component: 'LinkRedirects' },
	{ id: '404-monitor', label: __( '404 Monitor', 'nexter-extension' ), component: 'FourOhFourMonitor' },
	{ id: 'advanced', label: __( 'Advanced', 'nexter-extension' ), component: 'Advanced' },
	{ id: 'seo-import', label: __( 'Migrate From Other SEO Plugins', 'nexter-extension' ), component: 'SeoImport' },
	{ id: 'import-export', label: __( 'Import / Export', 'nexter-extension' ), component: 'ImportExport' },
];

export function getTabById( id ) {
	return SEO_TABS.find( ( t ) => t.id === id ) || SEO_TABS[ 0 ];
}
