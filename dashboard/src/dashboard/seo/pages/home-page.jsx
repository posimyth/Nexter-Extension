/**
 * SEO - On-Page - Home Page.
 *
 * The home page's own title, description and share card. When the front page
 * lists latest posts there is no page to put SEO on, so it lives here; with a
 * static front page, that page's own SEO box wins and these are the fallback.
 */
import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { Alert, Textarea } from '../../../components/nx-controls';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { SeoPage, SeoTabs, useSeoTabs } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';
import TemplateInput from '../parts/template-input';
import SerpPreview from '../parts/serp-preview';
import MediaPicker from '../parts/media-picker';
import { FacebookCard } from '../parts/social-preview';
import { seoConfig } from '../seo-state';
import { VARIABLE_TOKENS, templateForEditor, templateForApi, TITLE_MAX, META_DESC_MAX, resolveTemplate } from '../parts/seo-utils';

const TABS = [
	{ value: 'search', label: __( 'Search', 'nexter-extension' ), legacy: [ 'home-general' ] },
	{ value: 'social', label: __( 'Social', 'nexter-extension' ), legacy: [ 'home-social' ] },
];

const HomePage = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const [ tab, setTab ] = useSeoTabs( TABS );

	const resolve = useMemo( () => ( tpl ) => resolveTemplate( templateForApi( tpl ), settings.preview_data ), [ settings.preview_data ] );
	const isBlogIndex = 'posts' === settings.show_on_front;
	const editUrl = seoConfig()?.homePageEditUrl || 'options-reading.php';

	const title = resolveTemplate( settings.home_title || '%site_name% - %tagline%', settings.preview_data );
	const desc = resolveTemplate( settings.home_description || settings.preview_data?.[ '%tagline%' ] || '', settings.preview_data );
	const siteUrl = settings.preview_data?.[ '%site_url%' ] || '';

	const head = <SeoTabs tabs={ TABS } value={ tab } onChange={ setTab } label={ __( 'Home page', 'nexter-extension' ) } />;

	return (
		<SeoPage narrow head={ head }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ ! loading &&
				<div className={ `nx-alert nx-alert--${ isBlogIndex ? 'info' : 'warning' } nxt_seo_note` }>
					<span className="nx-alert__icon"><NxIcon.info size={ 18 } /></span>
					<div className="nxt_seo_note__body">
						<p className="nx-alert__title">
							{ isBlogIndex
								? __( 'Your home page shows your latest posts', 'nexter-extension' )
								: __( 'Your home page is a static page', 'nexter-extension' ) }
						</p>
						<div className="nx-alert__body">
							{ isBlogIndex
								? __( 'There is no page to attach SEO to, so the settings below are the home page’s SEO.', 'nexter-extension' )
								: __( 'That page’s own SEO settings take priority. The settings below are used as a fallback and on the blog page.', 'nexter-extension' ) }
						</div>
					</div>
					{ ! isBlogIndex &&
						<NxButton size="sm" href={ editUrl } iconEnd={ <NxIcon.arrowRight size={ 16 } /> }>
							{ __( 'Edit the front page', 'nexter-extension' ) }
						</NxButton>
					}
				</div>
			}

			{ loading && <NxSkeletonRows rows={ 3 } /> }

			{ ! loading && 'search' === tab &&
				<>
					<NxSettingsGroup
						title={ __( 'Search appearance', 'nexter-extension' ) }
						description={ __( 'The home page’s title and description in search results.', 'nexter-extension' ) }
					>
						<NxSettingRow label={ __( 'SEO title', 'nexter-extension' ) } description={ __( 'Keep it under 60 characters.', 'nexter-extension' ) } htmlFor="nxt-home-title" stacked>
							<TemplateInput
								id="nxt-home-title"
								ariaLabel={ __( 'Home page SEO title', 'nexter-extension' ) }
								value={ templateForEditor( settings.home_title ) }
								onChange={ ( tpl ) => update( 'home_title', templateForApi( tpl ) ) }
								options={ VARIABLE_TOKENS }
								maxLength={ TITLE_MAX }
								resolveTemplate={ resolve }
								placeholder={ __( 'e.g. Site Name - Tagline', 'nexter-extension' ) }
							/>
						</NxSettingRow>
						<NxSettingRow label={ __( 'Meta description', 'nexter-extension' ) } description={ __( 'Aim for 120 to 160 characters.', 'nexter-extension' ) } htmlFor="nxt-home-desc" stacked>
							<TemplateInput
								id="nxt-home-desc"
								ariaLabel={ __( 'Home page meta description', 'nexter-extension' ) }
								value={ templateForEditor( settings.home_description ) }
								onChange={ ( tpl ) => update( 'home_description', templateForApi( tpl ) ) }
								options={ VARIABLE_TOKENS }
								maxLength={ META_DESC_MAX }
								resolveTemplate={ resolve }
								placeholder={ __( 'Describe the site in a sentence or two', 'nexter-extension' ) }
								multiline
							/>
						</NxSettingRow>
					</NxSettingsGroup>

					<NxSettingsGroup title={ __( 'Search result preview', 'nexter-extension' ) }>
						<div className="nxt_setting"><SerpPreview title={ title } description={ desc } url={ siteUrl } /></div>
					</NxSettingsGroup>
				</>
			}

			{ ! loading && 'social' === tab &&
				<div className="nxt_seo_split">
					<NxSettingsGroup
						title={ __( 'Share card', 'nexter-extension' ) }
						description={ __( 'What appears when someone shares the home page. Empty fields use the search settings.', 'nexter-extension' ) }
					>
						<NxSettingRow label={ __( 'Title', 'nexter-extension' ) } htmlFor="nxt-home-og-title" stacked>
							<input
								id="nxt-home-og-title"
								className="nx-input"
								value={ settings.home_og_title || '' }
								placeholder={ __( 'Uses the SEO title', 'nexter-extension' ) }
								onChange={ ( e ) => update( 'home_og_title', e.target.value ) }
							/>
						</NxSettingRow>
						<NxSettingRow label={ __( 'Description', 'nexter-extension' ) } htmlFor="nxt-home-og-desc" stacked>
							<Textarea
								id="nxt-home-og-desc"
								rows={ 3 }
								value={ settings.home_og_description || '' }
								placeholder={ __( 'Uses the meta description', 'nexter-extension' ) }
								onChange={ ( e ) => update( 'home_og_description', e.target.value ) }
							/>
						</NxSettingRow>
						<NxSettingRow label={ __( 'Image', 'nexter-extension' ) } description={ __( '1200 × 630 pixels. Uses the default share image when empty.', 'nexter-extension' ) } stacked>
							<MediaPicker
								value={ { url: settings.home_og_image || '' } }
								title={ __( 'Choose the home page share image', 'nexter-extension' ) }
								hint={ __( 'Recommended: 1200 × 630 px', 'nexter-extension' ) }
								onChange={ ( v ) => update( { home_og_image: v.url || '', home_og_image_id: v.id || 0 } ) }
							/>
						</NxSettingRow>
					</NxSettingsGroup>

					<NxSettingsGroup title={ __( 'Preview', 'nexter-extension' ) } description={ __( 'The home page, shared on Facebook.', 'nexter-extension' ) }>
						<div className="nxt_setting">
							<FacebookCard
								image={ settings.home_og_image || settings.default_social_image || '' }
								domain={ ( () => { try { return new URL( siteUrl ).hostname; } catch ( e ) { return ''; } } )() }
								title={ settings.home_og_title || title }
								description={ settings.home_og_description || desc }
							/>
						</div>
					</NxSettingsGroup>
				</div>
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default HomePage;
