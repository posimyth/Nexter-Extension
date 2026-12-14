/**
 * The site health score as the design system's progress ring (.nx-ring),
 * with the number set in its centre.
 *
 * The ring itself is the design system's; it draws in the brand colour at
 * every score because the system has no toned ring yet. The tone - good,
 * needs work, poor - is carried by the badge beside it.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';

const SIZE = 112;
const STROKE = 9;
const R = ( SIZE - STROKE ) / 2;
const C = 2 * Math.PI * R;

export const scoreTone = ( score ) => {
	if ( null === score || undefined === score ) return 'info';
	if ( score >= 75 ) return 'success';
	if ( score >= 50 ) return 'warning';
	return 'danger';
};

export const scoreLabel = ( score ) => {
	if ( null === score || undefined === score ) return __( 'Not scanned', 'nexter-extension' );
	if ( score >= 90 ) return __( 'Excellent', 'nexter-extension' );
	if ( score >= 75 ) return __( 'Good', 'nexter-extension' );
	if ( score >= 50 ) return __( 'Needs work', 'nexter-extension' );
	return __( 'Poor', 'nexter-extension' );
};

const ScoreRing = ( { score } ) => {
	const pct = Math.max( 0, Math.min( 100, Number( score ) || 0 ) );
	return (
		<span className="nxt_seo_ring" role="img" aria-label={ null === score ? __( 'No score yet', 'nexter-extension' ) : `${ pct } / 100` }>
			<svg className="nx-ring" width={ SIZE } height={ SIZE } viewBox={ `0 0 ${ SIZE } ${ SIZE }` } aria-hidden="true">
				<circle className="nx-ring__track" cx={ SIZE / 2 } cy={ SIZE / 2 } r={ R } fill="none" strokeWidth={ STROKE } />
				<circle
					className="nx-ring__bar"
					cx={ SIZE / 2 }
					cy={ SIZE / 2 }
					r={ R }
					fill="none"
					strokeWidth={ STROKE }
					strokeDasharray={ C }
					strokeDashoffset={ C * ( 1 - pct / 100 ) }
				/>
			</svg>
			<span className="nxt_seo_ring__value" aria-hidden="true">
				<span className="nx-title-1">{ null === score || undefined === score ? '—' : pct }</span>
				<span className="nx-caption">{ __( 'of 100', 'nexter-extension' ) }</span>
			</span>
		</span>
	);
};

export default ScoreRing;
