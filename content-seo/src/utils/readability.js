/**
 * Content SEO – simple readability helpers (client-side).
 * Full Flesch is calculated in PHP; this provides fallbacks.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

/**
 * Rough sentence count from HTML/text.
 *
 * @param {string} text - Plain text or HTML.
 * @returns {number}
 */
export function countSentences( text ) {
	if ( ! text || typeof text !== 'string' ) return 0;
	const stripped = text.replace( /<[^>]+>/g, ' ' ).replace( /\s+/g, ' ' ).trim();
	if ( ! stripped ) return 0;
	const matches = stripped.match( /[^.!?]+[.!?]+/g );
	return matches ? matches.length : 1;
}

/**
 * Word count from HTML/text.
 *
 * @param {string} text
 * @returns {number}
 */
export function countWords( text ) {
	if ( ! text || typeof text !== 'string' ) return 0;
	const stripped = text.replace( /<[^>]+>/g, ' ' ).replace( /\s+/g, ' ' ).trim();
	return stripped ? stripped.split( ' ' ).filter( Boolean ).length : 0;
}

/**
 * Syllables (approximate) for English – used for Flesch.
 *
 * @param {string} word
 * @returns {number}
 */
function syllablesInWord( word ) {
	word = word.toLowerCase();
	if ( word.length <= 3 ) return 1;
	word = word.replace( /(?:es|ed|e)$/i, '' );
	const matches = word.match( /[aeiouy]+/g );
	return matches ? Math.max( 1, matches.length ) : 1;
}

/**
 * Total syllables in text.
 *
 * @param {string} text
 * @returns {number}
 */
export function countSyllables( text ) {
	if ( ! text || typeof text !== 'string' ) return 0;
	const stripped = text.replace( /<[^>]+>/g, ' ' ).replace( /\s+/g, ' ' ).trim();
	const words = stripped ? stripped.split( ' ' ).filter( Boolean ) : [];
	return words.reduce( ( sum, w ) => sum + syllablesInWord( w ), 0 );
}

/**
 * Flesch Reading Ease (client-side approximation).
 * 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
 * Score: 90-100 Very Easy, 60-70 Standard, 30-50 Difficult.
 *
 * @param {string} text
 * @returns {number} 0-100
 */
export function fleschReadingEase( text ) {
	const words = countWords( text );
	const sentences = countSentences( text );
	const syllables = countSyllables( text );
	if ( words === 0 || sentences === 0 ) return 0;
	const asl = words / sentences;
	const asw = syllables / words;
	let score = 206.835 - 1.015 * asl - 84.6 * asw;
	score = Math.max( 0, Math.min( 100, Math.round( score ) ) );
	return score;
}
