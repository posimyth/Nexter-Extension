/**
 * Content SEO – Home Page tab.
 *
 * Provides homepage title, description and Open Graph fields directly in this panel. These are
 * used for the blog-index ("Your latest posts") case where there is no front-page post to attach
 * the Nexter SEO meta box to. For a static front page, the per-post meta box still takes
 * precedence and these act as a fallback.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { NexterEditorField } from '../components/ui/Field';
import SnippetPreview from '../components/SnippetPreview';
import { TITLE_MAX, META_DESC_MAX } from '../utils/seoScore';
import { VARIABLE_TOKENS, templateForEditor, templateForApi } from '../utils/seoTemplateVariables';
import {
	Button,
	Spinner,
	Alert,
	Container,
	Field,
	Input,
	Textarea,
	DragDropImageField,
} from 'nexter-ui-component';

// Resolve template with preview data (%key% → actual value).
function resolveTemplate( template, previewData ) {
	if ( ! template || typeof template !== 'string' ) return template || '';
	if ( ! previewData || typeof previewData !== 'object' ) return template;
	let out = template;
	for ( const [ key, value ] of Object.entries( previewData ) ) {
		out = out.split( key ).join( value ?? '' );
	}
	return out;
}

const HOME_TAB_IDS = {
	general: 'home-general',
	social:  'home-social',
};

export default function Homepage( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading,  setLoading  ] = useState( true );
	const [ saving,   setSaving   ] = useState( false );
	const [ error,    setError    ] = useState( null );

	useEffect( () => {
		getSettings()
			.then( setSettings )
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

	const isBlogIndex = settings.show_on_front === 'posts';
	const editUrl = ( typeof nxtContentSeoConfig !== 'undefined' && nxtContentSeoConfig.homePageEditUrl )
		|| 'options-reading.php';

	const handleOgImageChange = ( payload ) => {
		update( 'home_og_image', payload?.url || '' );
		if ( payload && typeof payload.id !== 'undefined' ) {
			update( 'home_og_image_id', payload.id || 0 );
		}
	};

	const titleForPreview = settings.home_title || '%site_name% - %tagline%';
	const descForPreview  = settings.home_description || settings.preview_data?.[ '%tagline%' ] || '';

	const showAll     = ! subTabItems;
	const activeTab   = activeItemId || HOME_TAB_IDS.general;
	const showSetting = showAll || activeTab === HOME_TAB_IDS.general;
	const showSocial  = showAll || activeTab === HOME_TAB_IDS.social;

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
					{ headingLabel || __( 'Home Page', 'nexter-extension' ) }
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

			<Alert variant="info" className="nxp-body nxp-items-center">
				{ isBlogIndex
					? __( 'Your front page shows your latest posts, so its SEO is configured here.', 'nexter-extension' )
					: __( 'A static front page is set — its own Nexter SEO meta box takes precedence. These fields apply as a fallback and to the blog posts page.', 'nexter-extension' )
				}
				{ ! isBlogIndex && (
					<>
						{ ' ' }
						<a href={ editUrl }>{ __( 'Edit the front page', 'nexter-extension' ) }</a>
					</>
				) }
			</Alert>

			<Container direction="column" gap="xl" className="nxp-section-cover">
				{ error && <Alert variant="error">{ error }</Alert> }

				{ showSetting && (
					<Container direction="column" gap="20">
						<Container containerType="grid" cols={{ lg: 2, md: 1, sm: 1 }} gap="20">
						<NexterEditorField
							label={ __( 'Homepage Title', 'nexter-extension' ) }
							tooltip={ __( 'Use @ to insert variables like Site Name, Tagline, etc.', 'nexter-extension' ) }
							tooltipPosition="bottom"
							value={ templateForEditor( settings.home_title ) }
							onChange={ ( template ) => update( 'home_title', templateForApi( template ) ) }
							options={ VARIABLE_TOKENS }
							maxLength={ TITLE_MAX }
							resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
						/>
						<NexterEditorField
							label={ __( 'Homepage Meta Description', 'nexter-extension' ) }
							tooltip={ __( 'Use @ to insert variables like Site Name, Tagline, etc.', 'nexter-extension' ) }
							value={ templateForEditor( settings.home_description ) }
							onChange={ ( template ) => update( 'home_description', templateForApi( template ) ) }
							options={ VARIABLE_TOKENS }
							maxLength={ META_DESC_MAX }
							resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
						/>
						</Container>
						<SnippetPreview
							title={ resolveTemplate( titleForPreview, settings.preview_data ) }
							description={ resolveTemplate( descForPreview, settings.preview_data ) }
							url={ settings.preview_data?.[ '%site_url%' ] || '' }
						/>
					</Container>
				) }

				{ showSocial && (
					<Container direction="column" gap="20">
						<Field label={ __( 'Social Title', 'nexter-extension' ) } htmlFor="home_og_title">
							<Input
								id="home_og_title"
								name="home_og_title"
								placeholder={ __( 'Falls back to the homepage title', 'nexter-extension' ) }
								value={ settings.home_og_title || '' }
								onChange={ ( e ) => update( 'home_og_title', e.target.value ) }
							/>
						</Field>
						<Field label={ __( 'Social Description', 'nexter-extension' ) } htmlFor="home_og_description">
							<Textarea
								id="home_og_description"
								name="home_og_description"
								rows={ 3 }
								placeholder={ __( 'Falls back to the homepage meta description', 'nexter-extension' ) }
								value={ settings.home_og_description || '' }
								onChange={ ( e ) => update( 'home_og_description', e.target.value ) }
							/>
						</Field>
						<DragDropImageField
							id="home_og_image"
							name="home_og_image"
							label={ __( 'Social Image', 'nexter-extension' ) }
							tooltip={ __( 'Image used when the homepage is shared on social networks.', 'nexter-extension' ) }
							removeLabel={ __( 'Remove Image', 'nexter-extension' ) }
							previewLabel={ __( 'Preview', 'nexter-extension' ) }
							mediaTitle={ __( 'Choose homepage social image', 'nexter-extension' ) }
							dropTitle={ __( 'Upload Your File', 'nexter-extension' ) }
							dropHint={ __( 'Recommended size: 1200 x 630 px. JPG or PNG supported', 'nexter-extension' ) }
							value={ {
								url:      settings.home_og_image || '',
								filename: ( settings.home_og_image || '' ).split( '/' ).pop() || '',
								filesize: '',
							} }
							onChange={ handleOgImageChange }
						/>
					</Container>
				) }
			</Container>
		</Container>
	);
}
