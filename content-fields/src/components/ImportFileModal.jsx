/**
 * Reusable import popup (design-system side panel): title, description, file picker, Import.
 * Use anywhere with open/onClose and onImport(file) => Promise<void>.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { memo, useState, useCallback, useEffect } from 'react';
import Modal from 'nxt-dashboard/components/nx-modal-panel';
import NxUpload from 'nxt-dashboard/components/nx-upload';
import { Button } from 'nxt-dashboard/components/nx-controls';
import { Container } from './ui/fields';

import { __ } from '@wordpress/i18n';

function ImportFileModal( {
	open,
	onClose,
	title,
	description,
	fileFieldLabel = __( 'Choose File', 'nexter-extension' ),
	importButtonText = __( 'Import', 'nexter-extension' ),
	accept = 'application/json,.json',
	isBusy = false,
	onImport,
} ) {
	const [ selectedFile, setSelectedFile ] = useState( null );

	// Clear the chosen file whenever the modal closes.
	useEffect( () => {
		if ( ! open ) {
			setSelectedFile( null );
		}
	}, [ open ] );

	const onSubmitImport = useCallback( async () => {
		if ( ! selectedFile || isBusy || ! onImport ) {
			return;
		}
		try {
			await onImport( selectedFile );
			setSelectedFile( null );
			onClose();
		} catch {
			// Parent shows toast / error; keep modal open.
		}
	}, [ selectedFile, isBusy, onImport, onClose ] );

	return (
		<Modal
			open={ open }
			onClose={ onClose }
			title={ title }
			byline={ description }
			footer={
				<Button
					variant="primary"
					onClick={ onSubmitImport }
					loading={ isBusy }
					disabled={ isBusy || ! selectedFile }
				>
					{ isBusy ? __( 'Importing…', 'nexter-extension' ) : importButtonText }
				</Button>
			}
		>
			<Container direction="column" gap="sm">
				<NxUpload
					id="nxt-ct-import-file"
					accept={ accept }
					label={ fileFieldLabel }
					hint={ __( 'Drag & drop a JSON file here', 'nexter-extension' ) }
					file={ selectedFile }
					onFile={ setSelectedFile }
					disabled={ isBusy }
				/>
			</Container>
		</Modal>
	);
}

export default memo( ImportFileModal );