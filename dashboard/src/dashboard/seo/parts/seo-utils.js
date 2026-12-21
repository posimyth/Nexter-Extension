/**
 * Pure SEO helpers shared with the editor sidebar, re-exported from
 * content-seo/ so the two apps resolve templates and count characters the same
 * way.
 */
export { VARIABLE_TOKENS, templateForEditor, templateForApi } from 'nxt-content-seo/utils/seoTemplateVariables';
export { TITLE_MAX, META_DESC_MAX } from 'nxt-content-seo/utils/seoScore';
export { formatSerpUrl } from 'nxt-content-seo/utils/seoPreviewResolve';

/** Fill a %variable% template with sample values for previews and counts. */
export const resolveTemplate = ( template, previewData ) => {
	if ( ! template || 'string' !== typeof template ) return template || '';
	if ( ! previewData || 'object' !== typeof previewData ) return template;
	let out = template;
	Object.entries( previewData ).forEach( ( [ key, val ] ) => {
		out = out.split( key ).join( val ?? '' );
	} );
	return out;
};
