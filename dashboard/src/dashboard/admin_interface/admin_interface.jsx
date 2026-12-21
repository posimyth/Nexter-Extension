import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
import { nxtdash_save_data, extraOptionsSave } from '../../apicall';
import Components from '../components/components';
const { Nexter_RadioAdvanced, Nexter_Text, Nexter_Color, Nexter_Background, Nexter_Dimension, Nexter_Range, Nexter_Border, Nexter_Typography, Nexter_BoxShadow, Nexter_Media } = Components;
import Nexter_Icons from '../components/icons';
import ProNotice from '../pro-model/pro-notice';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import { Slider, Toggle } from '../../components/nx-controls';
import { NxSegmented } from '../../components/nx-form';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import { iconFor } from '../../components/nx-icons';

let extensionInstall = (nxtext_ajax_object?.dashData?.extensioninstall) ? true : false;

var SettingData = [
    {
        key: 'disable-admin-setting',
        name: __('Disable Admin Settings', 'nexter-extension'),
        popDesc: __('Disable various admin notifications individually.', 'nexter-extension'),
        formField: { key: 'disable-admin-setting', label: __('Hide Admin Notice', 'nexter-extension') },
        doclink: 'https://nexterwp.com/help/nexter-extension/disable-admin-settings-extra-options/'
    },
    {
        key: 'clean-up-admin-bar',
        name: __('Clean Admin Bar', 'nexter-extension'),
        popDesc: __('Remove various elements from the admin bar.', 'nexter-extension'),
        formField: { key: 'clean-up-admin-bar', label: __('Clean Admin Bar', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/clean-up-the-wordpress-admin-bar/',
    },
    {
        key: 'wider-admin-menu',
        name: __('Wider Admin Menu', 'nexter-extension'),
        tooltip: __('Set custom admin menu width.', 'nexter-extension'),
        popDesc: __('Adjust the admin menu width to fit wider items.', 'nexter-extension'),
        formField: { key: 'wider-admin-menu', label: __('Wider Admin Menu', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/adjust-wordpress-admin-menu-width/',
    },
    {
        key: 'display-plugin-active-first',
        name: __('Display Active Plugins First', 'nexter-extension'),
        tooltip: __('Show active plugins first in the Installed Plugins list', 'nexter-extension'),
        popDesc: __('Show active plugins first in the Installed Plugins list—handy for sites with many deactivated plugins during testing or development.', 'nexter-extension'),
        formField: { key: 'display-plugin-active-first', label: __('Display Active Plugin First', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/display-active-plugins-first-in-wordpress/',
        popshow : false,
        isPro : true,
        popdisable : true,
    },
    {
        key: 'clean-user-profile',
        name: __('User Profile Clean', 'nexter-extension'),
        tooltip: __("Remove unnecessary fields from admin profile.", 'nexter-extension'),
        popDesc: __("Customize the admin profile by removing unnecessary fields for a cleaner, more user-friendly interface.", 'nexter-extension'),
        formField: { key: 'clean-user-profile', label: __('User Profile Clean', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/clean-user-profile-page-in-wordpress/',
        isPro : true,
    },
    {
        key: 'admin-menu-organizer',
        name: __('WP Admin Menu Organizer', 'nexter-extension'),
        tooltip: __('Customize the admin menu order, rename menu items, or hide them as needed, from the settings under Nexter Extension > Admin Menu.', 'nexter-extension'),
        popDesc: __('Customize the admin menu order, rename menu items, or hide them as needed, from the settings under Nexter Extension > Admin Menu.', 'nexter-extension'),
        formField: { key: 'admin-menu-organizer', label: __('WP Admin Menu Organizer', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/organize-wordpress-admin-menu/',
        popshow : false,
        isPro : true,
        popdisable : true,
        isNew : true
    },
];

const canOpenSettings = (setting) => (
    !setting.popdisable &&
    setting.popDesc &&
    setting.popshow !== false &&
    ((!setting.isPro) || nxtext_ajax_object.pro)
);

if(nxtext_ajax_object?.dashData?.elementorplugin){
    SettingData = SettingData.concat([
        {
            key: 'elementor-adfree',
            name: __('Elementor AdFree', 'nexter-extension'),
            tooltip: __('Easily remove unwanted Elementor banners from different areas of your site.', 'nexter-extension'),
            popDesc: __('Easily remove unwanted Elementor banners from different areas of your site.', 'nexter-extension'),
            formField: { key: 'elementor-adfree', label: __('Elementor AdFree', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/hide-elementor-banners/',
            isNew : true
        }
    ])
}

var dis_admin_setting = [
    {
        name: __('Hide Frontend Admin Bar', 'nexter-extension'),
        id: 'disable_fadmin_bar',
        tooltip: __('Hide the admin bar from the frontend for all logged-in users.', 'nexter-extension'),
        position : 'bottom'
    },
    {
        name: __('Hide Themes Update Notifications', 'nexter-extension'),
        id: 'disable_theme_up_noti',
        tooltip: __('Hide theme update notifications in the WordPress backend.', 'nexter-extension'),
        position : 'bottom'
    },
    {
        name: __('Hide Plugin Update Notifications', 'nexter-extension'),
        id: 'disable_plugin_up_noti',
        tooltip: __('Hide all the plugin update notifications in the WordPress backend.', 'nexter-extension'),
        position : 'bottom'
    },
    {
        name: __('Hide Core Update Notifications', 'nexter-extension'),
        id: 'disable_core_up_noti',
        tooltip: __('Hide WordPress core update notifications in the WordPress backend.', 'nexter-extension'),
        position : 'bottom'
    },
    {
        name: __('Hide Admin Notice', 'nexter-extension'),
        id: 'disable_admin_notice',
        tooltip: __('Hide all the additional theme or plugin notifications in the WordPress backend.', 'nexter-extension')
    },
    {
        name: __('Remove ‘PHP Update Required’ Notice', 'nexter-extension'),
        id: 'remove_php_up_notice',
        tooltip: __('Hide the PHP update required notification in the WordPress backend.', 'nexter-extension')
    },
    {
        name: __('Remove Welcome Panel', 'nexter-extension'),
        id: 'remove_admin_panel',
        tooltip: __('Hide the WordPress welcome panel from the backend.', 'nexter-extension')
    },
    {
        name: __('Hide Dashboard Activity', 'nexter-extension'),
        id: 'disable_dashboard_activity',
        tooltip: __('Hide Dashboard Activity Box. (dashboard_activity)', 'nexter-extension')
    },
    {
        name: __('Hide At a Glance', 'nexter-extension'),
        id: 'disable_dashboard_right_now',
        tooltip: __('Hide At a Glance Box. (dashboard_right_now)', 'nexter-extension')
    },
    {
        name: __('Hide Quick Draft', 'nexter-extension'),
        id: 'disable_dashboard_quick_press',
        tooltip: __('Hide Dashboard Quick Draft Box. (dashboard_quick_press)', 'nexter-extension')
    },
    {
        name: __('Hide Site Health Status', 'nexter-extension'),
        id: 'disable_dashboard_site_health',
        tooltip: __('Hide Dashboard Site Health Status Box. (dashboard_site_health)', 'nexter-extension')
    },
    {
        name: __('Hide WooCommerce Setup', 'nexter-extension'),
        id: 'disable_wc_admin_setup',
        tooltip: __('Hide Dashboard WooCommerce Setup Box. (wc_admin_dashboard_setup)', 'nexter-extension')
    },
    {
        name: __('WordPress Events and News', 'nexter-extension'),
        id: 'disable_dashboard_primary',
        tooltip: __('Hide Dashboard WordPress Events and News Box. (dashboard_primary)', 'nexter-extension')
    },
]

/* Disable Admin Settings, split by where each switch acts. */
const ADMIN_GROUP_FRONTEND = ['disable_fadmin_bar'];
const ADMIN_GROUP_NOTICES = ['disable_theme_up_noti', 'disable_plugin_up_noti', 'disable_core_up_noti', 'disable_admin_notice', 'remove_php_up_notice'];
const ADMIN_GROUP_WIDGETS = ['remove_admin_panel', 'disable_dashboard_activity', 'disable_dashboard_right_now', 'disable_dashboard_quick_press', 'disable_dashboard_site_health', 'disable_wc_admin_setup', 'disable_dashboard_primary'];
const pickItems = (items, ids) => ids.map((id) => items.find((item) => item.id === id)).filter(Boolean);

/* Normal / Hover (or Focus) for one element: a segmented switch in a row of
   its own, and that state's controls beneath it - in place of a second
   row of tabs inside a tab. */
const StatePanes = ({ states, ariaLabel }) => {
    const [state, setState] = useState(states[0].value);
    const current = states.find((s) => s.value === state) || states[0];
    return (
        <>
            <NxPanelRow
                label={__('State', 'nexter-extension')}
                control={
                    <NxSegmented
                        ariaLabel={ariaLabel}
                        options={states.map(({ value, label }) => ({ value, label }))}
                        value={state}
                        onChange={setState}
                    />
                }
            />
            {current.content}
        </>
    );
};

var user_profile_setting = [
    {
        name: __('Admin Color Scheme', 'nexter-extension'),
        id: 'user-admin-color-wrap',
    },
    {
        name: __('Toolbar', 'nexter-extension'),
        id: 'user-admin-bar-front-wrap',
    },
    {
        name: __('Biographical Info', 'nexter-extension'),
        id: 'user-description-wrap',
    },
    {
        name: __('Role', 'nexter-extension'),
        id: 'user-role-wrap',
    },
    {
        name: __('Email', 'nexter-extension'),
        id: 'user-email-wrap',
    },
    {
        name: __('New Password', 'nexter-extension'),
        id: 'user-pass1-wrap',
    },
    {
        name: __('Reset Password', 'nexter-extension'),
        id: 'user-generate-reset-link-wrap',
    },
]

/* Admin bar node titles can carry markup (icons, counters); show the text. */
const ADMIN_BAR_STRUCTURAL = ['top-secondary', 'menu-toggle', 'root-default'];
const nodeTitle = (node) => {
    const text = String(node.title || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return text || node.id;
};

var admin_bar_nodes = (nxtext_ajax_object?.dashData?.adminBarNodes && Array.isArray(nxtext_ajax_object.dashData.adminBarNodes)) ? nxtext_ajax_object.dashData.adminBarNodes : [];
var cleanup_adminbar_opt = admin_bar_nodes.length ? admin_bar_nodes.map((node) => ({
    name: nodeTitle(node),
    id: node.id,
})) : [
    {
        name: __('Remove WordPress Logo/Menu', 'nexter-extension'),
        id: 'adminbar-wp-logo',
        //tooltip: __('Hide the admin bar from the frontend for all logged-in users.', 'nexter-extension')
    },
    {
        name: __('Remove Home Icon and Site Name', 'nexter-extension'),
        id: 'adminbar-site-name',
    },
    {
        name: __('Remove Customize Menu', 'nexter-extension'),
        id: 'adminbar-customize-menu',
    },
    {
        name: __('Remove Updates Counter/Link', 'nexter-extension'),
        id: 'adminbar-updates-link',
    },
    {
        name: __('Remove Comments Counter/Link', 'nexter-extension'),
        id: 'adminbar-comments-link',
    },
    {
        name: __('Remove New Content Menu', 'nexter-extension'),
        id: 'adminbar-new-content',
    },
    {
        name: __('Remove "Howdy"', 'nexter-extension'),
        id: 'adminbar-howdy',
    },
    {
        name: __('Remove the Help Tab and Drawer', 'nexter-extension'),
        id: 'adminbar-help-tab',
    },
]

var dis_elementor_setting = [
    {
        name: __('Hide Elementor AI banners', 'nexter-extension'),
        id: 'hide_elementor_ai',
        tooltip: __('Hide all Elementor AI notice from backend and Elementor editor.', 'nexter-extension'),
    },
    {
        name: __('Hide Elementor Image Optimization Banner', 'nexter-extension'),
        id: 'hide_elementor_imageopt',
        tooltip: __('Hide Elementor Image Optimization notice backend and Elementor editor.', 'nexter-extension'),
    },
    {
        name: __('Hide Elementor Pro Ads', 'nexter-extension'),
        id: 'hide_elementor_pro',
        tooltip: __('Hide Elementor Pro banner/notice from backend and Elementor editor.', 'nexter-extension'),
    },
]

    SettingData = SettingData.concat([
        {
            key: 'wp-login-white-label',
            name: __('Branded WP Admin', 'nexter-extension'),
            popDesc: __('Customize the look and feel of the admin login screen to match your branding.', 'nexter-extension'),
            formField: { key: 'wp-login-white-label', label: __('Enter API Key', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/white-label-wordpress-wp-admin-login-page/',
            isPro : true
        },
    ]);

const Settings = (props) => {
    const [enabledSettings, setEnabledSettings] = useState(() => {
        const extraSettings = nxtext_ajax_object?.dashData?.nxtExtra || {};
    
        // Initialize the settings object
        const defaultSettings = {
            'disable-admin-setting': {
                switch: (extraSettings['disable-admin-setting'] && extraSettings['disable-admin-setting'].switch) ? extraSettings['disable-admin-setting'].switch : false,
                values: []
            },
            'clean-up-admin-bar' : {
                switch: (extraSettings['clean-up-admin-bar'] && extraSettings['clean-up-admin-bar'].switch) ? extraSettings['clean-up-admin-bar'].switch : false,
                values: []
            },
            'wider-admin-menu' : {
                switch: (extraSettings['wider-admin-menu'] && extraSettings['wider-admin-menu'].switch) ? extraSettings['wider-admin-menu'].switch : false,
                values: []
            },
            'clean-user-profile' : {
                switch: (extraSettings['clean-user-profile'] && extraSettings['clean-user-profile'].switch) ? extraSettings['clean-user-profile'].switch : false,
                values: []
            },
            'display-plugin-active-first' : {
                switch: (extraSettings['display-plugin-active-first'] && extraSettings['display-plugin-active-first'].switch) ? extraSettings['display-plugin-active-first'].switch : false,
            },
            'admin-menu-organizer' : {
                switch: (extraSettings['admin-menu-organizer'] && extraSettings['admin-menu-organizer'].switch) ? extraSettings['admin-menu-organizer'].switch : false,
            },
            'wp-login-white-label' : {
                switch: (extraSettings['wp-login-white-label'] && extraSettings['wp-login-white-label'].switch) ? extraSettings['wp-login-white-label'].switch : false,
                values: []
            },
            'elementor-adfree' : {
                switch: (extraSettings['elementor-adfree'] && extraSettings['elementor-adfree'].switch) ? extraSettings['elementor-adfree'].switch : false,
                values: []
            },
        };
    
        // Check if keys are present and merge with defaults
        if (!extraSettings['disable-admin-setting'] || !extraSettings['disable-admin-setting']['values']) {
            extraSettings['disable-admin-setting'] = defaultSettings['disable-admin-setting'];
        }

        if (!extraSettings['clean-up-admin-bar'] || !extraSettings['clean-up-admin-bar']['values']) {
            extraSettings['clean-up-admin-bar'] = defaultSettings['clean-up-admin-bar'];
        }
        
        if (!extraSettings['wider-admin-menu'] || !extraSettings['wider-admin-menu']['values']) {
            extraSettings['wider-admin-menu'] = defaultSettings['wider-admin-menu'];
        }
        
        if (!extraSettings['clean-user-profile'] || !extraSettings['clean-user-profile']['values']) {
            extraSettings['clean-user-profile'] = defaultSettings['clean-user-profile'];
        }

        if (!extraSettings['display-plugin-active-first'] || !extraSettings['display-plugin-active-first']['switch']) {
            extraSettings['display-plugin-active-first'] = defaultSettings['display-plugin-active-first'];
        }
        if (!extraSettings['admin-menu-organizer'] || !extraSettings['admin-menu-organizer']['switch']) {
            extraSettings['admin-menu-organizer'] = defaultSettings['admin-menu-organizer'];
        }
        
        if (!extraSettings['wp-login-white-label'] || !extraSettings['wp-login-white-label']['values']) {
            extraSettings['wp-login-white-label'] = defaultSettings['wp-login-white-label'];
        }
        if (!extraSettings['elementor-adfree'] || !extraSettings['elementor-adfree']['values']) {
            extraSettings['elementor-adfree'] = defaultSettings['elementor-adfree'];
        }

        return {
            ...extraSettings,
        };
    });
    
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [isPopupProVisible, setIsPopupProVisible] = useState(false);
    const [isPopupExtensionInstall, setIsPopupExtensionInstall] = useState(false);
    const [popupData, setPopupData] = useState(null);
    const [extType, setExtType] = useState('');
    const [popupInputValue, setPopupInputValue] = useState({});

    const { field: urlField } = useParams();
    const navigate = useNavigate();
    /* Enabling a feature routes to /<screen>/<key>, which opens its settings.
       Remember WHICH field was auto-opened (as Security does), not merely
       that one was: a one-time flag opened only the first feature switched on,
       now that the screen stays mounted between those routes. Cleared when
       the route leaves the field, so off-then-on opens it again. */
    const autoOpenedField = useRef(null);

    useEffect(() => {
        if (!urlField) {
            autoOpenedField.current = null;
            return;
        }
        if (autoOpenedField.current === urlField) return;
        const switchOn = enabledSettings[urlField]?.switch === true;
        if (!switchOn) return;
        const data = SettingData.find((item) => item.key === urlField);
        if (data && data.popdisable!==true) {
            autoOpenedField.current = urlField;
            handleOpenPopup(data);
        }
    }, [urlField, enabledSettings[urlField]?.switch]);

    const [device, setDevice] = useState(props.deviceType || 'md');

    const defaultBG = {
        openBg: 1,
        bgType: 'color',
        videoSource: 'local',
        bgDefaultColor: '',
        bgGradient: '',
    }
    const defaultDimension = {
        md: {top: '', bottom: '', left: '', right: ''},
        sm: {top: '', bottom: '', left: '', right: ''},
        xs: {top: '', bottom: '', left: '', right: ''},
        unit: 'px'
    }
    const defaultRange = {
        md: '',
        sm: '',
        xs: '',
        unit: 'px'
    }
    const defaultBorder = {
        openBorder: 0,
        type: '',
        color: '',
        width: {
            md: {top: '', bottom: '', left: '', right: ''},
            sm: {top: '', bottom: '', left: '', right: ''},
            xs: {top: '', bottom: '', left: '', right: ''},unit: 'px'
        },
    }
    const defaultTypo = {
        openTypography: 1,
        size: '',
        height: '',
        spacing: '',
        fontFamily: {},
    }
    const defaultBS = {
        openShadow: false,
        inset:'',
        horizontal: 2,
        vertical: 2,
        blur: 3,
        spread: 0,
        color:'rgba(0, 0, 0, .2)'
    }
    const defaultMedia = {}

    const [settings, setSettings] = useState({

        /* Single Value and Color */
        layoutType: enabledSettings['wp-login-white-label']?.values?.layoutType || 'left',
        fLogoLink: enabledSettings['wp-login-white-label']?.values?.fLogoLink || '',
        formTColor: enabledSettings['wp-login-white-label']?.values?.formTColor || '',
        formTHColor: enabledSettings['wp-login-white-label']?.values?.formTHColor || '',
        formBtnColor: enabledSettings['wp-login-white-label']?.values?.formBtnColor || '',
        formBtnHColor: enabledSettings['wp-login-white-label']?.values?.formBtnHColor || '',
        formFColor: enabledSettings['wp-login-white-label']?.values?.formFColor || '',
        formFHColor: enabledSettings['wp-login-white-label']?.values?.formFHColor || '',
        formLColor: enabledSettings['wp-login-white-label']?.values?.formLColor || '',

        /* Background */
        bodyBG: enabledSettings['wp-login-white-label']?.values?.bodyBG || defaultBG,
        formBoxBG: enabledSettings['wp-login-white-label']?.values?.formBoxBG || defaultBG,
        formBtnBG: enabledSettings['wp-login-white-label']?.values?.formBtnBG || defaultBG,
        formBtnHBG: enabledSettings['wp-login-white-label']?.values?.formBtnHBG || defaultBG,

        /* Dimension */
        formBoxPadding: enabledSettings['wp-login-white-label']?.values?.formBoxPadding || defaultDimension,
        formBRadius: enabledSettings['wp-login-white-label']?.values?.formBRadius || defaultDimension,
        formTBRadius: enabledSettings['wp-login-white-label']?.values?.formTBRadius || defaultDimension,
        formTFBRadius: enabledSettings['wp-login-white-label']?.values?.formTFBRadius || defaultDimension,
        formBtnBRadius: enabledSettings['wp-login-white-label']?.values?.formBtnBRadius || defaultDimension,
        formBtnHBRadius: enabledSettings['wp-login-white-label']?.values?.formBtnHBRadius || defaultDimension,

        /* Range */
        fLogoWidth: enabledSettings['wp-login-white-label']?.values?.fLogoWidth || defaultRange,

        /* Border */
        formBorder: enabledSettings['wp-login-white-label']?.values?.formBorder || defaultBorder,
        formTBorder: enabledSettings['wp-login-white-label']?.values?.formTBorder || defaultBorder,
        formTFBorder: enabledSettings['wp-login-white-label']?.values?.formTFBorder || defaultBorder,
        formBtnBorder: enabledSettings['wp-login-white-label']?.values?.formBtnBorder || defaultBorder,
        formBtnHBorder: enabledSettings['wp-login-white-label']?.values?.formBtnHBorder || defaultBorder,

        /* Typography */
        formTTypo: enabledSettings['wp-login-white-label']?.values?.formTTypo || defaultTypo,
        formBtnTypo: enabledSettings['wp-login-white-label']?.values?.formBtnTypo || defaultTypo,
        formFTypo: enabledSettings['wp-login-white-label']?.values?.formFTypo || defaultTypo,
        formLTypo: enabledSettings['wp-login-white-label']?.values?.formLTypo || defaultTypo,

        /* Box Shadow */
        formBshadow: enabledSettings['wp-login-white-label']?.values?.formBshadow || defaultBS,
        formBtnBshadow: enabledSettings['wp-login-white-label']?.values?.formBtnBshadow || defaultBS,
        formBtnHBshadow: enabledSettings['wp-login-white-label']?.values?.formBtnHBshadow || defaultBS,

        /* Media/Image */
        formLogo: enabledSettings['wp-login-white-label']?.values?.formLogo || defaultMedia
    })

    const handleCheckboxChange = (e, key, opt) => {
        const updateSwitch = { ...enabledSettings }
        // Ensure the key exists with proper structure
        if (!updateSwitch[key]) {
            updateSwitch[key] = { switch: false, values: [] };
        }
        updateSwitch[key]['switch'] = e.target.checked
        setEnabledSettings(updateSwitch)
        extraOptionsSave(e, key, opt)
        if (e.target.checked) {
            navigate(`/admin_interface/${key}`, { replace: true });
        } else if (urlField === key) {
            navigate('/admin_interface', { replace: true });
        }
    };

    const handleChangeSettings = (dname, newVal) => {
        const newSettings = {
            ...settings,
            [dname]: newVal,
        };

        setSettings(newSettings);

        setEnabledSettings(prevEnabledSettings => ({
            ...prevEnabledSettings,
            'wp-login-white-label': {
                ...prevEnabledSettings['wp-login-white-label'],
                values: newSettings,
            },
        }));
    }

    const getAdminBarOptions = () => {
        const legacyOptions = [
            { name: __('Remove WordPress Logo/Menu', 'nexter-extension'), id: 'adminbar-wp-logo' },
            { name: __('Remove Home Icon and Site Name', 'nexter-extension'), id: 'adminbar-site-name' },
            { name: __('Remove Customize Menu', 'nexter-extension'), id: 'adminbar-customize-menu' },
            { name: __('Remove Updates Counter/Link', 'nexter-extension'), id: 'adminbar-updates-link' },
            { name: __('Remove Comments Counter/Link', 'nexter-extension'), id: 'adminbar-comments-link' },
            { name: __('Remove New Content Menu', 'nexter-extension'), id: 'adminbar-new-content' },
            { name: __('Remove "Howdy"', 'nexter-extension'), id: 'adminbar-howdy' },
            { name: __('Remove the Help Tab and Drawer', 'nexter-extension'), id: 'adminbar-help-tab' },
        ];

        const dynamicOptions = (nxtext_ajax_object?.dashData?.adminBarNodes && Array.isArray(nxtext_ajax_object.dashData.adminBarNodes))
            ? nxtext_ajax_object.dashData.adminBarNodes.map((node) => ({ name: nodeTitle(node), id: node.id }))
            : [];

        const savedOptions = (enabledSettings && enabledSettings['clean-up-admin-bar'] && Array.isArray(enabledSettings['clean-up-admin-bar'].values))
            ? enabledSettings['clean-up-admin-bar'].values
            : [];

        const merged = [];
        const knownIds = new Set();

        legacyOptions.forEach((option) => {
            if (!knownIds.has(option.id)) {
                knownIds.add(option.id);
                merged.push({ ...option, core: true });
            }
        });

        dynamicOptions.forEach((option) => {
            /* Structural nodes hold other items (the right-hand group, the
               mobile menu button); removing one takes its children with it,
               so they are offered only if a site already saved one. */
            if (ADMIN_BAR_STRUCTURAL.includes(option.id) && !savedOptions.includes(option.id)) return;
            if (!knownIds.has(option.id)) {
                knownIds.add(option.id);
                merged.push(option);
            }
        });

        savedOptions.forEach((id) => {
            if (!knownIds.has(id)) {
                knownIds.add(id);
                merged.push({ id, name: id });
            }
        });

        return merged.length ? merged : cleanup_adminbar_opt.map((option) => ({ ...option, core: true }));
    }
    
    useEffect(() => {
        const handleEscapeKey = (event) => {
            if (event.key === 'Escape') {
                setIsPopupVisible(false);
                setPopupData(null);
                setPopupInputValue({});
            }
        };
        document.addEventListener('keydown', handleEscapeKey);
        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, []);

    const handleOpenPopup = (data) => {
        setPopupData(data);
        setExtType(data.key);
        const initialPopupInputValue = {};
        Object.keys(data.formField).forEach(key => {
            initialPopupInputValue[key] = enabledSettings[key] || '';
        });
        setPopupInputValue(initialPopupInputValue);
        setIsPopupVisible(true);
    };

    const handleClosePopup = () => {
        setIsPopupVisible(false);
        setPopupData(null);
        setPopupInputValue({});
        setExtType('');
    };

    const buildArrayToggleValueMap = (field, items) => Object.fromEntries(
        items.map((item) => [
            item.id,
            !!(enabledSettings[field]?.values?.includes?.(item.id)),
        ])
    );

    const adminPopupCheckbox = (optionId, val, field) => {
        const updatedSettings = { ...enabledSettings };
        if (!updatedSettings[field]) {
            updatedSettings[field] = { switch: false, values: [] };
        }
        if (!updatedSettings[field].values) {
            updatedSettings[field].values = [];
        }
        const index = updatedSettings[field].values.indexOf(optionId);
        if (val && index === -1) {
            updatedSettings[field].values.push(optionId);
        } else if (!val && index !== -1) {
            updatedSettings[field].values.splice(index, 1);
        }
        setEnabledSettings(updatedSettings);
    };

    const handlePopupSave = async (e, fieldKey) => {
        const getID = fieldKey || popupData?.key;
        if (popupData && getID) {
            setEnabledSettings((prevState) => ({
                ...prevState,
                ...popupInputValue,
            }));

            const formData = new FormData();

            
            formData.append('action', 'nexter_ext_save_data');
            formData.append('extension_type', getID);
            if(getID == 'disable-admin-setting'){
                formData.append('adminHide', JSON.stringify(enabledSettings[getID]?.values || [])); 
            }else if(getID == 'clean-up-admin-bar'){
                formData.append('adminbarClean', JSON.stringify(enabledSettings[getID]?.values || [])); 
            }else if(getID == 'wider-admin-menu'){
                formData.append('adminMenuWidth', JSON.stringify(enabledSettings[getID]?.values || '')); 
            }else if(getID == 'wp-login-white-label'){
                formData.append('wpLoginWL', JSON.stringify(enabledSettings[getID]?.values || {}));
            }else if(getID == 'clean-user-profile' && nxtext_ajax_object.pro){
                formData.append('cleanUserProfile', JSON.stringify(enabledSettings[getID]?.values || []));
            }else if(getID == 'elementor-adfree'){
                formData.append('elementorAdFree', JSON.stringify(enabledSettings[getID].values));
            }
            
            formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
                    
            await nxtdash_save_data(e, formData)
            setTimeout(() => {
                handleClosePopup();    
            }, 300);
        }
    };
    
    const getMenuWidthValue = (field) => {
        const raw = enabledSettings[field]?.values;
        if (raw && typeof raw === 'object') {
            return raw.md ?? raw.sm ?? 180;
        }
        return raw || 180;
    };

    /* One switch per row, with its help beneath the name rather than in a
       tooltip - the panel is too narrow for two columns of switches. */
    const renderToggleRows = (field, items, withHelp = true) => items.map((item) => (
        <NxPanelRow
            key={item.id}
            label={item.name}
            description={withHelp ? item.tooltip : undefined}
            control={
                <Toggle
                    id={`${field}-${item.id}`}
                    label={'string' === typeof item.name ? item.name : item.id}
                    checked={!!(enabledSettings[field]?.values?.includes?.(item.id))}
                    onChange={(val) => adminPopupCheckbox(item.id, val, field)}
                />
            }
        />
    ));

    /* The login-page style controls, each bound to one key of `settings`. */
    const renderColor = (name) => (
        <Nexter_Color
            name={name}
            label={__('Text Color', 'nexter-extension')}
            disableGlobal={true}
            value={settings[name] || ''}
            onChange={(value) => handleChangeSettings(name, value)}
            separator={''}
            diff={''}
        />
    );
    const renderBackground = (name) => (
        <Nexter_Background
            name={name}
            label={__('Background', 'nexter-extension')}
            sources={['color', 'gradient', 'image']}
            value={settings[name] || defaultBG}
            onChange={(value) => handleChangeSettings(name, value)}
            diff={defaultBG}
        />
    );
    const renderBorder = (name) => (
        <Nexter_Border
            label={__('Border', 'nexter-extension')}
            name={name}
            value={settings[name] || defaultBorder}
            onChange={(value) => handleChangeSettings(name, value)}
            responsive={true}
            device={device}
            onDeviceChange={(value) => setDevice(value)}
            separator={'default'}
            disableWidthColor={false}
            diff={defaultBorder}
        />
    );
    const renderDimension = (name, label) => (
        <Nexter_Dimension
            label={label}
            name={name}
            value={settings[name] || defaultDimension}
            openPadding={true}
            onChange={(value) => handleChangeSettings(name, value)}
            min={0}
            max={100}
            unit={['px', '%']}
            responsive={true}
            device={device}
            onDeviceChange={(value) => setDevice(value)}
            diff={defaultDimension}
        />
    );
    const renderShadow = (name) => (
        <Nexter_BoxShadow
            label={__('Box Shadow', 'nexter-extension')}
            name={name}
            value={settings[name] || defaultBS}
            onChange={(value) => handleChangeSettings(name, value)}
            separator={'default'}
            diff={defaultBS}
            istextShadow={false}
        />
    );
    const renderTypography = (name) => (
        <Nexter_Typography
            label={__('Typography', 'nexter-extension')}
            name={name}
            value={settings[name] || defaultTypo}
            onChange={(value) => handleChangeSettings(name, value)}
            device={device}
            onDeviceChange={(value) => setDevice(value)}
            separator={'default'}
            diff={defaultTypo}
        />
    );

    return (
        <NxPage title={__('Admin Interface', 'nexter-extension')}>
            <NxFeatureGrid>
                {SettingData.map((setting) => (
                    <NxFeatureCard
                        key={setting.key}
                        icon={iconFor(setting.key)}
                        title={setting.name}
                        description={setting.tooltip || setting.popDesc}
                        isEnabled={(enabledSettings && enabledSettings[setting.key]?.switch === true && ((nxtext_ajax_object.pro && setting.isPro) || !setting.isPro))}
                        onChange={(e) => {(extensionInstall && ((!setting.isPro) || (nxtext_ajax_object.pro && setting.isPro))) ? handleCheckboxChange(e, setting.key, 'extra') : ''}}
                        onSettingsClick={canOpenSettings(setting) ? () => {
                            if (!extensionInstall) { setIsPopupExtensionInstall((prev) => !prev); }
                            else if (!nxtext_ajax_object.pro && setting.isPro) { setIsPopupProVisible((prev) => !prev); }
                            else { handleOpenPopup(setting); }
                        } : undefined}
                        badge={setting.isNew ? __('NEW', 'nexter-extension') : ''}
                        docsHref={setting.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on') ? setting.doclink : ''}
                        planLabel={
                            !nxtext_ajax_object.pro && setting.isPro
                                ? __('PRO', 'nexter-extension')
                                : ''
                        }
                        docsLabel={__('Read Docs', 'nexter-extension')}
                        isLocked={!extensionInstall || (!nxtext_ajax_object.pro && setting.isPro)}
                        onUpgradeClick={() => {
                            if (!extensionInstall) { setIsPopupExtensionInstall((prev) => !prev); }
                            else { setIsPopupProVisible((prev) => !prev); }
                        }}
                    />
                ))}
            </NxFeatureGrid>

            {isPopupVisible && popupData &&
                <Modal
                    open={isPopupVisible}
                    title={popupData.name}
                    byline={popupData.popDesc}
                    onClose={handleClosePopup}
                    className={extType ? `${extType}-popup` : ''}
                    footer={
                        <NxPanelFooter
                            docHref={(popupData.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on')) ? popupData.doclink : ''}
                            docLabel={__('Read How it Works', 'nexter-extension')}
                            onSave={(e) => handlePopupSave(e, popupData.key)}
                            saveLabel={__('Save', 'nexter-extension')}
                        />
                    }
                >
                    {Object.keys(popupData.formField).map((formKey) => {
                        const field = popupData.formField[formKey];
                        if (formKey === 'label') return null;
                        return (
                            <div className="nxt_panel_stack" key={field} id={field}>
                                {field === 'disable-admin-setting' && (
                                    <>
                                        <NxPanelGroup title={__('Frontend', 'nexter-extension')}>
                                            {renderToggleRows(field, pickItems(dis_admin_setting, ADMIN_GROUP_FRONTEND))}
                                        </NxPanelGroup>
                                        <NxPanelGroup title={__('Updates & notices', 'nexter-extension')}>
                                            {renderToggleRows(field, pickItems(dis_admin_setting, ADMIN_GROUP_NOTICES))}
                                        </NxPanelGroup>
                                        <NxPanelGroup title={__('Dashboard widgets', 'nexter-extension')}>
                                            {renderToggleRows(field, pickItems(dis_admin_setting, ADMIN_GROUP_WIDGETS), false)}
                                        </NxPanelGroup>
                                    </>
                                )}

                                {field === 'clean-up-admin-bar' && (() => {
                                    const options = getAdminBarOptions();
                                    const extra = options.filter((option) => !option.core);
                                    return (
                                        <>
                                            <NxPanelGroup title={__('WordPress items', 'nexter-extension')}>
                                                {renderToggleRows(field, options.filter((option) => option.core))}
                                            </NxPanelGroup>
                                            {extra.length > 0 && (
                                                <NxPanelGroup title={__('Added by your theme and plugins', 'nexter-extension')}>
                                                    {renderToggleRows(field, extra)}
                                                </NxPanelGroup>
                                            )}
                                        </>
                                    );
                                })()}

                                {field === 'wider-admin-menu' && (
                                    <NxPanelGroup>
                                        <NxPanelRow
                                            label={__('Menu Width', 'nexter-extension')}
                                            description={__('Between 140px and 500px. WordPress uses 160px.', 'nexter-extension')}
                                            stacked
                                        >
                                            <Slider
                                                min={140}
                                                max={500}
                                                step={20}
                                                unit="px"
                                                aria-label={__('Menu Width', 'nexter-extension')}
                                                value={getMenuWidthValue(field)}
                                                onChange={(value) => {
                                                    const updatedSettings = { ...enabledSettings };
                                                    if (updatedSettings[field]) {
                                                        updatedSettings[field].values = value;
                                                    }
                                                    setEnabledSettings(updatedSettings);
                                                }}
                                            />
                                        </NxPanelRow>
                                    </NxPanelGroup>
                                )}

                                {field === 'wp-login-white-label' && (
                                    <div className="nx-pgroup-stack">
                                        <NxPanelGroup collapsible defaultOpen title={__('Page', 'nexter-extension')} description={__('Form position and background', 'nexter-extension')}>
                                            <Nexter_RadioAdvanced
                                                name="layoutType"
                                                label={__('Layout', 'nexter-extension')}
                                                value={settings.layoutType || 'left'}
                                                responsive={false}
                                                onChange={(value)=>{handleChangeSettings('layoutType', value)}}
                                                options={ [
                                                    { label: __('Left', 'nexter-extension'), value: 'left', title: __('Left', 'nexter-extension'), svg: Nexter_Icons.wpleftalign },
                                                    { label: __('Center', 'nexter-extension'), value: 'center', title: __('Center', 'nexter-extension'), svg: Nexter_Icons.wpcenteralign },
                                                    { label: __('Right', 'nexter-extension'), value: 'right', title: __('Right', 'nexter-extension'), svg: Nexter_Icons.wprightalign }
                                                ]  }
                                                inlineblock={false}
                                                diff={'left'}
                                            />
                                            <Nexter_Background
                                                name="bodyBG"
                                                label={ __('Background', 'nexter-extension') }
                                                sources={ ['color','gradient','image'] }
                                                value={ settings['bodyBG'] || defaultBG}
                                                onChange={(value)=>{handleChangeSettings('bodyBG', value)}}
                                                diff={defaultBG}
                                            />
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Logo', 'nexter-extension')} description={__('Image, width and link', 'nexter-extension')}>
                                            <Nexter_Media
                                                label={__('Upload Image', 'nexter-extension')}
                                                multiple={false}
                                                type={['image']}
                                                panel={true}
                                                value={settings.formLogo || defaultMedia}
                                                onChange={(value) => { handleChangeSettings('formLogo', value) }}
                                                diff = { defaultMedia }
                                            />
                                            <Nexter_Range
                                                label={__('Width', 'nexter-extension')}
                                                name="fLogoWidth"
                                                value={ settings.fLogoWidth || defaultRange}
                                                onChange={ ( value ) => {handleChangeSettings('fLogoWidth', value)} }
                                                min={ 0 }
                                                max={ 1000 }
                                                step={ 1 }
                                                unit={ ['px', '%'] }
                                                responsive={ true }
                                                device={ device }
                                                onDeviceChange = { ( value ) => setDevice(value) }
                                                diff = { defaultRange }
                                            />
                                            <Nexter_Text
                                                label={__('Link', 'nexter-extension')}
                                                type={"text"}
                                                name="fLogoLink"
                                                value={settings.fLogoLink || ''}
                                                onChange={(value)=>{handleChangeSettings('fLogoLink', value)}}
                                                dynamic={false}
                                                placeholder={__('http://', 'nexter-extension')}
                                                className="nxt-full-width"
                                                contextId = { '' }
                                                inlineblock={false}
                                                diff = { '' }
                                            />
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Form Box', 'nexter-extension')} description={__('Padding, background, border and shadow', 'nexter-extension')}>
                                            {renderDimension('formBoxPadding', __('Padding', 'nexter-extension'))}
                                            {renderBackground('formBoxBG')}
                                            {renderBorder('formBorder')}
                                            {renderDimension('formBRadius', __('Border Radius', 'nexter-extension'))}
                                            {renderShadow('formBshadow')}
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Fields', 'nexter-extension')} description={__('Inputs, normal and focused', 'nexter-extension')}>
                                            {renderTypography('formTTypo')}
                                            <StatePanes
                                                ariaLabel={__('Field state', 'nexter-extension')}
                                                states={[
                                                    { value: 'normal', label: __('Normal', 'nexter-extension'), content: <>
                                                        {renderColor('formTColor')}
                                                        {renderBorder('formTBorder')}
                                                        {renderDimension('formTBRadius', __('Border Radius', 'nexter-extension'))}
                                                    </> },
                                                    { value: 'focus', label: __('Focus', 'nexter-extension'), content: <>
                                                        {renderColor('formTHColor')}
                                                        {renderBorder('formTFBorder')}
                                                        {renderDimension('formTFBRadius', __('Border Radius', 'nexter-extension'))}
                                                    </> },
                                                ]}
                                            />
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Button', 'nexter-extension')} description={__('Log In button, normal and hover', 'nexter-extension')}>
                                            {renderTypography('formBtnTypo')}
                                            <StatePanes
                                                ariaLabel={__('Button state', 'nexter-extension')}
                                                states={[
                                                    { value: 'normal', label: __('Normal', 'nexter-extension'), content: <>
                                                        {renderColor('formBtnColor')}
                                                        {renderBackground('formBtnBG')}
                                                        {renderBorder('formBtnBorder')}
                                                        {renderDimension('formBtnBRadius', __('Border Radius', 'nexter-extension'))}
                                                        {renderShadow('formBtnBshadow')}
                                                    </> },
                                                    { value: 'hover', label: __('Hover', 'nexter-extension'), content: <>
                                                        {renderColor('formBtnHColor')}
                                                        {renderBackground('formBtnHBG')}
                                                        {renderBorder('formBtnHBorder')}
                                                        {renderDimension('formBtnHBRadius', __('Border Radius', 'nexter-extension'))}
                                                        {renderShadow('formBtnHBshadow')}
                                                    </> },
                                                ]}
                                            />
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Footer Links', 'nexter-extension')} description={__('Lost password and back-to-site links', 'nexter-extension')}>
                                            {renderTypography('formFTypo')}
                                            <StatePanes
                                                ariaLabel={__('Link state', 'nexter-extension')}
                                                states={[
                                                    { value: 'normal', label: __('Normal', 'nexter-extension'), content: renderColor('formFColor') },
                                                    { value: 'hover', label: __('Hover', 'nexter-extension'), content: renderColor('formFHColor') },
                                                ]}
                                            />
                                        </NxPanelGroup>

                                        <NxPanelGroup collapsible title={__('Labels', 'nexter-extension')} description={__('Username and password labels', 'nexter-extension')}>
                                            {renderTypography('formLTypo')}
                                            {renderColor('formLColor')}
                                        </NxPanelGroup>
                                    </div>
                                )}

                                {(field === 'clean-user-profile' && nxtext_ajax_object.pro) && (
                                    <NxPanelGroup title={__('Hide on the profile page', 'nexter-extension')}>
                                        {renderToggleRows(field, user_profile_setting, false)}
                                    </NxPanelGroup>
                                )}

                                {field === 'elementor-adfree' && (
                                    <NxPanelGroup title={__('Hide Elementor banners', 'nexter-extension')}>
                                        {renderToggleRows(field, dis_elementor_setting)}
                                    </NxPanelGroup>
                                )}
                            </div>
                        );
                    })}
                </Modal>
            }
            {isPopupProVisible &&
                <ProNotice isPopupVisible={isPopupProVisible} setIsPopupVisible={setIsPopupProVisible} />
            }
            {isPopupExtensionInstall &&
                <ExtensionInstallPopup isPopupExtensionInstall={isPopupExtensionInstall} setIsPopupExtensionInstall={setIsPopupExtensionInstall} />
            }
        </NxPage>
    );
}

export default Settings;