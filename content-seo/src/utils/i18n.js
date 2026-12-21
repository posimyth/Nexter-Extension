/**
 * Content SEO – WordPress i18n helper.
 * Uses wp.i18n when in WordPress admin; fallback for build/SSR.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

const TEXT_DOMAIN = 'nexter-extension';

/**
 * Translate string (wp.i18n.__). Accepts optional domain for WordPress API compatibility.
 *
 * @param {string} text   Text to translate.
 * @param {string} [domain] Optional text domain (default: nexter-extension).
 * @returns {string}
 */
export function __( text, domain ) {
	const d = domain || TEXT_DOMAIN;
	if ( typeof wp !== 'undefined' && wp.i18n && wp.i18n.__ ) {
		return wp.i18n.__( text, d );
	}
	return text;
}

/**
 * Singular/plural translation (wp.i18n._n), so "1 posts" never reaches the screen.
 *
 * @param {string} single   Singular form.
 * @param {string} plural   Plural form.
 * @param {number} number   Count that picks the form.
 * @param {string} [domain] Optional text domain (default: nexter-extension).
 * @returns {string}
 */
export function _n( single, plural, number, domain ) {
	const d = domain || TEXT_DOMAIN;
	if ( typeof wp !== 'undefined' && wp.i18n && wp.i18n._n ) {
		return wp.i18n._n( single, plural, number, d );
	}
	return 1 === Number( number ) ? single : plural;
}

/**
 * Translate and format string (wp.i18n.sprintf).
 *
 * @param {string} format Format string.
 * @param {...*} args Replacements.
 * @returns {string}
 */
export function sprintf( format, ...args ) {
	if ( typeof wp !== 'undefined' && wp.i18n && wp.i18n.sprintf ) {
		return wp.i18n.sprintf( format, ...args );
	}
	try {
		return format.replace( /%(\d*)[sdif]/g, ( _, i ) => args[ i ? parseInt( i, 10 ) - 1 : 0 ] );
	} catch ( e ) {
		return format;
	}
}
