/**
 * A select built from the design system's .nx-select trigger and .nx-menu.
 *
 * Not a native <select>: the browser draws its option list itself and no CSS
 * reaches inside it, so a native one is the single control on a screen that
 * cannot be made to match. The Blocks page had already worked this out and
 * built its own; this is that, shared.
 *
 * Closes on an outside click, on Escape, and on choosing an option.
 */
import React, { useEffect, useRef, useState } from 'react';

const CheckIcon = () => (
	<svg className="nx-select__check" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<path d="M4.25 13.5 8.75 18 19.75 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
	</svg>
);

const NxSelect = ( { options = [], value, onChange, placeholder, ariaLabel, className = '', disabled = false } ) => {
	const [ open, setOpen ] = useState( false );
	const ref = useRef( null );

	useEffect( () => {
		if ( ! open ) return undefined;

		const onPointer = ( e ) => {
			if ( ref.current && ! ref.current.contains( e.target ) ) setOpen( false );
		};
		const onKey = ( e ) => {
			if ( 'Escape' === e.key ) setOpen( false );
		};

		document.addEventListener( 'mousedown', onPointer );
		document.addEventListener( 'keydown', onKey );
		return () => {
			document.removeEventListener( 'mousedown', onPointer );
			document.removeEventListener( 'keydown', onKey );
		};
	}, [ open ] );

	/* Saved values arrive as numbers or strings depending on where they were
	   stored (60 vs '60'), so a match is by text, not by type. */
	const same = ( a, b ) => a === b || ( null != a && null != b && String( a ) === String( b ) );
	const current = options.find( ( o ) => same( o.value, value ) );

	return (
		<div className={ `nxt_select ${ className }`.trim() } ref={ ref }>
			<button
				type="button"
				className="nx-select"
				aria-haspopup="listbox"
				aria-expanded={ open }
				aria-label={ ariaLabel }
				disabled={ disabled }
				onClick={ () => setOpen( ( o ) => ! o ) }
			>
				{ current ? current.label : ( placeholder || '' ) }
			</button>

			{ open &&
				<div className="nx-menu nxt_select__menu" role="listbox">
					{ options.map( ( opt, i ) => opt.header ? (
						// Group headings are labels, not choices.
						<div key={ 'h' + i } className="nxt_select__heading" role="presentation">{ opt.header }</div>
					) : (
						<button
							key={ opt.value }
							type="button"
							role="option"
							aria-selected={ same( opt.value, value ) }
							className="nx-menu__item"
							onClick={ () => { onChange && onChange( opt.value ); setOpen( false ); } }
						>
							{ opt.label }
							{ same( opt.value, value ) && <CheckIcon /> }
						</button>
					) ) }
				</div>
			}
		</div>
	);
};

export default NxSelect;
