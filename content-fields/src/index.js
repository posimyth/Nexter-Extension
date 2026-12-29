/**
 * Custom Content Types – React app mount. Entry for wp-scripts build.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import App from './App';
import { store } from './store';

const container = document.getElementById( 'nexter-content-fields' );
if ( container) {
	const root = createRoot( container );
	root.render(
		<Provider store={ store }>
			<App />
		</Provider>
	);
}
