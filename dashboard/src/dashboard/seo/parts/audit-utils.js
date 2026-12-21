/**
 * Small helpers shared by the SEO Dashboard and Site Audit screens.
 */
import { __, sprintf } from '@wordpress/i18n';
import { goSeo } from '../seo-routes';

export const SEVERITY_RANK = { critical: 0, warning: 1, suggestion: 2, passed: 3 };

export const severityLabel = ( status ) => {
	switch ( status ) {
		case 'critical': return __( 'Critical', 'nexter-extension' );
		case 'warning': return __( 'Warning', 'nexter-extension' );
		case 'suggestion': return __( 'Suggestion', 'nexter-extension' );
		default: return __( 'Passed', 'nexter-extension' );
	}
};

export const severityTone = ( status ) => {
	if ( 'critical' === status ) return 'danger';
	if ( 'warning' === status || 'suggestion' === status ) return 'warning';
	return 'success';
};

export const relativeTime = ( ts ) => {
	if ( ! ts ) return '';
	const diff = Math.floor( Date.now() / 1000 ) - ts;
	if ( diff < 60 ) return __( 'Scanned just now', 'nexter-extension' );
	/* translators: %d: number of minutes */
	if ( diff < 3600 ) return sprintf( __( 'Scanned %dm ago', 'nexter-extension' ), Math.floor( diff / 60 ) );
	/* translators: %d: number of hours */
	if ( diff < 86400 ) return sprintf( __( 'Scanned %dh ago', 'nexter-extension' ), Math.floor( diff / 3600 ) );
	return sprintf( /* translators: %d: number of days */ __( 'Scanned %d days ago', 'nexter-extension' ), Math.floor( diff / 86400 ) );
};

export const formatLocal = ( ts ) => ( ts
	? new Date( ts * 1000 ).toLocaleString( undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } )
	: '' );

export const frequencyLabel = ( freq ) => {
	switch ( freq ) {
		case 'daily': return __( 'Every day', 'nexter-extension' );
		case 'weekly': return __( 'Every week', 'nexter-extension' );
		case 'monthly': return __( 'Every month', 'nexter-extension' );
		default: return __( 'Off', 'nexter-extension' );
	}
};

/*
 * Where a check that cannot be fixed in one click is actually resolved. Checks
 * with no setting of their own (h1 count, thin content, HTTPS) go to the full
 * audit, where the recommendation lives.
 */
const CHECK_SCREEN = {
	title_length: '/seo/on-page/meta-template',
	meta_description: '/seo/on-page/meta-template',
	duplicate_titles: '/seo/on-page/meta-template',
	duplicate_descriptions: '/seo/on-page/meta-template',
	canonical: '/seo/on-page/meta-template',
	image_alt: '/seo/on-page/image-seo',
	xml_sitemap: '/seo/technical/sitemaps',
	robots_txt: '/seo/technical/robots-txt-editor',
	noindex_content: '/seo/technical/robots-instructions',
	www_redirect: '/seo/redirects/redirection-manager',
};

export const openCheck = ( check ) => goSeo( ( check && CHECK_SCREEN[ check.id ] ) || '/seo/site-audit/issues' );

export const downloadText = ( content, filename, mime ) => {
	const blob = new Blob( [ content ], { type: mime || 'text/plain;charset=utf-8' } );
	const url = URL.createObjectURL( blob );
	const a = document.createElement( 'a' );
	a.href = url;
	a.download = filename;
	a.rel = 'noopener';
	document.body.appendChild( a );
	a.click();
	a.remove();
	URL.revokeObjectURL( url );
};

/**
 * An address on this site shown as its path ("/about/"); other sites keep the
 * full address. Tables use it so the site's own domain is not repeated on
 * every row - the full address stays in the title tooltip.
 */
export const shortUrl = ( url ) => {
	const raw = String( url || '' );
	try {
		const origin = window.location.origin;
		if ( origin && raw.indexOf( origin ) === 0 ) {
			return raw.slice( origin.length ) || '/';
		}
	} catch ( e ) {}
	return raw;
};
