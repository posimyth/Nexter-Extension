/**
 * SEO - On-Page - Social.
 *
 * How links to the site look when shared, and which social profiles belong to
 * it. Four tabs, one save: the default image, Facebook, X, and the other
 * profiles. Each network's tab shows its preview beside the fields that
 * change it.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { NxSegmented } from '../../../components/nx-form';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, SeoTabs, useSeoTabs } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';
import MediaPicker from '../parts/media-picker';
import { FacebookCard, XCard } from '../parts/social-preview';
import { resolveTemplate } from '../parts/seo-utils';

const TABS = [
	{ value: 'default', label: __( 'Default image', 'nexter-extension' ), legacy: [ 'social-default-image' ] },
	{ value: 'facebook', label: __( 'Facebook', 'nexter-extension' ), legacy: [ 'social-facebook' ] },
	{ value: 'x', label: __( 'X', 'nexter-extension' ), legacy: [ 'social-x' ] },
	{ value: 'profiles', label: __( 'Other profiles', 'nexter-extension' ), legacy: [ 'social-other' ] },
];

const PROFILES = [
	{ key: 'youtube_url', label: __( 'YouTube', 'nexter-extension' ), placeholder: 'https://www.youtube.com/@channel' },
	{ key: 'instagram_url', label: __( 'Instagram', 'nexter-extension' ), placeholder: 'https://www.instagram.com/page' },
	{ key: 'linkedin_url', label: __( 'LinkedIn', 'nexter-extension' ), placeholder: 'https://www.linkedin.com/company/name' },
	{ key: 'pinterest_url', label: __( 'Pinterest', 'nexter-extension' ), placeholder: 'https://www.pinterest.com/page' },
	{ key: 'tiktok_url', label: __( 'TikTok', 'nexter-extension' ), placeholder: 'https://www.tiktok.com/@username' },
	{ key: 'telegram_url', label: __( 'Telegram', 'nexter-extension' ), placeholder: 'https://t.me/username' },
	{ key: 'yelp_url', label: __( 'Yelp', 'nexter-extension' ), placeholder: 'https://www.yelp.com/biz/name' },
	{ key: 'whatsapp_url', label: __( 'WhatsApp', 'nexter-extension' ), placeholder: 'https://wa.me/number' },
	{ key: 'bluesky_url', label: __( 'Bluesky', 'nexter-extension' ), placeholder: 'https://bsky.app/profile/username' },
];

const domainOf = ( url ) => {
	if ( ! url ) return '';
	try {
		return new URL( url ).hostname;
	} catch ( e ) {
		return url;
	}
};

const UrlInput = ( { id, value, onChange, placeholder } ) => (
	<input id={ id } type="url" className="nx-input" value={ value || '' } placeholder={ placeholder } onChange={ ( e ) => onChange( e.target.value ) } />
);

const Social = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const [ tab, setTab ] = useSeoTabs( TABS );

	const sample = {
		image: settings.default_social_image || '',
		domain: domainOf( settings.preview_data?.[ '%post_url%' ] ),
		title: resolveTemplate( settings.meta_title_template || '%post_title% - %site_name%', settings.preview_data ),
		description: resolveTemplate( settings.meta_description_template || '%post_excerpt%', settings.preview_data ),
	};
	const postUrl = settings.preview_data?.[ '%post_url%' ] || '';
	const image = {
		url: settings.default_social_image || '',
		filename: settings.default_social_image_filename || ( settings.default_social_image || '' ).split( '/' ).pop(),
		filesize: settings.default_social_image_filesize || '',
	};

	const head = <SeoTabs tabs={ TABS } value={ tab } onChange={ setTab } label={ __( 'Social networks', 'nexter-extension' ) } />;

	return (
		<SeoPage narrow head={ head }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading && <NxSkeletonRows rows={ 3 } /> }

			{ ! loading && 'default' === tab &&
				<NxSettingsGroup
					title={ __( 'Default share image', 'nexter-extension' ) }
					description={ __( 'Used when a shared page has no image of its own - most often the home page and archives.', 'nexter-extension' ) }
				>
					<NxSettingRow
						label={ __( 'Image', 'nexter-extension' ) }
						description={ __( '1200 × 630 pixels works on every network. JPG or PNG.', 'nexter-extension' ) }
						stacked
					>
						<MediaPicker
							value={ image }
							title={ __( 'Choose the default share image', 'nexter-extension' ) }
							hint={ __( 'Recommended: 1200 × 630 px', 'nexter-extension' ) }
							onChange={ ( v ) => update( {
								default_social_image: v.url,
								default_social_image_filename: v.filename,
								default_social_image_filesize: v.filesize,
							} ) }
						/>
					</NxSettingRow>
				</NxSettingsGroup>
			}

			{ ! loading && 'facebook' === tab &&
				<div className="nxt_seo_split">
					<NxSettingsGroup
						title={ __( 'Facebook', 'nexter-extension' ) }
						description={ __( 'Linked from your pages’ Open Graph tags.', 'nexter-extension' ) }
					>
						<NxSettingRow label={ __( 'Facebook page', 'nexter-extension' ) } description={ __( 'The site’s own page.', 'nexter-extension' ) } htmlFor="nxt-fb-page" stacked>
							<UrlInput id="nxt-fb-page" value={ settings.facebook_page_url } onChange={ ( v ) => update( 'facebook_page_url', v ) } placeholder="https://www.facebook.com/YourPage" />
						</NxSettingRow>
						<NxSettingRow label={ __( 'Author profile', 'nexter-extension' ) } description={ __( 'Shown as the author of shared articles.', 'nexter-extension' ) } htmlFor="nxt-fb-author" stacked>
							<UrlInput id="nxt-fb-author" value={ settings.facebook_author_url } onChange={ ( v ) => update( 'facebook_author_url', v ) } placeholder="https://www.facebook.com/YourProfile" />
						</NxSettingRow>
					</NxSettingsGroup>

					<NxSettingsGroup
						title={ __( 'Preview', 'nexter-extension' ) }
						description={ __( 'A typical post, shared on Facebook.', 'nexter-extension' ) }
						actions={
							<NxButton
								size="sm"
								href={ postUrl ? `https://developers.facebook.com/tools/debug/?q=${ encodeURIComponent( postUrl ) }` : undefined }
								target="_blank"
								disabled={ ! postUrl }
								iconEnd={ <NxIcon.external size={ 16 } /> }
							>
								{ __( 'Sharing Debugger', 'nexter-extension' ) }
							</NxButton>
						}
					>
						<div className="nxt_setting"><FacebookCard { ...sample } /></div>
					</NxSettingsGroup>
				</div>
			}

			{ ! loading && 'x' === tab &&
				<div className="nxt_seo_split">
					<NxSettingsGroup
						title={ __( 'X', 'nexter-extension' ) }
						description={ __( 'The card X shows when someone posts a link to your site.', 'nexter-extension' ) }
					>
						<NxSettingRow label={ __( 'Card style', 'nexter-extension' ) } description={ __( 'A large image above the title, or a small one beside it.', 'nexter-extension' ) } stacked>
							<NxSegmented
								ariaLabel={ __( 'Card style', 'nexter-extension' ) }
								value={ settings.twitter_card_layout || 'summary_large_image' }
								onChange={ ( v ) => update( 'twitter_card_layout', v ) }
								options={ [
									{ value: 'summary_large_image', label: __( 'Large image', 'nexter-extension' ) },
									{ value: 'summary', label: __( 'Summary', 'nexter-extension' ) },
								] }
							/>
						</NxSettingRow>
						<NxSettingRow label={ __( 'Site profile', 'nexter-extension' ) } description={ __( 'The account the card is attributed to.', 'nexter-extension' ) } htmlFor="nxt-x-site" stacked>
							<UrlInput id="nxt-x-site" value={ settings.twitter_site } onChange={ ( v ) => update( 'twitter_site', v ) } placeholder="https://x.com/your-site" />
						</NxSettingRow>
						<NxSettingRow label={ __( 'Author profile', 'nexter-extension' ) } htmlFor="nxt-x-author" stacked>
							<UrlInput id="nxt-x-author" value={ settings.twitter_author } onChange={ ( v ) => update( 'twitter_author', v ) } placeholder="https://x.com/your-name" />
						</NxSettingRow>
					</NxSettingsGroup>

					<NxSettingsGroup title={ __( 'Preview', 'nexter-extension' ) } description={ __( 'A typical post, shared on X.', 'nexter-extension' ) }>
						<div className="nxt_setting"><XCard { ...sample } large={ 'summary' !== settings.twitter_card_layout } /></div>
					</NxSettingsGroup>
				</div>
			}

			{ ! loading && 'profiles' === tab &&
				<NxSettingsGroup
					title={ __( 'Other profiles', 'nexter-extension' ) }
					description={ __( 'Listed in your site’s structured data, so search engines can connect them to you. Leave out any you do not use.', 'nexter-extension' ) }
				>
					{ PROFILES.map( ( p ) => (
						<NxSettingRow key={ p.key } label={ p.label } htmlFor={ `nxt-prof-${ p.key }` } wide control={
							<UrlInput id={ `nxt-prof-${ p.key }` } value={ settings[ p.key ] } onChange={ ( v ) => update( p.key, v ) } placeholder={ p.placeholder } />
						} />
					) ) }
				</NxSettingsGroup>
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default Social;
