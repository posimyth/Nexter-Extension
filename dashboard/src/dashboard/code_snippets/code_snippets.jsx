/**
 * The Code Snippets screen.
 *
 * With the module on it is the snippets list itself - the same screen as
 * the snippets admin page, shown inside the dashboard (the editor is
 * #/code_snippets/edit/<id> and /new). With it off, it is the same module
 * intro as SEO: a hero that turns it on, then what the module gives you.
 * Turning it off again is done from the list's title bar.
 */
import { lazy, Suspense, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { nxtdash_fetch_api } from '../../apicall';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import NxPage from '../../components/nx-page';
import NxModuleIntro from '../../components/nx-module-intro';
import NxButton from '../../components/nx-button';
import NxToasts, { useNxToasts } from '../../components/nx-toast';
import { NxIcon } from '../../components/nx-ui-icons';

const cs = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const glyph = ( children ) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ children }</svg>
);

/* Angle brackets around a slash - the mark used for code throughout. */
const SNIPPETS_ICON = glyph( <>
    <path d="M9 7 4 12l5 5" { ...cs } />
    <path d="m15 7 5 5-5 5" { ...cs } />
</> );

/* A page with a block dropping into it - code placed into the site. */
const PLACEMENT_ICON = glyph( <>
    <rect x="3" y="4" width="18" height="16" rx="2" { ...cs } />
    <path d="M3 9h18" { ...cs } />
    <path d="M12 12v5M9.5 14.5 12 17l2.5-2.5" { ...cs } />
</> );

/* A cloud with an arrow coming down out of it - snippets from the library. */
const CLOUD_ICON = glyph( <>
    <path d="M7 17.5a4.5 4.5 0 0 1-.5-8.97 6 6 0 0 1 11.5 1.47A3.75 3.75 0 0 1 17.5 17.5" { ...cs } />
    <path d="M12 12v8M9.5 17.5 12 20l2.5-2.5" { ...cs } />
</> );

const extensionInstall = !! nxtext_ajax_object?.dashData?.extensioninstall;
const isPro = !! nxtext_ajax_object?.pro;
const nexterCustLink = nxtext_ajax_object?.dashData?.adminUrl || '';

/* The switch defaults to on when it has never been saved - the same default
   the module itself uses. */
const initialSwitch = () => {
    const saved = nxtext_ajax_object?.dashData?.nxtExtra?.[ 'code-snippets' ]?.switch;
    return typeof saved === 'undefined' ? true : !! saved;
};

const INCLUDED = [
    {
        key: 'languages',
        icon: <NxIcon.code size={ 20 } />,
        title: __( 'PHP, HTML, CSS & JS', 'nexter-extension' ),
        desc: __( 'Write snippets in any of the four, in an editor with syntax highlighting.', 'nexter-extension' ),
    },
    {
        key: 'placement',
        icon: PLACEMENT_ICON,
        title: __( 'Automatic Placement', 'nexter-extension' ),
        desc: __( 'Insert code in the header, footer or body, or before and after your content.', 'nexter-extension' ),
    },
    {
        key: 'conditions',
        icon: <NxIcon.filter size={ 20 } />,
        title: __( 'Smart Conditional Logic', 'nexter-extension' ),
        desc: __( 'Run a snippet only for the pages, users or devices you choose.', 'nexter-extension' ),
    },
    {
        key: 'cloud',
        icon: CLOUD_ICON,
        title: __( 'Cloud Snippet Library', 'nexter-extension' ),
        desc: __( 'Import ready-made snippets instead of writing them from scratch.', 'nexter-extension' ),
    },
    {
        key: 'import-export',
        icon: <NxIcon.upload size={ 20 } />,
        title: __( 'Import & Export', 'nexter-extension' ),
        desc: __( 'Move your snippets between sites as a file.', 'nexter-extension' ),
    },
    {
        key: 'pro',
        icon: <NxIcon.calendar size={ 20 } />,
        title: __( 'Shortcodes & Scheduling', 'nexter-extension' ),
        desc: __( 'Place a snippet anywhere with a shortcode, or run it only between set dates.', 'nexter-extension' ),
        badge: isPro ? '' : __( 'PRO', 'nexter-extension' ),
    },
];

const snippetsPageUrl = () => nexterCustLink + 'admin.php?page=nxt_code_snippets';

/* The snippets screens themselves - the same list and editor as their admin
   page - load only when opened, so the rest of the dashboard stays light. */
const CodeSnippetsList = lazy( () => import( 'nxt-code-snippets/ds/cs-embed' ).then( ( m ) => ( { default: m.CodeSnippetsList } ) ) );
export const CodeSnippetsEditor = lazy( () => import( 'nxt-code-snippets/ds/cs-embed' ).then( ( m ) => ( { default: m.CodeSnippetsEditor } ) ) );

/* Their config is localized only while the module is on. */
const snippetsReady = () => typeof nxt_code_snippet_data !== 'undefined'; // eslint-disable-line no-undef

export const CodeSnippetsLoading = () => <div className="nxt_route_loading" aria-busy="true"><span className="nx-spinner nx-spinner--lg" /></div>;

const CodeSnippets = () => {
    const isOn = extensionInstall && initialSwitch();
    const [ busy, setBusy ] = useState( false );
    const [ isPopupExtensionInstall, setIsPopupExtensionInstall ] = useState( false );
    const toasts = useNxToasts();


    const enable = async () => {
        if ( ! extensionInstall ) {
            setIsPopupExtensionInstall( true );
            return;
        }
        if ( busy ) return;

        setBusy( true );
        const form = new FormData();
        form.append( 'action', 'nexter_extra_ext_active' );
        form.append( 'extension_type', 'code-snippets' );
        form.append( 'active_deactive', 'active' );
        form.append( 'nexter_nonce', nxtext_ajax_object.ajax_nonce );

        const res = await nxtdash_fetch_api( form );

        if ( ! res || 'object' !== typeof res || false === res.success ) {
            setBusy( false );
            toasts.push( { tone: 'error', title: __( 'Could not turn on Code Snippets. Please try again.', 'nexter-extension' ) } );
            return;
        }

        /* The snippets screens' config is added on the next request now the
           switch is saved, so reload into them. The button keeps its spinner
           until the page changes. */
        window.location.hash = '#/code_snippets';
        window.location.reload();
    };

    /* On: the snippets list, right here. Without its config (a stale page),
       the snippets admin page still has it. */
    if ( isOn ) {
        if ( ! snippetsReady() ) {
            window.location.replace( snippetsPageUrl() );
            return null;
        }
        return <Suspense fallback={ <CodeSnippetsLoading /> }><CodeSnippetsList /></Suspense>;
    }

    return (
        <NxPage title={ __( 'Code Snippets', 'nexter-extension' ) }>
            <NxModuleIntro
                icon={ SNIPPETS_ICON }
                title={ __( 'Code Snippets', 'nexter-extension' ) }
                description={ __( 'Add custom PHP, HTML, CSS and JS to your site without editing theme files.', 'nexter-extension' ) }
                items={ INCLUDED }
                actions={ <>
                    <NxButton href="https://nexterwp.com/docs/add-code-snippets-in-wordpress/" target="_blank">
                        { __( 'Read Docs', 'nexter-extension' ) }
                    </NxButton>
                    <NxButton variant="primary" loading={ busy } onClick={ enable }>
                        { __( 'Enable Code Snippets', 'nexter-extension' ) }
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

export default CodeSnippets;
