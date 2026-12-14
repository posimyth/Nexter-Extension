/**
 * Form parts, as React, from design-system/components.css.
 *
 * Markup only - every rule lives in the design system, so a change there
 * reaches these without touching this file. The package's Field, Input,
 * Checkbox, Segmented and Tooltip each ship their own styling, which is what
 * put a second, unstyled checkbox beside every styled one in the CAPTCHA
 * panel.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* ---- Tooltip ---------------------------------------------------------- */

const InfoIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<path d="M12 16v-5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
		<path d="M12 8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
		<circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.6" />
	</svg>
);

/**
 * Wraps anything and shows a tooltip on hover or keyboard focus.
 *
 * The tooltip is drawn into the body, fixed to the window, and placed from the trigger's
 * measured position. A layer inside the trigger was shrunk to the width of a 14px icon (so a
 * sentence wrapped one word to a line) and was cut off by the side panel's scroll area at the
 * top and the sides. Out here neither can happen: it keeps 8px clear of every window edge and
 * flips to the other side of the trigger when there is no room on the preferred one.
 */
const TIP_GAP = 8;
const TIP_EDGE = 8;

export const NxTip = ( { content, position = 'top', children, className = '' } ) => {
	const [ open, setOpen ] = useState( false );
	const [ at, setAt ] = useState( null );
	const trigger = useRef( null );
	const layer = useRef( null );

	useLayoutEffect( () => {
		if ( ! open || ! trigger.current || ! layer.current ) return;

		const t = trigger.current.getBoundingClientRect();
		const w = layer.current.offsetWidth;
		const h = layer.current.offsetHeight;
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const clamp = ( v, lo, hi ) => Math.max( lo, Math.min( v, hi ) );

		let side = position;
		if ( 'top' === side && t.top - TIP_GAP - h < TIP_EDGE ) side = 'bottom';
		else if ( 'bottom' === side && t.bottom + TIP_GAP + h > vh - TIP_EDGE ) side = 'top';
		else if ( 'left' === side && t.left - TIP_GAP - w < TIP_EDGE ) side = 'right';
		else if ( 'right' === side && t.right + TIP_GAP + w > vw - TIP_EDGE ) side = 'left';

		let top;
		let left;
		if ( 'top' === side || 'bottom' === side ) {
			top = 'top' === side ? t.top - TIP_GAP - h : t.bottom + TIP_GAP;
			left = t.left + t.width / 2 - w / 2;
		} else {
			top = t.top + t.height / 2 - h / 2;
			left = 'left' === side ? t.left - TIP_GAP - w : t.right + TIP_GAP;
		}

		setAt( {
			top: clamp( top, TIP_EDGE, Math.max( TIP_EDGE, vh - h - TIP_EDGE ) ),
			left: clamp( left, TIP_EDGE, Math.max( TIP_EDGE, vw - w - TIP_EDGE ) ),
		} );
	}, [ open, position, content ] );

	/* Fixed to the window, so it would be left behind by a scroll. */
	useEffect( () => {
		if ( ! open ) return undefined;
		const close = () => setOpen( false );
		window.addEventListener( 'scroll', close, true );
		window.addEventListener( 'resize', close );
		return () => {
			window.removeEventListener( 'scroll', close, true );
			window.removeEventListener( 'resize', close );
		};
	}, [ open ] );

	if ( ! content ) return children;

	const show = () => setOpen( true );
	const hide = () => {
		setOpen( false );
		setAt( null );
	};

	return (
		<span
			ref={ trigger }
			className={ `nx-tip nx-tip--${ position } ${ className }`.trim() }
			onMouseEnter={ show }
			onMouseLeave={ hide }
			onFocus={ show }
			onBlur={ hide }
		>
			{ children }
			{ open && createPortal(
				<span
					ref={ layer }
					className="nxt-ds nxt_tip_layer"
					role="tooltip"
					style={ { top: at ? at.top : 0, left: at ? at.left : 0, visibility: at ? 'visible' : 'hidden' } }
				>
					<span className="nx-tooltip nx-tooltip--sm">{ content }</span>
				</span>,
				document.body
			) }
		</span>
	);
};

/** The (i) that carries a tooltip, as used beside field labels. */
export const NxInfo = ( { content, position = 'top' } ) => (
	<NxTip content={ content } position={ position } className="nxt_info">
		<span className="nxt_info__dot" tabIndex={ 0 } role="button" aria-label={ content }>
			<InfoIcon />
		</span>
	</NxTip>
);

/* ---- Field ------------------------------------------------------------ */

/**
 * Label, control, hint. `extra` sits at the far end of the label row, which is
 * where the section badges ("Coming Soon", "NOT INSTALLED") go.
 */
export const NxField = ( { label, htmlFor, tooltip, tooltipPosition = 'right', hint, extra, className = '', children } ) => (
	<div className={ `nx-field ${ className }`.trim() }>
		{ ( label || extra ) &&
			<div className="nxt_field__row">
				{ label &&
					<label className="nx-label" htmlFor={ htmlFor }>
						{ label }
						{ tooltip && <NxInfo content={ tooltip } position={ tooltipPosition } /> }
					</label>
				}
				{ extra && <span className="nxt_field__extra">{ extra }</span> }
			</div>
		}
		{ children }
		{ hint && <span className="nx-hint">{ hint }</span> }
	</div>
);

/* ---- Checkbox --------------------------------------------------------- */

/**
 * The input stays in the DOM for semantics and is visually hidden by the
 * design system; the box beside it is what is drawn, and it has to be the
 * input's immediate sibling for the checked and focus rules to reach it.
 */
export const NxCheck = ( { checked, disabled, onChange, label, id, small = false, className = '' } ) => (
	<label className={ `nx-check${ small ? ' nx-check--sm' : '' } ${ className }`.trim() }>
		<input
			type="checkbox"
			id={ id }
			checked={ !! checked }
			disabled={ !! disabled }
			onChange={ ( e ) => onChange && onChange( e.target.checked, e ) }
		/>
		<span className="nx-check__box">
			<svg className="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
				<path className="nx-check__tick" d="M4 8.2 6.9 11 12 5.4" pathLength="1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
			</svg>
		</span>
		{ label && <span className="nx-check__label">{ label }</span> }
	</label>
);

/**
 * The same control in a bordered card, which lights up when it is checked.
 *
 * One label rather than a card wrapped around NxCheck: labels cannot nest, and
 * a nested one takes the click twice, toggling the box straight back off.
 */
export const NxCheckCard = ( { checked, disabled, onChange, label, id, trail, className = '' } ) => (
	<label className={ `nx-check nx-check-card ${ className }`.trim() }>
		<input
			type="checkbox"
			id={ id }
			checked={ !! checked }
			disabled={ !! disabled }
			onChange={ ( e ) => onChange && onChange( e.target.checked, e ) }
		/>
		<span className="nx-check__box">
			<svg className="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
				<path className="nx-check__tick" d="M4 8.2 6.9 11 12 5.4" pathLength="1" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
			</svg>
		</span>
		{ label && <span className="nx-check__label">{ label }</span> }
		{ trail }
	</label>
);

/* ---- Radio ------------------------------------------------------------ */

/**
 * One option. Like NxCheck, the input stays in the DOM for semantics and
 * keyboard behaviour and the box beside it is what is drawn - so it has to be
 * the input's immediate sibling for the checked and focus rules to reach it.
 */
export const NxRadio = ( { name, value, checked, disabled, onChange, label, id, small = false, className = '' } ) => (
	<label className={ `nx-radio${ small ? ' nx-radio--sm' : '' } ${ className }`.trim() }>
		<input
			type="radio"
			id={ id }
			name={ name }
			value={ value }
			checked={ !! checked }
			disabled={ !! disabled }
			onChange={ ( e ) => onChange && onChange( value, e ) }
		/>
		<span className="nx-radio__box">
			<span className="nx-radio__dot" />
		</span>
		{ label && <span className="nx-radio__label">{ label }</span> }
	</label>
);

/**
 * A set of them sharing one name, so the browser handles arrow-key movement
 * between options itself.
 *
 * An option may carry a tooltip, which sits beside its label the way a
 * field's does.
 */
export const NxRadioGroup = ( { name, value, onChange, options = [], inline = false, className = '' } ) => (
	<div className={ `nx-radiogroup${ inline ? ' nx-radiogroup--inline' : '' } ${ className }`.trim() } role="radiogroup">
		{ options.map( ( opt ) => (
			<span className="nxt_radio_row" key={ opt.value }>
				<NxRadio
					name={ name }
					value={ opt.value }
					checked={ value === opt.value }
					disabled={ opt.disabled }
					onChange={ onChange }
					label={ opt.label }
				/>
				{ opt.tooltip && <NxInfo content={ opt.tooltip } position={ opt.tooltipPosition || 'top' } /> }
			</span>
		) ) }
	</div>
);

/* ---- Sliding indicator ------------------------------------------------ */

/**
 * Moves an indicator onto whichever child is selected.
 *
 * Shared by segmented and underline tabs, which differ only in what moves: a
 * thumb that takes the tab's whole box, or a bar that takes its width and
 * stays pinned to the bottom edge. Either way the geometry has to be measured,
 * because tabs are as wide as their labels.
 */
const useSlidingIndicator = ( { box } ) => {
	const listRef = useRef( null );
	const indicatorRef = useRef( null );
	/* The first placement is a jump from nowhere, so it is made without a
	   transition; every one after it slides. */
	const [ ready, setReady ] = useState( false );

	const place = ( skipTransition ) => {
		const list = listRef.current;
		const indicator = indicatorRef.current;
		if ( ! list || ! indicator ) return;

		const active = list.querySelector( '[aria-selected="true"]' );
		if ( ! active ) {
			indicator.style.width = '0px';
			return;
		}

		if ( skipTransition ) indicator.style.transition = 'none';

		indicator.style.width = `${ active.offsetWidth }px`;
		if ( box ) {
			indicator.style.height = `${ active.offsetHeight }px`;
			indicator.style.transform = `translate(${ active.offsetLeft }px, ${ active.offsetTop }px)`;
		} else {
			indicator.style.transform = `translateX(${ active.offsetLeft }px)`;
		}

		if ( skipTransition ) {
			/* Commit the placement before the transition goes back on, or the
			   browser folds both into one change and animates it anyway. */
			void indicator.offsetWidth;
			indicator.style.transition = '';
		}
	};

	useLayoutEffect( () => {
		place( ! ready );
		if ( ! ready ) setReady( true );
	} );

	/* Labels reflow when the container resizes - a panel opening, a window drag
	   - and the indicator has to follow. */
	useEffect( () => {
		const list = listRef.current;
		if ( ! list || typeof ResizeObserver === 'undefined' ) return undefined;
		const observer = new ResizeObserver( () => place( false ) );
		observer.observe( list );
		// Tabs can resize without the list (late web-font load), which left the bar off its label.
		list.querySelectorAll( '[role="tab"]' ).forEach( ( tab ) => observer.observe( tab ) );
		return () => observer.disconnect();
	}, [] );

	return { listRef, indicatorRef };
};

/**
 * Arrow-key roving-tabindex navigation for a WAI-ARIA tablist: Left/Right (and
 * Up/Down, since both NxSegmented and NxTabs can be laid out either way) move
 * selection between enabled tabs, Home/End jump to the first/last. Shared by
 * NxSegmented and NxTabs so both get the same keyboard behaviour for free.
 */
const useRovingTabKeyDown = ( options, value, onChange, listRef ) => {
	return ( e ) => {
		const enabled = options.filter( ( opt ) => ! opt.disabled );
		if ( ! enabled.length ) return;
		const currentIndex = enabled.findIndex( ( opt ) => opt.value === value );

		let nextIndex = null;
		if ( e.key === 'ArrowRight' || e.key === 'ArrowDown' ) {
			nextIndex = currentIndex === -1 ? 0 : ( currentIndex + 1 ) % enabled.length;
		} else if ( e.key === 'ArrowLeft' || e.key === 'ArrowUp' ) {
			nextIndex = currentIndex === -1 ? enabled.length - 1 : ( currentIndex - 1 + enabled.length ) % enabled.length;
		} else if ( e.key === 'Home' ) {
			nextIndex = 0;
		} else if ( e.key === 'End' ) {
			nextIndex = enabled.length - 1;
		} else {
			return;
		}

		e.preventDefault();
		const next = enabled[ nextIndex ];
		if ( onChange ) onChange( next.value );

		const list = listRef && listRef.current;
		if ( list ) {
			const button = list.querySelectorAll( '[role="tab"]' )[ options.indexOf( next ) ];
			if ( button ) button.focus();
		}
	};
};

/* ---- Segmented -------------------------------------------------------- */

/**
 * The selected tab is a single element that moves, not a background that jumps
 * from one button to the next - that is the whole point of the pattern, and it
 * is why the design system gives .nx-segmented a __thumb to slide.
 *
 * Its position is measured rather than declared, because the tabs are as wide
 * as their labels and only the browser knows how wide that is. The measurement
 * has to run before paint, or the thumb lands a frame late.
 */
export const NxSegmented = ( { options, value, onChange, className = '', ariaLabel } ) => {
	const { listRef, indicatorRef } = useSlidingIndicator( { box: true } );
	const onKeyDown = useRovingTabKeyDown( options, value, onChange, listRef );

	return (
		<div className={ `nx-segmented ${ className }`.trim() } role="tablist" aria-label={ ariaLabel } ref={ listRef } onKeyDown={ onKeyDown }>
			<span className="nx-segmented__thumb" ref={ indicatorRef } aria-hidden="true" />
			{ options.map( ( opt ) => (
				<button
					key={ opt.value }
					type="button"
					role="tab"
					className="nx-segmented__item"
					aria-selected={ value === opt.value }
					aria-controls={ opt.panelId }
					tabIndex={ value === opt.value ? 0 : -1 }
					disabled={ opt.disabled }
					onClick={ () => onChange && onChange( opt.value ) }
				>
					{ opt.label }
					{ opt.count !== undefined && <span className="nx-segmented__count">{ opt.count }</span> }
				</button>
			) ) }
		</div>
	);
};

/* ---- Underline tabs --------------------------------------------------- */

/**
 * The same choice as segmented, drawn on a row with a rule under it.
 *
 * Two variants: 'underline' marks the selection with a 2px bar on that rule,
 * 'pill' with a filled shape behind the tab. The pill takes the tab's whole
 * box, so it is measured as a box; the bar only needs the width.
 *
 * The indicator is absolutely placed against .nx-tabs, so that element is also
 * what scrolls when the tabs overflow - otherwise it would stay put while the
 * tabs slid past underneath it.
 */
export const NxTabs = ( { options, value, onChange, variant = 'underline', className = '', ariaLabel } ) => {
	const isPill = variant === 'pill';
	const { listRef, indicatorRef } = useSlidingIndicator( { box: isPill } );
	const tabListRef = useRef( null );
	const onKeyDown = useRovingTabKeyDown( options, value, onChange, tabListRef );

	return (
		<div className={ `nx-tabs${ isPill ? ' nx-tabs--pill' : '' } ${ className }`.trim() } ref={ listRef }>
			<div className="nx-tabs__list" role="tablist" aria-label={ ariaLabel } ref={ tabListRef } onKeyDown={ onKeyDown }>
				{ options.map( ( opt ) => (
					<button
						key={ opt.value }
						type="button"
						role="tab"
						className="nx-tabs__tab"
						aria-selected={ value === opt.value }
						aria-controls={ opt.panelId }
						tabIndex={ value === opt.value ? 0 : -1 }
						disabled={ opt.disabled }
						onClick={ () => onChange && onChange( opt.value ) }
					>
						<span className="nx-tabs__label">{ opt.label }</span>
						{ opt.count !== undefined && <span className="nx-tabs__count">{ opt.count }</span> }
					</button>
				) ) }
			</div>
			<span className="nx-tabs__bar" ref={ indicatorRef } aria-hidden="true" />
		</div>
	);
};
