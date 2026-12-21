/**
 * Content SEO – Robots Instructions (No Index, No Follow, No Archive).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Typography, Checkbox, Tooltip, Table, Alert } from 'nexter-ui-component';

const InfoIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="10" />
		<path d="M12 16v-4M12 8h.01" />
	</svg>
);

const DIRECTIVES = [
	{
		key: 'noindex',
		title: __( 'No Index', 'nexter-extension' ),
		tooltip: __( 'Prevents selected content types from appearing in search results.', 'nexter-extension' ),
	},
	{
		key: 'nofollow',
		title: __( 'No Follow', 'nexter-extension' ),
		tooltip: __( 'Prevents search engines from following links within selected content types.', 'nexter-extension' ),
	},
	{
		key: 'noarchive',
		title: __( 'No Archive', 'nexter-extension' ),
		tooltip: __( 'Prevents search engines from storing and displaying cached versions of specific content types.', 'nexter-extension' ),
	},
];

const SUB_TABS = [
	{ id: 'post_types', label: __( 'Post Types', 'nexter-extension' ) },
	{ id: 'taxonomies', label: __( 'Taxonomies', 'nexter-extension' ) },
	{ id: 'archives', label: __( 'Archives', 'nexter-extension' ) },
];

function getConfig() {
	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	return {
		postTypes: cfg.postTypes || [],
		taxonomies: cfg.taxonomies || [],
		archives: cfg.archives || [],
	};
}

export default function Robots( { headingLabel } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ subTab, setSubTab ] = useState( 'post_types' );

	const config = getConfig();

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );
	const save = () => { setSaving( true ); updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } ); };

	const optKey = ( directiveKey, suffix ) => `${ directiveKey }_${ suffix }`;
	const getValue = ( directiveKey, suffix, slug ) => !! ( settings[ optKey( directiveKey, suffix ) ] && settings[ optKey( directiveKey, suffix ) ][ slug ] );
	const setValue = ( directiveKey, suffix, slug, checked ) => {
		const key = optKey( directiveKey, suffix );
		const prev = settings[ key ] || {};
		update( key, { ...prev, [ slug ]: checked } );
	};

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	const items = subTab === 'post_types' ? config.postTypes
		: subTab === 'taxonomies' ? config.taxonomies
		: config.archives;

	const suffix = subTab === 'post_types' ? 'post_types' : subTab === 'taxonomies' ? 'taxonomies' : 'archives';
	const subTabLabel = SUB_TABS.find( ( tab ) => tab.id === subTab )?.label || __( 'Items', 'nexter-extension' );

	const columns = [
		{ key: 'item', label: (<span className='nxp-title-label'>{subTabLabel}</span>) },
		...DIRECTIVES.map( ( directive ) => ( {
			key: directive.key,
			label: (
				<Container justify="center" gap="xs" align="center" className='nxp-title-label'>
					{ directive.title }
					<Tooltip content={ directive.tooltip } position="bottom" />
				</Container>
			),
		} ) ),
	];

	const tableRows = items.map( ( item ) => {
		const row = { item: <span className="nxp-title-label">{ item.label }</span> };
		DIRECTIVES.forEach( ( directive ) => {
			row[ directive.key ] = (
				<Container justify="center">
					<Checkbox
						checked={ getValue( directive.key, suffix, item.slug ) }
						onChange={ ( next ) => setValue( directive.key, suffix, item.slug, next ) }
						aria-label={ `${ directive.title }: ${ item.label }` }
					/>
				</Container>
			);
		} );
		return row;
	} );

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container
				className="nxp-section-cover nxp-sticky"
				justify="between"
				align="center"
				wrap="wrap"
				gap="md"
			>
				<h3 className="nxp-subheading">{ headingLabel || __( 'Robots Instructions', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center" wrap="wrap" role="tablist">
				{ SUB_TABS.map( ( tab ) => (
					<Button
						key={ tab.id }
						type="button"
						role="tab"
						aria-selected={ subTab === tab.id }
						variant={ subTab === tab.id ? 'primary' : 'secondary' }
						onClick={ () => setSubTab( tab.id ) }
						className="nxp-px-12 nxp-py-10 nxp-weight-regular"
						style={ { minWidth: '50px' } }
					>
						{ tab.label }
					</Button>
				) ) }
			</Container>

			<Container direction="column" gap="20" className="nxp-section-cover" role="tabpanel">
				{ items.length === 0 ? (
					<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
						{ __( 'No items available for this category.', 'nexter-extension' ) }
					</Typography>
				) : (
					<Table columns={ columns } rows={ tableRows } />
				) }
			</Container>
		</Container>
	);
}
