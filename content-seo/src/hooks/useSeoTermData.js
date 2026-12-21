/**
 * Load SEO data for a taxonomy term (REST /seo/term/{id}?taxonomy=).
 * Does not auto-fetch; call load() when the panel opens (lazy load on icon click).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */


import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { __ } from '../utils/i18n';
import { setSeoData, setLoading, setError, setPostId, setSeoBaseline } from '../store/seoStore';
import { fetchSeoTermData } from '../api/seoApi';
import { snapshotFromSeoResponse } from '../utils/seoPayload';

/**
 * @param {number} termId
 * @param {string} taxonomy
 * @returns {{ load: () => Promise<void> }}
 */
export function useSeoTermData( termId, taxonomy ) {
	const dispatch = useDispatch();

	const load = useCallback( () => {
		if ( ! termId || ! taxonomy ) {
			return Promise.resolve();
		}
		dispatch( setLoading( true ) );
		dispatch( setError( null ) );
		return fetchSeoTermData( termId, taxonomy )
			.then( ( res ) => {
				const gd = res?.global_default;
				const inherited = Array.isArray( res?.schema_inherited_rows ) ? res.schema_inherited_rows : [];
				const custom = !! res?.schema_post_custom;
				const postRows = Array.isArray( res?.schema_post_rows ) ? res.schema_post_rows : [];
				const displayRows = ( () => {
					try {
						return JSON.parse( JSON.stringify( custom ? postRows : inherited ) );
					} catch {
						return [];
					}
				} )();
				dispatch( setSeoData( {
					focusKeyword: res?.focus_keyword ?? '',
					metaTitle: res?.meta_title ?? '',
					metaDescription: res?.meta_description ?? '',
					defaultMetaTitle: res?.default_meta_title ?? '',
					defaultMetaDescription: res?.default_meta_description ?? '',
					seoScore: res?.seo_score ?? 0,
					readabilityScore: res?.readability_score ?? 0,
					keywordDensity: res?.keyword_density ?? 0,
					seoChecklist: res?.checklist ?? [],
					suggestions: res?.suggestions ?? [],
					fb_title: res?.fb_title ?? '',
					fb_description: res?.fb_description ?? '',
					fb_image: res?.fb_image ?? '',
					tw_title: res?.tw_title ?? '',
					tw_description: res?.tw_description ?? '',
					tw_image: res?.tw_image ?? '',
					noindex: res?.noindex ?? false,
					nofollow: res?.nofollow ?? false,
					noarchive: res?.noarchive ?? false,
					canonical_url: res?.canonical_url ?? '',
					schema_type: res?.schema_type ?? '',
					schemaPostCustom: custom,
					schemaPostRows: displayRows,
					schemaInheritedRows: ( () => {
						try {
							return JSON.parse( JSON.stringify( inherited ) );
						} catch {
							return [];
						}
					} )(),
					schemaTypes: res?.schema_types ?? {},
					schemaVariables: res?.schema_variables ?? {},
					schemaFieldDefinitions: res?.schema_field_definitions ?? {},
					globalDefaults: {
						metaTitle: gd?.meta_title ?? '',
						metaDescription: gd?.meta_description ?? '',
						fbTitle: gd?.fb_title ?? '',
						fbDescription: gd?.fb_description ?? '',
						twTitle: gd?.tw_title ?? '',
						twDescription: gd?.tw_description ?? '',
						socialImage: gd?.social_image ?? '',
					},
				} ) );
				dispatch( setSeoBaseline( snapshotFromSeoResponse( res ) ) );
				dispatch( setPostId( 0 ) );
			} )
			.catch( ( err ) => dispatch( setError( err.message || __( 'Failed to load' ) ) ) )
			.finally( () => dispatch( setLoading( false ) ) );
	}, [ termId, taxonomy, dispatch ] );

	return { load };
}
