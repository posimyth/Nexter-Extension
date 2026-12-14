/**
 * SEO - On-Page - Meta Template.
 *
 * The default title and description every post and page gets, unless the
 * post sets its own. Two templates and a live preview of what they produce.
 */
import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';
import TemplateInput from '../parts/template-input';
import SerpPreview from '../parts/serp-preview';
import { VARIABLE_TOKENS, templateForEditor, templateForApi, TITLE_MAX, META_DESC_MAX, resolveTemplate } from '../parts/seo-utils';

const DEFAULT_TITLE = '%post_title% - %site_name% - %tagline%';
const DEFAULT_DESC = '%post_excerpt%';

const MetaTemplate = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();

	const resolve = useMemo( () => ( tpl ) => resolveTemplate( templateForApi( tpl ), settings.preview_data ), [ settings.preview_data ] );
	const title = settings.meta_title_template || DEFAULT_TITLE;
	const desc = settings.meta_description_template || DEFAULT_DESC;
	const noPerPageToken = settings.meta_title_template && ! /%(post_title|post\.title|title|term_title)%/i.test( settings.meta_title_template );

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 3 } />
				: (
					<>
						<NxSettingsGroup
							title={ __( 'Default templates', 'nexter-extension' ) }
							description={ __( 'Used for every post and page that does not set its own title or description.', 'nexter-extension' ) }
						>
							<NxSettingRow
								label={ __( 'SEO title', 'nexter-extension' ) }
								description={ __( 'What search engines show as the clickable headline. Keep it under 60 characters.', 'nexter-extension' ) }
								htmlFor="nxt-seo-title-tpl"
								stacked
							>
								<TemplateInput
									id="nxt-seo-title-tpl"
									ariaLabel={ __( 'SEO title template', 'nexter-extension' ) }
									value={ templateForEditor( settings.meta_title_template ) }
									onChange={ ( tpl ) => update( 'meta_title_template', templateForApi( tpl ) ) }
									options={ VARIABLE_TOKENS }
									maxLength={ TITLE_MAX }
									resolveTemplate={ resolve }
									placeholder={ __( 'e.g. Post Title - Site Name', 'nexter-extension' ) }
								/>
								{ noPerPageToken &&
									<Alert variant="warning">
										{ __( 'This title has no per-page variable, so every page would get the same title. Add Post Title so each page is unique.', 'nexter-extension' ) }
									</Alert>
								}
							</NxSettingRow>

							<NxSettingRow
								label={ __( 'Meta description', 'nexter-extension' ) }
								description={ __( 'The summary under the title in search results. Aim for 120 to 160 characters.', 'nexter-extension' ) }
								htmlFor="nxt-seo-desc-tpl"
								stacked
							>
								<TemplateInput
									id="nxt-seo-desc-tpl"
									ariaLabel={ __( 'Meta description template', 'nexter-extension' ) }
									value={ templateForEditor( settings.meta_description_template ) }
									onChange={ ( tpl ) => update( 'meta_description_template', templateForApi( tpl ) ) }
									options={ VARIABLE_TOKENS }
									maxLength={ META_DESC_MAX }
									resolveTemplate={ resolve }
									placeholder={ __( 'e.g. Post Excerpt', 'nexter-extension' ) }
									multiline
								/>
							</NxSettingRow>
						</NxSettingsGroup>

						<NxSettingsGroup
							title={ __( 'Search result preview', 'nexter-extension' ) }
							description={ __( 'How a typical post looks in Google with these templates.', 'nexter-extension' ) }
						>
							<div className="nxt_setting">
								<SerpPreview
									title={ resolveTemplate( title, settings.preview_data ) }
									description={ resolveTemplate( desc, settings.preview_data ) }
									url={ settings.preview_data?.[ '%post_url%' ] || '' }
								/>
							</div>
						</NxSettingsGroup>
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default MetaTemplate;
