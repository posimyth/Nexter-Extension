/**
 * Shared form field primitives for the Content Types forms.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useMemo, useState, useRef, useEffect, useId } from 'react';
import {
	Container as NxContainer, Button, Field, Input, Textarea, Toggle, Checkbox, Dropdown as NxDropdown, Tooltip,
	Segmented, Separator as NxSeparator, Alert, Spinner, Badge,
} from 'nxt-dashboard/components/nx-controls';
import { NxRadio } from 'nxt-dashboard/components/nx-form';
import { NxConfirm } from 'nxt-dashboard/components/nx-feedback';
import DASHICONS from '../../utils/dashicons';

import { __, sprintf } from '@wordpress/i18n';

// Re-exported so every Content Types screen takes its primitives from one place.
export { Button, Field, Input, Textarea, Toggle, Checkbox, Tooltip, Segmented, Alert, Spinner, Badge };

/** Dropdown taking the package's aria-label prop; NxSelect calls it ariaLabel. */
export const Dropdown = ( { 'aria-label': ariaLabel, ...rest } ) => <NxDropdown ariaLabel={ ariaLabel } { ...rest } />;

/** Divider that can carry a centred label (the OR between rule groups). */
export const Separator = ( { label, ...rest } ) => (
	label
		? <div className="nx-divider nx-divider--label" role="separator"><span>{ label }</span></div>
		: <NxSeparator { ...rest } />
);
export const Radio = NxRadio;

/** nx-controls Container plus the `wrap` prop the old package layout had. */
export const Container = ( { wrap, style, ...rest } ) => (
	<NxContainer style={ wrap ? { flexWrap: 'wrap', ...style } : style } { ...rest } />
);
Container.Item = NxContainer.Item;

export const NumberInput = ( props ) => <Input type="number" { ...props } />;

export const Typography = ( { as: Tag = 'span', ...rest } ) => <Tag { ...rest } />;

/** Button that asks first in the design system's confirm dialog. */
export const ConfirmButton = ( { variant = 'link', btnClassName = '', message, confirmText, cancelText, onConfirm, disabled, children } ) => {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			<Button variant={ variant } className={ `nxt_cf_danger_link ${ btnClassName }`.trim() } disabled={ disabled } onClick={ () => setOpen( true ) }>{ children }</Button>
			<NxConfirm
				open={ open }
				title={ message }
				confirmLabel={ confirmText }
				cancelLabel={ cancelText }
				onCancel={ () => setOpen( false ) }
				onConfirm={ () => { setOpen( false ); if ( onConfirm ) onConfirm(); } }
			/>
		</>
	);
};

/** Chips plus a filterable listbox, on nx-input and nx-chip. onChange receives the value array. */
export const MultiSelect = ( { options = [], value = [], onChange, placeholder, disabled, id } ) => {
	const uid = useId();
	const listId = `${ uid }-list`;
	const wrapRef = useRef( null );
	const inputRef = useRef( null );
	const [ open, setOpen ] = useState( false );
	const [ query, setQuery ] = useState( '' );
	const [ active, setActive ] = useState( 0 );

	const selected = Array.isArray( value ) ? value : [];
	const q = query.trim().toLowerCase();
	const shown = q ? options.filter( ( o ) => String( o.label ).toLowerCase().indexOf( q ) !== -1 ) : options;
	const labelOf = ( v ) => ( options.find( ( o ) => o.value === v ) || { label: v } ).label;

	useEffect( () => {
		if ( ! open ) return undefined;
		const away = ( e ) => { if ( wrapRef.current && ! wrapRef.current.contains( e.target ) ) setOpen( false ); };
		document.addEventListener( 'mousedown', away );
		return () => document.removeEventListener( 'mousedown', away );
	}, [ open ] );

	const toggle = ( v ) => onChange( selected.includes( v ) ? selected.filter( ( x ) => x !== v ) : [ ...selected, v ] );

	const onKeyDown = ( e ) => {
		if ( 'ArrowDown' === e.key || 'ArrowUp' === e.key ) {
			e.preventDefault();
			if ( ! open ) { setOpen( true ); return; }
			const step = 'ArrowDown' === e.key ? 1 : -1;
			setActive( ( i ) => ( shown.length ? ( i + step + shown.length ) % shown.length : 0 ) );
		} else if ( 'Enter' === e.key && open ) {
			e.preventDefault();
			if ( shown[ active ] ) toggle( shown[ active ].value );
		} else if ( 'Escape' === e.key && open ) {
			e.preventDefault();
			e.stopPropagation();
			setOpen( false );
		} else if ( 'Backspace' === e.key && ! query && selected.length ) {
			onChange( selected.slice( 0, -1 ) );
		}
	};

	return (
		<div className="nxt_cf_ms" ref={ wrapRef }>
			<div className={ `nx-input nxt_cf_ms__box${ disabled ? ' is-disabled' : '' }` } onClick={ () => ! disabled && inputRef.current && inputRef.current.focus() }>
				{ selected.map( ( v ) => (
					<span className="nx-chip" key={ v }>
						{ labelOf( v ) }
						<button
							type="button"
							className="nx-chip__x"
							disabled={ disabled }
							aria-label={ sprintf( /* translators: %s: name of the item to remove */ __( 'Remove %s', 'nexter-extension' ), labelOf( v ) ) }
							onClick={ ( e ) => { e.stopPropagation(); toggle( v ); } }
						>
							&times;
						</button>
					</span>
				) ) }
				<input
					ref={ inputRef }
					id={ id }
					type="text"
					role="combobox"
					aria-expanded={ open }
					aria-controls={ listId }
					aria-autocomplete="list"
					aria-activedescendant={ open && shown[ active ] ? `${ listId }-${ active }` : undefined }
					className="nxt_cf_ms__input"
					value={ query }
					disabled={ disabled }
					placeholder={ selected.length ? undefined : placeholder }
					onChange={ ( e ) => { setQuery( e.target.value ); setActive( 0 ); setOpen( true ); } }
					onFocus={ () => setOpen( true ) }
					onKeyDown={ onKeyDown }
				/>
			</div>
			{ open && ! disabled && (
				<ul id={ listId } role="listbox" aria-multiselectable="true" className="nxt_cf_ms__list">
					{ shown.length === 0 && <li className="nxt_cf_ms__empty">{ __( 'No matches', 'nexter-extension' ) }</li> }
					{ shown.map( ( o, i ) => (
						<li
							key={ o.value }
							id={ `${ listId }-${ i }` }
							role="option"
							aria-selected={ selected.includes( o.value ) }
							className={ `nxt_cf_ms__opt${ i === active ? ' is-active' : '' }${ selected.includes( o.value ) ? ' is-selected' : '' }` }
							onMouseDown={ ( e ) => e.preventDefault() }
							onMouseEnter={ () => setActive( i ) }
							onClick={ () => toggle( o.value ) }
						>
							{ o.label }
						</li>
					) ) }
				</ul>
			) }
		</div>
	);
};

/** "dashicons-admin-post" -> "admin post" for screen readers. */
const iconLabel = ( name ) => String( name ).replace( /^dashicons-/, '' ).replace( /-/g, ' ' );

/** Collapsible chevron (rotates when open). */
export const ChevronIcon = ( { open } ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true" style={ { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' } }>
		<path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33" d="M12 6s-2.946 4-4 4-4-4-4-4" />
	</svg>
);

/** Text / textarea field on Field + Input/Textarea. onChange receives the value. */
export const TextField = ( { label, tooltip, value, onChange, placeholder, help, error, required, type = 'text', multiline, id, onBlur, min, disabled, maxLength } ) => {
	const control = multiline ? (
		<Textarea
			id={ id }
			value={ value ?? '' }
			onChange={ ( e ) => onChange( e.target.value ) }
			onBlur={ onBlur }
			rows={ typeof multiline === 'number' ? multiline : 3 }
			placeholder={ placeholder }
			disabled={ !! disabled }
			className={ error ? 'nx-input--error' : undefined }
			aria-invalid={ error ? true : undefined }
		/>
	) : (
		<Input
			id={ id }
			type={ type }
			value={ value ?? '' }
			onChange={ ( e ) => onChange( e.target.value ) }
			onBlur={ onBlur }
			placeholder={ placeholder }
			required={ required }
			min={ min }
			maxLength={ maxLength }
			disabled={ !! disabled }
			className={ error ? 'nx-input--error' : undefined }
			aria-invalid={ error ? true : undefined }
		/>
	);
	return (
		<Field label={ label } tooltip={ tooltip } hint={ error ? undefined : help } error={ error } required={ required } htmlFor={ id }>
			{ control }
		</Field>
	);
};

/**
 * Menu icon field with a visual Dashicons picker.
 *
 * @param {Object}   props
 * @param {string}   props.label    Field label.
 * @param {string}   props.value    Current menu_icon value.
 * @param {Function} props.onChange Receives the new value.
 * @param {string}   props.id       Input id.
 * @param {boolean}  props.disabled Whether the field is disabled.
 */
export const MenuIconField = ( { label, value, onChange, id, disabled } ) => {
	const [ open, setOpen ] = useState( false );
	const [ query, setQuery ] = useState( '' );

	const current = String( value || '' );
	const isDashicon = current.indexOf( 'dashicons-' ) === 0;

	const icons = useMemo( () => {
		const q = query.trim().toLowerCase();
		if ( ! q ) {
			return DASHICONS;
		}
		return DASHICONS.filter( ( name ) => name.indexOf( q ) !== -1 );
	}, [ query ] );

	const preview = isDashicon
		? <span className={ `dashicons ${ current }` } aria-hidden="true" />
		: ( current
			? <img src={ current } alt="" width="20" height="20" style={ { objectFit: 'contain' } } />
			: <span className="dashicons dashicons-admin-post" aria-hidden="true" style={ { opacity: 0.4 } } /> );

	return (
		<Field
			label={ label }
			hint={ __( 'Pick a Dashicon, or enter an image URL / base64 SVG.', 'nexter-extension' ) }
			htmlFor={ id }
		>
			<Container direction="column" gap="sm">
				<Container align="center" gap="sm">
					<span className="nxt-ct-icon-preview" aria-hidden="true">{ preview }</span>
					<Input
						id={ id }
						type="text"
						value={ current }
						onChange={ ( e ) => onChange( e.target.value ) }
						placeholder="dashicons-cart"
						disabled={ !! disabled }
					/>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="nxt_cf_nowrap"
						disabled={ !! disabled }
						aria-expanded={ open }
						onClick={ () => setOpen( ( o ) => ! o ) }
					>
						{ open ? __( 'Close', 'nexter-extension' ) : __( 'Choose icon', 'nexter-extension' ) }
					</Button>
				</Container>

				{ open && ! disabled && (
					<Container direction="column" gap="sm" className="nxt_cf_card">
						<Input
							type="search"
							value={ query }
							onChange={ ( e ) => setQuery( e.target.value ) }
							placeholder={ __( 'Search icons…', 'nexter-extension' ) }
							aria-label={ __( 'Search icons', 'nexter-extension' ) }
						/>
						{ icons.length === 0 ? (
							<p className="nx-caption">{ __( 'No icons match that search.', 'nexter-extension' ) }</p>
						) : (
							<div className="nxt-ct-icon-grid" role="group" aria-label={ __( 'Dashicons', 'nexter-extension' ) }>
								{ icons.map( ( name ) => (
									<button
										key={ name }
										type="button"
										aria-pressed={ name === current }
										aria-label={ iconLabel( name ) }
										title={ name }
										className={ `nxt-ct-icon-swatch${ name === current ? ' is-selected' : '' }` }
										onClick={ () => { onChange( name ); setOpen( false ); } }
									>
										<span className={ `dashicons ${ name }` } aria-hidden="true" />
									</button>
								) ) }
							</div>
						) }
						<p className="nx-caption">
							{ sprintf( /* translators: %d: number of icons currently listed. */ __( '%d icons', 'nexter-extension' ), icons.length ) }
						</p>
					</Container>
				) }
			</Container>
		</Field>
	);
};

/** Label + Nexter UI Toggle. layout="card" = bordered card; otherwise a plain justified row. */
export const FormToggleRow = ( { id, label, help, checked, onChange, layout = 'row' } ) => {
	if ( layout === 'card' ) {
		return (
			<Container justify="between" align="center" gap="md" className="nxt_cf_card">
				<Field label={ label } tooltip={ help } />
				<Toggle id={ id } checked={ !! checked } onChange={ onChange } label={ label } />
			</Container>
		);
	}
	return (
		<Container justify="between" align="center" gap="md">
			<Field label={ label } hint={ help } />
			<Toggle id={ id } checked={ !! checked } onChange={ onChange } label={ label } />
		</Container>
	);
};

/** Bordered checkbox card with an optional info tooltip. */
export const CheckboxCardField = ( { label, checked, onChange, help, disabled } ) => (
	<Container justify="between" align="center" gap="md" className="nxt_cf_card">
		<Checkbox label={ label } checked={ !! checked } onChange={ onChange } disabled={ disabled } />
		{ help ? <Tooltip content={ help } /> : null }
	</Container>
);

/** Single-select field: Nexter UI Field + Dropdown. */
export const SelectField = ( { label, help, tooltip, value, onChange, options = [], id, disabled } ) => (
	<Field label={ label } tooltip={ tooltip } hint={ help } htmlFor={ id }>
		<Dropdown options={ options } value={ value } onChange={ onChange } disabled={ disabled } />
	</Field>
);

/**
 * Inline radio group on Nexter UI Radio.
 */
export const RadioField = ( { label, help, name, value, onChange, options = [] } ) => (
	<Field label={ label } hint={ help }>
		<Container align="center" wrap="wrap" gap="md">
			{ options.map( ( [ val, lbl ] ) => (
				<Radio
					key={ val }
					name={ name }
					value={ val }
					checked={ value === val }
					onChange={ onChange }
					label={ lbl }
				/>
			) ) }
		</Container>
	</Field>
);

/**
 * Stacked radio list with a sample value + format code (date / time formats).
 */
export const FormatRadioList = ( { label, help, name, value, onChange, options = [], custom } ) => (
	<Field label={ label } hint={ help }>
		<Container direction="column" gap="sm">
			{ options.map( ( [ val, lbl ] ) => (
				<Radio
					key={ val }
					name={ name }
					value={ val }
					checked={ value === val }
					onChange={ onChange }
					label={
						<span className="nxt_cf_fmt">
							<span>{ lbl }</span>
							{ val !== 'custom' && <code className="nx-muted">{ val }</code> }
						</span>
					}
				/>
			) ) }
			{ value === 'custom' && custom }
		</Container>
	</Field>
);

/** Multi-select over the MultiSelect above (replaces the jQuery Select2 wrapper). */
export const MultiSelectField = ( { options = [], value = [], onChange, placeholder } ) => (
	<MultiSelect
		options={ options }
		value={ Array.isArray( value ) ? value : [] }
		onChange={ ( vals ) => onChange( Array.isArray( vals ) ? vals : [] ) }
		placeholder={ placeholder }
	/>
);

export const WEEK_DAY_OPTIONS = [
	{ value: '0', label: __( 'Sunday', 'nexter-extension' ) },
	{ value: '1', label: __( 'Monday', 'nexter-extension' ) },
	{ value: '2', label: __( 'Tuesday', 'nexter-extension' ) },
	{ value: '3', label: __( 'Wednesday', 'nexter-extension' ) },
	{ value: '4', label: __( 'Thursday', 'nexter-extension' ) },
	{ value: '5', label: __( 'Friday', 'nexter-extension' ) },
	{ value: '6', label: __( 'Saturday', 'nexter-extension' ) },
];
