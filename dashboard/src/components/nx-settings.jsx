/**
 * Settings layout - the shape every settings screen takes.
 *
 * Chosen from how mature products lay out settings (v0, Sentry, Mistral,
 * Buffer): settings are grouped under a short heading, each group is one card,
 * and inside it every setting is a row with its name and one line of help on
 * the left and its control on the right. A reader scans the left column to
 * find a setting and the right column to see its state, and the two never
 * compete for the same line.
 *
 * Controls that need the width - a textarea, a long URL, a preview - drop below
 * the text instead (`stacked`), still inside the same row so the grouping
 * holds.
 *
 *   <NxSettingsGroup title="Titles" description="How titles are built.">
 *     <NxSettingRow label="Separator" description="…" control={ <Select/> } />
 *     <NxSettingRow label="Title template" stacked>
 *       <TemplateInput/>
 *     </NxSettingRow>
 *   </NxSettingsGroup>
 *   <NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ reset } />
 *
 * Markup only; the card, labels and controls come from the design system and
 * the layout rules live with the shell in style/global.scss.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxInfo } from './nx-form';
import NxButton from './nx-button';

/** A titled group of settings rows, in one card. */
export const NxSettingsGroup = ( { title, description, actions, children, footer, className = '', id } ) => (
	<section className={ `nxt_settings ${ className }`.trim() } id={ id }>
		{ ( title || description || actions ) &&
			<div className="nxt_settings__head">
				<div className="nxt_settings__heading">
					{ title && <h4 className="nxt_settings__title">{ title }</h4> }
					{ description && <p className="nxt_settings__desc">{ description }</p> }
				</div>
				{ actions && <div className="nxt_settings__actions">{ actions }</div> }
			</div>
		}
		<div className="nx-card nxt_settings__card">
			{ children }
			{ footer && <div className="nx-card__footer nxt_settings__foot">{ footer }</div> }
		</div>
	</section>
);

/**
 * One setting. `control` sits at the right of the row; `children` (or a
 * control with `stacked`) sits under the text across the row's full width.
 * A row can carry both - a switch on the right that reveals fields beneath.
 */
export const NxSettingRow = ( {
	label,
	description,
	tooltip,
	htmlFor,
	badge,
	control,
	stacked = false,
	/* A wider control column, for URLs and other long values. */
	wide = false,
	disabled = false,
	children,
	className = '',
} ) => {
	const below = stacked && control && ! children ? control : children;
	const right = stacked && ! children ? null : control;

	return (
		<div className={ `nxt_setting${ wide ? ' nxt_setting--wide' : '' }${ disabled ? ' is-disabled' : '' } ${ className }`.trim() }>
			<div className="nxt_setting__main">
				<div className="nxt_setting__text">
					{ label &&
						<div className="nxt_setting__label-row">
							{ htmlFor
								? <label className="nxt_setting__label" htmlFor={ htmlFor }>{ label }</label>
								: <span className="nxt_setting__label">{ label }</span>
							}
							{ tooltip && <NxInfo content={ tooltip } position="top" /> }
							{ badge }
						</div>
					}
					{ description && <p className="nxt_setting__desc">{ description }</p> }
				</div>
				{ right && <div className="nxt_setting__control">{ right }</div> }
			</div>
			{ below && <div className="nxt_setting__below">{ below }</div> }
		</div>
	);
};

/**
 * The save bar pinned to the bottom of a settings screen.
 *
 * Always present, so Save is in the same place on every screen, and it says
 * whether there is anything to save: "All changes saved" at rest, "Unsaved
 * changes" with Discard once something moves. Save stays disabled until then,
 * which is the cue that it did something.
 */
export const NxSaveBar = ( {
	dirty = false,
	saving = false,
	onSave,
	onDiscard,
	saveLabel,
	note,
	disabled = false,
} ) => (
	<div className={ 'nxt_savebar' + ( dirty ? ' is-dirty' : '' ) } role="region" aria-label={ __( 'Save changes', 'nexter-extension' ) }>
		<p className="nxt_savebar__status" aria-live="polite">
			<span className={ `nx-dot ${ dirty ? 'nx-dot--warning' : 'nx-dot--success' }` } aria-hidden="true" />
			{ note || ( dirty ? __( 'Unsaved changes', 'nexter-extension' ) : __( 'All changes saved', 'nexter-extension' ) ) }
		</p>
		<div className="nxt_savebar__actions">
			{ dirty && onDiscard &&
				<NxButton variant="secondary" size="sm" onClick={ onDiscard } disabled={ saving }>
					{ __( 'Discard', 'nexter-extension' ) }
				</NxButton>
			}
			<NxButton variant="primary" size="sm" onClick={ onSave } loading={ saving } disabled={ disabled || ( ! dirty && ! saving ) }>
				{ saveLabel || __( 'Save changes', 'nexter-extension' ) }
			</NxButton>
		</div>
	</div>
);

export default NxSettingsGroup;
