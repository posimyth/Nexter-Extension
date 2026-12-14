/**
 * Content SEO – Search engine verification (Google, Bing, Pinterest, Facebook).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Field, Input, Alert } from 'nexter-ui-component';

/**
 * Setting option keys must match PHP / REST. Each field carries a tooltip (what it is + where
 * to get the code) and a hint so users aren't left guessing what to paste.
 */
const VERIFICATION_FIELDS = [
	{
		key: 'google_verification',
		label: __( 'Google Verification', 'nexter-extension' ),
		placeholder: __( 'e.g. AbC123…xyz', 'nexter-extension' ),
		tooltip: __( 'The value of the "google-site-verification" meta tag from Google Search Console (Settings → Ownership verification → HTML tag). You can paste the whole <meta> tag — the code is extracted automatically.', 'nexter-extension' ),
		hint: __( 'Paste the code (or the full HTML meta tag) from Google Search Console.', 'nexter-extension' ),
	},
	{
		key: 'bing_verification',
		label: __( 'Bing Verification', 'nexter-extension' ),
		placeholder: __( 'e.g. 1A2B3C4D5E6F…', 'nexter-extension' ),
		tooltip: __( 'The value of the "msvalidate.01" meta tag from Bing Webmaster Tools (Add site → Option 2: Meta tag). Pasting the full <meta> tag also works.', 'nexter-extension' ),
		hint: __( 'Paste the code (or the full HTML meta tag) from Bing Webmaster Tools.', 'nexter-extension' ),
	},
	{
		key: 'pinterest_verification',
		label: __( 'Pinterest Verification', 'nexter-extension' ),
		placeholder: __( 'e.g. 1a2b3c4d5e6f…', 'nexter-extension' ),
		tooltip: __( 'The value of the "p:domain_verify" / "pinterest-site-verification" meta tag from Pinterest (Claim your website → Add HTML tag). Pasting the full <meta> tag also works.', 'nexter-extension' ),
		hint: __( 'Paste the code (or the full HTML meta tag) from Pinterest.', 'nexter-extension' ),
	},
	{
		key: 'facebook_verification',
		label: __( 'Facebook Verification', 'nexter-extension' ),
		placeholder: __( 'e.g. abc123def456…', 'nexter-extension' ),
		tooltip: __( 'The value of the "facebook-domain-verification" meta tag from Meta Business Suite (Brand safety → Domains → Meta-tag verification). Pasting the full <meta> tag also works.', 'nexter-extension' ),
		hint: __( 'Paste the code (or the full HTML meta tag) from Meta Business Suite.', 'nexter-extension' ),
	},
];

/** Real verification codes are at least this long; anything shorter is almost certainly a mistake. */
const MIN_TOKEN_LENGTH = 10;

/**
 * Pull the bare token out of a value the user may have pasted as a full <meta> tag or as a
 * "name=value" pair. Mirrors the server-side sanitizer so the UI and PHP agree on what is stored.
 *
 * @param {string} raw
 * @returns {string}
 */
function extractToken( raw ) {
	let s = ( raw == null ? '' : String( raw ) ).trim();
	if ( ! s ) {
		return '';
	}
	const metaMatch = s.match( /content\s*=\s*["']([^"']+)["']/i );
	if ( metaMatch ) {
		return metaMatch[ 1 ].trim();
	}
	const kvMatch = s.match( /^[A-Za-z0-9_.-]+\s*=\s*(.+)$/ );
	if ( kvMatch ) {
		return kvMatch[ 1 ].trim().replace( /^["']|["']$/g, '' );
	}
	return s;
}

/**
 * Validate a verification token. Empty is valid (fields are optional); otherwise the token must
 * look like a real verification code — not a URL, no spaces, allowed characters only, long enough.
 *
 * @param {string} raw Value as typed (may be a full meta tag).
 * @returns {string} Error message, or '' when valid.
 */
function validateToken( raw ) {
	const token = extractToken( raw );
	if ( ! token ) {
		return '';
	}
	if ( /:\/\//.test( token ) || /^www\./i.test( token ) ) {
		return __( 'Enter the verification code only — not a URL.', 'nexter-extension' );
	}
	if ( /\s/.test( token ) ) {
		return __( 'The verification code should not contain spaces.', 'nexter-extension' );
	}
	if ( ! /^[A-Za-z0-9_\-.:]+$/.test( token ) ) {
		return __( 'The verification code contains invalid characters.', 'nexter-extension' );
	}
	if ( token.length < MIN_TOKEN_LENGTH ) {
		return __( 'This looks too short to be a valid verification code.', 'nexter-extension' );
	}
	return '';
}

export default function Validation( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );

	// Per-field validation errors, recomputed as the user types. Save is blocked while any exist.
	const fieldErrors = useMemo( () => {
		const errs = {};
		VERIFICATION_FIELDS.forEach( ( { key } ) => {
			const msg = validateToken( settings[ key ] || '' );
			if ( msg ) {
				errs[ key ] = msg;
			}
		} );
		return errs;
	}, [ settings ] );

	const hasErrors = Object.keys( fieldErrors ).length > 0;

	const save = () => {
		if ( hasErrors ) {
			setError( __( 'Please fix the highlighted verification codes before saving.', 'nexter-extension' ) );
			return;
		}
		setSaving( true );
		setError( null );
		updateSettings( settings )
			.then( () => setSaving( false ) )
			.catch( ( err ) => { setError( err.message ); setSaving( false ); } );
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
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">
					{ headingLabel || __( 'Search Engine Verification', 'nexter-extension' ) }
				</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving || hasErrors }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container direction="column" gap="lg" className="nxp-section-cover" role="tabpanel">
				<div className="nxp-subheading">
					{ __( 'Search Engine Verification', 'nexter-extension' ) }
				</div>
				<Container containerType="grid" cols="2" wrap="wrap" gap="20" align="stretch">
					{ VERIFICATION_FIELDS.map( ( { key, label, placeholder, tooltip, hint } ) => (
						<Field
							key={ key }
							label={ label }
							htmlFor={ key }
							tooltip={ tooltip }
							tooltipPosition="bottom"
							hint={ hint }
							error={ fieldErrors[ key ] }
						>
							<Input
								id={ key }
								name={ key }
								type="text"
								placeholder={ placeholder }
								value={ settings[ key ] || '' }
								invalid={ !! fieldErrors[ key ] }
								onChange={ ( e ) => update( key, e.target.value ) }
								onBlur={ ( e ) => update( key, extractToken( e.target.value ) ) }
							/>
						</Field>
					) ) }
				</Container>
			</Container>
		</Container>
	);
}
