/**
 * SEO - On-Page - Archive Pages.
 *
 * Titles for category, tag, author and date archives, and which of those
 * archives exist at all. Turning an archive off is a switch per row; sending
 * the turned-off ones to the home page only applies once something is off,
 * so it waits until then.
 */
import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import NxSwitch from '../../../components/nx-switch';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';
import TemplateInput from '../parts/template-input';
import { VARIABLE_TOKENS, templateForEditor, templateForApi, TITLE_MAX, META_DESC_MAX, resolveTemplate } from '../parts/seo-utils';

const ARCHIVES = [
	{ key: 'disable_category_archives', label: __( 'Category archives', 'nexter-extension' ), description: __( 'Turn off if your categories repeat listings found elsewhere.', 'nexter-extension' ) },
	{ key: 'disable_tag_archives', label: __( 'Tag archives', 'nexter-extension' ), description: __( 'Tag pages are often thin, near-duplicate lists.', 'nexter-extension' ) },
	{ key: 'disable_author_archives', label: __( 'Author archives', 'nexter-extension' ), description: __( 'On a single-author site these duplicate your blog page.', 'nexter-extension' ) },
	{ key: 'disable_date_archives', label: __( 'Date archives', 'nexter-extension' ), description: __( 'Monthly and yearly lists rarely help visitors or search engines.', 'nexter-extension' ) },
];

const ArchivePages = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const resolve = useMemo( () => ( tpl ) => resolveTemplate( templateForApi( tpl ), settings.preview_data ), [ settings.preview_data ] );
	const anyOff = ARCHIVES.some( ( a ) => !! settings[ a.key ] );

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 4 } />
				: (
					<>
						<NxSettingsGroup
							title={ __( 'Archive templates', 'nexter-extension' ) }
							description={ __( 'Used for every category, tag, author and date archive. Term Title becomes the name of whichever archive is shown.', 'nexter-extension' ) }
						>
							<NxSettingRow label={ __( 'SEO title', 'nexter-extension' ) } htmlFor="nxt-arch-title" stacked>
								<TemplateInput
									id="nxt-arch-title"
									ariaLabel={ __( 'Archive SEO title template', 'nexter-extension' ) }
									value={ templateForEditor( settings.archive_title_template ) }
									onChange={ ( tpl ) => update( 'archive_title_template', templateForApi( tpl ) ) }
									options={ VARIABLE_TOKENS }
									maxLength={ TITLE_MAX }
									resolveTemplate={ resolve }
									placeholder={ __( 'e.g. Term Title - Site Name', 'nexter-extension' ) }
								/>
							</NxSettingRow>
							<NxSettingRow label={ __( 'Meta description', 'nexter-extension' ) } htmlFor="nxt-arch-desc" stacked>
								<TemplateInput
									id="nxt-arch-desc"
									ariaLabel={ __( 'Archive meta description template', 'nexter-extension' ) }
									value={ templateForEditor( settings.archive_description_template ) }
									onChange={ ( tpl ) => update( 'archive_description_template', templateForApi( tpl ) ) }
									options={ VARIABLE_TOKENS }
									maxLength={ META_DESC_MAX }
									resolveTemplate={ resolve }
									placeholder={ __( 'e.g. Term Description', 'nexter-extension' ) }
									multiline
								/>
							</NxSettingRow>
						</NxSettingsGroup>

						<NxSettingsGroup
							title={ __( 'Turn off archives', 'nexter-extension' ) }
							description={ __( 'A turned-off archive stops existing: its URLs return “not found”, or go to your home page if you choose below.', 'nexter-extension' ) }
						>
							{ ARCHIVES.map( ( a ) => (
								<NxSettingRow
									key={ a.key }
									label={ a.label }
									description={ a.description }
									control={ <NxSwitch checked={ !! settings[ a.key ] } onChange={ ( v ) => update( a.key, v ) } label={ a.label } /> }
								/>
							) ) }
							<NxSettingRow
								label={ __( 'Send turned-off archives to the home page', 'nexter-extension' ) }
								description={ anyOff
									? __( 'Visitors who follow an old archive link land on your home page instead of a “not found” page.', 'nexter-extension' )
									: __( 'Turn off an archive above to use this.', 'nexter-extension' ) }
								disabled={ ! anyOff }
								control={
									<NxSwitch
										checked={ !! settings.redirect_archives_to_home }
										disabled={ ! anyOff }
										onChange={ ( v ) => update( 'redirect_archives_to_home', v ) }
										label={ __( 'Send turned-off archives to the home page', 'nexter-extension' ) }
									/>
								}
							/>
						</NxSettingsGroup>
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default ArchivePages;
