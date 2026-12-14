/**
 * Side panel — settings open beside the page rather than over it.
 *
 * Follows the BoardUI multi-agent-chat inspector: a 356px column that sits in
 * the flex row next to the content and makes it shrink, rather than a drawer
 * laid over the top. Nothing is dimmed or blocked, so the cards stay readable
 * and usable while a feature is being configured.
 *
 * Its own header and footer are fixed; only the middle scrolls.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { __ } from '@wordpress/i18n';

/** Matches --nxt-panel-dur in the stylesheet. */
const TRANSITION_MS = 280;

/* `wide` is for long, structured forms - a schema with repeating groups - where
   the standard column would stack every pair of fields into a narrow strip. */
const NxSidePanel = ( { open, title, byline, onClose, footer, children, wide = false } ) => {
	/* Mounted lags open so the panel is still in the DOM while it animates out;
	   shown lags mounted so the browser has a committed closed state to animate
	   from, rather than the panel appearing already open. */
	const [ mounted, setMounted ] = useState( open );
	const [ shown, setShown ] = useState( false );
	const asideRef = useRef( null );

	useEffect( () => {
		if ( open ) {
			setMounted( true );
			const raf = requestAnimationFrame( () => requestAnimationFrame( () => setShown( true ) ) );
			return () => cancelAnimationFrame( raf );
		}

		setShown( false );
		const timer = setTimeout( () => setMounted( false ), TRANSITION_MS );
		return () => clearTimeout( timer );
	}, [ open ] );

	/* The column that has to widen is the slot, not the panel, so its open state
	   is set here rather than by whichever screen happens to own the panel. */
	useEffect( () => {
		const slot = document.getElementById( 'nxt-shell-panel' );
		if ( slot ) {
			// A panel opened from inside another stacks on it; the slot stays open while any panel is.
			slot.classList.toggle( 'is-open', shown || !! slot.querySelector( '.nxt_panel.is-open' ) );
			slot.classList.toggle( 'is-wide', !! slot.querySelector( '.nxt_panel--wide.is-open' ) );
		}
	}, [ shown, wide ] );

	useEffect( () => {
		if ( ! open ) return undefined;
		const onKey = ( e ) => {
			// Only the topmost stacked panel closes on Escape.
			const el = asideRef.current;
			if ( e.key === 'Escape' && ( ! el || ! el.nextElementSibling ) ) onClose();
		};
		document.addEventListener( 'keydown', onKey );
		return () => document.removeEventListener( 'keydown', onKey );
	}, [ open, onClose ] );

	/* Clicking away closes it, the way any inspector behaves - the close button
	   is there for people who look for one, not the only way out.

	   This asks whether the click landed in the shell rather than whether it
	   missed the panel: dropdowns, tooltips and dialogs render into the body,
	   outside the shell, so a miss test would shut the panel the moment someone
	   opened a select inside it. Pointerdown rather than click so a drag that
	   starts on the page does not count, and so a click on Configure still
	   opens its panel after this one closes. */
	useEffect( () => {
		if ( ! open ) return undefined;

		const onPointerDown = ( e ) => {
			const shell = document.querySelector( '.nxtext_dashboard_main_cover' );
			if ( ! shell || ! shell.contains( e.target ) ) return;
			if ( e.target.closest( '#nxt-shell-panel' ) ) return;
			/* Controls that open a panel themselves opt out, so clicking one does
			   not close and immediately reopen in the same gesture. */
			if ( e.target.closest( '[data-nxt-panel-keep]' ) ) return;
			onClose();
		};

		document.addEventListener( 'pointerdown', onPointerDown );
		return () => document.removeEventListener( 'pointerdown', onPointerDown );
	}, [ open, onClose ] );

	if ( ! mounted ) return null;

	/* Rendered into the shell's own slot, so the panel is a sibling of the
	   sidebar and the main panel rather than a child of the page inside one. */
	const slot = typeof document !== 'undefined' && document.getElementById( 'nxt-shell-panel' );
	if ( ! slot ) return null;

	return createPortal(
		<aside ref={ asideRef } className={ 'nxt_panel' + ( wide ? ' nxt_panel--wide' : '' ) + ( shown ? ' is-open' : '' ) } aria-label={ title }>
			<div className={ 'nxt_panel__head' + ( byline ? '' : ' nxt_panel__head--center' ) }>
				<div className="nxt_panel__heading">
					<p className="nxt_panel__title">{ title }</p>
					{ byline && ( 'string' === typeof byline && /[<&]/.test( byline )
						/* Some descriptions come from the server with a link in
						   them; they are the plugin's own strings. */
						? <p className="nxt_panel__byline" dangerouslySetInnerHTML={ { __html: byline } } />
						: <p className="nxt_panel__byline">{ byline }</p> ) }
				</div>
				<button
					type="button"
					className="nx-iconbtn nxt_panel__close"
					onClick={ onClose }
					aria-label={ __( 'Close', 'nexter-extension' ) }
				>
					<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
						<path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
					</svg>
				</button>
			</div>

			<div className="nxt_panel__body">{ children }</div>

			{ footer && <div className="nxt_panel__foot">{ footer }</div> }
		</aside>,
		slot
	);
};

export default NxSidePanel;
