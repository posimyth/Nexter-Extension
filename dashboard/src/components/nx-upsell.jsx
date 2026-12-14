/**
 * The upgrade prompt for anything on a higher plan.
 *
 * One card, two ways of showing it:
 *
 *   NxUpsell        veils a screen whose feature is locked, so the user still
 *                   sees what they would be configuring. Its parent must be
 *                   positioned; the veil covers the parent and centres the card.
 *
 *   NxUpsellDialog  the same card as a dialog over the whole window, for a
 *                   locked control the user just clicked. Closes on the button,
 *                   the overlay or Escape.
 *
 *   <div className="nxp-relative">
 *     …the locked form…
 *     <NxUpsell title="…" plan="…" features={[…]} ctaHref="…" />
 *   </div>
 *
 * Built from the design system's modal, badge and button, laid out like a
 * plan card: what is locked, the plan that unlocks it and what that plan
 * includes, then one action.
 */
import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { __ } from '@wordpress/i18n';
import { NxIcon } from './nx-ui-icons';

/* The card itself, shared by both. Nothing here knows whether it is sitting
   under a veil or in a dialog - that is the only way the two stay identical. */
const UpsellCard = ( { titleId, title, description, plan, features = [], ctaLabel, ctaHref, ctaIcon, note, onClose } ) => (
	<section className="nx-modal nxt_upsell__card" role="region" aria-labelledby={ titleId }>
		<div className="nx-modal__header nxt_upsell__head">
			<span className="nx-badge nx-badge--primary nxt_upsell__badge">
				<NxIcon.lock size={ 14 } />
				{ __( 'PRO', 'nexter-extension' ) }
			</span>
			<h3 className="nx-modal__title" id={ titleId }>{ title }</h3>
			{ description && <p className="nxt_upsell__desc">{ description }</p> }

			{ onClose &&
				<button
					type="button"
					className="nx-iconbtn nx-iconbtn--sm nxt_upsell__close"
					onClick={ onClose }
					aria-label={ __( 'Close', 'nexter-extension' ) }
				>
					<NxIcon.x size={ 16 } />
				</button>
			}
		</div>

		<div className="nx-modal__body nxt_upsell__body">
			{ ( plan || features.length > 0 ) &&
				<div className="nxt_upsell__plan">
					{ plan && <p className="nxt_upsell__plan-name">{ plan }</p> }
					{ features.length > 0 &&
						<ul className="nxt_upsell__list">
							{ features.map( ( item ) => (
								<li key={ item } className="nxt_upsell__item">
									<NxIcon.check size={ 16 } />
									{ item }
								</li>
							) ) }
						</ul>
					}
				</div>
			}

			<a className="nx-btn nx-btn--primary nx-btn--block" href={ ctaHref } target="_blank" rel="noopener noreferrer">
				{ ctaIcon }
				<span className="nx-btn__label">{ ctaLabel || __( 'Upgrade Now', 'nexter-extension' ) }</span>
			</a>

			{ note && <p className="nxt_upsell__note">{ note }</p> }
		</div>
	</section>
);

const NxUpsell = ( props ) => {
	const titleId = useId();

	return (
		<div className="nxt_upsell">
			<UpsellCard { ...props } titleId={ titleId } />
		</div>
	);
};

/**
 * The same prompt raised over the window, for a locked control the user has
 * just clicked rather than a whole screen they cannot use.
 */
export const NxUpsellDialog = ( { open, onClose, ...rest } ) => {
	const titleId = useId();

	useEffect( () => {
		if ( ! open || ! onClose ) return undefined;
		const onKey = ( e ) => {
			if ( 'Escape' === e.key ) onClose();
		};
		document.addEventListener( 'keydown', onKey );
		return () => document.removeEventListener( 'keydown', onKey );
	}, [ open, onClose ] );

	if ( ! open ) return null;

	/* Portalled to the body so the dialog is never clipped by the panel that
	   happens to own the locked control, and scoped back into .nxt-ds so it
	   still gets the design system - every rule in it is scoped to that class,
	   so anything rendered outside gets none of it. */
	return createPortal(
		<div className="nxt-ds">
			<div
				className="nxt_upsell nxt_upsell--dialog"
				role="dialog"
				aria-modal="true"
				aria-labelledby={ titleId }
				onMouseDown={ ( e ) => {
					if ( onClose && e.target === e.currentTarget ) onClose();
				} }
			>
				<UpsellCard { ...rest } titleId={ titleId } onClose={ onClose } />
			</div>
		</div>,
		document.body
	);
};

export default NxUpsell;
