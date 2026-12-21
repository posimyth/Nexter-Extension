/**
 * Content SEO – Social settings (default image, Facebook, X/Twitter, other profiles).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import FacebookPreview from '../components/FacebookPreview';
import XPreview from '../components/XPreview';
import { Button, Spinner, Alert, Segmented, Container, DragDropImageField, Field, Input, Dropdown } from 'nexter-ui-component';

function resolveTemplate( template, previewData ) {
	if ( ! template || typeof template !== 'string' ) return template || '';
	if ( ! previewData || typeof previewData !== 'object' ) return template;
	let out = template;
	for ( const [ key, value ] of Object.entries( previewData ) ) {
		out = out.split( key ).join( value ?? '' );
	}
	return out;
}

function getDomainFromUrl( url ) {
	if ( ! url ) return '';
	try {
		const u = new URL( url );
		const host = u.hostname;
		const path = u.pathname.replace( /^\/|\/$/g, '' ).split( '/' )[ 0 ];
		return path ? `${ host }/${ path }` : host;
	} catch {
		return url;
	}
}

const SOCIAL_TAB_IDS = {
	default:  'social-default-image',
	facebook: 'social-facebook',
	x:        'social-x',
	other:    'social-other',
};

const OTHER_ACCOUNTS = [
	{ key: 'youtube_url',   label: __( 'YouTube',   'nexter-extension' ), placeholder: 'https://www.youtube.com/my-channel-url' },
	{ key: 'instagram_url', label: __( 'Instagram', 'nexter-extension' ), placeholder: 'https://www.instagram.com/my-page-url' },
	{ key: 'linkedin_url',  label: __( 'LinkedIn',  'nexter-extension' ), placeholder: 'https://www.linkedin.com/company/my-company' },
	{ key: 'pinterest_url', label: __( 'Pinterest', 'nexter-extension' ), placeholder: 'https://www.pinterest.com/my-page-url' },
	{ key: 'tiktok_url',    label: __( 'TikTok',    'nexter-extension' ), placeholder: 'https://www.tiktok.com/@username' },
	{ key: 'telegram_url',  label: __( 'Telegram',  'nexter-extension' ), placeholder: 'https://t.me/username' },
	{ key: 'yelp_url',      label: __( 'Yelp',      'nexter-extension' ), placeholder: 'https://www.yelp.com/biz/business-name-location' },
	{ key: 'whatsapp_url',  label: __( 'WhatsApp',  'nexter-extension' ), placeholder: 'https://wa.me/number' },
	{ key: 'bluesky_url',   label: __( 'BlueSky',   'nexter-extension' ), placeholder: 'https://bsky.app/profile/username' },
];

export default function Social( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading,  setLoading  ] = useState( true );
	const [ saving,   setSaving   ] = useState( false );
	const [ error,    setError    ] = useState( null );

	useEffect( () => {
		getSettings()
			.then( ( data ) => {
				const s = { ...data };
				if ( s.default_social_image && ! s.default_social_image_filename ) {
					s.default_social_image_filename = s.default_social_image.split( '/' ).pop() || __( 'Image', 'nexter-extension' );
				}
				setSettings( s );
			} )
			.catch( ( err ) => setError( err.message ) )
			.finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) =>
		setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );

	const save = () => {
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

	const handleDefaultImageChange = ( payload ) => {
		update( 'default_social_image',          payload.url );
		update( 'default_social_image_filename', payload.filename );
		update( 'default_social_image_filesize', payload.filesize );
	};

	const showAll          = ! subTabItems;
	const activeTab        = activeItemId || SOCIAL_TAB_IDS.default;
	const showDefaultImage = showAll || activeTab === SOCIAL_TAB_IDS.default;
	const showFacebook     = showAll || activeTab === SOCIAL_TAB_IDS.facebook;
	const showX            = showAll || activeTab === SOCIAL_TAB_IDS.x;
	const showOther        = showAll || activeTab === SOCIAL_TAB_IDS.other;

	const segmentedTabs = subTabItems?.map( ( item ) => ( {
		value: item.id,
		label: item.label,
	} ) );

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
					{ headingLabel || __( 'Social', 'nexter-extension' ) }
				</h3>
				<Button variant="primary" onClick={ save } loading={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ subTabItems && (
				<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center">
					{ subTabItems.map( ( item ) => (
						<Button
							key={ item.id }
							type="button"
							variant={ activeItemId === item.id ? 'primary' : 'secondary' }
							onClick={ () => onSubTabClick?.( item ) }
							className='nxp-px-12 nxp-py-10 nxp-weight-regular'
							style={{minWidth: '50px'}}
						>
							{ item.label }
						</Button>
					) ) }
				</Container>
			) }

			<Container direction="column" gap="xl" className="nxp-section-cover">
				{ error && <Alert variant="error">{ error }</Alert> }

				{ showDefaultImage && (
					<Container direction="column" gap="md">
						<DragDropImageField
							id="default_social_image"
							name="default_social_image"
							label={ __( 'Default Image', 'nexter-extension' ) }
							tooltip={ __( 'This image will be used when sharing on social networks if no specific image is set for the page.', 'nexter-extension' ) }
							removeLabel={ __( 'Remove Image', 'nexter-extension' ) }
							previewLabel={ __( 'Preview', 'nexter-extension' ) }
							mediaTitle={ __( 'Choose default social image', 'nexter-extension' ) }
							dropTitle={ __( 'Upload Your File', 'nexter-extension' ) }
							dropHint={ __( 'Recommended size: 1200 x 630 px. JPG or PNG supported', 'nexter-extension' ) }
							value={ {
								url:      settings.default_social_image          || '',
								filename: settings.default_social_image_filename || '',
								filesize: settings.default_social_image_filesize || '',
							} }
							onChange={ handleDefaultImageChange }
						/>
					</Container>
				) }

				{ showFacebook && (
					<Container direction="column" gap="20">
						<FacebookPreview
							image={ settings.default_social_image || '' }
							domain={ getDomainFromUrl( settings.preview_data?.[ '%post_url%' ] ) }
							title={ resolveTemplate( settings.meta_title_template || '%post_title% - %site_name%', settings.preview_data ) }
							description={ resolveTemplate( settings.meta_description_template || '%post_excerpt%', settings.preview_data ) }
						/>
						<Container containerType="grid" cols="2" gap="20">
							<Field label={ __( 'Website Facebook Page URL', 'nexter-extension' ) } htmlFor="facebook_page_url">
								<Input
									id="facebook_page_url"
									name="facebook_page_url"
									type="url"
									placeholder="https://www.facebook.com/YourPage"
									value={ settings.facebook_page_url || '' }
									onChange={ ( e ) => update( 'facebook_page_url', e.target.value ) }
								/>
							</Field>
							<Field label={ __( 'Author Facebook Profile URL', 'nexter-extension' ) } htmlFor="facebook_author_url">
								<Input
									id="facebook_author_url"
									name="facebook_author_url"
									type="url"
									placeholder="https://www.facebook.com/YourPersonalProfile"
									value={ settings.facebook_author_url || '' }
									onChange={ ( e ) => update( 'facebook_author_url', e.target.value ) }
								/>
							</Field>
						</Container>
					</Container>
				) }

				{ showX && (
					<Container direction="column" gap="20">
						<XPreview
							image={ settings.default_social_image || '' }
							domain={ getDomainFromUrl( settings.preview_data?.[ '%post_url%' ] ) }
							title={ resolveTemplate( settings.meta_title_template || '%post_title% - %site_name%', settings.preview_data ) }
							description={ resolveTemplate( settings.meta_description_template || '%post_excerpt%', settings.preview_data ) }
							handle={ settings.twitter_site || '' }
							cardLayout={ settings.twitter_card_layout || 'summary_large_image' }
						/>
						<Container containerType="grid" cols="2" gap="20">
							<Field label={ __( 'X Card Layout', 'nexter-extension' ) }>
								<Dropdown
									value={ settings.twitter_card_layout || 'summary_large_image' }
									onChange={ ( val ) => update( 'twitter_card_layout', val ) }
									options={ [
										{ value: 'summary_large_image', label: __( 'Summary Large Image', 'nexter-extension' ) },
										{ value: 'summary',             label: __( 'Summary',             'nexter-extension' ) },
									] }
								/>
							</Field>
							<Field label={ __( "Website's X Profile", 'nexter-extension' ) } htmlFor="twitter_site">
								<Input
									id="twitter_site"
									name="twitter_site"
									type="text"
									placeholder="https://www.x.com/your-site-username"
									value={ settings.twitter_site || '' }
									onChange={ ( e ) => update( 'twitter_site', e.target.value ) }
								/>
							</Field>
							<Field label={ __( "Author's X Profile", 'nexter-extension' ) } htmlFor="twitter_author">
								<Input
									id="twitter_author"
									name="twitter_author"
									type="text"
									placeholder="https://www.x.com/your-personal-username"
									value={ settings.twitter_author || '' }
									onChange={ ( e ) => update( 'twitter_author', e.target.value ) }
								/>
							</Field>
						</Container>
					</Container>
				) }

				{ showOther && (
					<Container containerType="grid" cols="2" gap="20">
						{ OTHER_ACCOUNTS.map( ( { key, label, placeholder } ) => (
							<Field key={ key } label={ label } htmlFor={ key }>
								<Input
									id={ key }
									name={ key }
									type="url"
									placeholder={ placeholder }
									value={ settings[ key ] || '' }
									onChange={ ( e ) => update( key, e.target.value ) }
								/>
							</Field>
						) ) }
					</Container>
				) }
			</Container>
		</Container>
	);
}
