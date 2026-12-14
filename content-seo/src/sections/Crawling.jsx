/**
 * Content SEO – Crawling optimizations.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Checkbox, Alert } from 'nexter-ui-component';

const FIELDS = [
	{ key: 'remove_replytocom', label: __( 'Remove Replytocom', 'nexter-extension' ) },
	{ key: 'remove_noreferrer', label: __( 'Remove Noreferrer', 'nexter-extension' ) },
	{ key: 'remove_hentry', label: __( 'Remove Hentry', 'nexter-extension' ) },
	{ key: 'remove_comment_author_url', label: __( 'Remove Comment Author URL', 'nexter-extension' ) },
	{ key: 'remove_website_field', label: __( 'Remove Website Field', 'nexter-extension' ) },
	{ key: 'nofollow_comments', label: __( 'Nofollow Comments', 'nexter-extension' ) },
];

export default function Crawling( { headingLabel } ) {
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
				<h3 className="nxp-subheading">{ headingLabel || __( 'Crawling Optimizations', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container direction="column" gap="md" className="nxp-section-cover" role="tabpanel">
				{ FIELDS.map( ( { key, label } ) => (
					<Container key={ key } className="nxp-border nxp-rounded-md nxp-p-16">
						<Checkbox
							label={ label }
							checked={ !! settings[ key ] }
							onChange={ ( next ) => update( key, next ) }
						/>
					</Container>
				) ) }
			</Container>
		</Container>
	);
}
