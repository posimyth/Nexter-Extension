/**
 * Toasts for the Code Snippets screens.
 *
 * Any screen calls csToast(); the one <CsToasts/> mounted at the app root
 * shows them with the design system's notification. A window event carries
 * them across, so deep components need no context to say something.
 */
import React, { useEffect } from 'react';
import { NxToasts, useNxToasts } from 'nxt-dashboard/components/nx-toast';

const EVENT = 'nxt-cs:toast';

export const csToast = ( toast ) => window.dispatchEvent( new CustomEvent( EVENT, { detail: toast } ) );

export const CsToasts = () => {
	const toasts = useNxToasts();
	useEffect( () => {
		const on = ( e ) => toasts.push( e.detail || {} );
		window.addEventListener( EVENT, on );
		return () => window.removeEventListener( EVENT, on );
	}, [ toasts.push ] ); // eslint-disable-line react-hooks/exhaustive-deps
	return <div className="nxt-ds"><NxToasts items={ toasts.items } dismiss={ toasts.dismiss } /></div>;
};
