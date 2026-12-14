/**
 * Content SEO – Analytics (Google Analytics).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Typography, Checkbox, Field, Input, Alert } from 'nexter-ui-component';

export default function Analytics( { headingLabel } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );
	const save = () => { setSaving( true ); updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } ); };

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( 'Analytics', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container direction="column" gap="md" className="nxp-section-cover" role="tabpanel">
				<Container className="nxp-border nxp-rounded-md nxp-p-16">
					<Checkbox
						label={ __( 'Enable Google Analytics', 'nexter-extension' ) }
						checked={ !! settings.enable_ga }
						onChange={ ( next ) => update( 'enable_ga', next ) }
					/>
				</Container>

				<Field label={ __( 'Measurement ID', 'nexter-extension' ) } htmlFor="ga_measurement_id">
					<Input
						id="ga_measurement_id"
						name="ga_measurement_id"
						value={ settings.ga_measurement_id || '' }
						placeholder="G-XXXXXXXXXX"
						onChange={ ( e ) => update( 'ga_measurement_id', e.target.value ) }
					/>
				</Field>
			</Container>
		</Container>
	);
}
