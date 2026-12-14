/**
 * Content SEO – React app mount. Entry for wp-scripts build.
 * Mounts to #nexter-content-seo (standalone page) or #nexter-content-seo-sidebar (editor).
 * Uses React 18 createRoot when available; falls back to React 17 render for older WordPress.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

/*
 * The design-system stylesheet is deliberately NOT imported here.
 *
 * This UI renders 118 distinct nxp-* classes, so it does need those rules — but bundling them into
 * this file ships a second copy of the same ~155 KB. The SEO settings screen is a Nexter admin page,
 * so the dashboard payload (dashboard/build/index.css, which already carries the design system) loads
 * there too, and the browser would download the identical rules twice.
 *
 * Instead the PHP enqueue lists the dashboard stylesheet as a dependency under its own handle
 * (nexter-welcome-style) — see Nxt_Content_SEO_Rank::enqueue_scripts(). WordPress dedupes by handle,
 * so it loads exactly once whether or not the dashboard already queued it.
 */

import React from 'react';
import ReactDOM from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store';
import App from './App.jsx';

const container = document.getElementById( 'nexter-content-seo' )
	|| document.getElementById( 'nexter-content-seo-sidebar' )
	|| document.getElementById( 'nexter-content-seo-term' );

if ( container ) {
	const app = (
		<Provider store={ store }>
			<App />
		</Provider>
	);

	// React 18 createRoot (WordPress 6.1+ uses React 18; fallback for older WP).
	if ( typeof createRoot === 'function' ) {
		createRoot( container ).render( app );
	} else {
		ReactDOM.render( app, container );
	}
}
