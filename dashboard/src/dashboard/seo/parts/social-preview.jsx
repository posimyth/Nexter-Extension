/**
 * Link previews as Facebook and X draw them.
 *
 * Like the search preview, these imitate another product on purpose; the
 * frame around them is the design system's, the card inside is theirs.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxIcon } from '../../../components/nx-ui-icons';

const Image = ( { src, className = '' } ) => (
	<span className={ `nxt_social__img ${ className }`.trim() }>
		{ src ? <img src={ src } alt="" /> : <NxIcon.image size={ 28 } /> }
	</span>
);

export const FacebookCard = ( { image, domain, title, description } ) => (
	<div className="nxt_social nxt_social--fb">
		<Image src={ image } />
		<span className="nxt_social__body">
			<span className="nxt_social__domain">{ ( domain || 'example.com' ).toUpperCase() }</span>
			<span className="nxt_social__title">{ title || __( 'Page title', 'nexter-extension' ) }</span>
			<span className="nxt_social__desc">{ description || __( 'The meta description appears here.', 'nexter-extension' ) }</span>
		</span>
	</div>
);

export const XCard = ( { image, domain, title, description, large = true } ) => (
	<div className={ `nxt_social nxt_social--x${ large ? '' : ' is-small' }` }>
		<Image src={ image } />
		<span className="nxt_social__body">
			{ ! large && <span className="nxt_social__domain">{ domain || 'example.com' }</span> }
			<span className="nxt_social__title">{ title || __( 'Page title', 'nexter-extension' ) }</span>
			{ ! large && <span className="nxt_social__desc">{ description || __( 'The meta description appears here.', 'nexter-extension' ) }</span> }
			{ large && <span className="nxt_social__domain">{ domain || 'example.com' }</span> }
		</span>
	</div>
);
