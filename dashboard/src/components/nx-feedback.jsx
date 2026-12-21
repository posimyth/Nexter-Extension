/**
 * Empty states, confirmations and loading placeholders, from the design
 * system's .nx-empty, .nx-modal and .nx-skeleton.
 *
 * Settings and editors open beside the page in the side panel; a confirmation
 * is the one thing that still interrupts, because it asks a question that has
 * to be answered before anything else happens - "delete these 12 redirects?"
 * - and it is always short.
 */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { __ } from '@wordpress/i18n';
import NxButton from './nx-button';
import { NxIcon } from './nx-ui-icons';

/**
 * Names the cause and offers the way out. `actions` takes buttons; a bare
 * "nothing here" with nowhere to go is what this exists to avoid.
 */
export const NxEmpty = ( { icon, title, description, actions, footnote, className = '', compact = false } ) => (
	<div className={ `nx-empty nxt_empty${ compact ? ' nxt_empty--compact' : '' } ${ className }`.trim() }>
		{ icon && <span className="nx-empty__art" aria-hidden="true">{ icon }</span> }
		{ title && <p className="nxt_empty__title">{ title }</p> }
		{ description && <p className="nx-caption nxt_empty__desc">{ description }</p> }
		{ actions && <div className="nxt_empty__actions">{ actions }</div> }
		{ footnote && <p className="nx-caption nxt_empty__foot">{ footnote }</p> }
	</div>
);

const TONE_ICON = {
	danger: NxIcon.trash,
	warning: NxIcon.warning,
	success: NxIcon.checkCircle,
	info: NxIcon.info,
};

/**
 * A confirmation dialog. Rendered into the body so it covers the whole admin
 * screen, with focus moved onto the safe choice and Escape cancelling.
 */
export const NxConfirm = ( {
	open,
	tone = 'danger',
	title,
	body,
	confirmLabel,
	cancelLabel,
	busy = false,
	onConfirm,
	onCancel,
	children,
} ) => {
	const cancelRef = useRef( null );

	useEffect( () => {
		if ( ! open ) return undefined;
		const prev = document.activeElement;
		const raf = requestAnimationFrame( () => cancelRef.current?.focus() );
		const onKey = ( e ) => {
			if ( 'Escape' === e.key && ! busy ) onCancel?.();
		};
		document.addEventListener( 'keydown', onKey );
		return () => {
			cancelAnimationFrame( raf );
			document.removeEventListener( 'keydown', onKey );
			if ( prev && prev.focus ) prev.focus();
		};
	}, [ open, busy, onCancel ] );

	if ( ! open || typeof document === 'undefined' ) return null;

	const Icon = TONE_ICON[ tone ] || NxIcon.info;
	const modalTone = 'info' === tone ? '' : ` nx-modal--${ tone }`;

	return createPortal(
		<div className="nxt-ds nxt_dialog" role="presentation">
			<div className="nx-scrim nxt_dialog__scrim" onClick={ () => ! busy && onCancel?.() } />
			<div className={ `nx-modal${ modalTone } nxt_dialog__box` } role="alertdialog" aria-modal="true" aria-label={ typeof title === 'string' ? title : undefined }>
				<div className="nx-modal__header">
					<span className="nx-modal__icon"><Icon /></span>
					<p className="nx-modal__title">{ title }</p>
				</div>
				{ body && <p className="nx-modal__body">{ body }</p> }
				{ children && <div className="nx-modal__body">{ children }</div> }
				<div className="nx-modal__footer">
					<NxButton ref={ cancelRef } variant="secondary" size="sm" onClick={ onCancel } disabled={ busy }>
						{ cancelLabel || __( 'Cancel', 'nexter-extension' ) }
					</NxButton>
					<NxButton variant={ 'danger' === tone ? 'danger' : 'primary' } size="sm" onClick={ onConfirm } loading={ busy }>
						{ confirmLabel || __( 'Confirm', 'nexter-extension' ) }
					</NxButton>
				</div>
			</div>
		</div>,
		document.body
	);
};

/** Placeholder rows while a screen's data loads, shaped like settings rows. */
export const NxSkeletonRows = ( { rows = 3 } ) => (
	<div className="nx-card nxt_settings__card" aria-busy="true" aria-label={ __( 'Loading', 'nexter-extension' ) }>
		{ Array.from( { length: rows } ).map( ( _, i ) => (
			<div className="nxt_setting" key={ i }>
				<div className="nxt_setting__main">
					<div className="nxt_setting__text nxt_skel_text">
						<div className="nx-skeleton nx-skeleton--text nxt_skel_text__a" />
						<div className="nx-skeleton nx-skeleton--text nxt_skel_text__b" />
					</div>
					<div className="nx-skeleton nxt_skel_ctrl" />
				</div>
			</div>
		) ) }
	</div>
);

export default NxEmpty;
