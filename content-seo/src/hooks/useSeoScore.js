/**
 * Content SEO – hook to trigger analysis and update score.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { setSeoScore, setSeoChecklist, setReadabilityScore, setKeywordDensity, setSuggestions, setLoading, setError } from '../store/seoStore';
import { analyzeSeo } from '../api/seoApi';

export function useSeoScore() {
	const dispatch = useDispatch();
	const postId = useSelector( ( state ) => state.seo.postId );

	const analyze = useCallback( ( params ) => {
		if ( ! postId ) return Promise.resolve();
		dispatch( setLoading( true ) );
		dispatch( setError( null ) );
		return analyzeSeo( postId, params )
			.then( ( res ) => {
				dispatch( setSeoScore( res?.score ?? 0 ) );
				dispatch( setReadabilityScore( res?.readability ?? 0 ) );
				dispatch( setKeywordDensity( res?.keyword_density ?? 0 ) );
				dispatch( setSeoChecklist( res?.checklist ?? [] ) );
				dispatch( setSuggestions( res?.suggestions ?? [] ) );
			} )
			.catch( ( err ) => dispatch( setError( err.message || __( 'Analysis failed' ) ) ) )
			.finally( () => dispatch( setLoading( false ) ) );
	}, [ postId, dispatch ] );

	return { analyze };
}
