/**
 * The design system's Notification, as a React component.
 *
 * Markup and class names follow design-system/components.css (.nx-toast), so
 * the styling comes from the compiled design system rather than being restated
 * here: a 400px card with a 40px tone badge, a 44px right inset reserved for
 * the close button, and a 3px countdown pinned to the bottom edge that empties
 * with scaleX from a left origin.
 *
 * Usage:
 *   const toasts = useNxToasts();
 *   toasts.push( { tone: 'success', title: __( 'Saved' ) } );
 *   …
 *   <NxToasts { ...toasts } />
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { __ } from '@wordpress/i18n';

const DEFAULT_DURATION = 3200;

/** Leaving animation length, matching .nx-toast's transition in the DS. */
const EXIT_MS = 300;

const ToneIcon = ( { tone } ) => {
	if ( tone === 'error' ) {
		return (
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
				<path d="M12 8v5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
				<path d="M12 16h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
				<path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z" stroke="currentColor" strokeWidth="1.5" />
			</svg>
		);
	}

	if ( tone === 'success' ) {
		return (
			<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
				<path d="M4.25 13.5 8.75 18 19.75 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
			</svg>
		);
	}

	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<path d="M12 16v-5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
			<path d="M12 8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
			<path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z" stroke="currentColor" strokeWidth="1.5" />
		</svg>
	);
};

/**
 * Owns the queue. Kept separate from the renderer so a screen can fire a toast
 * from anywhere without threading the markup through.
 */
export function useNxToasts() {
	const [ items, setItems ] = useState( [] );
	const seq = useRef( 0 );

	const dismiss = useCallback( ( id ) => {
		setItems( ( list ) => list.map( ( t ) => ( t.id === id ? { ...t, leaving: true } : t ) ) );
		setTimeout( () => {
			setItems( ( list ) => list.filter( ( t ) => t.id !== id ) );
		}, EXIT_MS );
	}, [] );

	const push = useCallback( ( toast ) => {
		const id = ++seq.current;
		setItems( ( list ) => [ ...list, { duration: DEFAULT_DURATION, tone: 'info', ...toast, id } ] );
		return id;
	}, [] );

	return { items, push, dismiss };
}

const NxToast = ( { toast, onDismiss } ) => {
	const progressRef = useRef( null );

	useEffect( () => {
		const bar = progressRef.current;
		if ( ! bar || ! toast.duration ) return undefined;

		/* A freshly mounted element has no committed style, so setting the
		   transition and the end value in the same frame makes it jump straight
		   to empty. Reading offsetWidth commits the start value first. */
		bar.style.transition = 'none';
		bar.style.transform = 'scaleX(1)';
		void bar.offsetWidth;
		bar.style.transition = `transform ${ toast.duration }ms linear`;
		bar.style.transform = 'scaleX(0)';

		const timer = setTimeout( () => onDismiss( toast.id ), toast.duration );
		return () => clearTimeout( timer );
	}, [ toast.id, toast.duration, onDismiss ] );

	return (
		<div
			className={
				'nx-toast'
				+ ( toast.tone !== 'info' ? ` nx-toast--${ toast.tone }` : '' )
				/* A title on its own is a different shape from a title over a
				   body, so it takes the compact variant rather than sitting
				   top-aligned against a badge twice its height. */
				+ ( toast.body ? '' : ' nx-toast--compact' )
				+ ( toast.leaving ? ' is-leaving' : '' )
			}
			role={ toast.tone === 'error' ? 'alert' : 'status' }
		>
			<span className="nx-toast__badge"><ToneIcon tone={ toast.tone } /></span>

			<div className="nx-toast__content">
				<div className="nx-toast__head">
					<p className="nx-toast__title">{ toast.title }</p>
				</div>
				{ toast.body && <p className="nx-toast__body">{ toast.body }</p> }
			</div>

			<button
				type="button"
				className="nx-toast__close"
				aria-label={ __( 'Dismiss', 'nexter-extension' ) }
				onClick={ () => onDismiss( toast.id ) }
			>
				<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
					<path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
				</svg>
			</button>

			{ !! toast.duration && <span className="nx-toast__progress" ref={ progressRef } /> }
		</div>
	);
};

/**
 * The stack. Bottom-right, as the design system's spec states.
 *
 * Deliberately carries no role: each toast is already its own status/alert live
 * region, so a landmark here adds nothing - and WordPress's editor stylesheet
 * sets [role="region"] { position: relative }, which outranked this element's
 * own position: fixed on load order and dropped the stack into the page flow
 * thousands of pixels down.
 */
export const NxToasts = ( { items, dismiss } ) => {
	if ( ! items.length ) return null;

	return (
		<div className="nxt_toasts">
			{ items.map( ( toast ) => (
				<NxToast key={ toast.id } toast={ toast } onDismiss={ dismiss } />
			) ) }
		</div>
	);
};

export default NxToasts;
