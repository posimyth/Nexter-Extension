/**
 * Custom Content Types – main App with tabbing (Post Types | Taxonomies).
 * Layout: AdminHeader + (List with Toolbar/Tabs/Table or FormModal).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useEffect, createContext, useContext } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setItems, setLoading, setError, setActiveTab } from './slices/contentTypesSlice';
import { fetchBootstrap } from './api';
import AdminHeader from './components/AdminHeader';
import List from './components/List';
import FormModal from './components/FormModal';
import MigrateWizard from './components/migrate/MigrateWizard';
import './app.css';

/* Where this app is mounted in the host router - "" standalone at root, or
   e.g. "/content_fields" when embedded in the dashboard's own Router. All
   in-app navigation must be prefixed with this, since a leading "/" in a
   navigate()/Link target is always resolved from the host router's true
   root, not from wherever this app happens to be mounted. */
import { __ } from '@wordpress/i18n';

const BasePathContext = createContext( '' );
export function useBasePath() {
	return useContext( BasePathContext );
}

export function AppShell( { basePath = '' } ) {
	const dispatch = useDispatch();
	const location = useLocation();

	useEffect( () => {
		const path = location.pathname || '/';
		if ( path.includes( 'group-fields' ) ) {
			dispatch( setActiveTab( 'group_fields' ) );
		} else if ( path.includes( 'taxonomy' ) ) {
			dispatch( setActiveTab( 'taxonomy' ) );
		} else if ( path.includes( 'cpt' ) ) {
			dispatch( setActiveTab( 'cpt' ) );
		}
	}, [ location.pathname, dispatch ] );

	useEffect( () => {
		dispatch( setLoading( true ) );
		fetchBootstrap()
			.then( ( data ) => {
				const cptTax = data?.cpt_tax_items || [];
				const groupItems = data?.field_group_items || [];
				dispatch( setItems( [ ...cptTax, ...groupItems ] ) );
			} )
			.catch( ( err ) => dispatch( setError( err.message || __( 'Failed to load', 'nexter-extension' ) ) ) );
	}, [ dispatch ] );

	return (
		<BasePathContext.Provider value={ basePath }>
		<div className="nxt_cf_relative">
			<AdminHeader />
			<Routes>
				<Route path="/" element={ <List /> } />
				<Route path="/cpt/new" element={ <FormModal /> } />
				<Route path="/cpt/:id" element={ <FormModal /> } />
				<Route path="/taxonomy/new" element={ <FormModal /> } />
				<Route path="/taxonomy/:id" element={ <FormModal /> } />
				<Route path="/group-fields/new" element={ <FormModal /> } />
				<Route path="/group-fields/:id" element={ <FormModal /> } />
				<Route path="/migrate" element={ <MigrateWizard /> } />
				{ /* An unknown path (e.g. /cpt) shows the list instead of a blank page. */ }
				<Route path="*" element={ <List /> } />
			</Routes>
		</div>
		</BasePathContext.Provider>
	);
}

export default function App() {
	return (
		<Router>
			<AppShell />
		</Router>
	);
}
