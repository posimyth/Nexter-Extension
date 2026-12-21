/**
 * SEO - Technical - Sitemaps.
 *
 * One switch for the XML sitemap, which everything else here depends on, then
 * what goes in it. Content choices are asked as "include" - ticking what you
 * want listed - rather than the old "exclude" boxes, which read backwards. They
 * are still stored as exclusions, so nothing about the saved data changes.
 */
import React, { useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { NxCheckCard } from '../../../components/nx-form';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { seoConfig } from '../seo-state';
import useSeoSettings from '../parts/use-seo-settings';
import { regenerateSitemap } from '../seo-api';

const ViewLink = ( { url, enabled, label } ) => ( url && enabled
	? <NxButton size="sm" variant="plain" href={ url } target="_blank" iconEnd={ <NxIcon.external size={ 14 } /> }>{ label || __( 'View', 'nexter-extension' ) }</NxButton>
	: null );

const Sitemaps = () => {
	const { toast } = useSeo();
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const [ regenerating, setRegenerating ] = useState( false );

	const cfg = seoConfig() || {};
	const postTypes = cfg.postTypes || [];
	const taxonomies = cfg.taxonomies || [];
	const on = !! settings.enable_xml_sitemap;

	const regenerate = () => {
		setRegenerating( true );
		regenerateSitemap()
			.then( () => toast( { tone: 'success', title: __( 'Sitemap rebuilt', 'nexter-extension' ), body: __( 'Search engines get the new version the next time they fetch it.', 'nexter-extension' ) } ) )
			.catch( ( e ) => toast( { tone: 'error', title: __( 'Could not rebuild the sitemap', 'nexter-extension' ), body: e?.message } ) )
			.finally( () => setRegenerating( false ) );
	};

	const toggle = ( key, label, extra ) => (
		<NxSwitch checked={ !! settings[ key ] } disabled={ ! on } onChange={ ( v ) => update( key, v ) } label={ label } { ...extra } />
	);

	const include = ( mapKey, slug, yes ) => update( mapKey, { ...( settings[ mapKey ] || {} ), [ slug ]: ! yes } );

	const includeGrid = ( items, mapKey ) => (
		<div className="nxt_check_grid">
			{ items.map( ( it ) => (
				<NxCheckCard
					key={ it.slug }
					label={ it.label }
					checked={ ! ( settings[ mapKey ] || {} )[ it.slug ] }
					disabled={ ! on }
					onChange={ ( v ) => include( mapKey, it.slug, v ) }
				/>
			) ) }
		</div>
	);

	const actions = (
		<>
			{ on && settings.sitemap_url &&
				<NxButton href={ settings.sitemap_url } target="_blank" iconEnd={ <NxIcon.external size={ 16 } /> }>
					{ __( 'View sitemap', 'nexter-extension' ) }
				</NxButton>
			}
			<NxButton icon={ regenerating ? null : <NxIcon.refresh size={ 18 } /> } loading={ regenerating } disabled={ ! on || loading } onClick={ regenerate }>
				{ __( 'Rebuild', 'nexter-extension' ) }
			</NxButton>
		</>
	);

	return (
		<SeoPage narrow actions={ actions }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 4 } />
				: (
					<>
						<NxSettingsGroup title={ __( 'XML sitemap', 'nexter-extension' ) }>
							<NxSettingRow
								label={ __( 'Generate an XML sitemap', 'nexter-extension' ) }
								description={ __( 'A list of your pages for search engines, so new and updated content is found quickly.', 'nexter-extension' ) }
								control={ <NxSwitch checked={ on } onChange={ ( v ) => update( 'enable_xml_sitemap', v ) } label={ __( 'Generate an XML sitemap', 'nexter-extension' ) } /> }
							/>
							<NxSettingRow
								label={ __( 'Include images', 'nexter-extension' ) }
								description={ __( 'Lists each page’s images, for image search.', 'nexter-extension' ) }
								disabled={ ! on }
								control={ toggle( 'sitemap_include_images', __( 'Include images', 'nexter-extension' ) ) }
							/>
							<NxSettingRow
								label={ __( 'Readable in a browser', 'nexter-extension' ) }
								description={ __( 'Styles the sitemap so people can browse it. Search engines ignore the styling.', 'nexter-extension' ) }
								disabled={ ! on }
								control={ toggle( 'sitemap_stylesheet', __( 'Readable in a browser', 'nexter-extension' ) ) }
							/>
						</NxSettingsGroup>

						{ ! on &&
							<Alert variant="info">{ __( 'Turn on the XML sitemap to choose what it includes and to add the other sitemaps.', 'nexter-extension' ) }</Alert>
						}

						<NxSettingsGroup title={ __( 'More sitemaps', 'nexter-extension' ) } description={ __( 'Specialised lists for video results, Google News and visitors.', 'nexter-extension' ) }>
							{ [
								{ key: 'enable_video_sitemap', url: settings.sitemap_video_url, label: __( 'Video sitemap', 'nexter-extension' ), description: __( 'Helps your videos appear in video results.', 'nexter-extension' ) },
								{ key: 'enable_news_sitemap', url: settings.sitemap_news_url, label: __( 'News sitemap', 'nexter-extension' ), description: __( 'For sites published in Google News.', 'nexter-extension' ) },
								{ key: 'enable_html_sitemap', url: settings.sitemap_html_url, label: __( 'HTML sitemap', 'nexter-extension' ), description: __( 'A page that lists your content for visitors.', 'nexter-extension' ) },
							].map( ( r ) => (
								<NxSettingRow
									key={ r.key }
									label={ r.label }
									description={ r.description }
									disabled={ ! on }
									control={ <><ViewLink url={ r.url } enabled={ on && settings[ r.key ] } />{ toggle( r.key, r.label ) }</> }
								/>
							) ) }
						</NxSettingsGroup>

						{ postTypes.length > 0 &&
							<NxSettingsGroup
								title={ __( 'Content types', 'nexter-extension' ) }
								description={ __( 'Ticked types are listed in the sitemap.', 'nexter-extension' ) }
								actions={ <span className="nx-caption">{ /* translators: 1: included count, 2: total */ sprintf( __( '%1$d of %2$d included', 'nexter-extension' ), postTypes.filter( ( p ) => ! ( settings.sitemap_exclude_post_types || {} )[ p.slug ] ).length, postTypes.length ) }</span> }
							>
								<div className="nxt_setting">{ includeGrid( postTypes, 'sitemap_exclude_post_types' ) }</div>
							</NxSettingsGroup>
						}

						{ taxonomies.length > 0 &&
							<NxSettingsGroup
								title={ __( 'Taxonomies', 'nexter-extension' ) }
								description={ __( 'Ticked archives - categories, tags and the like - are listed in the sitemap.', 'nexter-extension' ) }
								actions={ <span className="nx-caption">{ /* translators: 1: included count, 2: total */ sprintf( __( '%1$d of %2$d included', 'nexter-extension' ), taxonomies.filter( ( t ) => ! ( settings.sitemap_exclude_taxonomies || {} )[ t.slug ] ).length, taxonomies.length ) }</span> }
							>
								<div className="nxt_setting">{ includeGrid( taxonomies, 'sitemap_exclude_taxonomies' ) }</div>
							</NxSettingsGroup>
						}
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default Sitemaps;
