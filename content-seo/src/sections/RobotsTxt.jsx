/**
 * Content SEO – virtual robots.txt editor.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Typography } from 'nexter-ui-component';

function normalizeNewlines( t ) {
	return ( t || '' ).replace( /\r\n/g, '\n' ).replace( /\r/g, '\n' );
}

export default function RobotsTxt( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ body, setBody ] = useState( '' );
	const [ placeholder, setPlaceholder ] = useState( '' );
	const [ robotsUrl, setRobotsUrl ] = useState( '' );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );

	const hydrate = useCallback( ( data ) => {
		setBody( normalizeNewlines(
			typeof data.robots_txt_custom === 'string' ? data.robots_txt_custom : ''
		) );
		setPlaceholder( normalizeNewlines( data.robots_txt_placeholder || '' ) );
		setRobotsUrl( data.robots_txt_url || '' );
	}, [] );

	useEffect( () => {
		getSettings().then( hydrate ).finally( () => setLoading( false ) );
	}, [ hydrate ] );

	const save = () => {
		const trimmed = normalizeNewlines( body ).trim();
		const payload = trimmed === '' ? '' : normalizeNewlines( body );
		setSaving( true );
		updateSettings( { robots_txt_custom: payload } )
			.then( () => getSettings() )
			.then( hydrate )
			.finally( () => setSaving( false ) );
	};

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container
				className="nxp-section-cover nxp-sticky"
				justify="between"
				align="center"
				wrap="wrap"
				gap="md"
			>
				<h3 className="nxp-subheading">
					{ headingLabel || __( 'Robots.txt Editor', 'nexter-extension' ) }
				</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ subTabItems && (
				<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center" wrap="wrap" gap="xs">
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
			) }

			<Container direction="column" gap="xs" className="nxp-section-cover" role="tabpanel">
				<div className="nxt-seo-robots-txt__editor-wrap">
					<textarea
						id="nxt-seo-robots-txt-body"
						className="nxt-ct-input nxt-seo-settings-section__textarea nxt-seo-robots-txt__editor"
						rows={ 14 }
						value={ body }
						placeholder={ placeholder }
						onChange={ ( e ) => setBody( e.target.value ) }
						spellCheck={ false }
						aria-label={ __( 'Robots.txt Contents', 'nexter-extension' ) }
					/>
				</div>

				<Typography variant="sm" className="nxp-text-muted nxp-m-0">
					{ __( 'Open robots.txt on your website.', 'nexter-extension' ) }{ ' ' }
					{ robotsUrl ? (
						<>
							<a href={ robotsUrl } target="_blank" rel="noopener noreferrer" className="nxp-text-primary">
								{ robotsUrl }
							</a>
							{ '. ' }
						</>
					) : null }
					{ __( 'If you want to verify the contents of robots.txt, click', 'nexter-extension' ) }{ ' ' }
					{ robotsUrl ? (
						<a href={ robotsUrl } target="_blank" rel="noopener noreferrer" className="nxp-text-primary">
							{ __( 'here', 'nexter-extension' ) }
						</a>
					) : (
						<span>{ __( 'here', 'nexter-extension' ) }</span>
					) }
					{ '.' }
				</Typography>
				<Typography variant="sm" className="nxp-text-muted nxp-m-0">
					{ __(
						'A physical robots.txt file in your site root overrides the virtual file. Remove it to use these rules.',
						'nexter-extension'
					) }
				</Typography>
			</Container>
		</Container>
	);
}
