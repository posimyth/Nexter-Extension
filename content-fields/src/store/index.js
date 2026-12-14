/**
 * Redux store for Custom Content Types.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { configureStore } from '@reduxjs/toolkit';
import contentTypesReducer from '../slices/contentTypesSlice';

export const store = configureStore( {
	reducer: {
		contentTypes: contentTypesReducer,
	},
} );
