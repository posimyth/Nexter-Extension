/**
 * How a page looks in Google: URL line, title, description.
 *
 * Shown inside a design-system card. The result itself mimics a search page
 * on purpose - that is the point of a preview - so its link colour and type
 * size are the search engine's, set in seo.scss, not the dashboard's.
 */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { TITLE_MAX, META_DESC_MAX, formatSerpUrl } from './seo-utils';

const tone = ( len, max ) => {
	if ( ! max ) return '';
	if ( len > max ) return 'nx-badge--danger';
	if ( len >= max * 0.6 ) return 'nx-badge--success';
	return '';
};

const SerpPreview = ( { title = '', description = '', url = '' } ) => (
	<div className="nxt_serp">
		<div className="nxt_serp__result">
			<span className="nxt_serp__url">{ formatSerpUrl( url || 'https://example.com/page/' ) }</span>
			<span className={ `nxt_serp__title${ title.length > TITLE_MAX ? ' is-over' : '' }` }>{ title || __( 'Page title', 'nexter-extension' ) }</span>
			<span className={ `nxt_serp__desc${ description.length > META_DESC_MAX ? ' is-over' : '' }` }>{ description || __( 'The meta description appears here.', 'nexter-extension' ) }</span>
		</div>
		<div className="nxt_serp__meta">
			<span className={ `nx-badge nx-badge--sm ${ tone( title.length, TITLE_MAX ) }`.trim() }>
				{ /* translators: 1: title length, 2: recommended maximum */ sprintf( __( 'Title %1$d / %2$d', 'nexter-extension' ), title.length, TITLE_MAX ) }
			</span>
			<span className={ `nx-badge nx-badge--sm ${ tone( description.length, META_DESC_MAX ) }`.trim() }>
				{ /* translators: 1: description length, 2: recommended maximum */ sprintf( __( 'Description %1$d / %2$d', 'nexter-extension' ), description.length, META_DESC_MAX ) }
			</span>
		</div>
	</div>
);

export default SerpPreview;
