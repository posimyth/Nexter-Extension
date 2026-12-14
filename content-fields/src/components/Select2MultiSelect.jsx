/**
 * Multi-select dropdown using Select2 (jQuery) for same UI as admin.
 * Options come from localized config (postTypesList / taxonomiesList).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useEffect, useRef, memo } from 'react';

import { __ } from '@wordpress/i18n';

function Select2MultiSelect( { options = [], value = [], onChange, id, placeholder, className, label } ) {
	const accessibleName = label || placeholder || __( 'Select options', 'nexter-extension' );
	const selectRef = useRef( null );
	const isProgrammatic = useRef( false );
	const onChangeRef = useRef( onChange );
	useEffect( () => {
		onChangeRef.current = onChange;
	}, [ onChange ] );

	useEffect( () => {
		const el = selectRef.current;
		if ( ! el || typeof window.jQuery === 'undefined' || ! window.jQuery.fn.select2 ) return;
		const $ = window.jQuery;
		$( el ).select2( {
			placeholder: placeholder || '',
			allowClear: true,
			width: '100%',
		} );
		// Select2 renders its own search box / selection; give them the same accessible name.
		const $container = $( el ).next( '.select2-container' );
		$container.find( '.select2-search__field, .select2-selection' ).attr( 'aria-label', accessibleName );
		$( el ).on( 'change', function () {
			if ( isProgrammatic.current ) return;
			const val = $( this ).val();
			onChangeRef.current( Array.isArray( val ) ? val : ( val ? [ val ] : [] ) );
		} );
		return () => {
			$( el ).off( 'change' );
			if ( $( el ).data( 'select2' ) ) {
				$( el ).select2( 'destroy' );
			}
		};
	}, [ placeholder, accessibleName ] );

	useEffect( () => {
		const el = selectRef.current;
		if ( ! el || typeof window.jQuery === 'undefined' || ! window.jQuery.fn.select2 ) return;
		const $ = window.jQuery;
		if ( ! $( el ).data( 'select2' ) ) return;
		isProgrammatic.current = true;
		$( el ).val( value ).trigger( 'change' );
		isProgrammatic.current = false;
	}, [ value ] );

	const safeValue = Array.isArray( value ) ? value : [];

	return (
		<select
			ref={ selectRef }
			id={ id }
			multiple
			className={ className || 'nxt-ct-select2-multi' }
			value={ safeValue }
			onChange={ () => {} }
			aria-label={ accessibleName }
		>
			{ options.map( ( opt ) => (
				<option key={ opt.value } value={ opt.value }>
					{ opt.label }
				</option>
			) ) }
		</select>
	);
}

export default memo( Select2MultiSelect );
