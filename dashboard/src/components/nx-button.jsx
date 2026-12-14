/**
 * The design system's button, as a component.
 *
 * Screens had been writing `<button className="nx-btn nx-btn--secondary
 * nx-btn--sm">` by hand, and the package's Button draws its own control. This
 * keeps the markup in one place: the label sits in .nx-btn__label and an icon
 * is its sibling, which is the structure the design system's box model is
 * measured against.
 *
 *   <NxButton variant="primary" loading={ saving } onClick={ save }>Save</NxButton>
 *   <NxButton icon={ <PlusIcon /> } size="sm">Add rule</NxButton>
 *   <NxButton icon={ <TrashIcon /> } aria-label="Delete" />      // icon-only
 *   <NxButton href={ url } variant="secondary">Open</NxButton>   // renders <a>
 *
 * Variants follow the design system: primary, secondary, ghost, danger, link,
 * plain. The package's names are accepted too ('outline' is secondary), so a
 * screen can move over by changing its import.
 */
import React from 'react';

const VARIANT_ALIAS = {
	outline: 'secondary',
	default: 'secondary',
	tertiary: 'plain',
	text: 'link',
	error: 'danger',
};

const NxButton = React.forwardRef( function NxButton( {
	variant = 'secondary',
	size,
	loading = false,
	icon,
	iconEnd,
	block = false,
	href,
	target,
	disabled = false,
	type = 'button',
	className = '',
	children,
	...rest
}, ref ) {
	const tone = VARIANT_ALIAS[ variant ] || variant;
	const hasLabel = children !== undefined && children !== null && children !== false && children !== '';
	const iconOnly = ! hasLabel && !! icon;

	const cls = [
		'nx-btn',
		`nx-btn--${ tone }`,
		size && 'md' !== size ? `nx-btn--${ size }` : '',
		block ? 'nx-btn--block' : '',
		loading ? 'nx-btn--loading' : '',
		iconOnly ? 'nx-btn--icon' : '',
		className,
	].filter( Boolean ).join( ' ' );

	const inner = (
		<>
			{ icon }
			{ hasLabel && <span className="nx-btn__label">{ children }</span> }
			{ iconEnd }
		</>
	);

	if ( href ) {
		const off = disabled || loading;
		return (
			<a
				ref={ ref }
				className={ cls }
				href={ off ? undefined : href }
				target={ target }
				rel={ '_blank' === target ? 'noopener noreferrer' : undefined }
				aria-disabled={ off || undefined }
				tabIndex={ off ? -1 : undefined }
				{ ...rest }
			>
				{ inner }
			</a>
		);
	}

	return (
		<button
			ref={ ref }
			type={ type }
			className={ cls }
			/* Loading is not disabled: .nx-btn--loading already stops the pointer,
			   and a disabled (or aria-disabled) button repaints grey while its
			   work runs. The keyboard is stopped here instead. */
			disabled={ disabled }
			aria-busy={ loading || undefined }
			{ ...rest }
			onClick={ ( e ) => {
				if ( loading ) {
					e.preventDefault();
					return;
				}
				rest.onClick && rest.onClick( e );
			} }
		>
			{ inner }
		</button>
	);
} );

export default NxButton;
