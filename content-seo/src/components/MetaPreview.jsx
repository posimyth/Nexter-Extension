/**
 * Content SEO – Google search preview (title, URL, description) with character counters.
 * Resolves %variables% with live edited post title, excerpt, content, permalink, site name.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import { useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { TITLE_MAX, META_DESC_MAX } from '../utils/seoScore';
import { HtmlContent } from './ui/Field';
import { Container, Typography } from 'nexter-ui-component';
import { useLiveSeoPreviewValues } from '../hooks/useLiveSeoPreviewValues';
import {
	resolveSeoTemplateLive,
	escapeHtmlPreview,
	templateHasVariables,
	getEditorPermalinkFallback,
	formatSerpUrl,
} from '../utils/seoPreviewResolve';

export default function MetaPreview() {
	const metaTitle = useSelector( ( state ) => state.seo.metaTitle );
	const metaDescription = useSelector( ( state ) => state.seo.metaDescription );
	const defaultMetaTitle = useSelector( ( state ) => state.seo.defaultMetaTitle );
	const defaultMetaDescription = useSelector( ( state ) => state.seo.defaultMetaDescription );
	const globalDefaults = useSelector( ( state ) => state.seo.globalDefaults );
	const postId = useSelector( ( state ) => state.seo.postId );

	const live = useLiveSeoPreviewValues( postId );

	const rawTitle = metaTitle || globalDefaults.metaTitle || '';
	const rawDesc = metaDescription || globalDefaults.metaDescription || '';

	let displayTitle = '';
	if ( rawTitle ) {
		displayTitle = templateHasVariables( rawTitle )
			? resolveSeoTemplateLive( rawTitle, live )
			: rawTitle;
	} else {
		displayTitle = live.post_title || defaultMetaTitle || __( 'Page title', 'nexter-extension' );
	}

	let displayDesc = '';
	if ( rawDesc ) {
		displayDesc = templateHasVariables( rawDesc )
			? resolveSeoTemplateLive( rawDesc, live )
			: rawDesc;
	} else {
		displayDesc = live.post_excerpt || defaultMetaDescription || __( 'Meta description will appear here.', 'nexter-extension' );
	}

	const rawUrl = live.post_url
		|| getEditorPermalinkFallback( postId )
		|| ( typeof window !== 'undefined' ? window.location.origin + '/sample-url/' : '' );
	// UI-09: render the URL as a Google-style breadcrumb (host › segments).
	const url = formatSerpUrl( rawUrl );

	const titleLen = displayTitle.length;
	const descLen = displayDesc.length;
	const titleOver = titleLen > TITLE_MAX;
	const descOver = descLen > META_DESC_MAX;

	// UI-06: gray (< 60% of max) → green (60–100%) → red (> 100%).
	const counterCls = ( len, max ) => {
		if ( typeof max !== 'number' || max <= 0 ) return 'nxp-text-muted';
		if ( len > max ) return 'nxp-text-error';
		if ( ( len / max ) * 100 >= 60 ) return 'nxp-text-success';
		return 'nxp-text-muted';
	};
	const titleCounterCls = counterCls( titleLen, TITLE_MAX );
	const descCounterCls = counterCls( descLen, META_DESC_MAX );

	return (
		<Container direction="column" gap="sm">
			<div className='nxp-title-label'>
				{ __( 'Google Preview', 'nexter-extension' ) }
			</div>

			<Container
				direction="column"
				gap="xs"
				className="nxp-border nxp-rounded-md nxp-p-12 nxp-bg-default"
				style={ { fontFamily: 'Arial, sans-serif' } }
			>
				<div className="nxp-body">
					<b>{ __( 'Page URL', 'nexter-extension' ) }:</b> { url }
				</div>
				<HtmlContent
					tag="p"
					className={ `nxp-m-0 nxp-title-label nxp-weight-medium${ titleOver ? ' nxp-text-error' : ' nxp-text-primary' }` }
					style={ titleOver ? undefined : { color: '#1a0dab' } }
					html={ escapeHtmlPreview( displayTitle ) }
				/>
				<HtmlContent
					tag="p"
					className={ `nxp-m-0 nxp-body ${ descOver ? 'nxp-text-error' : 'nxp-text-muted' }` }
					html={ escapeHtmlPreview( displayDesc ) }
				/>
			</Container>

			<Container gap="md" wrap="wrap">
				<Typography variant="xs" className={ `nxp-weight-regular nxp-m-0 ${ titleCounterCls }` }>
					{ __( 'Title', 'nexter-extension' ) }: { titleLen } / { TITLE_MAX }
				</Typography>
				<Typography variant="xs" className={ `nxp-weight-regular nxp-m-0 ${ descCounterCls }` }>
					{ __( 'Description', 'nexter-extension' ) }: { descLen } / { META_DESC_MAX }
				</Typography>
			</Container>
		</Container>
	);
}
