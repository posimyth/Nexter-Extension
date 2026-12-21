/**
 * Panel groups and rows - the layout inside every side panel.
 *
 * Taken from BoardUI's agent editor: a panel's settings are split into
 * groups, each group one soft card (.nx-pgroup), and inside it every setting
 * is a row (.nx-prow) split from the next by a hairline.
 *
 *   <NxPanelGroup title="Layout">
 *     <NxPanelRow label="Type" control={ <NxSegmented … /> } />
 *     <NxPanelRow label="Logo" stacked><MediaPicker /></NxPanelRow>
 *   </NxPanelGroup>
 *
 * A row is inline by default - name and one line of help on the left, the
 * control on the right. `stacked` puts a wide control (a textarea, a list, an
 * upload) beneath the name instead. A row can carry both: a switch on the
 * right that reveals fields beneath.
 *
 * Markup only; the look comes from the design system's .nx-pgroup/.nx-prow.
 */
import React, { useId, useState } from 'react';
import { NxIcon } from './nx-ui-icons';

/**
 * One card of related settings, with an optional heading above it.
 *
 * `collapsible` makes the card's first row a trigger carrying the title (and
 * an optional `description`), for long style forms - one group per element,
 * closed until wanted, in place of tabs nested in tabs. `defaultOpen` sets
 * where it starts.
 */
export const NxPanelGroup = ( { title, description, actions, padded = false, collapsible = false, defaultOpen = false, className = '', children } ) => {
	const [ open, setOpen ] = useState( defaultOpen );
	const bodyId = useId();

	if ( collapsible ) {
		return (
			<section className={ `nx-pgroup nx-pgroup--collapsible ${ className }`.trim() }>
				<div className={ 'nx-pgroup__card' + ( padded ? ' nx-pgroup__card--pad' : '' ) }>
					<button
						type="button"
						className="nx-pgroup__trigger"
						aria-expanded={ open }
						aria-controls={ bodyId }
						onClick={ () => setOpen( ( v ) => ! v ) }
					>
						<span className="nx-pgroup__trigger-text">
							{ title }
							{ description && <span className="nx-pgroup__trigger-desc">{ description }</span> }
						</span>
						<span className="nx-pgroup__chev" aria-hidden="true"><NxIcon.chevDown size={ 16 } /></span>
					</button>
					{ open && <div id={ bodyId } className="nx-pgroup__body">{ children }</div> }
				</div>
			</section>
		);
	}

	return (
		<section className={ `nx-pgroup ${ className }`.trim() }>
			{ ( title || actions ) &&
				<div className="nx-pgroup__head">
					{ title && <h4 className="nx-pgroup__title">{ title }</h4> }
					{ actions }
				</div>
			}
			<div className={ 'nx-pgroup__card' + ( padded ? ' nx-pgroup__card--pad' : '' ) }>{ children }</div>
		</section>
	);
};

/** One setting inside a group. */
export const NxPanelRow = ( {
	label,
	description,
	icon,
	htmlFor,
	control,
	stacked = false,
	disabled = false,
	className = '',
	children,
} ) => {
	const Label = htmlFor ? 'label' : 'p';
	const text = ( label || description ) &&
		<div className="nx-prow__text">
			{ label && <Label className="nx-prow__label" htmlFor={ htmlFor }>{ label }</Label> }
			{ description && <p className="nx-prow__desc">{ description }</p> }
		</div>;

	const lead = ( icon || text ) &&
		<div className="nx-prow__lead">
			{ icon && <span className="nx-prow__icon" aria-hidden="true">{ icon }</span> }
			{ text }
		</div>;

	const cls = `nx-prow${ stacked ? ' nx-prow--stacked' : '' }${ disabled ? ' is-disabled' : '' } ${ className }`.trim();

	if ( stacked ) {
		return (
			<div className={ cls }>
				{ ( lead || control ) &&
					<div className="nx-prow__head">
						{ lead }
						{ control && <div className="nx-prow__control">{ control }</div> }
					</div>
				}
				{ children && <div className="nx-prow__body">{ children }</div> }
			</div>
		);
	}

	return (
		<div className={ cls }>
			{ lead }
			{ ( control || children ) && <div className="nx-prow__control">{ control || children }</div> }
		</div>
	);
};

export default NxPanelGroup;

/**
 * The footer most panels carry: a way to the docs on the left, the action
 * on the right. Pass `children` instead for a footer of its own.
 */
export const NxPanelFooter = ( { docHref, docLabel, onSave, saveLabel, saving = false, disabled = false, children } ) => (
	<div className="nxt_panel__actions">
		{ docHref
			? <a className="nx-btn nx-btn--link nx-btn--sm" href={ docHref } target="_blank" rel="noopener noreferrer">{ docLabel }</a>
			: <span /> }
		{ children }
		{ onSave &&
			<button
				type="button"
				className={ 'nx-btn nx-btn--primary nx-btn--sm' + ( saving ? ' nx-btn--loading' : '' ) }
				onClick={ onSave }
				disabled={ disabled }
			>
				{ saveLabel }
			</button>
		}
	</div>
);

/**
 * One-of-many as rows in a group: a radio, the option's name, and a line on
 * what it does - instead of tiles or a radio group whose explanation hid in
 * tooltips. An option may carry a trailing `badge` (PRO, Supported) and be
 * `disabled`; `onLocked` runs when a disabled option is chosen, for a PRO
 * prompt.
 */
export const NxChoiceList = ( { name, value, onChange, options = [], ariaLabel } ) => (
	<div className="nx-pchoices" role="radiogroup" aria-label={ ariaLabel }>
		{ options.map( ( opt ) => {
			const checked = value === opt.value;
			return (
				<label
					key={ opt.value }
					className={ 'nx-prow nx-prow--choice' + ( checked ? ' is-checked' : '' ) + ( opt.disabled ? ' is-disabled' : '' ) }
					onClick={ opt.disabled && opt.onLocked ? ( e ) => { e.preventDefault(); opt.onLocked(); } : undefined }
				>
					<span className="nx-radio">
						<input
							type="radio"
							name={ name }
							value={ opt.value }
							checked={ checked }
							disabled={ !! opt.disabled }
							onChange={ () => onChange && onChange( opt.value ) }
						/>
						<span className="nx-radio__box"><span className="nx-radio__dot" /></span>
					</span>
					<span className="nx-prow__text">
						<span className="nx-prow__label">{ opt.label }</span>
						{ opt.description && <span className="nx-prow__desc">{ opt.description }</span> }
					</span>
					{ opt.badge && <span className="nx-prow__control">{ opt.badge }</span> }
				</label>
			);
		} ) }
	</div>
);
