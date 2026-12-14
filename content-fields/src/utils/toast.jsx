/**
 * Imperative toast bridge over the design system's NxToasts.
 *
 * @package Nexter_Extension
 * @since 4.7.0
 */

import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { NxToasts, useNxToasts } from 'nxt-dashboard/components/nx-toast';

const DEFAULT_DURATION = 4000;
// Warnings carry a full sentence explaining what was saved but is not taking effect, so they
// need longer than a one-word "Saved." confirmation to actually be readable.
const WARNING_DURATION = 9000;
// Errors are not auto-dismissed on the 4 s default; they stay long enough to read and have a close button.
const ERROR_DURATION = 15000;

// Bridge between the imperative API and the mounted React viewport.
let pushToast = null;
let pending = [];

function ToastViewport() {
	const toasts = useNxToasts();

	useEffect( () => {
		pushToast = toasts.push;
		// Flush anything requested before the viewport mounted.
		if ( pending.length ) {
			pending.forEach( ( item ) => pushToast( item ) );
			pending = [];
		}
		return () => {
			pushToast = null;
		};
	}, [ toasts.push ] );

	return <div className="nxt-ds"><NxToasts items={ toasts.items } dismiss={ toasts.dismiss } /></div>;
}

let mounted = false;

function ensureViewport() {
	if ( mounted || typeof document === 'undefined' ) {
		return;
	}
	mounted = true;
	const host = document.createElement( 'div' );
	host.className = 'nxt_cf_toast_host';
	document.body.appendChild( host );
	createRoot( host ).render( <ToastViewport /> );
}

function show( message, tone, duration = DEFAULT_DURATION ) {
	ensureViewport();
	const item = { title: message, tone, duration };
	if ( pushToast ) {
		return pushToast( item );
	}
	pending.push( item );
	return null;
}

// Mirror the react-toastify surface used across the app.
export const toast = {
	success: ( message ) => show( message, 'success' ),
	error: ( message ) => show( message, 'error', ERROR_DURATION ),
	// Saved, but something in the payload is not taking effect - the server explains why in a
	// `warnings` array on the save response. Distinct from error: the write DID succeed.
	warning: ( message ) => show( message, 'warning', WARNING_DURATION ),
	info: ( message ) => show( message, 'info' ),
};

export default toast;
