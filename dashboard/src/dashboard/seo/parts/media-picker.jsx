/**
 * Pick an image from the WordPress media library.
 *
 * Empty: the design system's upload zone (.nx-upload), as a button that opens
 * the media library. Chosen: a row with the thumbnail, its name and size, and
 * Replace / Remove - so a picked image is a thing you can see and undo rather
 * than a URL in a field.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';

const formatSize = ( bytes ) => {
	const n = Number( bytes );
	if ( ! n ) return '';
	if ( n < 1024 * 1024 ) return `${ Math.round( n / 1024 ) } KB`;
	return `${ ( n / ( 1024 * 1024 ) ).toFixed( 1 ) } MB`;
};

const openLibrary = ( title, onPick ) => {
	if ( typeof wp === 'undefined' || ! wp.media ) return;
	const frame = wp.media( {
		title,
		button: { text: __( 'Use this image', 'nexter-extension' ) },
		library: { type: 'image' },
		multiple: false,
	} );
	frame.on( 'select', () => {
		const a = frame.state().get( 'selection' ).first().toJSON();
		onPick( { id: a.id, url: a.url, filename: a.filename || ( a.url || '' ).split( '/' ).pop(), filesize: a.filesizeInBytes || '', width: a.width, height: a.height } );
	} );
	frame.open();
};

const MediaPicker = ( { value = {}, onChange, title, hint } ) => {
	const pick = () => openLibrary( title || __( 'Choose an image', 'nexter-extension' ), onChange );

	if ( ! value.url ) {
		return (
			<button type="button" className="nx-upload nxt_media__zone" onClick={ pick }>
				<span className="nx-upload__dashes" />
				<span className="nx-upload__layer nx-upload__layer--idle is-shown">
					<span className="nx-upload__icon nx-stagger-line"><NxIcon.image size={ 20 } /></span>
					<span className="nx-stagger-line nx-stagger-line--2 nxt_media__cta">
						{ __( 'Choose from the media library', 'nexter-extension' ) }
					</span>
					{ hint && <span className="nx-upload__hint nx-stagger-line nx-stagger-line--3">{ hint }</span> }
				</span>
			</button>
		);
	}

	return (
		<div className="nx-upload__file nxt_media__file">
			<img className="nxt_media__thumb" src={ value.url } alt="" />
			<span className="nxt_media__meta">
				<span className="nxt_media__name">{ value.filename || value.url.split( '/' ).pop() }</span>
				{ formatSize( value.filesize ) && <span className="nx-caption">{ formatSize( value.filesize ) }</span> }
			</span>
			<span className="nxt_media__actions">
				<NxButton size="sm" onClick={ pick }>{ __( 'Replace', 'nexter-extension' ) }</NxButton>
				<NxButton size="sm" variant="plain" icon={ <NxIcon.trash size={ 16 } /> } onClick={ () => onChange( { url: '', filename: '', filesize: '' } ) }>
					{ __( 'Remove', 'nexter-extension' ) }
				</NxButton>
			</span>
		</div>
	);
};

export default MediaPicker;
