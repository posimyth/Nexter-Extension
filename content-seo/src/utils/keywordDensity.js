/**
 * Content SEO – keyword density (client-side).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { countWords } from './readability';

/**
 * Count occurrences of keyword (case-insensitive, whole word) in text.
 *
 * @param {string} text - Plain text or HTML.
 * @param {string} keyword
 * @returns {number}
 */
export function keywordCount( text, keyword ) {
	if ( ! text || ! keyword ) return 0;
	const stripped = text.replace( /<[^>]+>/g, ' ' ).replace( /\s+/g, ' ' ).trim().toLowerCase();
	const k = keyword.trim().toLowerCase();
	if ( ! k ) return 0;
	const regex = new RegExp( '\\b' + k.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) + '\\b', 'gi' );
	const matches = stripped.match( regex );
	return matches ? matches.length : 0;
}

/**
 * Keyword density as percentage.
 *
 * @param {string} text
 * @param {string} keyword
 * @returns {number} 0-100
 */
export function keywordDensity( text, keyword ) {
	const words = countWords( text );
	if ( words === 0 ) return 0;
	const count = keywordCount( text, keyword );
	return Math.round( ( count / words ) * 10000 ) / 100;
}
