/**
 * Content SEO – General settings (title/description templates, variables).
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
	Segmented,
	Container,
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

export default function General( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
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

	const titleForPreview = settings.meta_title_template || '%post_title% - %site_name% - %tagline%';
	const descForPreview  = settings.meta_description_template || '%post_excerpt%';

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
					{ headingLabel || __( 'Meta Template', 'nexter-extension' ) }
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

				<Container direction="column" gap="20">
					<Container direction="row" gap="20" className="nxp-w-full nxp-sm-flex-wrap">
					<NexterEditorField
						label={ __( 'Search Engine Title', 'nexter-extension' ) }
						tooltip={ __( 'Use @ to insert variables like Post Title, Site Name, etc.', 'nexter-extension' ) }
						tooltipPosition="bottom"
						value={ templateForEditor( settings.meta_title_template ) }
						onChange={ ( template ) => update( 'meta_title_template', templateForApi( template ) ) }
						options={ VARIABLE_TOKENS }
						maxLength={ TITLE_MAX }
						resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
					/>
					<NexterEditorField
						label={ __( 'Search Engine Description', 'nexter-extension' ) }
						tooltip={ __( 'The default meta description shown in search-engine results for posts and pages. Use @ to insert variables like Post Excerpt.', 'nexter-extension' ) }
						value={ templateForEditor( settings.meta_description_template ) }
						onChange={ ( template ) => update( 'meta_description_template', templateForApi( template ) ) }
						options={ VARIABLE_TOKENS }
						maxLength={ META_DESC_MAX }
						resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
					/>
					</Container>
					{ settings.meta_title_template
						&& ! /%(post_title|post\.title|title|term_title)%/i.test( settings.meta_title_template ) && (
						<Alert variant="warning">
							{ __( 'Your title template has no per-page token, so every page would render the same title (a duplicate-title SEO problem). Add the Post Title token — type @ and choose “Post Title” — so each page gets a unique title.', 'nexter-extension' ) }
						</Alert>
					) }
					<SnippetPreview
						title={ resolveTemplate( titleForPreview, settings.preview_data ) }
						description={ resolveTemplate( descForPreview, settings.preview_data ) }
						url={ settings.preview_data?.[ '%post_url%' ] || '' }
					/>
				</Container>
			</Container>
		</Container>
	);
}
