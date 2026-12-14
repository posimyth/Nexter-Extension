/**
 * Content SEO – Archive SEO (author/date disable, redirect).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { NexterEditorField } from '../components/ui/Field';
import { TITLE_MAX, META_DESC_MAX } from '../utils/seoScore';
import { VARIABLE_TOKENS, templateForEditor, templateForApi } from '../utils/seoTemplateVariables';
import {
	Button,
	Spinner,
	Container,
	FeatureToggleCard,
	Separator,
	Alert,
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

const ARCHIVE_FIELDS = [
	{
		key: 'disable_author_archives',
		title: __( 'Disable Author Archives', 'nexter-extension' ),
		description: __(
			'Author archive pages list posts by each author. On single-author sites they duplicate your blog and dilute SEO. Enable redirect below to send visitors to your homepage.',
			'nexter-extension'
		),
	},
	{
		key: 'disable_date_archives',
		title: __( 'Disable Date Archives', 'nexter-extension' ),
		description: __(
			'WordPress creates archive pages for each month and year. These often add little value and can create duplicate content. Enable redirect below to send visitors to your homepage.',
			'nexter-extension'
		),
	},
	{
		key: 'disable_category_archives',
		title: __( 'Disable Category Archives', 'nexter-extension' ),
		description: __(
			'Category archive pages list posts in each category. Disable them if your categories duplicate other listings. Enable redirect below to send visitors to your homepage.',
			'nexter-extension'
		),
	},
	{
		key: 'disable_tag_archives',
		title: __( 'Disable Tag Archives', 'nexter-extension' ),
		description: __(
			'Tag archive pages list posts per tag and can create thin, duplicate content. Enable redirect below to send visitors to your homepage.',
			'nexter-extension'
		),
	},
	{
		key: 'redirect_archives_to_home',
		title: __( 'Redirect to Homepage', 'nexter-extension' ),
		description: __(
			'Redirect disabled author, date, category and tag archives to your homepage instead of showing a 404 page.',
			'nexter-extension'
		),
	},
];

export default function Archives( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );

	const save = () => {
		setSaving( true );
		updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } );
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
					{ headingLabel || __( 'Archives', 'nexter-extension' ) }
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

			<Container direction="column" gap="20" className="nxp-section-cover">
				<Container containerType="grid" cols={{ lg: 2, md: 1, sm: 1 }} gap="20">
				<NexterEditorField
					label={ __( 'Archive Title Template', 'nexter-extension' ) }
					tooltip={ __( 'Title for category, tag, author and date archives. Use @ to insert variables — Term Title adapts to each archive type.', 'nexter-extension' ) }
					tooltipPosition="bottom"
					value={ templateForEditor( settings.archive_title_template ) }
					onChange={ ( template ) => update( 'archive_title_template', templateForApi( template ) ) }
					options={ VARIABLE_TOKENS }
					maxLength={ TITLE_MAX }
					resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
				/>
				<NexterEditorField
					label={ __( 'Archive Description Template', 'nexter-extension' ) }
					tooltip={ __( 'Meta description for archive pages.', 'nexter-extension' ) }
					value={ templateForEditor( settings.archive_description_template ) }
					onChange={ ( template ) => update( 'archive_description_template', templateForApi( template ) ) }
					options={ VARIABLE_TOKENS }
					maxLength={ META_DESC_MAX }
					resolveTemplate={ ( tpl ) => resolveTemplate( tpl, settings.preview_data ) }
				/>
				</Container>
			</Container>
			<Container containerType='grid' cols='2' gap="20" role="tabpanel">
				{ ARCHIVE_FIELDS.map( ( { key, title, description } ) => (
					<FeatureToggleCard
						key={ key }
						title={ title }
						description={ description }
						isEnabled={ !! settings[ key ] }
						onChange={ ( e ) => update( key, e.target.checked ) }
					/>
				) ) }
			</Container>
		</Container>
	);
}
