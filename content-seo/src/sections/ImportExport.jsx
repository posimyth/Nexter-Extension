/**
 * Content SEO – Import / Export settings.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useCallback } from 'react';
import { __ } from '../utils/i18n';
import { exportSeoBundle, importSeoBundle } from '../api/settingsApi';
import { Button, Container, Typography, Toggle, Tooltip, Alert, FileUpload } from 'nexter-ui-component';

const INITIAL_INCLUDE = {
	global: true,
	schema: true,
	required_resources: true,
};

const InfoIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="12" cy="12" r="10" />
		<path d="M12 16v-4M12 8h.01" />
	</svg>
);

/* A bordered toggle card: title (+ optional tooltip) on the left, Toggle on the right. */
function ToggleCard( { label, tooltip, checked, onChange } ) {
	return (
		<Container className="nxp-border nxp-rounded-md nxp-p-16" justify="between" align="center" gap="md">
			<Container gap="xs" align="center" style={ { flex: 1, minWidth: 0 } }>
				<div className="nxp-title-label">{ label }</div>
				{ tooltip && (
					<Tooltip content={ tooltip } position="top"/>
				) }
			</Container>
			<Toggle checked={ checked } onChange={ onChange } aria-label={ typeof label === 'string' ? label : undefined } />
		</Container>
	);
}

function downloadJson( data, filename ) {
	const blob = new Blob( [ JSON.stringify( data, null, 2 ) ], { type: 'application/json' } );
	const url = URL.createObjectURL( blob );
	const a = document.createElement( 'a' );
	a.href = url;
	a.download = filename;
	a.rel = 'noopener';
	document.body.appendChild( a );
	a.click();
	a.remove();
	URL.revokeObjectURL( url );
}

export default function ImportExport( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ files, setFiles ] = useState( [] );
	const [ importing, setImporting ] = useState( false );
	const [ exporting, setExporting ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ success, setSuccess ] = useState( null );
	const [ include, setInclude ] = useState( () => ( { ...INITIAL_INCLUDE } ) );

	const file = files[ 0 ] || null;
	const anyExportOn = include.global || include.schema || include.required_resources;

	const setIncludeKey = useCallback( ( key, value ) => {
		setInclude( ( prev ) => ( { ...prev, [ key ]: value } ) );
	}, [] );

	const onPickFiles = useCallback( ( next ) => {
		setError( null );
		setSuccess( null );
		const f = Array.isArray( next ) ? next[ 0 ] : null;
		if ( f && ! /\.json$/i.test( f.name || '' ) ) {
			setError( __( 'Please choose a .json file.', 'nexter-extension' ) );
			setFiles( [] );
			return;
		}
		setFiles( f ? [ f ] : [] );
	}, [] );

	const runImport = useCallback( () => {
		if ( ! file ) {
			setError( __( 'Choose a JSON file to import.', 'nexter-extension' ) );
			return;
		}
		const reader = new FileReader();
		reader.onload = () => {
			let parsed;
			try {
				parsed = JSON.parse( typeof reader.result === 'string' ? reader.result : '' );
			} catch ( e ) {
				setImporting( false );
				setError( __( 'This file is not valid JSON.', 'nexter-extension' ) );
				return;
			}
			if ( ! parsed || typeof parsed !== 'object' ) {
				setImporting( false );
				setError( __( 'Invalid settings file.', 'nexter-extension' ) );
				return;
			}
			setError( null );
			importSeoBundle( parsed )
				.then( () => {
					setSuccess( __( 'Settings imported successfully.', 'nexter-extension' ) );
					setFiles( [] );
				} )
				.catch( ( e ) => setError( e.message || String( e ) ) )
				.finally( () => setImporting( false ) );
		};
		reader.onerror = () => {
			setImporting( false );
			setError( __( 'Could not read the file.', 'nexter-extension' ) );
		};
		setImporting( true );
		setSuccess( null );
		reader.readAsText( file, 'UTF-8' );
	}, [ file ] );

	const runExport = useCallback( () => {
		if ( ! anyExportOn ) {
			setError( __( 'Select at least one group to export.', 'nexter-extension' ) );
			return;
		}
		setError( null );
		setSuccess( null );
		setExporting( true );
		exportSeoBundle( include )
			.then( ( bundle ) => {
				const stamp = new Date().toISOString().slice( 0, 10 );
				downloadJson( bundle, `nexter-content-seo-export-${ stamp }.json` );
				setSuccess( __( 'Export file downloaded.', 'nexter-extension' ) );
			} )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => setExporting( false ) );
	}, [ anyExportOn, include ] );

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading nxp-py-10">{ headingLabel || __( 'Import / Export', 'nexter-extension' ) }</h3>
			</Container>

			{/* { subTabItems && (
				<Container className="nxp-section-cover nxp-p-10" align="center" wrap="wrap" gap="xs">
					{ subTabItems.map( ( item ) => (
						<Button
							key={ item.id }
							type="button"
							variant={ activeItemId === item.id ? 'primary' : 'secondary' }
							onClick={ () => onSubTabClick?.( item ) }
							className="nxp-px-12 nxp-py-10 nxp-weight-regular"
							style={ { minWidth: '50px' } }
						>
							{ item.label }
						</Button>
					) ) }
				</Container>
			) } */}

			{ error && <Alert variant="error">{ error }</Alert> }
			{ success && ! error && <Alert variant="success">{ success }</Alert> }

			{ /* Import */ }
			<Container direction="column" gap="md" className="nxp-section-cover" role="tabpanel">
				<div className="nxp-subheading">{ __( 'Import', 'nexter-extension' ) }</div>
				<FileUpload
					value={ files }
					onChange={ onPickFiles }
					accept=".json,application/json"
					showPreview
					dropText={ __( 'Drag & drop a settings file here, or', 'nexter-extension' ) }
					browseText={ __( 'Choose File', 'nexter-extension' ) }
					disabled={ importing }
				/>
				<Typography variant="sm" className="nxp-text-muted nxp-m-0">
					{ __( 'This file can be obtained by exporting the settings on another site using the form below. Only .json files are accepted.', 'nexter-extension' ) }
				</Typography>
					<Button variant="primary" className='nxp-w-max' onClick={ runImport } loading={ importing } disabled={ importing || ! file }>
						{ importing ? __( 'Importing…', 'nexter-extension' ) : __( 'Import', 'nexter-extension' ) }
					</Button>
			</Container>

			{ /* Export */ }
			<Container direction="column" gap="md" className="nxp-section-cover">
				<div className="nxp-subheading">{ __( 'Export', 'nexter-extension' ) }</div>

				<Container containerType="grid" cols='2' gap="20">
					<ToggleCard
						label={ __( 'Global Settings', 'nexter-extension' ) }
						checked={ include.global }
						onChange={ ( next ) => setIncludeKey( 'global', next ) }
					/>
					<ToggleCard
						label={ __( 'Schema Settings', 'nexter-extension' ) }
						checked={ include.schema }
						onChange={ ( next ) => setIncludeKey( 'schema', next ) }
					/>
					<ToggleCard
						label={ __( 'Required Resources', 'nexter-extension' ) }
						tooltip={ __( 'IndexNow / Google keys and site verification tags.', 'nexter-extension' ) }
						checked={ include.required_resources }
						onChange={ ( next ) => setIncludeKey( 'required_resources', next ) }
					/>
				</Container>

				<Button variant="primary" className='nxp-w-max' onClick={ runExport } loading={ exporting } disabled={ exporting || ! anyExportOn }>
					{ exporting ? __( 'Preparing…', 'nexter-extension' ) : __( 'Export', 'nexter-extension' ) }
				</Button>
			</Container>
		</Container>
	);
}
