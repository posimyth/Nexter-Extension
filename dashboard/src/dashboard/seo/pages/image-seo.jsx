/**
 * SEO - On-Page - Image SEO.
 *
 * Two settings, and a one-off tool to fill in missing alt text across the
 * media library. The tool is not a setting - it runs now - so it sits in its
 * own group with its own progress and result, and Save does not touch it.
 */
import React, { useCallback, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';
import { bulkImageAlt } from '../seo-api';

const ImageSeo = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();

	const [ running, setRunning ] = useState( false );
	const [ updated, setUpdated ] = useState( 0 );
	const [ done, setDone ] = useState( false );
	const [ bulkError, setBulkError ] = useState( null );

	/* Batches of 100 until the server reports nothing left, capped so an odd
	   library cannot loop forever. */
	const runBulk = useCallback( async () => {
		setRunning( true );
		setBulkError( null );
		setDone( false );
		setUpdated( 0 );
		let total = 0;
		try {
			for ( let i = 0; i < 500; i++ ) {
				const res = await bulkImageAlt( 100 );
				total += ( res && res.updated ) || 0;
				setUpdated( total );
				if ( ! res || res.done ) break;
			}
			setDone( true );
		} catch ( e ) {
			setBulkError( e.message || String( e ) );
		} finally {
			setRunning( false );
		}
	}, [] );

	/* The auto alt text on upload and the AI version of it are exclusive. */
	const toggle = ( key, on ) => {
		const patch = { [ key ]: on };
		if ( 'auto_alt_text' === key && on ) patch.auto_alt_on_upload = false;
		update( patch );
	};

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 2 } />
				: (
					<>
						<NxSettingsGroup title={ __( 'Images', 'nexter-extension' ) }>
							<NxSettingRow
								label={ __( 'Redirect attachment pages', 'nexter-extension' ) }
								description={ __( 'WordPress gives every upload a page of its own, with nothing on it but the image. Send visitors to the post the image belongs to instead.', 'nexter-extension' ) }
								control={ <NxSwitch checked={ !! settings.redirect_attachment_pages } onChange={ ( v ) => toggle( 'redirect_attachment_pages', v ) } label={ __( 'Redirect attachment pages', 'nexter-extension' ) } /> }
							/>
							<NxSettingRow
								label={ __( 'Add alt text on upload', 'nexter-extension' ) }
								description={ __( 'New images without alt text get one from their filename or the post they are uploaded to.', 'nexter-extension' ) }
								control={ <NxSwitch checked={ !! settings.auto_alt_text } onChange={ ( v ) => toggle( 'auto_alt_text', v ) } label={ __( 'Add alt text on upload', 'nexter-extension' ) } /> }
							/>
						</NxSettingsGroup>

						<NxSettingsGroup
							title={ __( 'Existing images', 'nexter-extension' ) }
							description={ __( 'A one-off pass over the media library. Alt text that already exists is never changed.', 'nexter-extension' ) }
						>
							<NxSettingRow
								label={ __( 'Fill in missing alt text', 'nexter-extension' ) }
								description={ running
									? sprintf( /* translators: %d: number of images updated so far */ _n( 'Working… %d image updated so far.', 'Working… %d images updated so far.', updated, 'nexter-extension' ), updated )
									: __( 'Uses each image’s filename or its parent post title.', 'nexter-extension' ) }
								control={
									<NxButton icon={ running ? null : <NxIcon.sparkle size={ 18 } /> } loading={ running } onClick={ runBulk }>
										{ __( 'Fill in alt text', 'nexter-extension' ) }
									</NxButton>
								}
							>
								{ running && <div className="nx-progress nx-progress--indeterminate"><div className="nx-progress__bar" /></div> }
								{ bulkError && <Alert variant="danger">{ bulkError }</Alert> }
								{ done && ! bulkError &&
									<Alert variant="success">
										{ updated > 0
											? sprintf( /* translators: %d: number of images */ _n( 'Done. Alt text added to %d image.', 'Done. Alt text added to %d images.', updated, 'nexter-extension' ), updated )
											: __( 'Every image already has alt text. Nothing to change.', 'nexter-extension' ) }
									</Alert>
								}
							</NxSettingRow>
						</NxSettingsGroup>
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default ImageSeo;
