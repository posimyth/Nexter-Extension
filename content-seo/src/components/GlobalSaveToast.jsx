/**
 * Content SEO – global save-feedback toast.
 *
 * Listens for the SAVE_TOAST_EVENT dispatched by updateSettings() and renders a single Toast, so
 * every settings sub-tab's Save button shows consistent success/error feedback. Mounted once by
 * SeoLayout.
 *
 * @package Nexter_Extension
 */

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Toast } from 'nexter-ui-component';
import { SAVE_TOAST_EVENT } from '../utils/saveToast';

export default function GlobalSaveToast() {
	const [ toast, setToast ] = useState( null );

	useEffect( () => {
		let timer;
		const onToast = ( e ) => {
			const d = ( e && e.detail ) || {};
			setToast( {
				type: d.type === 'error' ? 'error' : 'success',
				title: d.title || '',
				description: d.description || '',
			} );
			clearTimeout( timer );
			// Auto-dismiss success after 4s; keep errors until the user closes them.
			if ( d.type !== 'error' ) {
				timer = setTimeout( () => setToast( null ), 4000 );
			}
		};
		window.addEventListener( SAVE_TOAST_EVENT, onToast );
		return () => {
			window.removeEventListener( SAVE_TOAST_EVENT, onToast );
			clearTimeout( timer );
		};
	}, [] );

	if ( ! toast || typeof document === 'undefined' ) {
		return null;
	}

	return createPortal(
		<div
			aria-live="polite"
			style={ { position: 'fixed', bottom: 20, right: 20, zIndex: 99999, maxWidth: 380 } }
		>
			<Toast
				variant={ toast.type === 'error' ? 'error' : 'success' }
				title={ toast.title }
				description={ toast.description || undefined }
				onClose={ () => setToast( null ) }
			/>
		</div>,
		document.body
	);
}
