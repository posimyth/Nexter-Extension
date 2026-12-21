/**
 * The Content Fields screen.
 *
 * With the module on it is the Content Fields app itself - the same post types,
 * taxonomies and field groups screens as its admin page, shown inside the
 * dashboard. With it off, it is the same module intro as Code Snippets: a hero
 * that turns it on, then what the module gives you.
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

/* A form with labelled rows - the fields themselves. */
const FIELDS_ICON = glyph( <>
    <rect x="3" y="4" width="18" height="16" rx="2" { ...cs } />
    <path d="M7 9h5M7 13h10M7 17h7" { ...cs } />
</> );

/* Stacked layers - a post type as a kind of content. */
const TYPES_ICON = glyph( <>
    <path d="m12 3 9 5-9 5-9-5 9-5Z" { ...cs } />
    <path d="m3 13 9 5 9-5" { ...cs } />
</> );

/* A tag - taxonomies. */
const TAX_ICON = glyph( <>
    <path d="M3 11V5a2 2 0 0 1 2-2h6l10 10-8 8L3 11Z" { ...cs } />
    <circle cx="7.5" cy="7.5" r="1.25" { ...cs } />
</> );

const extensionInstall = !! nxtext_ajax_object?.dashData?.extensioninstall;
const nexterCustLink = nxtext_ajax_object?.dashData?.adminUrl || '';

/* Defaults to on when it has never been saved - the same default the module
   itself uses, so an upgrading site does not lose its registered types. */
const initialSwitch = () => {
    const saved = nxtext_ajax_object?.dashData?.nxtExtra?.fields?.switch;
    return typeof saved === 'undefined' ? true : !! saved;
};

const INCLUDED = [
    {
        key: 'post-types',
        icon: TYPES_ICON,
        title: __( 'Custom Post Types', 'nexter-extension' ),
        desc: __( 'Register post types with their own labels, menu icon, supports and permalinks.', 'nexter-extension' ),
    },
    {
        key: 'taxonomies',
        icon: TAX_ICON,
        title: __( 'Custom Taxonomies', 'nexter-extension' ),
        desc: __( 'Group your content with hierarchical or flat taxonomies of your own.', 'nexter-extension' ),
    },
    {
        key: 'field-groups',
        icon: FIELDS_ICON,
        title: __( 'Field Groups', 'nexter-extension' ),
        desc: __( 'Build field groups from 25 field types and show them where you choose.', 'nexter-extension' ),
    },
    {
        key: 'conditions',
        icon: <NxIcon.filter size={ 20 } />,
        title: __( 'Location Rules', 'nexter-extension' ),
        desc: __( 'Attach a group to posts, pages, taxonomies, users or comments by rule.', 'nexter-extension' ),
    },
    {
        key: 'dynamic',
        icon: <NxIcon.link size={ 20 } />,
        title: __( 'Dynamic Content', 'nexter-extension' ),
        desc: __( 'Output field values in Elementor and Nexter Blocks without writing code.', 'nexter-extension' ),
    },
    {
        key: 'import',
        icon: <NxIcon.upload size={ 20 } />,
        title: __( 'Import From ACF, Pods & More', 'nexter-extension' ),
        desc: __( 'Bring existing field setups across from ACF, JetEngine, Pods or Meta Box.', 'nexter-extension' ),
    },
];

const fieldsPageUrl = () => nexterCustLink + 'admin.php?page=nxt_content_types';

/* The app itself loads only when opened, so the rest of the dashboard stays light. */
const CustomFieldsEmbed = lazy( () => import( 'nxt-content-fields/ds/cf-embed' ) );

/* Its config is localized only while the module is on. */
const fieldsReady = () => typeof nxtContentTypesConfig !== 'undefined'; // eslint-disable-line no-undef

export const CustomFieldsLoading = () => <div className="nxt_route_loading" aria-busy="true"><span className="nx-spinner nx-spinner--lg" /></div>;

const CustomFields = () => {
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
        form.append( 'extension_type', 'fields' );
        form.append( 'active_deactive', 'active' );
        form.append( 'nexter_nonce', nxtext_ajax_object.ajax_nonce );

        const res = await nxtdash_fetch_api( form );

        if ( ! res || 'object' !== typeof res || false === res.success ) {
            setBusy( false );
            toasts.push( { tone: 'error', title: __( 'Could not turn on Content Fields. Please try again.', 'nexter-extension' ) } );
            return;
        }

        /* The app's config is added on the next request now the switch is saved,
           so reload into it. The button keeps its spinner until the page changes. */
        window.location.hash = '#/content_fields';
        window.location.reload();
    };

    /* On: the app, right here. Without its config (a stale page), its own admin
       page still has it. */
    if ( isOn ) {
        if ( ! fieldsReady() ) {
            window.location.replace( fieldsPageUrl() );
            return null;
        }
        return <Suspense fallback={ <CustomFieldsLoading /> }><CustomFieldsEmbed /></Suspense>;
    }

    return (
        <NxPage title={ __( 'Content Fields', 'nexter-extension' ) }>
            <NxModuleIntro
                icon={ FIELDS_ICON }
                title={ __( 'Content Fields', 'nexter-extension' ) }
                description={ __( 'Create custom post types, taxonomies and field groups, and show their values anywhere on your site.', 'nexter-extension' ) }
                items={ INCLUDED }
                actions={ <>
                    <NxButton href="https://nexterwp.com/docs/add-custom-field-to-post/" target="_blank">
                        { __( 'Read Docs', 'nexter-extension' ) }
                    </NxButton>
                    <NxButton variant="primary" loading={ busy } onClick={ enable }>
                        { __( 'Enable Content Fields', 'nexter-extension' ) }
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

export default CustomFields;
