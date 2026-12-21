/**
 * Redux store for Content SEO.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { configureStore } from '@reduxjs/toolkit';
import seoReducer from './seoStore';

export const store = configureStore( {
	reducer: {
		seo: seoReducer,
	},
} );
