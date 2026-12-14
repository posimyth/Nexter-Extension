/**
 * Redux slice for Custom Content Types (CPT & Taxonomies) list and form state.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
	items: [],
	// Start in the loading state so the very first render shows the spinner, not a flash of the "no content
	// types yet" empty screen.
	loading: true,
	error: null,
	activeTab: 'cpt',
	editingId: null,
};

const contentTypesSlice = createSlice( {
	name: 'contentTypes',
	initialState,
	reducers: {
		setItems: ( state, action ) => {
			state.items = action.payload;
			state.loading = false;
			state.error = null;
		},
		// Functional updates: safe when several requests resolve out of order (no stale-closure rebuilds).
		removeItems: ( state, action ) => {
			const ids = new Set( action.payload );
			state.items = state.items.filter( ( i ) => ! ids.has( i.id ) );
		},
		addItem: ( state, action ) => {
			state.items.push( action.payload );
		},
		replaceItem: ( state, action ) => {
			const { sentId, item } = action.payload;
			state.items = state.items.map( ( i ) => ( i.id === sentId ? { ...i, ...item } : i ) );
		},
		setLoading: ( state, action ) => {
			state.loading = action.payload;
		},
		setError: ( state, action ) => {
			state.error = action.payload;
			state.loading = false;
		},
		setActiveTab: ( state, action ) => {
			state.activeTab = action.payload;
			state.editingId = null;
		},
		setEditingId: ( state, action ) => {
			state.editingId = action.payload;
		},
	},
} );

export const { removeItems, addItem, replaceItem, setItems, setLoading, setError, setActiveTab, setEditingId } = contentTypesSlice.actions;
export default contentTypesSlice.reducer;
