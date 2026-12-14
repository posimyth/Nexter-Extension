/**
 * Content SEO – Focus Keyword input and Meta Title/Description.
 * Updates Redux only; persistence is via SeoPanel "Save" (partial REST + post meta).
 * Per-post fields use the same @ variable editor as global templates; empty post meta shows global templates; matching global clears meta on save.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { setFocusKeyword, setMetaTitle, setMetaDescription } from '../store/seoStore';
import { TITLE_MAX, META_DESC_MAX } from '../utils/seoScore';
import { NexterEditorField } from './ui/Field';
import { Container, Field, Input } from 'nexter-ui-component';
import { VARIABLE_TOKENS, templateForEditor, templateForApi, matchesGlobalTemplate } from '../utils/seoTemplateVariables';
import { resolveSeoTemplateLive, templateHasVariables } from '../utils/seoPreviewResolve';
import { useLiveSeoPreviewValues } from '../hooks/useLiveSeoPreviewValues';
import MetaPreview from './MetaPreview';

function postMetaTitleHelp( metaTitle, globalTemplate ) {
	if ( globalTemplate && ! metaTitle ) {
		return __( 'Use @ to insert variables. Saves to this post only (does not change global templates). Leave empty to use the global template for this post type.', 'nexter-extension' );
	}
	return __( 'Use @ to insert variables. Saves to this post only (does not change global templates).', 'nexter-extension' );
}

function postMetaDescHelp( metaDescription, globalTemplate ) {
	if ( globalTemplate && ! metaDescription ) {
		return __( 'Use @ to insert variables like Post Excerpt. Saves to this post only (does not change global templates). Leave empty to use the global template for this post type.', 'nexter-extension' );
	}
	return __( 'Use @ to insert variables like Post Excerpt. Saves to this post only (does not change global templates).', 'nexter-extension' );
}

function termMetaTitleHelp( metaTitle, globalTemplate ) {
	if ( globalTemplate && ! metaTitle ) {
		return __( 'Use @ to insert variables. Saves to this taxonomy term only (does not change global templates). Leave empty to use the global-style template with Term Title and site variables.', 'nexter-extension' );
	}
	return __( 'Use @ to insert variables. Saves to this taxonomy term only (does not change global templates).', 'nexter-extension' );
}

function termMetaDescHelp( metaDescription, globalTemplate ) {
	if ( globalTemplate && ! metaDescription ) {
		return __( 'Use @ to insert variables like Term Description. Saves to this taxonomy term only (does not change global templates). Leave empty to use the global-style template.', 'nexter-extension' );
	}
	return __( 'Use @ to insert variables like Term Description. Saves to this taxonomy term only (does not change global templates).', 'nexter-extension' );
}

export default function KeywordAnalyzer() {
	const dispatch = useDispatch();
	const focusKeyword = useSelector( ( state ) => state.seo.focusKeyword );
	const metaTitle = useSelector( ( state ) => state.seo.metaTitle );
	const metaDescription = useSelector( ( state ) => state.seo.metaDescription );
	const defaultMetaTitle = useSelector( ( state ) => state.seo.defaultMetaTitle );
	const defaultMetaDescription = useSelector( ( state ) => state.seo.defaultMetaDescription );
	const globalDefaults = useSelector( ( state ) => state.seo.globalDefaults );
	const postId = useSelector( ( state ) => state.seo.postId );

	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	const isTermArchive = cfg.context === 'term' && cfg.termId && cfg.taxonomy;

	// UI-03/UI-05: resolver replaces %variables% with their live values so the
	// inline character counter reports the same number as the SERP preview.
	const live = useLiveSeoPreviewValues( postId );
	const resolveTemplate = useCallback(
		( template ) => {
			if ( ! template || typeof template !== 'string' ) return '';
			return templateHasVariables( template ) ? resolveSeoTemplateLive( template, live ) : template;
		},
		[ live ]
	);

	const [ localKeyword, setLocalKeyword ] = useState( focusKeyword );

	useEffect( () => {
		setLocalKeyword( focusKeyword );
	}, [ focusKeyword ] );

	const onChangeKeyword = ( e ) => {
		const v = e.target.value;
		setLocalKeyword( v );
		dispatch( setFocusKeyword( v ) );
	};

	const onChangeTitle = ( template ) => {
		const api = templateForApi( template );
		if ( matchesGlobalTemplate( api, globalDefaults.metaTitle ) ) {
			dispatch( setMetaTitle( '' ) );
		} else {
			dispatch( setMetaTitle( api ) );
		}
	};

	const onChangeDesc = ( template ) => {
		const api = templateForApi( template );
		if ( matchesGlobalTemplate( api, globalDefaults.metaDescription ) ) {
			dispatch( setMetaDescription( '' ) );
		} else {
			dispatch( setMetaDescription( api ) );
		}
	};

	const titleForEditor = metaTitle || globalDefaults.metaTitle;
	const descForEditor = metaDescription || globalDefaults.metaDescription;

	return (
		<Container direction="column" gap="md">
			<MetaPreview />
			<NexterEditorField
				id="nxt-seo-meta-title"
				name="nxt_seo_meta_title"
				label={ __( 'SEO Title', 'nexter-extension' ) }
				placeholder={ templateForEditor( globalDefaults.metaTitle ) || templateForEditor( defaultMetaTitle ) || __( 'Meta Title', 'nexter-extension' ) }
				value={ templateForEditor( titleForEditor ) }
				onChange={ onChangeTitle }
				options={ VARIABLE_TOKENS }
				maxLength={ TITLE_MAX }
				resolveTemplate={ resolveTemplate }
				tooltip={ isTermArchive ? termMetaTitleHelp( metaTitle, globalDefaults.metaTitle ) : postMetaTitleHelp( metaTitle, globalDefaults.metaTitle ) }
			/>
			<NexterEditorField
				id="nxt-seo-meta-description"
				name="nxt_seo_meta_description"
				label={ __( 'Meta Description', 'nexter-extension' ) }
				placeholder={ templateForEditor( globalDefaults.metaDescription ) || templateForEditor( defaultMetaDescription ) || __( 'Meta Description', 'nexter-extension' ) }
				value={ templateForEditor( descForEditor ) }
				onChange={ onChangeDesc }
				options={ VARIABLE_TOKENS }
				maxLength={ META_DESC_MAX }
				resolveTemplate={ resolveTemplate }
				tooltip={ isTermArchive ? termMetaDescHelp( metaDescription, globalDefaults.metaDescription ) : postMetaDescHelp( metaDescription, globalDefaults.metaDescription ) }
			/>
			<Field label={ __( 'Focus Keyword', 'nexter-extension' ) } htmlFor="nxt-seo-focus-keyword">
				<Input
					id="nxt-seo-focus-keyword"
					name="nxt_seo_focus_keyword"
					placeholder={ __( 'Enter Focus Keyword', 'nexter-extension' ) }
					value={ localKeyword }
					onChange={ onChangeKeyword }
				/>
			</Field>
		</Container>
	);
}
