/**
 * Content SEO – Google snippet preview (title + description).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import { __ } from '../utils/i18n';
import { TITLE_MAX, META_DESC_MAX } from '../utils/seoScore';
import { formatSerpUrl } from '../utils/seoPreviewResolve';
import { Container, Typography } from 'nexter-ui-component';

/**
 * Pick a color class based on length vs. max:
 *   < 60% of max → muted (gray)
 *   60–100%      → success (green)
 *   > 100%       → error  (red)
 */
function counterColorClass( len, max ) {
	if ( typeof max !== 'number' || max <= 0 ) return 'nxp-text-muted';
	if ( len > max ) return 'nxp-text-error';
	if ( ( len / max ) * 100 >= 60 ) return 'nxp-text-success';
	return 'nxp-text-muted';
}

export default function SnippetPreview( { title = '', description = '', url = '' } ) {
	const titleLen      = title.length;
	const descLen       = description.length;
	const titleOver     = titleLen > TITLE_MAX;
	const descOver      = descLen > META_DESC_MAX;
	const siteName      = typeof wp !== 'undefined' && wp.data && wp.data.select( 'core/site' )
		? wp.data.select( 'core/site' ).getSite()?.name
		: '';
	const displayUrl    = formatSerpUrl( url || 'https://example.com/page/' );

	return (
		<Container direction="column" gap="md">
			<div className="nxp-title-label">
				{ __( 'Search Result Preview', 'nexter-extension' ) }
			</div>

			<Container
				direction="column"
				gap="xs"
				className="nxp-border nxp-rounded-sm nxp-p-12 nxp-bg-white"
				style={{ fontFamily: 'Arial, sans-serif' }}
			>
				<div className="nxp-title-label nxp-weight-regular nxp-text-muted">
					<b>{ __( 'Page URL', 'nexter-extension' ) }:</b>{ ' ' }{ displayUrl }
				</div>

				<p className={ `nxp-m-0 nxp-subheading nxp-weight-medium${ titleOver ? ' nxp-text-error' : ' nxp-text-primary' }` }>
					{ title || __( 'Page title', 'nexter-extension' ) }
				</p>

				<Typography variant="muted" className={ descOver ? 'nxp-text-error' : '' }>
					{ description || __( 'Meta description will appear here.', 'nexter-extension' ) }
					{ siteName && (
						<span className="nxp-text-muted">{ ' ' }—{ ' ' }{ siteName }</span>
					) }
				</Typography>
			</Container>

			<Container gap="md" wrap="wrap">
				<Typography
					variant="xs"
					className={ `nxp-weight-medium ${ counterColorClass( titleLen, TITLE_MAX ) }` }
				>
					{ __( 'Title', 'nexter-extension' ) }:{ ' ' }{ titleLen } / { TITLE_MAX }
				</Typography>
				<Typography
					variant="xs"
					className={ `nxp-weight-medium ${ counterColorClass( descLen, META_DESC_MAX ) }` }
				>
					{ __( 'Description', 'nexter-extension' ) }:{ ' ' }{ descLen } / { META_DESC_MAX }
				</Typography>
			</Container>
		</Container>
	);
}
