/**
 * Content SEO – global toast notification (fixed top-right, auto-dismiss).
 * Thin wrapper around the Nexter UI Toast that keeps the visible/auto-dismiss API.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useEffect } from 'react';
import { Toast as NxpToast, Spinner } from 'nexter-ui-component';

/**
 * Toast notification – fixed top-right, dismissible.
 *
 * @param {Object} props
 * @param {boolean} props.visible Whether toast is visible.
 * @param {Function} props.onDismiss Callback when dismissed.
 * @param {string} [props.title] Title text.
 * @param {string} [props.message] Description text.
 * @param {string} [props.variant] 'success' | 'info' | 'warning' | 'error'.
 * @param {boolean} [props.showSpinner] Show loading spinner.
 */
export default function Toast( {
	visible,
	onDismiss,
	title = '',
	message = '',
	variant = 'info',
	showSpinner = false,
} ) {
	useEffect( () => {
		if ( ! visible ) return undefined;
		const timeoutId = setTimeout( () => onDismiss?.(), 3000 );
		return () => clearTimeout( timeoutId );
	}, [ visible, onDismiss ] );

	if ( ! visible ) return null;

	return (
		<div style={ { position: 'fixed', top: 20, right: 20, zIndex: 99999, maxWidth: 380 } }>
			<NxpToast
				variant={ variant }
				title={ title || undefined }
				description={ message || undefined }
				icon={ showSpinner ? <Spinner size="sm" /> : undefined }
				onClose={ onDismiss }
			/>
		</div>
	);
}
