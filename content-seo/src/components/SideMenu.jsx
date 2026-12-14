import React from 'react';
import { __ } from '../utils/i18n';

const ON_PAGE_GROUPS = [
	{
		id: 'meta-template',
		label: __( 'Meta Template', 'nexter-extension' ),
		items: [ { id: 'meta-template', label: __( 'Meta Template', 'nexter-extension' ), tabId: 'general' } ],
	},
	{
		id: 'social',
		label: __( 'Social', 'nexter-extension' ),
		items: [
			{ id: 'social-default-image', label: __( 'Default Social Image', 'nexter-extension' ), tabId: 'social' },
			{ id: 'social-facebook', label: __( 'Facebook', 'nexter-extension' ), tabId: 'social' },
			{ id: 'social-x', label: __( 'X', 'nexter-extension' ), tabId: 'social' },
			{ id: 'social-other', label: __( 'Other Accounts', 'nexter-extension' ), tabId: 'social' },
		],
	},
	{
		id: 'schema',
		label: __( 'Schema', 'nexter-extension' ),
		items: [ { id: 'schema', label: __( 'Schema', 'nexter-extension' ), tabId: 'schema' } ],
	},
	{
		id: 'home-page',
		label: __( 'Home Page', 'nexter-extension' ),
		items: [
			{ id: 'home-general', label: __( 'Setting', 'nexter-extension' ), tabId: 'homepage' },
			{ id: 'home-social', label: __( 'Social', 'nexter-extension' ), tabId: 'homepage' },
		],
	},
	{
		id: 'archive-pages',
		label: __( 'Archive Pages', 'nexter-extension' ),
		items: [
			{ id: 'archives-main', label: __( 'Archive Pages', 'nexter-extension' ), tabId: 'archives' },
		],
	},
	{
		id: 'image-seo',
		label: __( 'Image SEO', 'nexter-extension' ),
		items: [ { id: 'image-seo', label: __( 'Image SEO', 'nexter-extension' ), tabId: 'image-seo' } ],
	},
];

const TECHNICAL_GROUPS = [
	{
		id: 'sitemaps',
		label: __( 'Sitemaps', 'nexter-extension' ),
		items: [ { id: 'sitemaps', label: __( 'Sitemaps', 'nexter-extension' ), tabId: 'sitemaps' } ],
	},
	{
		id: 'robots-instructions',
		icon: 'robot',
		label: __( 'Robots Instructions', 'nexter-extension' ),
		items: [
			{ id: 'robots-noindex', label: __( 'No Index', 'nexter-extension' ), tabId: 'robots' },
			{ id: 'robots-nofollow', label: __( 'No Follow', 'nexter-extension' ), tabId: 'robots' },
			{ id: 'robots-noarchive', label: __( 'No Archive', 'nexter-extension' ), tabId: 'robots' },
		],
	},
	{
		id: 'robots-txt-editor',
		label: __( 'Robots.txt Editor', 'nexter-extension' ),
		items: [
			{ id: 'robots-txt-main', label: __( 'Robots.txt Editor', 'nexter-extension' ), tabId: 'robots-txt' },
		],
	},
	{
		id: 'instant-indexing',
		icon: 'check',
		label: __( 'Instant Indexing', 'nexter-extension' ),
		items: [
			{ id: 'instant-indexing-settings', label: __( 'Settings', 'nexter-extension' ), tabId: 'instant-indexing' },
			{ id: 'instant-indexing-logs', label: __( 'Logs', 'nexter-extension' ), tabId: 'instant-indexing' },
		],
	},
	{
		id: 'llms',
		icon: 'text',
		label: __( 'LLMs.txt', 'nexter-extension' ),
		items: [ { id: 'llms', label: __( 'LLMs.txt', 'nexter-extension' ), tabId: 'llms' } ],
	},
	{
		id: 'site-verification',
		label: __( 'Site Verification', 'nexter-extension' ),
		items: [
			{ id: 'site-verification-main', label: __( 'Search engine verification', 'nexter-extension' ), tabId: 'validation' },
		],
	},
	{
		id: 'advanced',
		label: __( 'Advanced', 'nexter-extension' ),
		items: [ { id: 'advanced-main', label: __( 'Advanced SEO', 'nexter-extension' ), tabId: 'advanced' } ],
	},
];

const REDIRECTS_GROUPS = [
	{
		id: 'redirection-manager',
		label: __( 'Redirection Manager', 'nexter-extension' ),
		items: [
			{ id: 'redirection-manager-main', label: __( 'Redirection Manager', 'nexter-extension' ), tabId: 'link-redirects' },
		],
	},
	{
		id: '404-monitor',
		label: __( '404 Monitor', 'nexter-extension' ),
		items: [
			{ id: '404-monitor-main', label: __( '404 Monitor', 'nexter-extension' ), tabId: '404-monitor' },
		],
	},
];

const TOOLS_GROUPS = [
	{
		id: 'seo-import',
		label: __( 'Migrate From Other SEO Plugins', 'nexter-extension' ),
		items: [
			{ id: 'seo-import', label: __( 'Migrate From Other SEO Plugins', 'nexter-extension' ), tabId: 'seo-import' },
		],
	},
	{
		id: 'import-export',
		label: __( 'Import / Export', 'nexter-extension' ),
		items: [
			{ id: 'import-export', label: __( 'Import / Export', 'nexter-extension' ), tabId: 'import-export' },
		],
	},
];

export function getGroupsForSection( activeSection ) {
	switch ( activeSection ) {
		case 'on-page':
			return ON_PAGE_GROUPS;
		case 'technical':
			return TECHNICAL_GROUPS;
		case 'redirects':
			return REDIRECTS_GROUPS;
		case 'tools':
			return TOOLS_GROUPS;
		default:
			return ON_PAGE_GROUPS;
	}
}
