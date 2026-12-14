/**
 * The SEO screen.
 *
 * Off: a hero that turns SEO on, and beneath it what turning it on gives you -
 * one switch alone on an empty page read as a screen that failed to load.
 *
 * On: the whole SEO product, which used to be a separate admin page with its
 * own sidebar. It now lives here under /seo, and the dashboard's sidebar turns
 * into the SEO menu while you are in it (see navigation_box/navbox.jsx).
 */
import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import NxPage from '../../components/nx-page';
import NxModuleIntro from '../../components/nx-module-intro';
import NxButton from '../../components/nx-button';
import NxToasts, { useNxToasts } from '../../components/nx-toast';
import SeoApp from './seo-app';
import { ModuleIcon } from './parts/module-icons';
import { SEO_ICONS } from './seo-routes';
import { isSeoActive, setSeoModule } from './seo-state';

const cs = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };

/* A magnifier over a page - search, applied to the site's own content. */
const SEO_ICON = (
	<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<circle cx="11" cy="11" r="6.5" { ...cs } />
		<path d="m20 20-4.2-4.2" { ...cs } />
		<path d="M8.5 11h5M11 8.5v5" { ...cs } />
	</svg>
);

const extensionInstall = !! nxtext_ajax_object?.dashData?.extensioninstall;

/* What switching SEO on gives you - one tile per area of the SEO menu, using
   the same marks those screens use, so the tiles and the menu read as one. */
const INCLUDED = [
	{
		key: 'audit',
		icon: SEO_ICONS.audit,
		title: __( 'Site Audit', 'nexter-extension' ),
		desc: __( 'Scan every page and see what to fix first.', 'nexter-extension' ),
	},
	{
		key: 'meta',
		icon: <ModuleIcon id="meta-template" />,
		title: __( 'Meta & Social', 'nexter-extension' ),
		desc: __( 'Title and description templates, plus social share previews.', 'nexter-extension' ),
	},
	{
		key: 'schema',
		icon: <ModuleIcon id="schema" />,
		title: __( 'Schema Markup', 'nexter-extension' ),
		desc: __( 'Structured data that helps your pages earn rich results.', 'nexter-extension' ),
	},
	{
		key: 'sitemaps',
		icon: <ModuleIcon id="sitemaps" />,
		title: __( 'Sitemaps & Robots', 'nexter-extension' ),
		desc: __( 'XML sitemaps, robots.txt and LLMs.txt, generated for you.', 'nexter-extension' ),
	},
	{
		key: 'redirects',
		icon: <ModuleIcon id="redirection-manager" />,
		title: __( 'Redirects & 404s', 'nexter-extension' ),
		desc: __( 'Redirect old URLs and catch broken links as they happen.', 'nexter-extension' ),
	},
	{
		key: 'migrate',
		icon: SEO_ICONS.tools,
		title: __( 'Migrate From Plugins', 'nexter-extension' ),
		desc: __( 'Bring your settings over from Yoast, Rank Math or All in One SEO.', 'nexter-extension' ),
	},
];

const SeoOffScreen = () => {
	const [ busy, setBusy ] = useState( false );
	const [ isPopupExtensionInstall, setIsPopupExtensionInstall ] = useState( false );
	const toasts = useNxToasts();

	const docsHref = ! ( nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on' )
		? 'https://nexterwp.com/docs/getting-started-with-nexter-seo/?utm_source=wpbackend&utm_medium=admin&utm_campaign=seopage'
		: '';

	/* Turning SEO on reloads into it: the server has to load the module before
	   its screens have anything to talk to. Without the extension there is
	   nothing to turn on yet, so the same button offers the install instead. */
	const enable = async () => {
		if ( ! extensionInstall ) {
			setIsPopupExtensionInstall( true );
			return;
		}
		if ( busy ) return;

		setBusy( true );
		const ok = await setSeoModule( true, '#/seo' );
		if ( ! ok ) {
			setBusy( false );
			toasts.push( { tone: 'error', title: __( 'Could not turn on SEO. Please try again.', 'nexter-extension' ) } );
		}
	};

	return (
		<NxPage title={ __( 'SEO', 'nexter-extension' ) }>
			<NxModuleIntro
				icon={ SEO_ICON }
				title={ __( 'SEO', 'nexter-extension' ) }
				description={ __( 'Manage your site SEO — meta titles, descriptions, social previews, sitemaps and more.', 'nexter-extension' ) }
				items={ INCLUDED }
				actions={ <>
					{ docsHref &&
						<NxButton href={ docsHref } target="_blank">
							{ __( 'Read Docs', 'nexter-extension' ) }
						</NxButton>
					}
					<NxButton variant="primary" loading={ busy } onClick={ enable }>
						{ __( 'Enable SEO', 'nexter-extension' ) }
					</NxButton>
				</> }
			/>

			{ isPopupExtensionInstall &&
				<ExtensionInstallPopup isPopupExtensionInstall={ isPopupExtensionInstall } setIsPopupExtensionInstall={ setIsPopupExtensionInstall } />
			}

			<NxToasts { ...toasts } />
		</NxPage>
	);
};

const Seo = () => ( extensionInstall && isSeoActive() ? <SeoApp /> : <SeoOffScreen /> );

export default Seo;
