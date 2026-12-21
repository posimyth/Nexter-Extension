/**
 * Content SEO – Image SEO options.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings, bulkImageAlt } from '../api/settingsApi';
import {
	Alert,
	Button,
	Spinner,
	Container,
	FeatureToggleCard,
	Typography,
	Separator,
} from 'nexter-ui-component';

const FIELDS = [
	{
		key: 'redirect_attachment_pages',
		title: __( 'Redirect attachment pages to parent post', 'nexter-extension' ),
		description: __(
			'Enable this to redirect all attachment pages to their parent post or to the homepage. This avoids low-content pages and improves SEO.',
			'nexter-extension'
		),
	},
	{
		key: 'auto_alt_text',
		title: __( 'Optimize Image SEO Alt Text', 'nexter-extension' ),
		description: __(
			'Automatically adds alt text to images that don’t have one at the time of upload, using the image filename or post title as the source.',
			'nexter-extension'
		),
	},
	/* {
		key: 'ai_image_alt',
		title: __( 'Optimize Image SEO with AI', 'nexter-extension' ),
		description: __(
			'Use AI to create meaningful, context-aware alt text that improves accessibility and image SEO.',
			'nexter-extension'
		),
		isProOnly: true,
	},
	{
		key: 'auto_alt_on_upload',
		title: __( 'Auto generate alt text for uploaded images', 'nexter-extension' ),
		description: __(
			"Automatically generate descriptive alt text for all newly uploaded images to improve accessibility and SEO. Requires 'Optimize Image SEO with AI' to be enabled and an active license key.",
			'nexter-extension'
		),
		isProOnly: true,
	}, */
];

export default function ImageSEO( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const isPro = !! settings.content_seo_is_pro;

	const applyToggle = useCallback( ( key, checked ) => {
		setSettings( ( prev ) => {
			const next = { ...prev, [ key ]: checked };
			if ( key === 'auto_alt_text' && checked ) {
				next.auto_alt_on_upload = false;
			}
			if ( key === 'auto_alt_on_upload' && checked ) {
				next.auto_alt_text = false;
			}
			if ( key === 'ai_image_alt' && ! checked ) {
				next.auto_alt_on_upload = false;
			}
			return next;
		} );
	}, [] );

	const save = () => {
		setSaving( true );
		updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } );
	};

	// Bulk alt-text for existing images (loops batches until the server reports done).
	const [ bulkRunning, setBulkRunning ] = useState( false );
	const [ bulkUpdated, setBulkUpdated ] = useState( 0 );
	const [ bulkDone, setBulkDone ] = useState( false );
	const [ bulkError, setBulkError ] = useState( null );

	const runBulkAlt = useCallback( async () => {
		setBulkRunning( true );
		setBulkError( null );
		setBulkDone( false );
		let total = 0;
		try {
			// Safety cap on batches so a pathological dataset can't loop forever.
			for ( let i = 0; i < 500; i++ ) {
				const res = await bulkImageAlt( 100 );
				total += ( res && res.updated ) || 0;
				setBulkUpdated( total );
				if ( ! res || res.done ) break;
			}
			setBulkDone( true );
		} catch ( err ) {
			setBulkError( err.message || String( err ) );
		} finally {
			setBulkRunning( false );
		}
	}, [] );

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
					{ headingLabel || __( 'Image SEO', 'nexter-extension' ) }
				</h3>
				<Button variant="primary" onClick={ save } loading={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			{ subTabItems && (
				<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center">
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

			<Container direction="column" gap="20" role="tabpanel">
				{/* <Alert variant="info" className='nxp-body nxp-items-center'>
					{ __(
						'“Optimize Image SEO without AI” and “Auto generate alt text for uploaded images” cannot be enabled at the same time. Turning one on will turn the other off.',
						'nexter-extension'
					) }
				</Alert> */}

				<Container containerType='grid' cols='2' gap="20">
					{ FIELDS.filter( ( f ) => ! f.isProOnly || isPro ).map( ( { key, title, description } ) => (
						<FeatureToggleCard
							key={ key }
							title={ title }
							description={ description }
							isEnabled={ !! settings[ key ] }
							onChange={ ( e ) => applyToggle( key, e.target.checked ) }
						/>
					) ) }
				</Container>

				<Container className="nxp-section-cover" direction="column" gap="20">
					<Container gap="xs" justify="between">
						<Container direction="column" gap="xs">
							<h4 className="nxp-title-label">{ __( 'Bulk Alt Text', 'nexter-extension' ) }</h4>
							<p className="nxp-body">
								{ __( 'Scan the media library and add alt text to existing images that don’t have any, using each image’s filename or its parent post title. Existing alt text is never changed.', 'nexter-extension' ) }
							</p>
						</Container>
						<Container align="center" gap="md" wrap="wrap" className="nxp-relative">
							<Button variant="secondary" onClick={ runBulkAlt } loading={ bulkRunning } disabled={ bulkRunning } style={{ width: '213px' }}>
								{ bulkRunning ? __( 'Generating…', 'nexter-extension' ) : __( 'Generate Missing Alt Text', 'nexter-extension' ) }
							</Button>
							{ ( bulkRunning || bulkDone ) && (
								<Typography variant="small" className="nxp-absolute nxp-flex nxp-justify-center nxp-text-muted nxp-w-full" style={{bottom: '-15px'}}>
									{ __( 'Updated :', 'nexter-extension' ) }{ ' ' }{ bulkUpdated }
								</Typography>
							) }
						</Container>
					</Container>
					
					{ bulkError && <Alert variant="error">{ bulkError }</Alert> }
					{ bulkDone && ! bulkError && (
						<Alert variant="success">
							{ bulkUpdated > 0
								? __( 'Done — alt text added to images that were missing it.', 'nexter-extension' )
								: __( 'All images already have alt text — nothing to update.', 'nexter-extension' ) }
						</Alert>
					) }
				</Container>
			</Container>
		</Container>
	);
}
