/**
 * Load, edit and save the SEO settings option.
 *
 * Every SEO settings screen reads and writes the same option, so this is the
 * one place that knows how: it keeps the saved copy beside the edited one,
 * which is what tells the save bar whether there is anything to save, and
 * Discard puts the saved copy back. The REST client caches the option, so
 * moving between screens does not refetch it.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSettings, updateSettings } from '../seo-api';

const same = ( a, b ) => JSON.stringify( a ) === JSON.stringify( b );

const useSeoSettings = () => {
	const [ settings, setSettings ] = useState( {} );
	const [ saved, setSaved ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );
	const mounted = useRef( true );

	useEffect( () => {
		mounted.current = true;
		getSettings()
			.then( ( s ) => {
				if ( ! mounted.current ) return;
				const data = s && 'object' === typeof s ? s : {};
				setSettings( data );
				setSaved( data );
			} )
			.catch( ( e ) => mounted.current && setError( e.message || String( e ) ) )
			.finally( () => mounted.current && setLoading( false ) );
		return () => {
			mounted.current = false;
		};
	}, [] );

	/** Set one key, or merge an object of keys. */
	const update = useCallback( ( keyOrPatch, value ) => {
		setSettings( ( prev ) => ( 'object' === typeof keyOrPatch && null !== keyOrPatch
			? { ...prev, ...keyOrPatch }
			: { ...prev, [ keyOrPatch ]: value } ) );
	}, [] );

	const dirty = useMemo( () => ! loading && ! same( settings, saved ), [ loading, settings, saved ] );

	const save = useCallback( () => {
		setSaving( true );
		setError( null );
		return updateSettings( settings )
			.then( ( res ) => {
				if ( mounted.current ) setSaved( settings );
				return res;
			} )
			.catch( ( e ) => {
				if ( mounted.current ) setError( e.message || String( e ) );
				throw e;
			} )
			.finally( () => mounted.current && setSaving( false ) );
	}, [ settings ] );

	const discard = useCallback( () => {
		setSettings( saved );
		setError( null );
	}, [ saved ] );

	return { settings, setSettings, update, loading, saving, error, setError, dirty, save: () => save().catch( () => {} ), discard };
};

export default useSeoSettings;
