/**
 * SEO - Technical - Robots.txt Editor.
 *
 * The site's virtual robots.txt. Empty means WordPress's default rules plus
 * the sitemap line, which show as the field's placeholder so you can see what
 * is being served. A real robots.txt file on the server always wins, so that
 * is said up front.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';

const nl = ( t ) => ( t || '' ).replace( /\r\n?/g, '\n' );

const RobotsTxt = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const custom = nl( settings.robots_txt_custom );
	const isCustom = custom.trim() !== '';

	const actions = settings.robots_txt_url
		? <NxButton href={ settings.robots_txt_url } target="_blank" iconEnd={ <NxIcon.external size={ 16 } /> }>{ __( 'View live file', 'nexter-extension' ) }</NxButton>
		: null;

	return (
		<SeoPage narrow actions={ actions }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			<Alert variant="info">
				{ __( 'If your server has a real robots.txt file in the site’s root folder, it is served instead of these rules. Delete that file to use this editor.', 'nexter-extension' ) }
			</Alert>

			{ loading
				? <NxSkeletonRows rows={ 2 } />
				: (
					<NxSettingsGroup
						title={ __( 'Rules', 'nexter-extension' ) }
						description={ __( 'Tell crawlers which paths they may visit. Leave empty to use the default rules shown in grey.', 'nexter-extension' ) }
						actions={
							<span className={ `nx-badge ${ isCustom ? 'nx-badge--primary' : '' }`.trim() }>
								{ isCustom ? __( 'Custom rules', 'nexter-extension' ) : __( 'Default rules', 'nexter-extension' ) }
							</span>
						}
					>
						<NxSettingRow stacked>
							<textarea
								className="nx-input nx-textarea nxt_code_area"
								rows={ 16 }
								value={ custom }
								placeholder={ nl( settings.robots_txt_placeholder ) }
								onChange={ ( e ) => update( 'robots_txt_custom', e.target.value ) }
								spellCheck={ false }
								aria-label={ __( 'robots.txt rules', 'nexter-extension' ) }
							/>
							{ isCustom &&
								<NxButton size="sm" variant="plain" icon={ <NxIcon.refresh size={ 16 } /> } onClick={ () => update( 'robots_txt_custom', '' ) }>
									{ __( 'Use default rules', 'nexter-extension' ) }
								</NxButton>
							}
						</NxSettingRow>
					</NxSettingsGroup>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default RobotsTxt;
