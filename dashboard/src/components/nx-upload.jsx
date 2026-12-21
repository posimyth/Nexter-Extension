/**
 * NxUpload - the design system's file dropzone (`.nx-upload`) as a React
 * control for picking one local file.
 *
 * It does not upload anything itself: the screen reads or sends the file. The
 * zone shows the idle prompt, lights up while a file is dragged over it, and
 * once a file is picked shows its name and size with a way to clear it.
 *
 *   <NxUpload accept=".json" hint="JSON, from Export" file={ f } onFile={ setF } />
 */
import React, { useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxIcon } from './nx-ui-icons';

export const formatBytes = ( b ) => {
	const n = Number( b ) || 0;
	if ( n < 1024 ) return `${ n } B`;
	if ( n < 1048576 ) return `${ Math.round( n / 1024 ) } KB`;
	return `${ ( n / 1048576 ).toFixed( 1 ) } MB`;
};

const NxUpload = ( { accept, hint, file, onFile, disabled = false, invalid = false, id, label } ) => {
	const input = useRef( null );
	const [ over, setOver ] = useState( false );

	const pick = ( f ) => {
		if ( ! disabled ) onFile( f || null );
	};

	const drag = ( on ) => ( e ) => {
		e.preventDefault();
		if ( ! disabled ) setOver( on );
	};

	const cls = [
		'nx-upload',
		over ? 'nx-upload--active' : '',
		file ? 'is-picked' : '',
		invalid ? 'is-invalid' : '',
		disabled ? 'is-disabled' : '',
	].filter( Boolean ).join( ' ' );

	return (
		<div className="nxt_upload">
			<label
				className={ cls }
				htmlFor={ id }
				onDragEnter={ drag( true ) }
				onDragOver={ drag( true ) }
				onDragLeave={ drag( false ) }
				onDrop={ ( e ) => {
					e.preventDefault();
					setOver( false );
					pick( e.dataTransfer?.files?.[ 0 ] );
				} }
			>
				<input
					ref={ input }
					id={ id }
					type="file"
					accept={ accept }
					disabled={ disabled }
					aria-label={ label || __( 'Choose a file', 'nexter-extension' ) }
					onChange={ ( e ) => {
						pick( e.target.files?.[ 0 ] );
						e.target.value = '';
					} }
				/>
				<span className="nx-upload__dashes" />
				<span className="nx-upload__layer nx-upload__layer--idle is-shown">
					<span className="nx-upload__icon nx-stagger-line nx-stagger-line--1"><NxIcon.upload size={ 20 } /></span>
					<span className="nxt_upload__prompt nx-stagger-line nx-stagger-line--2">
						{ __( 'Drag and drop a file here or', 'nexter-extension' ) } <span className="nx-upload__pick">{ __( 'browse', 'nexter-extension' ) }</span>
					</span>
					{ hint && <span className="nx-upload__hint nx-stagger-line nx-stagger-line--3">{ hint }</span> }
				</span>
				<span className={ `nx-upload__layer nx-upload__layer--busy${ file ? ' is-shown' : '' }` }>
					<span className="nx-upload__icon nx-upload__icon--file nx-stagger-line nx-stagger-line--1"><NxIcon.file size={ 20 } /></span>
					<span className="nx-upload__name nx-stagger-line nx-stagger-line--2">{ file?.name }</span>
					<span className="nx-upload__status nx-stagger-line nx-stagger-line--3">
						{ /* translators: %s: file size */ file ? sprintf( __( '%s · click or drop to replace', 'nexter-extension' ), formatBytes( file.size ) ) : '' }
					</span>
				</span>
			</label>
			{ file && ! disabled &&
				<button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_upload__clear" onClick={ () => pick( null ) } aria-label={ __( 'Remove file', 'nexter-extension' ) }>
					<NxIcon.x size={ 16 } />
				</button>
			}
		</div>
	);
};

export default NxUpload;
