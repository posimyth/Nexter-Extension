/**
 * What every SEO screen shares: the current route and the toast queue, plus
 * the page frame that takes its title from the route so the title bar and the
 * sidebar can never disagree.
 */
import React, { createContext, useContext } from 'react';
import NxPage from '../../components/nx-page';
import { NxTabs } from '../../components/nx-form';
import { seoTitle, seoPath, goSeo } from './seo-routes';

export const SeoContext = createContext( { route: {}, toast: () => {} } );

export const useSeo = () => useContext( SeoContext );

/* `narrow` for a settings screen that would not fill the panel: it takes the
   same centred column as the dashboard's other sparse pages. Table screens
   stay full width. */
export const SeoPage = ( { title, actions, head, narrow = false, bodyClass = '', children } ) => {
	const { route } = useSeo();
	return (
		<NxPage title={ title || seoTitle( route ) } actions={ actions } head={ head } narrow={ narrow } bodyClass={ `nxt_seo ${ bodyClass }`.trim() }>
			{ children }
		</NxPage>
	);
};

/**
 * Tabs inside one SEO screen, kept in the URL (/seo/on-page/social/facebook)
 * so a tab can be linked to and survives a reload. The first tab is the
 * screen's own address. `legacy` lists the ids the old SEO app used.
 */
export const useSeoTabs = ( tabs ) => {
	const { route } = useSeo();
	const match = tabs.find( ( t ) => t.value === route.item || ( t.legacy || [] ).includes( route.item ) );
	const tab = match ? match.value : tabs[ 0 ].value;
	const setTab = ( v ) => goSeo( seoPath( route.section, route.page, v === tabs[ 0 ].value ? null : v ) );
	return [ tab, setTab ];
};

/** The tab row for a screen's head. */
export const SeoTabs = ( { tabs, value, onChange, label } ) => (
	<div className="nxt_page_tabs">
		<NxTabs options={ tabs } value={ value } onChange={ onChange } ariaLabel={ label } />
	</div>
);
