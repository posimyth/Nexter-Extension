/**
 * Content SEO – main App. Standalone settings (tabs) or On-Page panel (sidebar).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setPostId } from './store/seoStore';
import { store } from './store';
import SeoPanel from './components/SeoPanel';
import SeoLayout from './components/SeoLayout';
import { useSeoData } from './hooks/useSeoData';
import { useSeoTermData } from './hooks/useSeoTermData';
import { useSeoScore } from './hooks/useSeoScore';
import './global.scss';

const config = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
const isStandalone = config.context === 'standalone';
const isTermTaxonomyEdit = config.context === 'term' && config.termId && config.taxonomy;

function SeoPanelWithData() {
	const dispatch = useDispatch();
	const postId = useSelector( ( state ) => state.seo.postId );
	const configPostId = config.postId ? parseInt( config.postId, 10 ) : 0;
	const id = postId || configPostId;

	useEffect( () => {
		if ( configPostId && ! postId ) dispatch( setPostId( configPostId ) );
	}, [ configPostId, postId, dispatch ] );

	const { load } = useSeoData( id );
	const { analyze } = useSeoScore();

	useEffect( () => {
		if ( typeof wp === 'undefined' || ! wp.data ) return;
		const editorSel = wp.data.select( 'core/editor' );
		if ( ! editorSel || ! editorSel.getCurrentPostId ) return;
		const syncPostId = () => {
			const pid = editorSel.getCurrentPostId();
			if ( pid ) dispatch( setPostId( pid ) );
		};
		syncPostId();
		return wp.data.subscribe( syncPostId );
	}, [ dispatch ] );

	/* useEffect( () => {
		if ( ! id || typeof wp === 'undefined' || ! wp.data || ! wp.data.subscribe ) return;
		const editor = wp.data.select( 'core/editor' );
		if ( ! editor ) return;
		const unsub = wp.data.subscribe( () => {
			const post = editor.getCurrentPost();
			if ( ! post || post.id !== id ) return;
			const s = store.getState().seo;
			analyze( {
				content: post.content || '',
				title: editor.getEditedPostAttribute( 'title' ) || post.title || '',
				metaDescription: s.metaDescription || s.defaultMetaDescription || '',
				focusKeyword: s.focusKeyword || '',
			} );
		} );
		return () => unsub();
	}, [ id, analyze ] ); */

	return (
		<SeoPanel onSaved={ load } />
	);
}

function SeoTermPanelBridge() {
	const termId = config.termId ? parseInt( config.termId, 10 ) : 0;
	const taxonomy = config.taxonomy || '';
	const { load } = useSeoTermData( termId, taxonomy );
	return (
		<SeoPanel onSaved={ load } lazyLoadSeo onLazyLoad={ load } />
	);
}

export default function App() {
	if ( isStandalone ) {
		return <SeoLayout />;
	}
	if ( isTermTaxonomyEdit ) {
		return <SeoTermPanelBridge />;
	}
	return <SeoPanelWithData />;
}
