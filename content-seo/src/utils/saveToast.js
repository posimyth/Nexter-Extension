/**
 * Content SEO – tiny cross-component emitter for save-feedback toasts.
 *
 * updateSettings() (and any other write path) calls emitSaveToast() on success/failure, and a
 * single global listener rendered by SeoLayout shows the Toast. This gives every settings sub-tab
 * (On-Page / Technical / Redirects / Tools) consistent "Saved" / error feedback without wiring a
 * toast into each of the ~15 section components.
 *
 * @package Nexter_Extension
 */

export const SAVE_TOAST_EVENT = 'nxtseo:save-toast';

/**
 * Dispatch a save-feedback toast.
 *
 * @param {'success'|'error'} type        Toast variant.
 * @param {string}            title       Toast title.
 * @param {string}            [description] Optional secondary line.
 * @returns {void}
 */
export function emitSaveToast( type, title, description ) {
	if ( typeof window === 'undefined' || typeof window.dispatchEvent !== 'function' ) {
		return;
	}
	window.dispatchEvent(
		new CustomEvent( SAVE_TOAST_EVENT, { detail: { type, title, description } } )
	);
}
