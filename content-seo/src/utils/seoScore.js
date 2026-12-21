/**
 * Content SEO – scoring weights and score calculation (client-side fallback).
 * Primary scoring is done in PHP; this mirrors weights for display.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

export const WEIGHTS = {
	titleKeyword: 15,
	metaDescriptionKeyword: 10,
	keywordDensity: 10,
	internalLinks: 10,
	imageAlt: 10,
	headingUsage: 15,
	contentLength: 10,
	readability: 10,
	urlSlug: 10,
};
const TOTAL = 100;

/**
 * Compute weighted score from checklist/analysis (for display when API not used).
 *
 * @param {Object} analysis - { titleKeyword, metaDescriptionKeyword, keywordDensity, internalLinks, imageAlt, headingUsage, contentLength, readability, urlSlug } (0-1 or boolean as 1/0).
 * @returns {number} 0-100
 */
export function computeScore( analysis ) {
	if ( ! analysis || typeof analysis !== 'object' ) {
		return 0;
	}
	let sum = 0;
	sum += ( analysis.titleKeyword ? 1 : 0 ) * WEIGHTS.titleKeyword;
	sum += ( analysis.metaDescriptionKeyword ? 1 : 0 ) * WEIGHTS.metaDescriptionKeyword;
	sum += Math.min( 1, ( analysis.keywordDensity || 0 ) ) * WEIGHTS.keywordDensity;
	sum += Math.min( 1, ( analysis.internalLinks || 0 ) ) * WEIGHTS.internalLinks;
	sum += Math.min( 1, ( analysis.imageAlt || 0 ) ) * WEIGHTS.imageAlt;
	sum += Math.min( 1, ( analysis.headingUsage || 0 ) ) * WEIGHTS.headingUsage;
	sum += Math.min( 1, ( analysis.contentLength || 0 ) ) * WEIGHTS.contentLength;
	sum += Math.min( 1, ( analysis.readability || 0 ) ) * WEIGHTS.readability;
	sum += Math.min( 1, ( analysis.urlSlug ? 1 : 0 ) ) * WEIGHTS.urlSlug;
	return Math.min( TOTAL, Math.round( sum ) );
}

export const TITLE_MAX = 60;
export const TITLE_MIN = 50;
export const META_DESC_MAX = 160;
export const META_DESC_MIN = 150;
