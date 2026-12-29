/**
 * The template types the Theme Builder makes, in sidebar order: what they
 * are called, what the add button says, the starter illustration, the
 * WDesignKit category, and an icon drawn in currentColor so it follows the
 * sidebar's own states.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';

const p = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 1.5 };

const ICONS = {
	all: <><path { ...p } d="M15.082 15.082c-1.044 1.043-2.723 1.043-6.082 1.043s-5.038 0-6.082-1.043C1.875 14.038 1.875 12.359 1.875 9s0-5.038 1.043-6.082C3.962 1.875 5.641 1.875 9 1.875s5.038 0 6.082 1.043C16.125 3.962 16.125 5.641 16.125 9s0 5.038-1.043 6.082" /><path { ...p } d="M6.75 16.125V1.875M16.125 9H6.75" /></>,
	header: <><path { ...p } d="M2.918 15.082C1.875 14.038 1.875 12.359 1.875 9s0-5.038 1.043-6.082C3.962 1.875 5.641 1.875 9 1.875s5.038 0 6.082 1.043C16.125 3.962 16.125 5.641 16.125 9s0 5.038-1.043 6.082c-1.044 1.043-2.723 1.043-6.082 1.043s-5.038 0-6.082-1.043" /><path { ...p } d="M1.875 6.75h14.25" /></>,
	footer: <><path { ...p } d="M2.918 2.918C1.875 3.962 1.875 5.641 1.875 9s0 5.038 1.043 6.082C3.962 16.125 5.641 16.125 9 16.125s5.038 0 6.082-1.043c1.043-1.044 1.043-2.723 1.043-6.082s0-5.038-1.043-6.082C14.038 1.875 12.359 1.875 9 1.875s-5.038 0-6.082 1.043" /><path { ...p } d="M1.875 11.25h14.25" /></>,
	breadcrumb: <path { ...p } d="M9.375 13.5s4.5-3.314 4.5-4.5-4.5-4.5-4.5-4.5M4.125 13.5s4.5-3.314 4.5-4.5-4.5-4.5-4.5-4.5" />,
	section: <path { ...p } d="M1.5 4.875c0-1.053 0-1.58.253-1.958a1.5 1.5 0 0 1 .414-.414c.378-.253.905-.253 1.958-.253h9.75c1.053 0 1.58 0 1.958.253.164.11.305.25.414.414.253.378.253.905.253 1.958s0 1.58-.253 1.958a1.5 1.5 0 0 1-.414.414c-.378.253-.905.253-1.958.253h-9.75c-1.053 0-1.58 0-1.958-.253a1.5 1.5 0 0 1-.414-.414C1.5 6.455 1.5 5.928 1.5 4.875ZM1.5 13.125c0-1.053 0-1.58.253-1.958a1.5 1.5 0 0 1 .414-.414c.378-.253.905-.253 1.958-.253h9.75c1.053 0 1.58 0 1.958.253.164.11.305.25.414.414.253.378.253.905.253 1.958s0 1.58-.253 1.958c-.11.164-.25.305-.414.414-.378.253-.905.253-1.958.253h-9.75c-1.053 0-1.58 0-1.958-.253a1.5 1.5 0 0 1-.414-.414c-.253-.378-.253-.905-.253-1.958Z" />,
	singular: <><path { ...p } d="M6 12.75h6M6 9.75h3M9.75 1.875v.375c0 2.121 0 3.182.659 3.841.66.659 1.72.659 3.841.659h.375" /><path { ...p } d="M15 7.993V10.5c0 2.828 0 4.243-.879 5.121-.878.879-2.293.879-5.121.879s-4.243 0-5.121-.879C3 14.743 3 13.328 3 10.5V7.092c0-2.434 0-3.65.665-4.475a3 3 0 0 1 .452-.452C4.941 1.5 6.158 1.5 8.592 1.5c.529 0 .794 0 1.036.086q.076.026.148.06c.232.112.419.299.793.673L14.12 5.87c.434.434.65.65.765.926S15 7.38 15 7.993" /></>,
	archives: <><path { ...p } d="M15.75 5.25H2.25v4.5c0 2.828 0 4.243.879 5.121.878.879 2.293.879 5.121.879h1.5c2.828 0 4.243 0 5.121-.879.879-.878.879-2.293.879-5.121zM15.75 5.25H2.25l.9-1.2c.662-.883.994-1.325 1.469-1.562S5.646 2.25 6.75 2.25h4.5c1.104 0 1.656 0 2.131.238.475.237.806.679 1.469 1.562z" /><path { ...p } d="M9 12.75V7.875m-2.25 3c.442.455 1.62 2.25 2.25 2.25s1.808-1.795 2.25-2.25" /></>,
	hooks: <path { ...p } d="m12.75 6 1.38 1.388c.58.583.87.875.87 1.237s-.29.654-.87 1.237l-1.38 1.388M5.25 6 3.87 7.388C3.29 7.97 3 8.263 3 8.625s.29.654.87 1.237l1.38 1.388M10.875 3l-3.75 12" />,
	'page-404': <path { ...p } d="M10.444 15.75H7.556c-3.472 0-5.209 0-5.849-1.13S1.956 11.994 3.732 9l1.443-2.434C6.882 3.688 7.735 2.25 9 2.25s2.118 1.438 3.825 4.315l1.443 2.434c1.776 2.994 2.665 4.492 2.025 5.621s-2.377 1.13-5.85 1.13M9 6.75v3.375M9 12.744v.008" />,
};

export const TypeIcon = ( { type, size = 18 } ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width={ size } height={ size } fill="none" viewBox="0 0 18 18" aria-hidden="true">{ ICONS[ type ] || ICONS.all }</svg>
);

export const TYPES = [
	{ key: 'header', label: __( 'Header', 'nexter-extension' ), plural: __( 'Headers', 'nexter-extension' ), add: __( 'Add header', 'nexter-extension' ), img: 'header.svg', wdk: 1017, hint: __( 'The top of every page: logo, menu, calls to action.', 'nexter-extension' ) },
	{ key: 'footer', label: __( 'Footer', 'nexter-extension' ), plural: __( 'Footers', 'nexter-extension' ), add: __( 'Add footer', 'nexter-extension' ), img: 'footer.svg', wdk: 1018, hint: __( 'The bottom of every page: links, contact details, copyright.', 'nexter-extension' ) },
	{ key: 'breadcrumb', label: __( 'Breadcrumb', 'nexter-extension' ), navLabel: __( 'Breadcrumbs', 'nexter-extension' ), plural: __( 'Breadcrumbs', 'nexter-extension' ), add: __( 'Add breadcrumb', 'nexter-extension' ), img: 'breadcrumb.svg', wdk: 1017, hint: __( 'The trail that shows visitors where they are.', 'nexter-extension' ) },
	{ key: 'section', label: __( 'Section', 'nexter-extension' ), navLabel: __( 'Sections', 'nexter-extension' ), plural: __( 'Sections', 'nexter-extension' ), add: __( 'Add section', 'nexter-extension' ), img: 'section.svg', wdk: 1002, hint: __( 'A reusable block - a banner, promo strip or call to action - placed anywhere.', 'nexter-extension' ) },
	{ key: 'singular', label: __( 'Single page', 'nexter-extension' ), plural: __( 'Single page templates', 'nexter-extension' ), add: __( 'Add single template', 'nexter-extension' ), img: 'singular.svg', wdk: 1009, hint: __( 'The layout for one post, page or product.', 'nexter-extension' ) },
	{ key: 'archives', label: __( 'Archive page', 'nexter-extension' ), plural: __( 'Archive templates', 'nexter-extension' ), add: __( 'Add archive template', 'nexter-extension' ), img: 'archives.svg', wdk: 1010, hint: __( 'The layout for blog, category, tag and search listings.', 'nexter-extension' ) },
	{ key: 'hooks', label: __( 'Hook', 'nexter-extension' ), navLabel: __( 'Hooks', 'nexter-extension' ), plural: __( 'Hooks', 'nexter-extension' ), add: __( 'Add hook', 'nexter-extension' ), img: 'hooks.svg', wdk: 1002, hint: __( 'Content dropped into a theme hook, such as before the content.', 'nexter-extension' ) },
	{ key: 'page-404', label: __( '404 page', 'nexter-extension' ), plural: __( '404 pages', 'nexter-extension' ), add: __( 'Add 404 page', 'nexter-extension' ), img: 'page-404.svg', wdk: 1012, hint: __( 'What visitors see when a page does not exist.', 'nexter-extension' ) },
];
