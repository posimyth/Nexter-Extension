/**
 * Re-read live post/site values from wp.data when the editor store updates (for MetaPreview).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { useState, useEffect, useMemo } from 'react';
import { getLivePreviewValues } from '../utils/seoPreviewResolve';

/**
 * @param {number} postId Redux / config post id (helps permalink fallback).
 * @returns {Record<string, string>}
 */
export function useLiveSeoPreviewValues( postId ) {
	const [ tick, setTick ] = useState( 0 );

	useEffect( () => {
		const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
		if ( cfg.context === 'term' && typeof document !== 'undefined' ) {
			const bump = () => setTick( ( t ) => t + 1 );
			const nameEl = document.getElementById( 'name' );
			const descEl = document.getElementById( 'description' );
			if ( nameEl ) {
				nameEl.addEventListener( 'input', bump );
			}
			if ( descEl ) {
				descEl.addEventListener( 'input', bump );
			}
			return () => {
				if ( nameEl ) {
					nameEl.removeEventListener( 'input', bump );
				}
				if ( descEl ) {
					descEl.removeEventListener( 'input', bump );
				}
			};
		}
		if ( typeof wp === 'undefined' || ! wp.data?.subscribe ) {
			return undefined;
		}
		let raf = null;
		const unsub = wp.data.subscribe( () => {
			if ( raf != null ) {
				return;
			}
			raf = requestAnimationFrame( () => {
				raf = null;
				setTick( ( t ) => t + 1 );
			} );
		} );
		return () => {
			unsub();
			if ( raf != null ) {
				cancelAnimationFrame( raf );
			}
		};
	}, [] );

	return useMemo( () => getLivePreviewValues( postId ), [ tick, postId ] );
}
