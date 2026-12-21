/**
 * Content SEO – On-page Social & Advanced (Facebook, X, noindex, canonical, schema).
 * Updates Redux only; persistence via SeoPanel Save (partial REST).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { setSeoData } from '../store/seoStore';
import { NexterEditorField } from './ui/Field';
import { Container, Segmented, Field, Input, Checkbox, DragDropImageField } from 'nexter-ui-component';
import { VARIABLE_TOKENS, templateForEditor, templateForApi, matchesGlobalTemplate } from '../utils/seoTemplateVariables';
import { getEditorPermalinkFallback, resolveSeoTemplateLive, templateHasVariables } from '../utils/seoPreviewResolve';
import { useLiveSeoPreviewValues } from '../hooks/useLiveSeoPreviewValues';
import FacebookPreview from './FacebookPreview';
import XPreview from './XPreview';

const SOCIAL_EDITOR_HELP = __( 'Use @ to insert variables. Saves to this post only.', 'nexter-extension' );

const SOCIAL_TABS = [
	{ id: 'facebook', label: __( 'Facebook', 'nexter-extension' ) },
	{ id: 'x', label: __( 'X', 'nexter-extension' ) },
];

function imageFieldValue( url ) {
	if ( ! url ) {
		return { url: '', filename: '', filesize: '' };
	}
	const filename = url.split( '/' ).pop()?.split( '?' )[ 0 ] || '';
	return { url, filename, filesize: '' };
}

function resolvePreviewLine( raw, globalRaw, live, fallbackPlain ) {
	const s = raw || globalRaw || '';
	if ( ! s ) {
		return fallbackPlain || '';
	}
	return templateHasVariables( s ) ? resolveSeoTemplateLive( s, live ) : s;
}

function previewHostname( url ) {
	if ( ! url || typeof url !== 'string' ) {
		return '';
	}
	try {
		return new URL( url ).hostname;
	} catch {
		return '';
	}
}

function useLocalFromRedux() {
	const state = useSelector( ( s ) => s.seo );
	const [ local, setLocal ] = useState( {
		fbTitle: '', fbDescription: '', fbImage: '',
		twTitle: '', twDescription: '', twImage: '',
		noindex: false, nofollow: false, noarchive: false,
		canonicalUrl: '', schemaType: '',
	} );

	useEffect( () => {
		setLocal( {
			fbTitle: state.fbTitle ?? '',
			fbDescription: state.fbDescription ?? '',
			fbImage: state.fbImage ?? '',
			twTitle: state.twTitle ?? '',
			twDescription: state.twDescription ?? '',
			twImage: state.twImage ?? '',
			noindex: !! state.noindex,
			nofollow: !! state.nofollow,
			noarchive: !! state.noarchive,
			canonicalUrl: state.canonicalUrl ?? '',
			schemaType: state.schemaType ?? '',
		} );
	}, [ state.fbTitle, state.fbDescription, state.fbImage, state.twTitle, state.twDescription, state.twImage, state.noindex, state.nofollow, state.noarchive, state.canonicalUrl, state.schemaType ] );

	return [ local, setLocal ];
}

function dispatchSocialAdvanced( dispatch, L ) {
	dispatch( setSeoData( {
		fb_title: L.fbTitle,
		fb_description: L.fbDescription,
		fb_image: L.fbImage,
		tw_title: L.twTitle,
		tw_description: L.twDescription,
		tw_image: L.twImage,
		noindex: L.noindex,
		nofollow: L.nofollow,
		noarchive: L.noarchive,
		canonical_url: L.canonicalUrl,
		schema_type: L.schemaType,
	} ) );
}

/** Social fields only (Facebook / X) with tabs + previews. */
export function SeoSocialSection() {
	const dispatch = useDispatch();
	const [ local, setLocal ] = useLocalFromRedux();
	const globalDefaults = useSelector( ( s ) => s.seo.globalDefaults );
	const postId = useSelector( ( s ) => s.seo.postId );
	const [ socialTab, setSocialTab ] = useState( 'facebook' );
	const live = useLiveSeoPreviewValues( postId );

	const push = useCallback( ( overrides ) => {
		setLocal( ( prev ) => {
			const L = { ...prev, ...overrides };
			dispatchSocialAdvanced( dispatch, L );
			return L;
		} );
	}, [ dispatch ] );

	const fbTitleVal = local.fbTitle || globalDefaults.fbTitle;
	const fbDescVal = local.fbDescription || globalDefaults.fbDescription;
	const twTitleVal = local.twTitle || globalDefaults.twTitle;
	const twDescVal = local.twDescription || globalDefaults.twDescription;

	const globalImg = globalDefaults.socialImage || '';
	// Preview fallback order must match get_post_social_image() on the front end: per-post
	// override → featured image → global default. Previously this skipped straight to the
	// global default, so the preview showed the wrong image whenever a post had a featured
	// image but no explicit Facebook/X override — even though the real og:image was correct.
	const featuredImg = live.featured_image_url || '';
	const fbPreviewTitle = resolvePreviewLine( local.fbTitle, globalDefaults.fbTitle, live, live.post_title );
	const fbPreviewDesc = resolvePreviewLine( local.fbDescription, globalDefaults.fbDescription, live, live.post_excerpt );
	const twPreviewTitle = resolvePreviewLine( local.twTitle, globalDefaults.twTitle, live, live.post_title );
	const twPreviewDesc = resolvePreviewLine( local.twDescription, globalDefaults.twDescription, live, live.post_excerpt );
	const previewDomain = previewHostname( live.post_url );

	const onFbImageChange = ( payload ) => {
		const url = payload?.url || '';
		push( { fbImage: matchesGlobalTemplate( url, globalImg ) ? '' : url } );
	};
	const onTwImageChange = ( payload ) => {
		const url = payload?.url || '';
		push( { twImage: matchesGlobalTemplate( url, globalImg ) ? '' : url } );
	};

	return (
		<Container direction="column" gap="md">
			<Segmented
				options={ SOCIAL_TABS.map( ( tab ) => ( { value: tab.id, label: tab.label } ) ) }
				value={ socialTab }
				onChange={ setSocialTab }
			/>

			{ socialTab === 'facebook' && (
				<Container direction="column" gap="md" role="tabpanel">
					<FacebookPreview
						image={ local.fbImage }
						fallbackImage={ featuredImg || globalImg }
						domain={ previewDomain }
						title={ fbPreviewTitle }
						description={ fbPreviewDesc }
						postUrl={ live.post_url }
						postId={ postId }
					/>
					<NexterEditorField
						id="nxt-seo-fb-title"
						name="nxt_seo_fb_title"
						label={ __( 'Facebook Title', 'nexter-extension' ) }
						placeholder={ templateForEditor( globalDefaults.fbTitle ) || __( 'Override for Facebook', 'nexter-extension' ) }
						value={ templateForEditor( fbTitleVal ) }
						onChange={ ( template ) => {
							const api = templateForApi( template );
							push( { fbTitle: matchesGlobalTemplate( api, globalDefaults.fbTitle ) ? '' : api } );
						} }
						options={ VARIABLE_TOKENS }
						help={ SOCIAL_EDITOR_HELP }
					/>
					<NexterEditorField
						id="nxt-seo-fb-description"
						name="nxt_seo_fb_description"
						label={ __( 'Facebook Description', 'nexter-extension' ) }
						placeholder={ templateForEditor( globalDefaults.fbDescription ) || __( 'Facebook description', 'nexter-extension' ) }
						value={ templateForEditor( fbDescVal ) }
						onChange={ ( template ) => {
							const api = templateForApi( template );
							push( { fbDescription: matchesGlobalTemplate( api, globalDefaults.fbDescription ) ? '' : api } );
						} }
						options={ VARIABLE_TOKENS }
						help={ SOCIAL_EDITOR_HELP }
					/>
					
					{ /* UI-08: use the WordPress media DragDropImageField (matches the
					     Default Social Image picker in global Social settings) instead
					     of the raw-file-input style ImageField. */ }
					<DragDropImageField
						id="nxt-seo-fb-image"
						name="nxt_seo_fb_image"
						label={ __( 'Facebook image', 'nexter-extension' ) }
						help={ __( 'Shown when sharing on Facebook. Leave empty to use the Content SEO global default image.', 'nexter-extension' ) }
						removeLabel={ __( 'Remove Image', 'nexter-extension' ) }
						previewLabel={ __( 'Preview', 'nexter-extension' ) }
						mediaTitle={ __( 'Choose Facebook image', 'nexter-extension' ) }
						dropTitle={ __( 'Upload Your File', 'nexter-extension' ) }
						dropHint={ __( 'Recommended size: 1200 x 630 px. JPG or PNG supported', 'nexter-extension' ) }
						value={ imageFieldValue( local.fbImage ) }
						onChange={ onFbImageChange }
					/>
				</Container>
			) }

			{ socialTab === 'x' && (
				<Container direction="column" gap="md" role="tabpanel">
					<XPreview
						image={ local.twImage }
						fallbackImage={ local.fbImage || featuredImg || globalImg }
						domain={ previewDomain }
						title={ twPreviewTitle }
						description={ twPreviewDesc }
					/>
					<NexterEditorField
						id="nxt-seo-tw-title"
						name="nxt_seo_tw_title"
						label={ __( 'X Title', 'nexter-extension' ) }
						placeholder={ templateForEditor( globalDefaults.twTitle ) || __( 'Override for X', 'nexter-extension' ) }
						value={ templateForEditor( twTitleVal ) }
						onChange={ ( template ) => {
							const api = templateForApi( template );
							push( { twTitle: matchesGlobalTemplate( api, globalDefaults.twTitle ) ? '' : api } );
						} }
						options={ VARIABLE_TOKENS }
						help={ SOCIAL_EDITOR_HELP }
					/>
					<NexterEditorField
						id="nxt-seo-tw-description"
						name="nxt_seo_tw_description"
						label={ __( 'X Description', 'nexter-extension' ) }
						placeholder={ templateForEditor( globalDefaults.twDescription ) || __( 'X description', 'nexter-extension' ) }
						value={ templateForEditor( twDescVal ) }
						onChange={ ( template ) => {
							const api = templateForApi( template );
							push( { twDescription: matchesGlobalTemplate( api, globalDefaults.twDescription ) ? '' : api } );
						} }
						options={ VARIABLE_TOKENS }
						help={ SOCIAL_EDITOR_HELP }
					/>
					{ /* UI-08: same DragDropImageField swap for X/Twitter image. */ }
					<DragDropImageField
						id="nxt-seo-tw-image"
						name="nxt_seo_tw_image"
						label={ __( 'X image', 'nexter-extension' ) }
						help={ __( 'Card image for X. Leave empty to use the Facebook image or global default.', 'nexter-extension' ) }
						removeLabel={ __( 'Remove Image', 'nexter-extension' ) }
						previewLabel={ __( 'Preview', 'nexter-extension' ) }
						mediaTitle={ __( 'Choose X image', 'nexter-extension' ) }
						dropTitle={ __( 'Upload Your File', 'nexter-extension' ) }
						dropHint={ __( 'Recommended size: 1200 x 675 px. JPG or PNG supported', 'nexter-extension' ) }
						value={ imageFieldValue( local.twImage ) }
						onChange={ onTwImageChange }
					/>
				</Container>
			) }
		</Container>
	);
}

/** Robots, canonical, schema type. */
export function SeoAdvancedSection() {
	const dispatch = useDispatch();
	const [ local, setLocal ] = useLocalFromRedux();
	const postId = useSelector( ( s ) => s.seo.postId );
	const live = useLiveSeoPreviewValues( postId );
	const postUrl = ( live.post_url || getEditorPermalinkFallback( postId ) || '' ).trim();

	const push = useCallback( ( overrides ) => {
		setLocal( ( prev ) => {
			const L = { ...prev, ...overrides };
			dispatchSocialAdvanced( dispatch, L );
			return L;
		} );
	}, [ dispatch ] );

	return (
		<Container direction="column" gap="md">
			<Container containerType='grid' cols='3' wrap="wrap" gap="md" align="center" role="group" aria-label={ __( 'Robots directives', 'nexter-extension' ) }>
				<Container justify='between' align='center' className='nxp-border nxp-rounded-md nxp-p-12 nxp-py-8'>
				<Checkbox
					label={ __( 'No Index', 'nexter-extension' ) }
					checked={ local.noindex }
					onChange={ ( next ) => push( { noindex: next } ) }
				/>
				</Container>
				<Container justify='between' align='center' className='nxp-border nxp-rounded-md nxp-p-12 nxp-py-8'>
				<Checkbox
					label={ __( 'No Follow', 'nexter-extension' ) }
					checked={ local.nofollow }
					onChange={ ( next ) => push( { nofollow: next } ) }
				/>
				</Container>
				<Container justify='between' align='center' className='nxp-border nxp-rounded-md nxp-p-12 nxp-py-8'>
				<Checkbox
					label={ __( 'No Archive', 'nexter-extension' ) }
					checked={ local.noarchive }
					onChange={ ( next ) => push( { noarchive: next } ) }
				/>
				</Container>
			</Container>
			<Field label={ __( 'Canonical URL', 'nexter-extension' ) } htmlFor="nxt-seo-canonical-url">
				<Input
					id="nxt-seo-canonical-url"
					name="nxt_seo_canonical_url"
					type="url"
					placeholder={ postUrl || 'https://' }
					value={ local.canonicalUrl }
					onChange={ ( e ) => {
						const v = e.target.value;
						push( { canonicalUrl: v.trim() === '' ? '' : v } );
					} }
				/>
			</Field>
		</Container>
	);
}