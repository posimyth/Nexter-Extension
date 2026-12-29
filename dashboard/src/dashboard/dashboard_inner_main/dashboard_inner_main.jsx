/**
 * Home - the site at a glance.
 *
 * Laid out from the research for this screen (Wix's website overview,
 * Elementor's home, Neon and OpenAI's status headers, Productboard /
 * HoneyBook / Podia setup lists):
 *
 *   1. The site: who is here, which site, its theme and licence, and the
 *      two things you most often do from here (visit, customise).
 *   2. Overview: live numbers - blocks on, features on, SEO health - each
 *      opening its screen. No "90+" marketing figures.
 *   3. Your products: what is installed, with a way in, and one more to try.
 *   Right rail: help and resources, the newsletter, and a compact "Get set
 *   up" - the steps still unfinished on this site, worked out from its
 *   settings. Dismissible, and gone once everything is done.
 *   Footer: the rating ask and version, as one quiet line.
 *
 * Every white-label switch the old screen honoured is honoured here.
 */
import { displayName } from '../../wl-names';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { decode } from 'html-entities';
import NxPage from '../../components/nx-page';
import NxSidePanel from '../../components/nx-side-panel';
import { NxIcon } from '../../components/nx-ui-icons';
import { Spinner } from '../../components/nx-controls';
import { nxtdash_install_plugin, nxtdash_install_theme } from '../../apicall';
import './dashboarder_inner_main.scss';

const ajax = nxtext_ajax_object;
const dash = ajax.dashData || {};
const pluginUrl = ajax.nxtex_url;
const adminUrl = ajax.adminUrl || '';

/* White label: each switch hides one kind of content, as before. */
const whiteLabelled = ( key ) => !! ( ( ajax.pro || ajax.tpgb_pro ) && dash?.whiteLabel?.[ key ] === 'on' );
const HIDE_NEWS = whiteLabelled( 'nxt_plugin_news' );
const HIDE_ADS = whiteLabelled( 'nxt_plugin_ads' );
const HIDE_HELP = whiteLabelled( 'nxt_help_link' );
const BRAND = dash?.whiteLabelData?.brandname || 'Nexter';

const truthy = ( v ) => !! v && v !== 'false' && v !== '0';
const countOn = ( group ) => {
	const rows = group && typeof group === 'object' ? Object.values( group ) : [];
	return { on: rows.filter( ( r ) => r && r.switch === true ).length, total: rows.length };
};

const greeting = () => {
	const h = new Date().getHours();
	if ( h < 12 ) return __( 'Good morning', 'nexter-extension' );
	if ( h < 18 ) return __( 'Good afternoon', 'nexter-extension' );
	return __( 'Good evening', 'nexter-extension' );
};

const siteHost = ( url ) => {
	try {
		return new URL( url ).host;
	} catch ( e ) {
		return url || '';
	}
};

/* ---- Site --------------------------------------------------------------- */

const SiteCard = () => {
	const user = dash.userData || {};
	const avatar = user.profileLink ? decode( user.profileLink ) : pluginUrl + 'assets/images/dummy-profile.png';
	const siteUrl = user.siteUrl || ajax.site_url || '';
	const themeActive = truthy( dash.nexterThemeActive );
	const isPro = truthy( ajax.pro ) || truthy( ajax.tpgb_pro );
	const licensed = truthy( dash.activePlan ) || truthy( dash.tpgb_activePlan );

	return (
		<section className="nx-card nxt_home_site">
			<div className="nxt_home_site__who">
				<img className="nxt_home_site__avatar" src={ avatar } alt="" draggable={ false } />
				<div className="nxt_home_site__text">
					<p className="nxt_home_site__hello">{ sprintf( /* translators: 1: greeting, 2: user name */ __( '%1$s, %2$s', 'nexter-extension' ), greeting(), user.userName || __( 'there', 'nexter-extension' ) ) }</p>
					<h2 className="nxt_home_site__name">{ siteHost( siteUrl ) }</h2>
				</div>
			</div>
			<div className="nxt_home_site__actions">
				{ dash.nexterCustLink && themeActive &&
					<a className="nx-btn nx-btn--secondary nx-btn--sm" href={ dash.nexterCustLink }>{ __( 'Customize', 'nexter-extension' ) }</a> }
				<a className="nx-btn nx-btn--primary nx-btn--sm" href={ HIDE_ADS && siteUrl ? siteUrl : 'https://nexterwp.com/?utm_source=wpbackend&utm_medium=admin&utm_campaign=dashboardspage' } target="_blank" rel="noopener noreferrer">
					{ __( 'Visit site', 'nexter-extension' ) }<NxIcon.external size={ 16 } />
				</a>
			</div>
			{ ( themeActive || isPro ) && <div className="nxt_home_site__meta">
				{ themeActive &&
					<span className="nx-badge">{ sprintf( /* translators: %s: brand name */ __( '%s Theme', 'nexter-extension' ), BRAND ) }</span> }
				{ isPro && ( licensed
					? <span className="nx-badge nx-badge--info">{ __( 'Pro licence active', 'nexter-extension' ) }</span>
					: <a className="nx-badge nx-badge--warning" href="#/activate_PRO">{ __( 'Pro licence not activated', 'nexter-extension' ) }</a> ) }
			</div> }
		</section>
	);
};

/* ---- Get set up --------------------------------------------------------- */

const SETUP_KEY = 'nxt_home_setup_hidden';

const useSetupSteps = ( seo ) => {
	const ext = truthy( dash.extensioninstall );
	const seoOn = dash?.nxtExtra?.seo?.switch === true;
	const steps = [];

	if ( truthy( ajax.pro ) || truthy( ajax.tpgb_pro ) ) {
		steps.push( {
			key: 'licence',
			title: __( 'Activate your Pro licence', 'nexter-extension' ),
			desc: __( 'Turns on Pro features and updates.', 'nexter-extension' ),
			done: truthy( dash.activePlan ) || truthy( dash.tpgb_activePlan ),
			href: '#/activate_PRO',
			cta: __( 'Activate', 'nexter-extension' ),
		} );
	}
	steps.push( {
		key: 'theme',
		title: sprintf( /* translators: %s: brand name */ __( 'Use the %s Theme', 'nexter-extension' ), BRAND ),
		desc: __( 'A light base theme made to work with everything here.', 'nexter-extension' ),
		done: truthy( dash.nexterThemeActive ),
		href: '#/theme_customizer',
		cta: __( 'Set up', 'nexter-extension' ),
	} );
	if ( ext ) {
		steps.push( {
			key: 'seo',
			title: __( 'Turn on SEO', 'nexter-extension' ),
			desc: __( 'Titles, sitemaps and schema without another plugin.', 'nexter-extension' ),
			done: seoOn,
			href: '#/seo',
			cta: __( 'Turn on', 'nexter-extension' ),
		} );
		if ( seoOn ) {
			steps.push( {
				key: 'audit',
				title: __( 'Run your first SEO audit', 'nexter-extension' ),
				desc: __( 'Find what is holding your pages back in search.', 'nexter-extension' ),
				done: 'number' === typeof seo?.score,
				href: '#/seo/site-audit',
				cta: __( 'Run audit', 'nexter-extension' ),
			} );
		}
		steps.push( {
			key: 'security',
			title: __( 'Secure your login', 'nexter-extension' ),
			desc: __( 'Limit login attempts, add 2FA or a custom login URL.', 'nexter-extension' ),
			done: countOn( dash.nxtSecurity ).on > 0,
			href: '#/security',
			cta: __( 'Secure', 'nexter-extension' ),
		} );
		steps.push( {
			key: 'performance',
			title: __( 'Speed up your site', 'nexter-extension' ),
			desc: __( 'Optimise images, trim revisions and quiet the heartbeat.', 'nexter-extension' ),
			done: countOn( dash.nxtPerformance ).on > 0,
			href: '#/performance',
			cta: __( 'Speed up', 'nexter-extension' ),
		} );
	}
	return steps;
};

/* Compact, for the rail: the steps still to do as rows with a small action,
   and the finished ones folded into a single count. */
const SetupCard = ( { steps } ) => {
	const [ hidden, setHidden ] = useState( () => {
		try {
			return window.localStorage.getItem( SETUP_KEY ) === '1';
		} catch ( e ) {
			return false;
		}
	} );
	const done = steps.filter( ( s ) => s.done ).length;
	if ( hidden || ! steps.length || done === steps.length ) return null;
	const todo = steps.filter( ( s ) => ! s.done );

	const hide = () => {
		setHidden( true );
		try {
			window.localStorage.setItem( SETUP_KEY, '1' );
		} catch ( e ) {}
	};

	return (
		<section className="nx-card nxt_home_rail_card nxt_home_setup" aria-labelledby="nxt-home-setup-title">
			<header className="nxt_home_card__head">
				<h3 id="nxt-home-setup-title" className="nxt_home_card__title">{ __( 'Get set up', 'nexter-extension' ) }</h3>
				<span className="nxt_home_setup__count">{ sprintf( /* translators: 1: steps done, 2: total steps */ __( '%1$d of %2$d', 'nexter-extension' ), done, steps.length ) }</span>
				<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ hide } aria-label={ __( 'Hide setup steps', 'nexter-extension' ) } title={ __( 'Hide', 'nexter-extension' ) }>
					<NxIcon.x size={ 14 } />
				</button>
			</header>
			<div className="nx-progress nxt_home_setup__progress" role="progressbar" aria-valuemin={ 0 } aria-valuemax={ steps.length } aria-valuenow={ done } aria-label={ __( 'Setup progress', 'nexter-extension' ) }>
				<div className="nx-progress__bar" style={ { width: `${ ( done / steps.length ) * 100 }%` } } />
			</div>
			<ul className="nxt_home_steps">
				{ todo.map( ( s ) => (
					<li key={ s.key } className="nxt_home_step">
						<span className="nxt_home_step__mark" aria-hidden="true" />
						<span className="nxt_home_step__title">{ s.title }</span>
						<a className="nx-link nxt_home_step__cta" href={ s.href }>{ s.cta }</a>
					</li>
				) ) }
				{ done > 0 &&
					<li className="nxt_home_step is-done">
						<span className="nxt_home_step__mark" aria-hidden="true"><NxIcon.check size={ 10 } /></span>
						<span className="nxt_home_step__title">{ sprintf( /* translators: %d: steps done */ _n( '%d step done', '%d steps done', done, 'nexter-extension' ), done ) }</span>
					</li> }
			</ul>
		</section>
	);
};

/* ---- Overview ----------------------------------------------------------- */

const MiniRing = ( { value } ) => {
	const size = 44, stroke = 5, r = ( size - stroke ) / 2, c = 2 * Math.PI * r;
	const pct = Math.max( 0, Math.min( 100, Number( value ) || 0 ) );
	return (
		<svg className="nx-ring nxt_home_ring" width={ size } height={ size } viewBox={ `0 0 ${ size } ${ size }` } aria-hidden="true">
			<circle className="nx-ring__track" cx={ size / 2 } cy={ size / 2 } r={ r } fill="none" strokeWidth={ stroke } />
			<circle className="nx-ring__bar" cx={ size / 2 } cy={ size / 2 } r={ r } fill="none" strokeWidth={ stroke } strokeDasharray={ c } strokeDashoffset={ c * ( 1 - pct / 100 ) } />
		</svg>
	);
};

const scoreTone = ( s ) => ( s >= 75 ? 'success' : s >= 50 ? 'warning' : 'danger' );

const Tile = ( { href, label, children, foot } ) => (
	<a className="nx-card nxt_home_tile" href={ href }>
		<span className="nxt_home_tile__label">{ label }<NxIcon.chevRight size={ 14 } /></span>
		<span className="nxt_home_tile__body">{ children }</span>
		{ foot && <span className="nxt_home_tile__foot">{ foot }</span> }
	</a>
);

const Overview = ( { seo, seoLoading } ) => {
	const tiles = [];
	const blocksOn = truthy( dash.nexterBlock ) && dash.blockList;

	if ( blocksOn ) {
		const total = Object.values( dash.blockList ).filter( ( b ) => b?.block_cate !== 'WDesignKit' ).length;
		/* Counted from the enabled list against the block list: the saved counter only ever
		   covered the "tp-" blocks, and the list also holds the Extras that are switched on. */
		const enabled = Array.isArray( dash.enableBlock ) ? dash.enableBlock : [];
		const on = enabled.filter( ( id ) => dash.blockList[ id ] && dash.blockList[ id ].block_cate !== 'WDesignKit' ).length;
		tiles.push(
			<Tile key="blocks" href="#/blocks" label={ __( 'Blocks', 'nexter-extension' ) } foot={ sprintf( /* translators: %d: total available */ __( 'of %d available', 'nexter-extension' ), total ) }>
				<span className="nxt_home_tile__count">
					<span className="nxt_home_tile__value">{ on }</span>
					<span className="nxt_home_tile__unit">{ __( 'Active', 'nexter-extension' ) }</span>
				</span>
			</Tile>
		);
	}
	if ( truthy( dash.extensioninstall ) ) {
		const groups = [ dash.nxtExtra, dash.nxtPerformance, dash.nxtSecurity ].map( countOn );
		const on = groups.reduce( ( a, g ) => a + g.on, 0 );
		const total = groups.reduce( ( a, g ) => a + g.total, 0 );
		tiles.push(
			<Tile key="features" href="#/utilities" label={ __( 'Extension', 'nexter-extension' ) } foot={ sprintf( /* translators: %d: total available */ __( 'of %d available', 'nexter-extension' ), total ) }>
				<span className="nxt_home_tile__count">
					<span className="nxt_home_tile__value">{ on }</span>
					<span className="nxt_home_tile__unit">{ __( 'Active', 'nexter-extension' ) }</span>
				</span>
			</Tile>
		);
	}
	if ( dash?.nxtExtra?.seo?.switch === true ) {
		const scored = 'number' === typeof seo?.score;
		tiles.push(
			<Tile
				key="seo"
				href="#/seo"
				label={ __( 'SEO health', 'nexter-extension' ) }
				foot={ seoLoading
					? __( 'Loading…', 'nexter-extension' )
					: ( scored
						? [ seo.critical > 0 && sprintf( /* translators: %d: count */ _n( '%d critical', '%d critical', seo.critical, 'nexter-extension' ), seo.critical ), seo.warnings > 0 && sprintf( /* translators: %d: count */ _n( '%d warning', '%d warnings', seo.warnings, 'nexter-extension' ), seo.warnings ) ].filter( Boolean ).join( ' · ' ) || __( 'No issues found', 'nexter-extension' )
						: __( 'Not scanned yet', 'nexter-extension' ) ) }
			>
				{ scored
					? <>
						<MiniRing value={ seo.score } />
						<span className="nxt_home_tile__value">{ seo.score }</span>
						<span className={ `nx-badge nx-badge--${ scoreTone( seo.score ) }` }>
							{ seo.score >= 75 ? __( 'Good', 'nexter-extension' ) : seo.score >= 50 ? __( 'Needs work', 'nexter-extension' ) : __( 'Poor', 'nexter-extension' ) }
						</span>
					</>
					: <span className="nxt_home_tile__value nxt_home_tile__value--muted">–</span> }
			</Tile>
		);
	}
	if ( ! tiles.length ) return null;
	return (
		<section aria-labelledby="nxt-home-overview" className="nxt_home_section">
			<h3 id="nxt-home-overview" className="nxt_home_section__title">{ __( 'Overview', 'nexter-extension' ) }</h3>
			<div className="nxt_home_tiles">{ tiles }</div>
		</section>
	);
};

/* ---- Products ----------------------------------------------------------- */

const PRODUCTS = [
	{ key: 'the-plus-addons-for-block-editor', name: __( 'Nexter Blocks', 'nexter-extension' ), desc: __( '120+ Gutenberg blocks and 1000+ ready-made templates.', 'nexter-extension' ), img: 'assets/svg/products/nexter-blocks-square.svg', open: '#/blocks', on: 'nexterBlock', inst: 'tpgbactivate' },
	{ key: 'nexter-extension', name: __( 'Nexter Extension', 'nexter-extension' ), desc: __( '50+ site tools: performance, security, SEO and more.', 'nexter-extension' ), img: 'assets/svg/products/nexter-extension-square.svg', open: '#/utilities', on: 'extensioninstall', inst: 'extensionactivate' },
	{ key: 'nexter-theme', name: __( 'Nexter WP Theme', 'nexter-extension' ), desc: __( 'Lightweight block theme built to pair with Nexter.', 'nexter-extension' ), img: 'assets/svg/products/nexter-theme-square.png', open: '#/theme_customizer', theme: true },
	{ key: 'the-plus-addons-for-elementor-page-builder', name: __( 'The Plus Addons for Elementor', 'nexter-extension' ), desc: __( '120+ widgets and extensions for Elementor.', 'nexter-extension' ), img: 'assets/svg/products/tpae-square.svg', open: adminUrl + 'admin.php?page=theplus_welcome_page', on: 'tpaeAddon', inst: 'tpaeactive' },
	{ key: 'wdesignkit', name: __( 'WDesignKit', 'nexter-extension' ), desc: __( 'Templates, widgets and cloud storage for your designs.', 'nexter-extension' ), img: 'assets/svg/products/wdesignkit-square.svg', open: adminUrl + 'admin.php?page=wdesign-kit', on: 'wdkPlugin', inst: 'wdkactive' },
	{ key: 'uichemy', name: __( 'UiChemy', 'nexter-extension' ), desc: __( 'Convert Figma, prompts and AI builds to Elementor, Gutenberg and Bricks.', 'nexter-extension' ), img: 'assets/svg/products/uichemy-square.png', open: adminUrl + 'admin.php?page=uichemy', on: 'uichemy', inst: 'uichemyactive' },
	{ key: 'sticky-header-effects-for-elementor', name: __( 'Sticky Header Effects for Elementor', 'nexter-extension' ), desc: __( 'Sticky and transparent headers with blur, shrink and hide-on-scroll effects.', 'nexter-extension' ), img: 'assets/svg/products/sticky-header-effects-square.svg', open: adminUrl + 'admin.php?page=she-header', on: 'sheAddon', inst: 'sheactive' },
];

const Products = () => {
	/* Same flags as More Products: `on` is installed and active, `inst` is
	   installed but switched off (offered as Activate). */
	const [ state, setState ] = useState( () => Object.fromEntries( PRODUCTS.filter( ( p ) => ! p.theme ).map( ( p ) => [ p.key, { install: truthy( dash[ p.on ] ), active: truthy( dash[ p.inst ] ) } ] ) ) );
	const [ themeInstalled, setThemeInstalled ] = useState( truthy( dash.nexterThemeIntall ) );
	const [ busy, setBusy ] = useState( null );

	const isOn = ( p ) => ( p.theme ? truthy( dash.nexterThemeActive ) && themeInstalled : !! state[ p.key ]?.install );
	const others = HIDE_ADS ? [] : PRODUCTS.filter( ( p ) => ! isOn( p ) );
	if ( ! others.length ) return null;

	const install = ( e, p ) => {
		e.preventDefault();
		const fd = new FormData();
		fd.append( 'nexter_nonce', ajax.ajax_nonce );
		if ( p.theme ) {
			if ( themeInstalled ) {
				window.location.href = dash.nexterThemeDet;
				return;
			}
			fd.append( 'action', 'nexter_ext_theme_install' );
			fd.append( 'slug', 'nexter' );
			nxtdash_install_theme( e, fd, setThemeInstalled, ( v ) => setBusy( v ? p.key : null ) );
			return;
		}
		fd.append( 'action', 'nexter_ext_plugin_install' );
		fd.append( 'slug', p.key );
		nxtdash_install_plugin( e, fd, p.key, setState, 'more_products', setBusy );
	};

	const row = ( p, on ) => (
		<li className="nxt_list__row nxt_product" key={ p.key }>
			<img src={ pluginUrl + p.img } className="nxt_product__logo nxt_product__logo--square" alt="" draggable={ false } />
			<div className="nxt_product__text">
				<h4 className="nxt_product__name">{ displayName( p ) }</h4>
				<p className="nxt_product__desc">{ p.desc }</p>
			</div>
			<div className="nxt_product__actions">
				{ on
					? <a className="nx-btn nx-btn--secondary nx-btn--sm" href={ p.open }>{ __( 'Open', 'nexter-extension' ) }</a>
					: <button type="button" className={ 'nx-btn nx-btn--secondary nx-btn--sm' + ( busy === p.key ? ' nx-btn--loading' : '' ) } onClick={ ( e ) => install( e, p ) }>
						{ ( p.theme ? themeInstalled : state[ p.key ]?.active ) ? __( 'Activate', 'nexter-extension' ) : __( 'Install', 'nexter-extension' ) }
					</button> }
			</div>
		</li>
	);

	return (
		<section aria-labelledby="nxt-home-products" className="nxt_home_section">
			<div className="nxt_home_section__head">
				<h3 id="nxt-home-products" className="nxt_home_section__title">{ __( 'Recommended for you', 'nexter-extension' ) }</h3>
				{ ! HIDE_ADS && <a className="nx-link nxt_home_section__more" href="#/more_products">{ __( 'See all products', 'nexter-extension' ) }</a> }
			</div>
			<ul className="nxt_card nxt_list">{ others.slice( 0, 3 ).map( ( p ) => row( p, false ) ) }</ul>
		</section>
	);
};

/* ---- Right rail --------------------------------------------------------- */

const HELP = [
	{ icon: 'file', label: __( 'Documentation', 'nexter-extension' ), desc: __( 'Guides for every feature', 'nexter-extension' ), href: 'https://nexterwp.com/docs/?utm_source=wpbackend&utm_medium=admin&utm_campaign=dashboardspage' },
	{ icon: 'play', label: __( 'Video tutorials', 'nexter-extension' ), desc: __( 'Watch how it is done', 'nexter-extension' ), href: 'https://www.youtube.com/@posimyth?sub_confirmation=1' },
	{ icon: 'edit', label: __( 'Blog', 'nexter-extension' ), desc: __( 'Tips, tutorials and news', 'nexter-extension' ), href: 'https://nexterwp.com/blog/?utm_source=wpbackend&utm_medium=admin&utm_campaign=dashboardspage' },
	{ icon: 'info', label: __( 'Get support', 'nexter-extension' ), desc: __( 'Ask the team a question', 'nexter-extension' ), href: ajax.pro ? 'https://store.posimyth.com/helpdesk/?utm_source=wpbackend&utm_medium=admin&utm_campaign=dashboardspage' : ( dash.extensioninstall ? 'https://wordpress.org/support/plugin/nexter-extension/' : 'https://wordpress.org/support/plugin/the-plus-addons-for-block-editor/' ) },
	{ icon: 'sparkle', label: __( 'Request a feature', 'nexter-extension' ), desc: __( 'Vote on the roadmap', 'nexter-extension' ), href: 'https://roadmap.nexterwp.com/boards/feature-requests' },
	{ icon: 'globe', label: __( 'Join the community', 'nexter-extension' ), desc: __( 'Join our Facebook group', 'nexter-extension' ), href: 'https://www.facebook.com/groups/nexterwpcommunity/' },
];

const HelpCard = () => (
	<section className="nx-card nxt_home_rail_card" aria-labelledby="nxt-home-help">
		<h3 id="nxt-home-help" className="nxt_home_card__title">{ __( 'Help & resources', 'nexter-extension' ) }</h3>
		<ul className="nxt_home_links">
			{ HELP.map( ( l ) => {
				const Icon = NxIcon[ l.icon ];
				return (
					<li key={ l.label }>
						<a className="nxt_home_link" href={ l.href } target="_blank" rel="noopener noreferrer">
							<span className="nxt_home_link__icon" aria-hidden="true"><Icon size={ 16 } /></span>
							<span className="nxt_home_link__text">
								<span className="nxt_home_link__label">{ l.label }</span>
								<span className="nxt_home_link__desc">{ l.desc }</span>
							</span>
							<NxIcon.external size={ 14 } />
						</a>
					</li>
				);
			} ) }
		</ul>
	</section>
);

const NewsletterCard = () => {
	const user = dash.userData || {};
	const [ name, setName ] = useState( user.userName || '' );
	const [ email, setEmail ] = useState( user.userEmail || '' );
	const [ msg, setMsg ] = useState( null );
	const [ busy, setBusy ] = useState( false );

	const subscribe = async ( e ) => {
		e.preventDefault();
		if ( ! name || ! email ) {
			setMsg( { tone: 'danger', text: __( 'Please provide your email & name.', 'nexter-extension' ) } );
			return;
		}
		if ( ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( email ) ) {
			setMsg( { tone: 'danger', text: __( 'Please enter a valid email.', 'nexter-extension' ) } );
			return;
		}
		setBusy( true );
		setMsg( null );
		/* Name and email in the body, never the URL - see the old screen's note:
		   a query string lands in access logs. Form-encoded because this is a
		   cross-origin no-cors request. */
		try {
			await fetch( 'https://store.posimyth.com/?fluentcrm=1&route=contact&hash=30275c78-0cf5-42f1-adb0-32901bb25b90', {
				method: 'POST',
				body: new URLSearchParams( { full_name: name, email } ),
				mode: 'no-cors',
			} );
			setMsg( { tone: 'success', text: __( 'Success! You’ve been added to our email list.', 'nexter-extension' ) } );
			setName( '' );
			setEmail( '' );
		} catch ( err ) {
			setMsg( { tone: 'danger', text: __( 'Subscription failed. Please try again later.', 'nexter-extension' ) } );
		} finally {
			setBusy( false );
		}
	};

	return (
		<section className="nx-card nxt_home_rail_card nxt_home_news_card" aria-labelledby="nxt-home-news">
			<span className="nxt_home_news_card__icon" aria-hidden="true"><NxIcon.sparkle size={ 16 } /></span>
			<h3 id="nxt-home-news" className="nxt_home_card__title">{ __( 'Stay in the loop', 'nexter-extension' ) }</h3>
			<p className="nxt_home_card__desc">{ sprintf( /* translators: %s: brand name */ __( 'New features and WordPress news from %s, about once a month.', 'nexter-extension' ), BRAND ) }</p>
			<form className="nxt_home_news" onSubmit={ subscribe } noValidate>
				<input className="nx-input" type="text" autoComplete="name" aria-label={ __( 'Your name', 'nexter-extension' ) } placeholder={ __( 'Your name', 'nexter-extension' ) } value={ name } onChange={ ( e ) => setName( e.target.value ) } />
				<input className="nx-input" type="email" autoComplete="email" aria-label={ __( 'Your email', 'nexter-extension' ) } placeholder={ __( 'you@example.com', 'nexter-extension' ) } value={ email } onChange={ ( e ) => setEmail( e.target.value ) } />
				<button type="submit" className={ 'nx-btn nx-btn--primary nx-btn--sm' + ( busy ? ' nx-btn--loading' : '' ) } disabled={ busy }>{ __( 'Subscribe', 'nexter-extension' ) }</button>
				{ msg && <p className={ `nxt_home_news__msg is-${ msg.tone }` } role="status">{ msg.text }</p> }
			</form>
		</section>
	);
};

/* ---- What's new --------------------------------------------------------- */

/* This panel is for product announcements only. The feed names each post's category in a
   `category` (or `categories` / `topic`) field, as a string or a list of names or slugs; when
   any item carries one, only the product-announcement posts are kept. A feed that does not
   name categories yet is shown as it is, so the panel never goes empty because of this. */
const itemTopics = ( item ) => [].concat( item?.category ?? item?.categories ?? item?.topic ?? [] ).map( ( t ) => String( t?.slug || t?.name || t ).toLowerCase() );
const onlyAnnouncements = ( list ) => {
	if ( ! list.some( ( item ) => itemTopics( item ).length ) ) return list;
	return list.filter( ( item ) => itemTopics( item ).some( ( t ) => /product[\s-]*announcement/.test( t ) ) );
};

const WhatsNewPanel = ( { open, onClose } ) => {
	const [ items, setItems ] = useState( [] );
	const [ loading, setLoading ] = useState( false );
	const loaded = useRef( false );

	useEffect( () => {
		if ( ! open || loaded.current ) return;
		loaded.current = true;
		setLoading( true );
		fetch( ajax.ajax_url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams( { action: 'nxtext_fetch_whats_new', nexter_nonce: ajax.ajax_nonce } ),
		} )
			.then( ( r ) => r.json() )
			.then( ( res ) => res?.success && Array.isArray( res.data ) && setItems( onlyAnnouncements( res.data ) ) )
			.catch( () => {} )
			.finally( () => setLoading( false ) );
	}, [ open ] );

	return (
		<NxSidePanel
			open={ open }
			onClose={ onClose }
			title={ __( 'What’s New?', 'nexter-extension' ) }
			footer={ <a className="nx-btn nx-btn--secondary nx-btn--sm" href="https://nexterwp.com/topic/product-announcements/extension" target="_blank" rel="noopener noreferrer">{ __( 'View all updates', 'nexter-extension' ) }</a> }
		>
			{ loading && <div className="nxt_home_news_loading"><Spinner size="lg" /></div> }
			<ul className="nxt_home_feed">
				{ items.map( ( item, i ) => (
					<li className="nxt_home_feed__item" key={ i }>
						<a href={ item.link } target="_blank" rel="noopener noreferrer" className="nxt_home_feed__media">
							{ item.image && <img src={ item.image } alt="" draggable={ false } /> }
						</a>
						<span className="nxt_home_feed__date">{ item.date }</span>
						<a href={ item.link } target="_blank" rel="noopener noreferrer" className="nxt_home_feed__title">{ decode( item.title ) }</a>
					</li>
				) ) }
			</ul>
		</NxSidePanel>
	);
};

/* ---- Footer ------------------------------------------------------------- */

/* Monochrome marks, drawn in currentColor so they sit quietly in the footer
   and take the text colour on hover - not the brand-blue circles. */
const Mark = ( { children } ) => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{ children }</svg>;
const SOCIAL = [
	{ name: 'Facebook', link: 'https://www.facebook.com/nexterwp', icon: <Mark><path d="M13.5 21v-7.5h2.5l.4-3H13.5V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" /></Mark> },
	{ name: 'X', link: 'https://x.com/intent/user?screen_name=nexterwp', icon: <Mark><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /></Mark> },
	{ name: 'Instagram', link: 'https://www.instagram.com/nexterwp/', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></svg> },
	{ name: 'Telegram', link: 'https://t.me/posimyth', icon: <Mark><path d="M21.4 4.3 2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.5-1.4ZM8.9 14.1l9.6-6.1c.5-.3.9-.1.5.2l-8.2 7.4-.3 3.4-1.6-4.9Z" /></Mark> },
	{ name: 'LinkedIn', link: 'https://linkedin.com/company/posimyth', icon: <Mark><path d="M6.9 21H3.2V9h3.7v12ZM5 7.4A2.1 2.1 0 1 1 5 3.1a2.1 2.1 0 0 1 0 4.3ZM21 21h-3.7v-5.8c0-1.4 0-3.2-2-3.2s-2.2 1.5-2.2 3.1V21H9.4V9h3.5v1.6c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.5 4.4 5.6V21Z" /></Mark> },
];

/* Nexter Extension's own review page. Each star opens the form with that same rating selected. */
const REVIEWS_URL = 'https://wordpress.org/support/plugin/nexter-extension/reviews/';
const rateUrl = ( stars ) => REVIEWS_URL + '?rate=' + stars + '#new-post';

/* The rating ask as a soft panel (Docusign's in-app footer), closing the
   main column under the products; stars fill to the one under the pointer. */
const RatePanel = () => {
	const [ hover, setHover ] = useState( 4 );
	return (
		<section className="nxt_home_rate" aria-label={ __( 'Rate this plugin', 'nexter-extension' ) }>
			<div className="nxt_home_rate__text">
				<p className="nxt_home_rate__title">{ sprintf( /* translators: %s: brand name */ __( 'Enjoying %s?', 'nexter-extension' ), BRAND ) }</p>
				<p className="nxt_home_rate__desc">{ __( 'A quick rating helps other WordPress users find it, and keeps it free.', 'nexter-extension' ) }</p>
			</div>
			<div className="nxt_home_rate__stars" onMouseLeave={ () => setHover( 4 ) } role="group" aria-label={ __( 'Rate on WordPress.org', 'nexter-extension' ) }>
				{ [ 0, 1, 2, 3, 4 ].map( ( i ) => (
					<a
						key={ i }
						className={ 'nxt_home_star' + ( i <= hover ? ' is-on' : '' ) }
						href={ rateUrl( i + 1 ) }
						target="_blank"
						rel="noopener noreferrer"
						onMouseEnter={ () => setHover( i ) }
						onFocus={ () => setHover( i ) }
						aria-label={ sprintf( /* translators: %d: number of stars */ _n( '%d star', '%d stars', i + 1, 'nexter-extension' ), i + 1 ) }
					>
						<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z" /></svg>
					</a>
				) ) }
				<a className="nx-btn nx-btn--secondary nx-btn--sm nxt_home_rate__cta" href={ REVIEWS_URL + '#new-post' } target="_blank" rel="noopener noreferrer">
					{ __( 'Leave a review', 'nexter-extension' ) }
				</a>
			</div>
		</section>
	);
};

/* One quiet line under everything: the version on the left, social links on
   the right (Twingate, GoFundMe). */
const HomeFooter = () => (
	<footer className="nxt_home_footer">
		<span className="nxt_home_footer__ver">
			{ sprintf( /* translators: 1: product, 2: version */ __( '%1$s %2$s', 'nexter-extension' ), dash.productName || 'Nexter', dash.pluginVer || '' ) }
			{ dash.wpVersion && <span className="nxt_home_footer__sep">·</span> }
			{ dash.wpVersion && sprintf( /* translators: %s: WordPress version */ __( 'WordPress %s', 'nexter-extension' ), dash.wpVersion ) }
		</span>
		{ ! HIDE_HELP &&
			<span className="nxt_home_footer__social">
				<span className="nxt_home_footer__follow">{ __( 'Follow us', 'nexter-extension' ) }</span>
				{ SOCIAL.map( ( s ) => (
					<a key={ s.name } className="nx-iconbtn nx-iconbtn--sm" href={ s.link } target="_blank" rel="nofollow noopener noreferrer" aria-label={ s.name } title={ s.name }>
						{ s.icon }
					</a>
				) ) }
			</span> }
	</footer>
);

/* ---- Screen ------------------------------------------------------------- */

const useSeoHealth = () => {
	const [ seo, setSeo ] = useState( null );
	const [ loading, setLoading ] = useState( false );
	useEffect( () => {
		const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : null; // eslint-disable-line no-undef
		if ( dash?.nxtExtra?.seo?.switch !== true || ! cfg?.restUrl ) return;
		let live = true;
		setLoading( true );
		fetch( cfg.restUrl.replace( /\/$/, '' ) + '/seo/dashboard', { credentials: 'same-origin', headers: { 'X-WP-Nonce': cfg.restNonce } } )
			.then( ( r ) => r.json() )
			.then( ( res ) => {
				const audit = ( res?.data ?? res )?.audit;
				if ( ! live || ! audit ) return;
				const checks = Array.isArray( audit.checks ) ? audit.checks : [];
				setSeo( {
					score: 'number' === typeof audit.score ? audit.score : null,
					critical: checks.filter( ( c ) => c.status === 'critical' ).length,
					warnings: checks.filter( ( c ) => c.status === 'warning' ).length,
				} );
			} )
			.catch( () => {} )
			.finally( () => live && setLoading( false ) );
		return () => {
			live = false;
		};
	}, [] );
	return [ seo, loading ];
};

const DashboardInnerMain = () => {
	const [ seo, seoLoading ] = useSeoHealth();
	const showNews = ! HIDE_NEWS && ( truthy( dash.tpgbinstall ) || truthy( dash.extensioninstall ) );
	const [ newsOpen, setNewsOpen ] = useState( showNews && truthy( dash.showSidebar ) );

	const actions = useMemo( () => showNews && (
		<button type="button" className="nx-btn nx-btn--secondary nx-btn--sm" onClick={ () => setNewsOpen( true ) } data-nxt-panel-keep>
			<NxIcon.sparkle size={ 16 } />{ __( 'What’s New?', 'nexter-extension' ) }
		</button>
	), [ showNews ] );

	return (
		<NxPage title={ __( 'Home', 'nexter-extension' ) } actions={ actions }>
			<div className="nxt_home">
				<div className="nxt_home__main">
					<SiteCard />
					<Overview seo={ seo } seoLoading={ seoLoading } />
					<Products />
					{ ! HIDE_HELP && <RatePanel /> }
				</div>
				<aside className="nxt_home__rail">
					{ ! HIDE_HELP && <HelpCard /> }
					{ ! HIDE_NEWS && <NewsletterCard /> }
				</aside>
			</div>
			<HomeFooter />
			{ showNews && <WhatsNewPanel open={ newsOpen } onClose={ () => setNewsOpen( false ) } /> }
		</NxPage>
	);
};

export default DashboardInnerMain;
