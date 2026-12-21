/**
 * The package's form controls, rebuilt on the design system.
 *
 * Each export keeps the prop names the screens already pass, so a screen moves
 * over by changing where it imports them from - the same trick nx-modal-panel
 * uses for Modal. None of them hold styling of their own; it all comes from
 * design-system/components.css.
 *
 * Button, Container, CopyInput and Progress are here too, so no screen needs
 * the package's versions of them.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxField, NxCheck, NxSegmented as NxSeg, NxInfo, NxRadioGroup as NxRadios } from './nx-form';
import NxSwitch from './nx-switch';
import NxSelect from './nx-select';

/* ---- Field ------------------------------------------------------------ */

export const Field = ( { label, htmlFor, tooltip, tooltipPosition, hint, error, className, extraContent, children } ) => (
	<NxField
		label={ label }
		htmlFor={ htmlFor }
		tooltip={ tooltip }
		tooltipPosition={ tooltipPosition || 'right' }
		hint={ error ? undefined : hint }
		extra={ extraContent }
		className={ className }
	>
		{ children }
		{ error && <span className="nx-error">{ error }</span> }
	</NxField>
);

/* ---- Text controls ---------------------------------------------------- */

export const Input = ( { className = '', ...rest } ) => (
	<input className={ `nx-input ${ className }`.trim() } { ...rest } />
);

export const Textarea = ( { className = '', rows = 4, ...rest } ) => (
	/* .nx-textarea is a modifier of .nx-input, which carries the surface,
	   border and focus ring; on its own it fell back to WordPress's textarea. */
	<textarea className={ `nx-input nx-textarea ${ className }`.trim() } rows={ rows } { ...rest } />
);

/* ---- Choice controls -------------------------------------------------- */

export const Checkbox = ( { label, checked, disabled, onChange, lock, onLockClick, className } ) => {
	if ( lock ) {
		/* Locked rows are a button that explains why rather than a checkbox
		   that refuses to move. */
		return (
			<button type="button" className={ `nx-check nxt_check_locked ${ className || '' }`.trim() } onClick={ onLockClick }>
				<span className="nx-check__box" aria-hidden="true" />
				<span className="nx-check__label">{ label }</span>
			</button>
		);
	}

	return (
		<NxCheck
			label={ label }
			checked={ checked }
			disabled={ disabled }
			onChange={ ( next, e ) => onChange && onChange( next, e ) }
			className={ className }
		/>
	);
};

export const Toggle = ( { checked, onChange, disabled, label, id, className } ) => (
	<NxSwitch
		checked={ checked }
		disabled={ disabled }
		label={ label }
		id={ id }
		className={ className }
		onChange={ ( next, e ) => onChange && onChange( next, e ) }
	/>
);

export const Segmented = ( { options = [], value, onChange, className } ) => (
	<NxSeg
		options={ options.map( ( o ) => ( 'object' === typeof o ? o : { value: o, label: o } ) ) }
		value={ value }
		onChange={ onChange }
		className={ className }
	/>
);

export const RadioGroup = ( { name, value, onChange, options = [], inline, className } ) => (
	<NxRadios
		name={ name }
		value={ value }
		onChange={ onChange }
		options={ options }
		inline={ inline }
		className={ className }
	/>
);

export const Dropdown = ( { options = [], value, onChange, placeholder, className, size, menuStyle, ...rest } ) => (
	<NxSelect
		options={ options }
		value={ value }
		onChange={ onChange }
		placeholder={ placeholder }
		className={ className }
		{ ...rest }
	/>
);

/* ---- Toggle grid ------------------------------------------------------ */

/**
 * A run of labelled switches.
 *
 * `columns` is honoured where there is room, but inside the settings panel the
 * stylesheet collapses it to one: at 356px two columns truncated every label
 * to "Disable…" and "Hide W…", which told the reader nothing.
 */
export const ToggleGrid = ( { columns = 2, items = [], valueMap = {}, onChange, disabled, className = '' } ) => (
	<div className={ `nxt_tg ${ className }`.trim() } style={ { '--nxt-tg-cols': columns } } role="group">
		{ items.map( ( item ) => {
			const key = item.key;
			const locked = !! item.isPro;

			return (
				<div className={ 'nxt_tg__item' + ( locked ? ' is-locked' : '' ) } key={ key }>
					<span className="nxt_tg__label">
						{ item.label }
						{ item.tooltip && <NxInfo content={ item.tooltip } position={ item.tooltipPosition || 'top' } /> }
					</span>

					{ locked
						? <span className="nx-badge nx-badge--sm nx-badge--primary">{ __( 'PRO', 'nexter-extension' ) }</span>
						: <NxSwitch
							checked={ !! valueMap[ key ] }
							disabled={ disabled || item.disabled }
							label={ 'string' === typeof item.label ? item.label : key }
							onChange={ ( next ) => onChange && onChange( key, next ) }
						/>
					}
				</div>
			);
		} ) }
	</div>
);

/* ---- Small pieces ----------------------------------------------------- */

export const Tooltip = ( { content, position, className } ) => (
	<NxInfo content={ content } position={ position || 'top' } className={ className } />
);

export const Separator = ( { className = '', orientation } ) => (
	<hr className={ `nx-divider ${ className }`.trim() } aria-orientation={ orientation } />
);

const ALERT_TONE = { error: 'danger', danger: 'danger', success: 'success', warning: 'warning', info: 'info' };

export const Alert = ( { variant = 'info', showIcon = true, className = '', children } ) => (
	<div className={ `nx-alert nx-alert--${ ALERT_TONE[ variant ] || 'info' } ${ className }`.trim() } role="status">
		{ showIcon &&
			<span className="nx-alert__icon" aria-hidden="true">
				<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.6" /><path d="M12 16v-5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" /><path d="M12 8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2" /></svg>
			</span>
		}
		<div className="nx-alert__body">{ children }</div>
	</div>
);

export const Badge = ( { variant, className = '', children } ) => (
	<span className={ `nx-badge nx-badge--sm${ variant && 'default' !== variant ? ` nx-badge--${ variant }` : '' } ${ className }`.trim() }>{ children }</span>
);

/**
 * The track fills to the value, which the design system reads from a custom
 * property rather than from the input - a range input cannot style its own
 * progress in WebKit.
 */
export const Slider = ( { min = 0, max = 100, step = 1, value, onChange, unit, className = '', ...rest } ) => {
	const pct = max > min ? ( ( ( Number( value ) || 0 ) - min ) / ( max - min ) ) * 100 : 0;

	return (
		<span className={ `nxt_slider ${ className }`.trim() }>
			<input
				type="range"
				className="nx-slider"
				min={ min }
				max={ max }
				step={ step }
				value={ value }
				onChange={ ( e ) => onChange && onChange( e.target.value, e ) }
				style={ { '--nx-slider-value': `${ pct }%` } }
				{ ...rest }
			/>
			{ undefined !== value && <span className="nxt_slider__value">{ value }{ unit }</span> }
		</span>
	);
};

export const Spinner = ( { size, className = '' } ) => (
	<span className={ `nx-spinner${ 'sm' === size ? ' nx-spinner--sm' : ( 'lg' === size ? ' nx-spinner--lg' : '' ) } ${ className }`.trim() } role="status" aria-label={ __( 'Loading', 'nexter-extension' ) } />
);

/* ---- Button ----------------------------------------------------------- */

/* The package's variant names, onto the design system's buttons. */
const BTN_VARIANT = {
	primary: 'nx-btn--primary',
	secondary: 'nx-btn--secondary',
	outline: 'nx-btn--secondary',
	ghost: 'nx-btn--ghost',
	link: 'nx-btn--link',
	underline: 'nx-btn--link',
	destructive: 'nx-btn--danger',
	danger: 'nx-btn--danger',
};

/**
 * The package's Button, as a design-system button. Same props, so a screen
 * moves over by changing its import. Renders a link when given `href`.
 */
export const Button = ( {
	variant = 'secondary',
	size = 'sm',
	loading = false,
	disabled = false,
	href,
	target,
	rel,
	type = 'button',
	className = '',
	children,
	...rest
} ) => {
	const cls = [
		'nx-btn',
		BTN_VARIANT[ variant ] || 'nx-btn--secondary',
		'lg' === size ? '' : 'nx-btn--sm',
		loading ? 'nx-btn--loading' : '',
		className,
	].filter( Boolean ).join( ' ' );

	if ( href ) {
		return (
			<a className={ cls } href={ href } target={ target } rel={ rel || ( '_blank' === target ? 'noopener noreferrer' : undefined ) } aria-disabled={ disabled || undefined } { ...rest }>
				{ children }
			</a>
		);
	}

	return (
		<button type={ type } className={ cls } disabled={ disabled || loading } { ...rest }>
			{ children }
		</button>
	);
};

/* ---- Container -------------------------------------------------------- */

const GAP = { none: 0, xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
const ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' };
const JUSTIFY = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between', around: 'space-around' };

/**
 * The package's layout Container, as a plain flex or grid box. Layout only -
 * it draws nothing - so it carries no styling of its own beyond the box.
 * Grid columns take the widest breakpoint's count; inside a side panel the
 * stylesheet collapses grids to one column.
 */
export const Container = ( {
	containerType = 'flex',
	grid,
	direction = 'row',
	gap,
	align,
	justify,
	cols,
	className = '',
	style = {},
	children,
	...rest
} ) => {
	const isGrid = grid || 'grid' === containerType;
	const g = undefined === gap ? undefined : ( undefined !== GAP[ gap ] ? GAP[ gap ] : Number( gap ) );
	const colCount = 'object' === typeof cols ? ( cols.lg || cols.md || 1 ) : ( cols || 2 );
	const box = isGrid
		? { display: 'grid', gridTemplateColumns: `repeat(${ colCount }, minmax(0, 1fr))` }
		: { display: 'flex', flexDirection: 'column' === direction ? 'column' : 'row' };

	return (
		<div
			className={ `nxt_box${ isGrid ? ' nxt_box--grid' : '' } ${ className }`.trim() }
			style={ { ...box, gap: undefined === g ? undefined : `${ g }px`, alignItems: ALIGN[ align ], justifyContent: JUSTIFY[ justify ], ...style } }
			{ ...rest }
		>
			{ children }
		</div>
	);
};

Container.Item = ( { colSpan, className = '', children } ) => (
	<div className={ className || undefined } style={ 'full' === colSpan ? { gridColumn: '1 / -1' } : undefined }>{ children }</div>
);

/* ---- Copy field ------------------------------------------------------- */

/** A read-only value with a button that copies it. */
export const CopyInput = ( { label, value = '', copyText, copiedText, copyLabel } ) => {
	const [ copied, setCopied ] = React.useState( false );
	const copy = () => {
		try {
			navigator.clipboard.writeText( value );
			setCopied( true );
			setTimeout( () => setCopied( false ), 1500 );
		} catch ( e ) { /* clipboard blocked: the value is still selectable */ }
	};

	return (
		<NxField label={ label }>
			<div className="nxt_inline_action">
				<input className="nx-input" readOnly value={ value } onFocus={ ( e ) => e.target.select() } />
				<button type="button" className="nx-btn nx-btn--secondary nx-btn--sm" onClick={ copy } aria-label={ copyLabel }>
					{ copied ? ( copiedText || __( 'Copied', 'nexter-extension' ) ) : ( copyText || __( 'Copy', 'nexter-extension' ) ) }
				</button>
			</div>
		</NxField>
	);
};

/* ---- Progress --------------------------------------------------------- */

const PROGRESS_TONE = { success: ' nx-progress--success', error: ' nx-progress--danger', danger: ' nx-progress--danger' };

export const Progress = ( { value = 0, variant } ) => (
	<div className={ 'nx-progress' + ( PROGRESS_TONE[ variant ] || '' ) } role="progressbar" aria-valuenow={ value } aria-valuemin={ 0 } aria-valuemax={ 100 }>
		<div className="nx-progress__bar" style={ { width: `${ Math.max( 0, Math.min( 100, value ) ) }%` } } />
	</div>
);

/* ---- File pick -------------------------------------------------------- */

/**
 * A field that opens a picker (the media library, a font uploader) rather
 * than taking typing. Shows the chosen file's name, or a prompt.
 */
export const FilePick = ( { id, filename, placeholder, onPick, disabled = false } ) => (
	<button type="button" id={ id } className={ 'nx-input nxt_filepick' + ( filename ? ' has-file' : '' ) } onClick={ onPick } disabled={ disabled }>
		<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<path d="M21 17v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5V17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
			<path d="M7.5 7.5 12 3l4.5 4.5M12 4v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
		<span className="nxt_filepick__name">{ filename || placeholder || __( 'Choose file', 'nexter-extension' ) }</span>
	</button>
);
