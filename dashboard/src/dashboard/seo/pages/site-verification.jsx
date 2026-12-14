/**
 * SEO - Technical - Site Verification.
 *
 * Ownership codes for Google, Bing, Pinterest and Facebook. Each row says
 * where to get its code; pasting the whole <meta> tag works, the code is
 * pulled out of it. A code that cannot be right is flagged under its field
 * and Save waits until it is fixed.
 */
import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';

const FIELDS = [
	{ key: 'google_verification', label: __( 'Google', 'nexter-extension' ), where: __( 'Search Console → Settings → Ownership verification → HTML tag.', 'nexter-extension' ), placeholder: 'AbC123…xyz' },
	{ key: 'bing_verification', label: __( 'Bing', 'nexter-extension' ), where: __( 'Webmaster Tools → Add site → Meta tag.', 'nexter-extension' ), placeholder: '1A2B3C4D5E6F…' },
	{ key: 'pinterest_verification', label: __( 'Pinterest', 'nexter-extension' ), where: __( 'Claim your website → Add HTML tag.', 'nexter-extension' ), placeholder: '1a2b3c4d5e6f…' },
	{ key: 'facebook_verification', label: __( 'Facebook', 'nexter-extension' ), where: __( 'Meta Business Suite → Brand safety → Domains → Meta-tag verification.', 'nexter-extension' ), placeholder: 'abc123def456…' },
];

/* The server stores the bare code; this mirrors its sanitizer so both agree. */
const extract = ( raw ) => {
	const s = String( raw ?? '' ).trim();
	if ( ! s ) return '';
	const meta = s.match( /content\s*=\s*["']([^"']+)["']/i );
	if ( meta ) return meta[ 1 ].trim();
	const kv = s.match( /^[A-Za-z0-9_.-]+\s*=\s*(.+)$/ );
	if ( kv ) return kv[ 1 ].trim().replace( /^["']|["']$/g, '' );
	return s;
};

const problem = ( raw ) => {
	const t = extract( raw );
	if ( ! t ) return '';
	if ( /:\/\//.test( t ) || /^www\./i.test( t ) ) return __( 'Paste the code, not a web address.', 'nexter-extension' );
	if ( /\s/.test( t ) ) return __( 'The code cannot contain spaces.', 'nexter-extension' );
	if ( ! /^[A-Za-z0-9_\-.:]+$/.test( t ) ) return __( 'The code contains characters a verification code never has.', 'nexter-extension' );
	if ( t.length < 10 ) return __( 'This is too short to be a verification code.', 'nexter-extension' );
	return '';
};

const SiteVerification = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const errors = useMemo( () => Object.fromEntries( FIELDS.map( ( f ) => [ f.key, problem( settings[ f.key ] ) ] ) ), [ settings ] );
	const blocked = Object.values( errors ).some( Boolean );

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 4 } />
				: (
					<NxSettingsGroup
						title={ __( 'Verification codes', 'nexter-extension' ) }
						description={ __( 'Proves to each service that you own this site. Add only the ones you use.', 'nexter-extension' ) }
					>
						{ FIELDS.map( ( f ) => {
							const val = settings[ f.key ] || '';
							const err = errors[ f.key ];
							const ok = ! err && extract( val );
							return (
								<NxSettingRow
									key={ f.key }
									label={ f.label }
									description={ f.where }
									htmlFor={ `nxt-verify-${ f.key }` }
									badge={ ok && <span className="nx-badge nx-badge--sm nx-badge--success"><NxIcon.check size={ 12 } />{ __( 'Code added', 'nexter-extension' ) }</span> }
									wide
									control={
										<div className="nxt_field_stack">
											<input
												id={ `nxt-verify-${ f.key }` }
												className={ `nx-input${ err ? ' nx-input--error' : '' }` }
												value={ val }
												placeholder={ f.placeholder }
												aria-invalid={ !! err }
												onChange={ ( e ) => update( f.key, e.target.value ) }
											/>
											{ err && <span className="nx-error"><NxIcon.error size={ 12 } />{ err }</span> }
										</div>
									}
								/>
							);
						} ) }
					</NxSettingsGroup>
				)
			}

			<NxSaveBar
				dirty={ dirty }
				saving={ saving }
				onSave={ save }
				onDiscard={ discard }
				disabled={ loading || blocked }
				note={ blocked ? __( 'Fix the highlighted code to save', 'nexter-extension' ) : undefined }
			/>
		</SeoPage>
	);
};

export default SiteVerification;
