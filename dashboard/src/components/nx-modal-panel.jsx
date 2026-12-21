/**
 * The package's Modal API, rendered as the side panel.
 *
 * Settings open beside the page now rather than over it, and every screen used
 * the same Modal to open them - so rather than rewriting each screen's popup,
 * this takes the props they already pass and renders NxSidePanel. A screen
 * switches over by changing which Modal it imports.
 *
 * `size`, `className` and `footerClassName` are accepted and ignored: the
 * panel has one width, and a footer that lays itself out.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import NxSidePanel from './nx-side-panel';

const NxModalPanel = ( {
	open,
	title,
	byline,
	onClose,
	footer,
	children,
	/* Import/Export passes its footer as three separate props rather than as
	   an element, so both shapes are handled. */
	doclink,
	doclinkText,
	buttonText,
	onSave,
	/* Accepted so a screen can keep passing them; the panel has no use for
	   them. */
	size,
	className,
	footerClassName,
	...rest
} ) => {
	const composedFooter = footer !== undefined ? footer : (
		( doclink || buttonText )
			? (
				<>
					{ doclink
						? <a className="nx-btn nx-btn--secondary nx-btn--sm" href={ doclink } target="_blank" rel="noopener noreferrer">{ doclinkText || __( 'Read How it Works', 'nexter-extension' ) }</a>
						: <span />
					}
					{ buttonText &&
						<button type="button" className="nx-btn nx-btn--primary nx-btn--sm" onClick={ onSave }>{ buttonText }</button>
					}
				</>
			)
			: undefined
	);

	return (
		<NxSidePanel open={ !! open } title={ title } byline={ byline } onClose={ onClose } footer={ composedFooter }>
			{ children }
		</NxSidePanel>
	);
};

export default NxModalPanel;
