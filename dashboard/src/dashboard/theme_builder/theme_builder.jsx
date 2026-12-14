/**
 * Theme Builder, inside the dashboard: #/theme-builder lists every template,
 * #/theme-builder/<type> one type. The screen is the Theme Builder app's
 * own, loaded only when opened; the template types are this dashboard's
 * sidebar (see navbox), the way SEO's pages are.
 */
import React, { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';

const ThemeBuilderEmbed = lazy( () => import( 'nxt-theme-builder/ds/tb-embed' ) );

const ThemeBuilder = () => {
	const { type = '' } = useParams();
	return (
		<Suspense fallback={ <div className="nxt_route_loading" aria-busy="true"><span className="nx-spinner nx-spinner--lg" /></div> }>
			<ThemeBuilderEmbed type={ type } />
		</Suspense>
	);
};

export default ThemeBuilder;
