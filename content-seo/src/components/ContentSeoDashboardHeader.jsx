import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { VerticalNavigationMenu, Container } from 'nexter-ui-component';
import { __ } from '../utils/i18n';

const ON_PAGE_SUBMENU = [
	{ id: 'meta-template', label: __( 'Meta Template', 'nexter-extension' ) },
	{ id: 'social', label: __( 'Social', 'nexter-extension' ) },
	{ id: 'schema', label: __( 'Schema', 'nexter-extension' ) },
	{ id: 'home-page', label: __( 'Home Page', 'nexter-extension' ) },
	{ id: 'archive-pages', label: __( 'Archive Pages', 'nexter-extension' ) },
	{ id: 'image-seo', label: __( 'Image SEO', 'nexter-extension' ) },
];

const TECHNICAL_SUBMENU = [
	{ id: 'sitemaps', label: __( 'Sitemaps', 'nexter-extension' ) },
	{ id: 'robots-instructions', label: __( 'Robots Instructions', 'nexter-extension' ) },
	{ id: 'robots-txt-editor', label: __( 'Robots.txt Editor', 'nexter-extension' ) },
	{ id: 'instant-indexing', label: __( 'Instant Indexing', 'nexter-extension' ) },
	{ id: 'llms', label: __( 'LLMs.txt', 'nexter-extension' ) },
	{ id: 'site-verification', label: __( 'Site Verification', 'nexter-extension' ) },
	{ id: 'advanced', label: __( 'Advanced', 'nexter-extension' ) },
];

const REDIRECTS_SUBMENU = [
	{ id: 'redirection-manager', label: __( 'Redirection Manager', 'nexter-extension' ) },
	{ id: '404-monitor', label: __( '404 Monitor', 'nexter-extension' ) },
];

const TOOLS_SUBMENU = [
	{ id: 'seo-import', label: __( 'Migrate SEO Plugins', 'nexter-extension' ) },
	{ id: 'import-export', label: __( 'Import / Export', 'nexter-extension' ) },
];

const MAIN_MENU_ITEMS = [
	{ id: 'dashboard', label: __( 'Dashboard', 'nexter-extension' ), submenu: null },
	{ id: 'site-audit', label: __( 'Site Audit', 'nexter-extension' ), submenu: null },
	{ id: 'on-page', label: __( 'On-Page', 'nexter-extension' ), submenu: ON_PAGE_SUBMENU },
	{ id: 'technical', label: __( 'Technical', 'nexter-extension' ), submenu: TECHNICAL_SUBMENU },
	{ id: 'redirects', label: __( 'Redirects', 'nexter-extension' ), submenu: REDIRECTS_SUBMENU },
	{ id: 'tools', label: __( 'Tools', 'nexter-extension' ), submenu: TOOLS_SUBMENU },
];

/**
 * Parse `#/section/group` or `#/section/group/item` from the hash (Content SEO routing).
 *
 * @param {string} hash
 * @returns {{ section: string, groupId: string, itemId: string }}
 */
function parseHashRoute( hash ) {
	const h = ( hash || '' ).replace( /^#/, '' ).trim();
	const path = h.startsWith( '/' ) ? h.slice( 1 ) : h;
	const segments = path.split( '/' ).filter( Boolean );
	if ( segments.length === 0 ) {
		return { section: '', groupId: '', itemId: '' };
	}
	if ( segments.length === 1 ) {
		return { section: segments[ 0 ], groupId: '', itemId: '' };
	}
	return {
		section: segments[ 0 ],
		groupId: segments[ 1 ],
		itemId: segments[ 2 ] || '',
	};
}

const NexterSeoLogo = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="96" height="30" fill="none" viewBox="0 0 96 30"><path fill="#fff" d="M21.669 10.63V.084h3.28V30h-3.28l-.007-14.012-4.888-10.542V30h-3.279V.084h3.28zm46.233-7.994H63.96L63.945 30h-3.27V2.636l-3.948.003.003-2.555h11.172zM80.992 30h-9.484v-2.554H77.7V11.881h-4.385V9.323h4.39V2.642l-6.197-.003V.084h9.484zM38.036 2.636h-6.192V19.76h4.387v2.555h-4.387v5.125h6.192v2.558h-9.48V.081h9.48zM92.483.063c.973 0 1.5.279 2.206.83.707.55 1.065 1.212 1.065 1.983v18.7q0 1.873-2.078 2.572 2.084.718 2.098 2.596v3.24h-3.283l.016-3.319a1.4 1.4 0 0 0-.116-.555l-.013-.024a1.06 1.06 0 0 0-.507-.476l-.033-.015a1 1 0 0 0-.125-.052 1.6 1.6 0 0 0-.422-.103c-.025-.003-.05-.013-.076-.013h-3.343v4.555h-3.281V.062zm-39.358 18.25q-.003 1.537-1.872 2.433l-.588.28.588.28q1.872.9 1.872 2.43v6.181h-3.292v-6.1q0-.34-.384-.521l-2.068-.798-2.07.797q-.383.18-.383.52v6.101h-3.285v-6.183q0-1.532 1.87-2.43l.589-.28-.588-.28q-1.871-.898-1.871-2.434V0l3.276.012v18.25q0 .323.384.5l2.078.788 2.077-.803q.384-.18.384-.498V0h3.283zM3.63 25.1q.228.025.442.11.07.024.135.054.016.01.034.02c.232.102.422.282.537.507l.016.026q.033.069.054.142.017.05.026.1.045.173.048.351l-.016 3.404H0v-4.73h3.549c.03 0 .054.012.08.016m84.238-2.228h3.208c.36.01.711-.103.996-.32a.94.94 0 0 0 .411-.757l.005-18.56a.51.51 0 0 0-.231-.428.88.88 0 0 0-.536-.171h-3.853zM4.094.632a.92.92 0 0 1 .57.185.55.55 0 0 1 .242.46v19.91c0 .311-.142.58-.435.811a1.65 1.65 0 0 1-1.062.342H0V.633z"/></svg>
);

export default function ContentSeoDashboardHeader( { activeSection, onChangeSection } ) {
	const [ routeHash, setRouteHash ] = useState( () =>
		typeof window !== 'undefined' ? window.location.hash || '' : ''
	);
	const [ mobileOpen, setMobileOpen ] = useState( false );

	const config = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};

	// White-label branding, mirroring the main dashboard (navMenuConfig): use the Pro brand name /
	// custom logo when present, otherwise the built-in "Nexter SEO" name + logo SVG.
	const brandName = config?.whiteLabelData?.brandname || __( 'Nexter SEO', 'nexter-extension' );
	const brandLogo = config?.whiteLabelData?.brandlogo || '';
	// When a Pro White Label brand is set, brandName is the brand label (e.g. "Nirmal SEO"). With no
	// custom logo we must show that brand text — NOT the built-in Nexter wordmark, which would leak
	// "Nexter" on a rebranded site.
	const isWhiteLabeled = !! brandName && brandName !== __( 'Nexter SEO', 'nexter-extension' );

	useEffect( () => {
		const syncHash = () => setRouteHash( typeof window !== 'undefined' ? window.location.hash || '' : '' );
		syncHash();
		window.addEventListener( 'hashchange', syncHash );
		return () => window.removeEventListener( 'hashchange', syncHash );
	}, [] );

	// Build the library menu tree from MAIN_MENU_ITEMS. Child keys are composite
	// (`section/sub`) so `activeKey` resolves the exact leaf and the library can
	// auto-highlight + auto-expand the parent group via hasActiveDescendant.
	const menuItems = useMemo( () => MAIN_MENU_ITEMS.map( ( item ) => {
		if ( item.submenu && item.submenu.length > 0 ) {
			return {
				key: item.id,
				label: item.label,
				children: item.submenu.map( ( sub ) => ( {
					key: `${ item.id }/${ sub.id }`,
					label: sub.label,
					href: `#/${ item.id }/${ sub.id }`,
				} ) ),
			};
		}
		return {
			key: item.id,
			label: item.label,
			href: `#${ item.id }`,
		};
	} ), [] );

	const activeKey = useMemo( () => {
		const route = parseHashRoute( routeHash );
		const sub = route.groupId || route.itemId;
		if ( route.section && sub ) {
			return `${ route.section }/${ sub }`;
		}
		return activeSection || route.section || 'dashboard';
	}, [ routeHash, activeSection ] );

	const handleNavChange = useCallback( ( key ) => {
		const [ sectionId, subId ] = String( key ).split( '/' );
		if ( subId ) {
			if ( typeof window !== 'undefined' ) {
				window.location.hash = `#/${ sectionId }/${ subId }`;
			}
			if ( typeof onChangeSection === 'function' ) {
				onChangeSection( sectionId );
			}
		} else if ( typeof onChangeSection === 'function' ) {
			onChangeSection( sectionId );
		} else if ( typeof window !== 'undefined' ) {
			window.location.hash = `#${ sectionId }`;
		}
		setMobileOpen( false );
	}, [ onChangeSection ] );

	return (
		<VerticalNavigationMenu
			className="nxp-nav--dashboard"
			menuItems={ menuItems }
			activeKey={ activeKey }
			onChange={ handleNavChange }
			mobileOpen={ mobileOpen }
			onMobileOpenChange={ setMobileOpen }
			logo={
				<a href={ config?.dashboardUrl || config?.dashboard_url } aria-label={ brandName }>
					{ brandLogo
						? <img className="nxp-nav__logo-img" src={ brandLogo } draggable={ false } alt={ brandName } style={ { maxHeight: '30px', width: 'auto' } } />
						: ( isWhiteLabeled
							? <span className="nxp-nav__logo-text" style={ { fontWeight: 700, fontSize: '16px', lineHeight: 1.2 } }>{ brandName }</span>
							: <NexterSeoLogo /> ) }
				</a>
			}
			// Default shows a "SEO" badge beside the Nexter wordmark. White-label brand text already
			// reads "<brand> SEO", so drop the redundant badge in that case.
			headerBadge={ isWhiteLabeled ? null : __( 'SEO', 'nexter-extension' ) }
			footer={
				config.version ? (
					<Container direction="row" justify='between' gap='10' className='nxp-w-full'>
						<p className="nxp-m-0">{ __( 'Version ', 'nexter-extension' ) + config.version }</p>
					</Container>
				) : null
			}
		/>
	);
}
