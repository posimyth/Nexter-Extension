/**
 * A button that opens the design system's dropdown menu (.nx-menu).
 *
 * For a handful of related actions that do not each deserve a button - Export
 * as JSON or CSV, a table row's Edit / Duplicate / Delete. Closes on an
 * outside click, on Escape, and after an item runs.
 *
 *   <NxMenuButton label="Export" items={ [ { label: 'JSON', onClick } ] } />
 *   <NxMenuButton icon={ <NxIcon.dots /> } ariaLabel="Row actions" items={ … } />
 */
import React, { useEffect, useRef, useState } from 'react';
import NxButton from './nx-button';
import { NxIcon } from './nx-ui-icons';

const NxMenuButton = ( {
	label,
	icon,
	ariaLabel,
	items = [],
	align = 'end',
	variant = 'secondary',
	size = 'sm',
	menuLabel,
	disabled = false,
	className = '',
} ) => {
	const [ open, setOpen ] = useState( false );
	const ref = useRef( null );

	useEffect( () => {
		if ( ! open ) return undefined;
		const onDown = ( e ) => {
			if ( ref.current && ! ref.current.contains( e.target ) ) setOpen( false );
		};
		const onKey = ( e ) => {
			if ( 'Escape' === e.key ) setOpen( false );
		};
		document.addEventListener( 'mousedown', onDown );
		document.addEventListener( 'keydown', onKey );
		return () => {
			document.removeEventListener( 'mousedown', onDown );
			document.removeEventListener( 'keydown', onKey );
		};
	}, [ open ] );

	const visible = items.filter( Boolean );
	const iconOnly = ! label;

	return (
		<span className={ `nxt_menubtn nxt_menubtn--${ align } ${ className }`.trim() } ref={ ref } data-nxt-panel-keep>
			{ iconOnly
				? (
					<button
						type="button"
						className={ `nx-iconbtn${ 'sm' === size ? ' nx-iconbtn--sm' : '' }` }
						aria-label={ ariaLabel }
						aria-haspopup="menu"
						aria-expanded={ open }
						disabled={ disabled }
						onClick={ () => setOpen( ( o ) => ! o ) }
					>
						{ icon || <NxIcon.dots size={ 18 } /> }
					</button>
				)
				: (
					<NxButton
						variant={ variant }
						size={ size }
						icon={ icon }
						iconEnd={ <NxIcon.chevDown size={ 16 } /> }
						aria-haspopup="menu"
						aria-expanded={ open }
						disabled={ disabled }
						onClick={ () => setOpen( ( o ) => ! o ) }
					>
						{ label }
					</NxButton>
				)
			}

			{ open &&
				<div className="nx-menu nxt_menubtn__menu" role="menu">
					{ menuLabel && <p className="nx-menu__label">{ menuLabel }</p> }
					{ visible.map( ( item, i ) => ( 'separator' === item.type
						? <hr key={ `sep-${ i }` } className="nx-menu__sep" />
						: (
							<button
								key={ item.key || item.label }
								type="button"
								role="menuitem"
								className={ `nx-menu__item${ item.danger ? ' nx-menu__item--danger' : '' }` }
								disabled={ item.disabled }
								onClick={ () => {
									setOpen( false );
									item.onClick && item.onClick();
								} }
							>
								{ item.icon }
								{ item.label }
							</button>
						)
					) ) }
				</div>
			}
		</span>
	);
};

export default NxMenuButton;
