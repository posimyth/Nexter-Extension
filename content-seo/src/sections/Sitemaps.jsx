/**
 * Content SEO – Sitemap options.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings, regenerateSitemap } from '../api/settingsApi';
import Toast from '../components/ui/Toast';
import { Button, Spinner, Container, Checkbox, Tooltip } from 'nexter-ui-component';

function getConfig() {
	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	return {
		postTypes: cfg.postTypes || [],
		taxonomies: cfg.taxonomies || [],
	};
}

const RegenerateIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
		<polyline points="23 4 23 10 17 10" />
		<polyline points="1 20 1 14 7 14" />
		<path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
	</svg>
);

/** A bordered checkbox card with an optional tooltip info icon on the right. */
function SitemapCheckbox( { label, tooltip, checked, disabled = false, onChange } ) {
	return (
		<Container
			className="nxp-border nxp-rounded-md nxp-p-12"
			justify="between"
			align="center"
			gap="sm"
		>
			<Checkbox label={ label } checked={ !! checked } disabled={ disabled } onChange={ onChange } />
			{ tooltip && (
				<Tooltip content={ tooltip } position="left" />
			) }
		</Container>
	);
}

const ViewLink = ( { url, children } ) => (
	<>
		{ ' ' }
		<a href={ url } target="_blank" rel="noopener noreferrer" className="nxp-text-primary" style={ { textDecoration: 'none' } }>
			{ children }
		</a>
	</>
);

export default function Sitemaps( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ regenerating, setRegenerating ] = useState( false );
	const [ showToast, setShowToast ] = useState( false );

	useEffect( () => {
		getSettings().then( setSettings ).finally( () => setLoading( false ) );
	}, [] );

	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );
	const save = () => { setSaving( true ); updateSettings( settings ).finally( () => setSaving( false ) ); };

	const handleRegenerate = () => {
		setRegenerating( true );
		regenerateSitemap()
			.then( () => {
				setRegenerating( false );
				setShowToast( true );
			} )
			.catch( () => setRegenerating( false ) );
	};

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	const config = getConfig();
	const sitemapUrl = settings.sitemap_url || '';
	const sitemapVideoUrl = settings.sitemap_video_url || '';
	const sitemapNewsUrl = settings.sitemap_news_url || '';
	const sitemapHtmlUrl = settings.sitemap_html_url || '';
	const excludePostTypes = settings.sitemap_exclude_post_types || {};
	const excludeTaxonomies = settings.sitemap_exclude_taxonomies || {};
	const isXmlEnabled = !! settings.enable_xml_sitemap;
	const setExclude = ( key, slug, checked ) => {
		const prev = settings[ key ] || {};
		update( key, { ...prev, [ slug ]: checked } );
	};

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container
				className="nxp-section-cover nxp-sticky"
				justify="between"
				align="center"
				wrap="wrap"
				gap="md"
			>
				<h3 className="nxp-subheading">{ headingLabel || __( 'Sitemaps', 'nexter-extension' ) }</h3>
				<Container gap="20" align="center" wrap="wrap">
					<Button
						variant="secondary"
						onClick={ handleRegenerate }
						loading={ regenerating }
						disabled={ regenerating || ! isXmlEnabled }
					>
						{ ! regenerating && <RegenerateIcon /> }
						{ regenerating ? __( 'Regenerating…', 'nexter-extension' ) : __( 'Regenerate', 'nexter-extension' ) }
					</Button>
					<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
						{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
					</Button>
				</Container>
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

			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				<Toast
					visible={ showToast }
					onDismiss={ () => setShowToast( false ) }
					title={ __( 'Sitemap Updated', 'nexter-extension' ) }
					message={ __( 'Your sitemap has been regenerated. Refresh the sitemap URL to see the latest changes.', 'nexter-extension' ) }
					variant="success"
					showSpinner={ false }
				/>

					<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
						<div className="nxp-subheading">{ __( 'XML', 'nexter-extension' ) }</div>
					</Container>
					<Container containerType="grid" cols={ { md: 3, sm: 2 } } wrap="wrap" gap="md" align="stretch"  className='nxp-p-16'>
						<SitemapCheckbox
							label={ __( 'Enable XML Sitemap', 'nexter-extension' ) }
							tooltip={
								<>
									{ __( 'Generate an XML sitemap at your site URL. Helps search engines discover and index your pages.', 'nexter-extension' ) }
									{ sitemapUrl && <ViewLink url={ sitemapUrl }>{ __( 'View XML Sitemap', 'nexter-extension' ) }</ViewLink> }
								</>
							}
							checked={ settings.enable_xml_sitemap }
							onChange={ ( next ) => update( 'enable_xml_sitemap', next ) }
						/>
						<SitemapCheckbox
							label={ __( 'Include Images', 'nexter-extension' ) }
							tooltip={ __( 'Add image URLs to the sitemap so search engines can index them for image search.', 'nexter-extension' ) }
							checked={ settings.sitemap_include_images }
							disabled={ ! isXmlEnabled }
							onChange={ ( next ) => update( 'sitemap_include_images', next ) }
						/>
						<SitemapCheckbox
							label={ __( 'Human-Readable Stylesheet', 'nexter-extension' ) }
							tooltip={ __( 'Attach a styled (XSLT) view so the sitemap is easy to browse in a web browser. Search engines ignore it.', 'nexter-extension' ) }
							checked={ settings.sitemap_stylesheet }
							disabled={ ! isXmlEnabled }
							onChange={ ( next ) => update( 'sitemap_stylesheet', next ) }
						/>
						<SitemapCheckbox
							label={ __( 'Video Sitemap', 'nexter-extension' ) }
							tooltip={
								<>
									{ __( 'Include video content for better indexing in video search results.', 'nexter-extension' ) }
									{ settings.enable_video_sitemap && sitemapVideoUrl && <ViewLink url={ sitemapVideoUrl }>{ __( 'View Video Sitemap', 'nexter-extension' ) }</ViewLink> }
								</>
							}
							checked={ settings.enable_video_sitemap }
							disabled={ ! isXmlEnabled }
							onChange={ ( next ) => update( 'enable_video_sitemap', next ) }
						/>
						<SitemapCheckbox
							label={ __( 'HTML Sitemap', 'nexter-extension' ) }
							tooltip={
								<>
									{ __( 'Generate a human-readable sitemap page for visitors.', 'nexter-extension' ) }
									{ settings.enable_html_sitemap && sitemapHtmlUrl && <ViewLink url={ sitemapHtmlUrl }>{ __( 'View HTML Sitemap', 'nexter-extension' ) }</ViewLink> }
								</>
							}
							checked={ settings.enable_html_sitemap }
							disabled={ ! isXmlEnabled }
							onChange={ ( next ) => update( 'enable_html_sitemap', next ) }
						/>
						<SitemapCheckbox
							label={ __( 'News Sitemap', 'nexter-extension' ) }
							tooltip={
								<>
									{ __( 'Create a news sitemap for Google News and similar services.', 'nexter-extension' ) }
									{ settings.enable_news_sitemap && sitemapNewsUrl && <ViewLink url={ sitemapNewsUrl }>{ __( 'View News Sitemap', 'nexter-extension' ) }</ViewLink> }
								</>
							}
							checked={ settings.enable_news_sitemap }
							disabled={ ! isXmlEnabled }
							onChange={ ( next ) => update( 'enable_news_sitemap', next ) }
						/>
					
				</Container>
			</Container>
			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				{ config.postTypes.length > 0 && (
					<>
					<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
						<div className="nxp-subheading">{ __( 'Exclude Post Types', 'nexter-extension' ) }</div>
					</Container>
					<Container containerType="grid" cols={ { md: 3, sm: 2 } } wrap="wrap" gap="md" align="stretch" className='nxp-p-16'>
						{ config.postTypes.map( ( pt ) => (
							<SitemapCheckbox
								key={ pt.slug }
								label={ pt.label }
								tooltip={ __( 'Exclude', 'nexter-extension' ) + ' ' + pt.label + ' ' + __( 'from the sitemap.', 'nexter-extension' ) }
								checked={ !! excludePostTypes[ pt.slug ] }
								disabled={ ! isXmlEnabled }
								onChange={ ( next ) => setExclude( 'sitemap_exclude_post_types', pt.slug, next ) }
							/>
						) ) }
					</Container>
					</>
				) }
			</Container>
			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				{ config.taxonomies.length > 0 && (
					<>
					<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
						<div className="nxp-subheading">{ __( 'Exclude Taxonomies', 'nexter-extension' ) }</div>
					</Container>
						<Container containerType="grid" cols={ { md: 3, sm: 2 } } wrap="wrap" gap="md" align="stretch" className='nxp-p-16'>
							{ config.taxonomies.map( ( tax ) => (
								<SitemapCheckbox
									key={ tax.slug }
									label={ tax.label }
									tooltip={ __( 'Exclude', 'nexter-extension' ) + ' ' + tax.label + ' ' + __( 'from the sitemap.', 'nexter-extension' ) }
									checked={ !! excludeTaxonomies[ tax.slug ] }
									disabled={ ! isXmlEnabled }
									onChange={ ( next ) => setExclude( 'sitemap_exclude_taxonomies', tax.slug, next ) }
								/>
							) ) }
						</Container>
					</>
				) }
			</Container>
		</Container>
	);
}
