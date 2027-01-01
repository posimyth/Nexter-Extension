import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { nxtdash_save_data, extraOptionsSave } from '../../apicall';
import ProNotice from '../pro-model/pro-notice'
import LoginAttemptTable from './login_view_log';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop'
import CookieConsent from '../cookie_consent/cookie_consent';
import NxFeatureCard from '../../components/nx-feature-card';
import { NxFeatureGrid } from '../../components/nx-page';
import NxSidePanel from '../../components/nx-side-panel';
import { SECURITY_ICONS, FALLBACK_ICON } from './securityIcons';
import { Dropdown, Field, Input, Spinner, Textarea, Toggle, ToggleGrid } from '../../components/nx-controls';
import { NxField, NxSegmented } from '../../components/nx-form';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import { NxIcon } from '../../components/nx-ui-icons';
import ProPanel, { appendProPanel, isProPanel } from '../../components/pro-panel';

import './security.scss';
import { __ } from '@wordpress/i18n';

let extensionInstall = (nxtext_ajax_object?.dashData?.extensioninstall) ? true : false;

var SecurityData = [
    {
        key: 'advance-security',
        name: __('Advanced Security', 'nexter-extension'),
        tooltip: __('A set of options to improve your site’s security.', 'nexter-extension'),
        popDesc: __('A set of options to improve your site’s security.', 'nexter-extension'),
        formField: { key: 'advance-security', label: __('Enter API Key', 'nexter-extension') },
        doclink: 'https://nexterwp.com/help/nexter-extension/advanced-security/',
    },
    {
        key: 'captcha-security',
        name: __('CAPTCHA', 'nexter-extension'),
        tooltip: __('Add reCAPTCHA protection to your site.', 'nexter-extension'),
        popDesc: __('Increase spam protection by adding reCAPTCHA protection at various locations on your site.', 'nexter-extension'),
        formField: { key: 'captcha-security', label: __('Enter API Key', 'nexter-extension') },
        doclink: 'https://nexterwp.com/help/nexter-extension/setup-captcha-in-wordpress/',
        isBeta : false,
    },
    {
        key: 'custom-login',
        name: __('Custom Login URL', 'nexter-extension'),
        tooltip: __('Add custom WP-Admin login URL.', 'nexter-extension'),
        popDesc: __('Secure your site by hiding the WP-Admin login URL and creating a custom login URL to block spammers.', 'nexter-extension'),
        formField: { key: 'custom-login', label: __('Enter API Key', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/change-wordpress-admin-login-url-path/'
    },
    {
        key: 'svg-upload',
        name: __('SVG Upload', 'nexter-extension'),
        tooltip: __('Allow users to upload SVG files.', 'nexter-extension'),
        popDesc: __('Allow selected or all user roles to upload SVG files, which will be sanitized for security.', 'nexter-extension'),
        formField: { key: 'svg-upload', label: __('SVG Upload', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/enable-svg-upload-in-wordpress/',
    }
];

var adv_security_data_toggle = [
    {
        name: __('Disable XML-RPC', 'nexter-extension'),
        id: 'disable_xml_rpc',
        tooltip: __('Disable XML-RPC to reduce brute force attacks.', 'nexter-extension'),
        position: 'bottom'
    },
    {
        name: __('Hide WordPress Version', 'nexter-extension'),
        id: 'disable_wp_version',
        tooltip: __('Hide the WordPress version from the public to increase security.', 'nexter-extension'),
        position: 'bottom'
    },
    {
        name: __('Remove REST API Links', 'nexter-extension'),
        id: 'disable_rest_api_links',
        tooltip: __('Remove REST API links from the code, if not used.', 'nexter-extension'),
        position: 'top'
    },
    {
        name: __('Disable File Editor', 'nexter-extension'),
        id: 'disable_file_editor',
        tooltip: __('Disable the WordPress file editor to increase security.', 'nexter-extension'),
        position: 'top'
    },
    {
        name: __('Remove Meta Generator', 'nexter-extension'),
        id: 'remove_meta_generator',
        tooltip: __('Remove the meta generator code to hide the WordPress and plugin versions from the public.', 'nexter-extension'),
        position: 'top'
    },
    {
        name: __('XSS Protection', 'nexter-extension'),
        id: 'xss_protection',
        tooltip: __('Enable XSS protection to increase security.', 'nexter-extension'),
        position: 'top'
    }
];

var adv_security_data_toggle2 = [
    {
        name: __('Secure Cookies', 'nexter-extension'),
        id: 'secure_cookies',
        tooltip: __('Adds the Secure, HttpOnly and cookie-only flags to PHP session cookies. WordPress login cookies are not changed.', 'nexter-extension'),
        position: 'top'
    },{
        name: __('Last Login Date & Time', 'nexter-extension'),
        id: 'user_last_login_display',
        tooltip: __('Track user\'s last login date and time and display it in the users list table.', 'nexter-extension'),
        position: 'top'
    },{
        name: __('Registration Date & Time', 'nexter-extension'),
        id: 'user_register_date_time',
        tooltip: __('Track user\'s registration date and time in the users list table.', 'nexter-extension'),
        position: 'top'
    },{
        name: __('Hide Email from Spam Bots', 'nexter-extension'),
        id: 'obfuscator_email_address',
        tooltip: __('Display email like [obfuscate email="john@site.com" display="inline"] so bots can\'t scrape it.', 'nexter-extension'),
        position: 'top',
        isPro : true,
    },{
        name: __('Hide Telephone Secure Spam Bots', 'nexter-extension'),
        id: 'hide_telephone_secure',
        tooltip: __('Protects contact info from bots — use [nxt_encode link="tel:+1555123"]+1 (555) 123-4567[/nxt_encode] to display a safe, clickable number.', 'nexter-extension'),
        position: 'top',
        isPro : true,
        isNew : true,
    },{
        name: __('Hide Author URLs for Security', 'nexter-extension'),
        id: 'obfuscator_author_slug',
        tooltip: __('Changes links like /author/admin/ to a scrambled version and returns a 404 if someone tries to guess the original.', 'nexter-extension'),
        position: 'top',
        isPro : true,
    }
];
var adv_security_data_select = [
    {
        name: __('REST API', 'nexter-extension'),
        id: 'disable_rest_api',
        tooltip: __('Disable REST API for logged-out and non-admin users.', 'nexter-extension'),
        options: {
            '': __('Enabled', 'nexter-extension'),
            'non_admin': __('Disable for Non-Admin', 'nexter-extension'),
            'logged_out': __('Disable When Logged Out', 'nexter-extension'),
        }
    },
    {
        name: __('iFrame Security', 'nexter-extension'),
        id: 'iframe_security',
        tooltip: __('Disable iFrame embedding to prevent your site from being embedded on other websites.', 'nexter-extension'),
        options: {
            'disabled': __('Disabled', 'nexter-extension'),
            'sameorigin': __('Same Origin', 'nexter-extension'),
            'deny': __('Deny', 'nexter-extension'),
        }
    },
];

var login_behaviour = {
    "message": __("Message (Default)", 'nexter-extension'),
    "home_page": __("Home Page", 'nexter-extension'),
    "404_page": __("404 Page Template", 'nexter-extension'),
    "custom_url": __("Redirect to Custom URL", 'nexter-extension')
};

var all_users_list = nxtext_ajax_object?.dashData?.roles || []

// Check if WooCommerce is installed
var woocommerce_exists = nxtext_ajax_object?.dashData?.woocommerce || false;

const captcha_options = [
    {
        title: __('WordPress Default', 'nexter-extension'),
        name: 'formType',
        checkboxes: [
            [
                { id: 'login_form', label: __('Login Form', 'nexter-extension'), disabled: false },
                { id: 'registration_form', label: __('Registration Form', 'nexter-extension'), disabled: false },
            ],
            [
                { id: 'reset_pwd_form', label: __('Reset Password Form', 'nexter-extension'), disabled: false },
                { id: 'comments_form', label: __('Comments Form', 'nexter-extension'), disabled: false },
            ],
        ],
    },
    {
        title: __('WooCommerce', 'nexter-extension'),
        name: 'nexter_recaptcha_woo',
        tooltip: __('Add reCAPTCHA security to various locations of WooCommerce.', 'nexter-extension'),
        checkboxes: [
            [
                { id: 'woo_checkout', label: __('Checkout', 'nexter-extension'), disabled: !woocommerce_exists },
                { id: 'woo_pay_for_order', label: __('Pay For Order', 'nexter-extension'), disabled: !woocommerce_exists },
            ],
            [
                { id: 'woo_login_form', label: __('Login Form', 'nexter-extension'), disabled: !woocommerce_exists },
                { id: 'woo_registration_form', label: __('Registration Form', 'nexter-extension'), disabled: !woocommerce_exists },
            ],
            [
                { id: 'woo_reset_pwd_form', label: __('Reset Password Form', 'nexter-extension'), disabled: !woocommerce_exists },
            ],
        ],
    },
    {
        title: __('Forms Support', 'nexter-extension'),
        name: 'nexter_recaptcha_3rd',
        tooltip: __('Add reCAPTCHA security on different 3rd-party forms.', 'nexter-extension'),
        checkboxes: [
            [
               /*  { id: 'nexter_block_form', label: __('Nexter Block Form', 'nexter-extension'), disabled: false }, */
                { id: '3d_elementor_form', label: __('Elementor Form', 'nexter-extension'), disabled: true, locked: true },
                { id: '3d_ninja_form', label: __('Ninja Form', 'nexter-extension'), disabled: true, locked: true },
            ],
            [
                { id: '3d_wp_form', label: __('WPForm', 'nexter-extension'), disabled: true, locked: true },
                { id: '3d_cf7_form', label: __('Contact Form 7', 'nexter-extension'), disabled: true, locked: true },
            ],
            [
                { id: '3d_everest_form', label: __('Everest Form', 'nexter-extension'), disabled: true, locked: true },
                { id: '3d_gravity_form', label: __('Gravity Form', 'nexter-extension'), disabled: true, locked: true },
            ],
        ],
    },
];

const lockedSVG = () =>{
    return (
        <svg className="nxt-locked-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" fill="none"><rect width="17" height="17" rx="3.4" fill="#666666"/><path d="M11.1029 7.01172V5.78825C11.1019 5.12676 10.8387 4.49265 10.3709 4.02491C9.9032 3.55716 9.26909 3.29395 8.6076 3.29297H8.39191C7.73042 3.29395 7.09631 3.55716 6.62857 4.02491C6.16083 4.49265 5.89761 5.12676 5.89663 5.78825V7.01172C5.60075 7.01172 5.31699 7.12926 5.10776 7.33848C4.89854 7.5477 4.78101 7.83146 4.78101 8.12734V11.5858C4.78199 12.1477 5.00563 12.6862 5.40293 13.0835C5.80024 13.4808 6.33882 13.7045 6.90069 13.7055H10.0988C10.6607 13.7045 11.1993 13.4808 11.5966 13.0835C11.9939 12.6862 12.2175 12.1477 12.2185 11.5858V8.12734C12.2185 7.83146 12.101 7.5477 11.8917 7.33848C11.6825 7.12926 11.3988 7.01172 11.1029 7.01172ZM6.64038 5.78825C6.64038 5.32371 6.82492 4.87821 7.15339 4.54973C7.48187 4.22125 7.92738 4.03672 8.39191 4.03672H8.6076C9.07213 4.03672 9.51764 4.22125 9.84612 4.54973C10.1746 4.87821 10.3591 5.32371 10.3591 5.78825V7.01172H6.64038V5.78825ZM11.4748 11.5858C11.4748 11.9507 11.3298 12.3007 11.0718 12.5587C10.8137 12.8168 10.4637 12.9617 10.0988 12.9617H6.90069C6.53577 12.9617 6.1858 12.8168 5.92776 12.5587C5.66972 12.3007 5.52476 11.9507 5.52476 11.5858V8.12734C5.52476 8.02872 5.56394 7.93413 5.63368 7.86439C5.70342 7.79465 5.798 7.75547 5.89663 7.75547H11.1029C11.2015 7.75547 11.2961 7.79465 11.3658 7.86439C11.4356 7.93413 11.4748 8.02872 11.4748 8.12734V11.5858Z" fill="white"/><path d="M8.87173 10.2541V11.4738C8.87173 11.5724 8.83255 11.667 8.76281 11.7368C8.69307 11.8065 8.59848 11.8457 8.49985 11.8457C8.40123 11.8457 8.30664 11.8065 8.2369 11.7368C8.16716 11.667 8.12798 11.5724 8.12798 11.4738V10.2541C7.98619 10.1722 7.87537 10.0458 7.81272 9.89458C7.75006 9.74332 7.73907 9.57561 7.78145 9.41746C7.82382 9.25932 7.9172 9.11957 8.04709 9.0199C8.17698 8.92024 8.33613 8.86621 8.49985 8.86621C8.66358 8.86621 8.82273 8.92024 8.95262 9.0199C9.08251 9.11957 9.17589 9.25932 9.21826 9.41746C9.26064 9.57561 9.24964 9.74332 9.18699 9.89458C9.12433 10.0458 9.01352 10.1722 8.87173 10.2541Z" fill="white"/></svg>
    )
}


    // Concatenate with additional settings
    SecurityData = SecurityData.concat([
        {
            key: '2-fac-authentication',
            name: __('2-Factor Authentication', 'nexter-extension'),
            tooltip: __('Add 2-Factor Authentication to secure your WordPress login.', 'nexter-extension'),
            popDesc: __('Add 2-Factor Authentication by different user roles to secure your WordPress login.', 'nexter-extension'),
            formField: { key: '2-fac-authentication', label: __('Enter API Key', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/add-two-factor-authentication-in-wordpress/',
            isPro : true
        },
        {
            key: 'wp-right-click-disable',
            name: __('Content Protection', 'nexter-extension'),
            tooltip: __('A set of options to protect your website content from plagiarism.', 'nexter-extension'),
            popDesc: __('A set of options to protect your website content from plagiarism and unauthorized copying.', 'nexter-extension'),
            formField: { key: 'wp-right-click-disable', label: __('Enter API Key', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/content-protection-for-wordpress-overview/',
            isPro : true
        },
        {
            key: 'email-login-notification',
            name: __('Login Email Notification', 'nexter-extension'),
            tooltip: __('Get email alerts for WordPress admin logins to track access.', 'nexter-extension'),
            popDesc: __('Get email notifications when someone logs into your WordPress admin to track any unusual activity.', 'nexter-extension'),
            formField: { key: 'email-login-notification', label: __('Enter API Key', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/send-login-email-notification-in-wordpress/',
            isPro : true
        },
        {
            key: 'limit-login-attempt',
            name: __('Limit Login Attempts', 'nexter-extension'),
            tooltip: __('Limit failed login attempts per IP address to help protect your site from brute force attacks.', 'nexter-extension'),
            popDesc: __('Limit failed login attempts per IP address to help protect your site from brute force attacks.', 'nexter-extension'),
            formField: { key: 'limit-login-attempt', label: __('Limit Login Attempts', 'nexter-extension') },
            doclink: 'https://nexterwp.com/docs/limit-login-attempts-in-wordpress/',
            isNew : true,
        }
    ]);

if (nxtext_ajax_object.pro) {
    const fontPro = SecurityData.find(setting => setting.key === 'fontawesome_load');
    if (fontPro) {
        fontPro.popDesc = __("Paste your Font Awesome PRO Kit ID below <a href = 'https://fontawesome.com/license' target='_blank' rel='noopener noreferrer'> Get ID </a>", 'nexter-extension');
        fontPro.formField = { 'fontawesome_pro_kit': __('FontAwesome Pro Kit', 'nexter-extension') };
        fontPro.docLink = '#';
    }
}



const Security = (props) => {
    const [enabledSettings, setEnabledSettings] = useState(() => {
        const securitySettings = window.securitySetData || nxtext_ajax_object?.dashData?.nxtSecurity || {};
       
        const securityOptKeys = ["iframe_security", "disable_rest_api"];
        const securityOptValues = [
        "obfuscator_email_address","disable_xml_rpc","disable_rest_api_links",
        "remove_meta_generator","secure_cookies","user_register_date_time",
        "obfuscator_author_slug","hide_telephone_secure","user_last_login_display",
        "xss_protection","disable_wp_version","disable_file_editor"
        ];

        // check keys
        const hasKeyMatch = securityOptKeys.some(key => key in securitySettings);

        // check values
        const hasValueMatch = securityOptValues.some(value =>
        Object.values(securitySettings).includes(value)
        );
        
        let cleanedSettings = {};
        if(hasValueMatch){
            const keysToRemove = ['2-fac-authentication', 'captcha-security', 'custom-login', 'key', 'label', 'email-login-notification', 'limit-login-attempt','svg-upload','wp-right-click-disable','advance-security'];
            cleanedSettings = Object.fromEntries(
                Object.entries(securitySettings).filter(([key]) => !keysToRemove.includes(key))
            );
        }
        
        const hasMatch = hasKeyMatch || hasValueMatch;
        // Initialize the settings object
        const defaultSettings = {
            'advance-security' : {
                switch: (securitySettings['advance-security'] && securitySettings['advance-security'].switch) ? securitySettings['advance-security'].switch : hasMatch ? true : false,
                values: cleanedSettings || {}
            },
            'email-login-notification': { 
                switch: (securitySettings['email-login-notification'] && securitySettings['email-login-notification'].switch) ? securitySettings['email-login-notification'].switch : false,
                values: {}
            },
            '2-fac-authentication': {
                switch: (securitySettings['2-fac-authentication'] && securitySettings['2-fac-authentication'].switch) ? securitySettings['2-fac-authentication'].switch : false,
                values: {}
            },
            'captcha-security' : {
                switch: (securitySettings['captcha-security'] && securitySettings['captcha-security'].switch) ? securitySettings['captcha-security'].switch : false,
                values: {
                    'captcha_type': 'google',
                    'siteKey': '',
                    'secretKey': '',
                    'turnSiteKey' : '',
                    'turnSecretKey' : '',
                    'formType': []
                }
            },
            'svg-upload': { 
                switch: (securitySettings['svg-upload'] && securitySettings['svg-upload'].switch) ? securitySettings['svg-upload'].switch : false,
                values: []
            },
            'limit-login-attempt': {
                switch: (securitySettings['limit-login-attempt'] && securitySettings['limit-login-attempt'].switch) ? securitySettings['limit-login-attempt'].switch : false,
                values: {
                    'failed_login': 5,
                    'lockout_login': 5,
                    'ip_address_list': '',
                    'header_override' : ''
                }
            },
            'custom-login':{
                switch: (securitySettings['custom-login'] && securitySettings['custom-login'].switch) ? securitySettings['custom-login'].switch : (securitySettings?.custom_login_url) ? true : false,
                values: {
                    'custom_login_url': securitySettings?.custom_login_url || '',
                    'disable_login_url_behavior': securitySettings?.disable_login_url_behavior || 'message',
                    'login_page_message': securitySettings?.login_page_message || 'Sorry the page you were looking for does not exist or is not available',
                    'login_redirect_url': securitySettings?.login_redirect_url || '',
                }
            },
            'wp-right-click-disable': {
                switch: securitySettings['wp-right-click-disable']?.switch !== undefined
                    ? securitySettings['wp-right-click-disable']?.switch
                    : (securitySettings['wp-right-click-disable']?.values ?? false),
                values : securitySettings['wp-right-click-disable']?.values || {},
                css : securitySettings['wp-right-click-disable']?.css || '',
            }
        };

        if (!securitySettings['advance-security'] || !securitySettings['advance-security']['values'] || !securitySettings['advance-security']['switch']) {
            securitySettings['advance-security'] = defaultSettings['advance-security'];
        }

        // Check if keys are present and merge with defaults
        if (!securitySettings['email-login-notification'] || !securitySettings['email-login-notification']['values']) {
            securitySettings['email-login-notification'] = defaultSettings['email-login-notification'];
        }
    
        if (!securitySettings['2-fac-authentication'] || !securitySettings['2-fac-authentication']['values']) {
            securitySettings['2-fac-authentication'] = defaultSettings['2-fac-authentication'];
        }

        if (!securitySettings['captcha-security'] || !securitySettings['captcha-security']['values']) {
            securitySettings['captcha-security'] = defaultSettings['captcha-security'];
        }

        if (!securitySettings['svg-upload'] || !securitySettings['svg-upload']['values']) {
            securitySettings['svg-upload'] = defaultSettings['svg-upload'];
        }
        if (!securitySettings['limit-login-attempt'] || !securitySettings['limit-login-attempt']['values']) {
            securitySettings['limit-login-attempt'] = defaultSettings['limit-login-attempt'];
        }
        if (!securitySettings['custom-login'] || !securitySettings['custom-login']['values']) {
            securitySettings['custom-login'] = defaultSettings['custom-login'];
        }
        if (!securitySettings['wp-right-click-disable'] || !securitySettings['wp-right-click-disable']['values'] || !securitySettings['wp-right-click-disable']['switch']) {
            securitySettings['wp-right-click-disable'] = defaultSettings['wp-right-click-disable'];
        }
        
        return {
            ...securitySettings,
        };
    });
    
    const [loginData, setLoginData] = useState([]);
    const [processLoginData, setProcessLoginData] = useState(false);
    const [viewLoginData, setviewLoginData] = useState(false);
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [isPopupProVisible, setIsPopupProVisible] = useState(false);
    const [isPopupExtensionInstall, setIsPopupExtensionInstall] = useState(false);
    const [popupData, setPopupData] = useState(null);

    /* Features whose settings open in the side panel instead of the modal.
       Being a list rather than a flag means the rest move over one at a time. */
    /* Every feature's settings open beside the page now, not only CAPTCHA -
       the list it was restricted to has served its purpose. */
    const usesSidePanel = isPopupVisible && !!popupData;
    const [popupInputValue, setPopupInputValue] = useState({});
    const { field: urlField } = useParams();
    const navigate = useNavigate();
    /* Enabling a feature routes to /security/<key>, and that is what opens its
       settings. This remembers WHICH field was auto-opened rather than merely
       that one was: as a boolean it was set on the first enable of a page load
       and never cleared, so enabling any further feature routed but opened
       nothing. Cleared when the route leaves the field, so a feature turned off
       and on again opens once more. */
    const autoOpenedField = useRef(null);
    useEffect(() => {
        if (!urlField) {
            autoOpenedField.current = null;
            return;
        }
        if (autoOpenedField.current === urlField) return;
        const switchOn = enabledSettings[urlField]?.switch === true;
        if (!switchOn) return;
        const data = SecurityData.find((item) => item.key === urlField);
        if (data) {
            autoOpenedField.current = urlField;
            handleOpenPopup(data);
        }
    }, [urlField, enabledSettings[urlField]?.switch]);
    const [selectedRestApi, setselectedRestApi] = useState(adv_security_data_select[0].options[enabledSettings['disable_rest_api']] || adv_security_data_select[0].options[enabledSettings['advance-security']?.values?.disable_rest_api]|| 'Enabled');
    const [selectedIframe, setselectedIframe] = useState(adv_security_data_select[1].options[enabledSettings['iframe_security']] || adv_security_data_select[1].options[enabledSettings['advance-security']?.values?.iframe_security] || 'Disabled');

    const [extType, setExtType] = useState('');

    const handleCheckboxChange = (e, key, opt) => {
        const updateSwitch = { ...enabledSettings }
        updateSwitch[key]['switch'] = e.target.checked
        setEnabledSettings(updateSwitch)
        extraOptionsSave(e, key, opt)
        if (e.target.checked) {
            navigate(`/security/${key}`, { replace: true });
        } else if (urlField === key) {
            navigate('/security', { replace: true });
        }
    };

    useEffect(() => {
        window.securitySetData = enabledSettings;
    }, [enabledSettings]);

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
        setExtType(data.key)
        setPopupData(data);
        const initialPopupInputValue = {};
        Object.keys(data.formField).forEach(key => {
            initialPopupInputValue[key] = enabledSettings[key] || '';
        });
        setPopupInputValue(initialPopupInputValue);
        setIsPopupVisible(true);

        if(data && data.key=='limit-login-attempt'){
            setProcessLoginData(true)
            fetch(nxtext_ajax_object?.ajax_url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: 'nexter_ext_get_login_attempt_data',
                    nexter_nonce: nxtext_ajax_object?.ajax_nonce
                })
            })
            .then(res => res.json())
            .then(response => {
                if (response.success) {
                    setLoginData(response.data);
                } else {
                    setLoginData([]);
                }
                setProcessLoginData(false)
            })
            .catch(() => {
                setLoginData([]);
                setProcessLoginData(false)
            });
        }
    };

    const handleClosePopup = () => {
        setIsPopupVisible(false);
        setPopupData(null);
        setPopupInputValue({});
        /* The route named the open feature, so closing has to leave it -
           otherwise the URL still points at settings that are shut, and the
           feature cannot auto-open again. */
        if (urlField) navigate('/security', { replace: true });
    };

    const getNextAvailableIndex = (obj) => {
        let i = 0;
        while (Object.prototype.hasOwnProperty.call(obj, i)) {
            i++;
        }
        return i;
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
            if(getID == 'advance-security'){
                const values = { ...enabledSettings[getID].values };
                formData.append('securData', JSON.stringify(values));
            }else if(getID == 'custom-login'){
                formData.append('nxtctmLogin', JSON.stringify(enabledSettings[getID].values));
            }else if(getID == 'captcha-security'){
                formData.append('captchaSetting', JSON.stringify(enabledSettings[getID].values));
            }else if(getID == 'svg-upload'){
                formData.append('svgUploadRoles', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'limit-login-attempt'){
                formData.append('limitLogin', JSON.stringify(enabledSettings[getID].values)); 
            }else if(isProPanel(getID) && !appendProPanel(formData, getID, enabledSettings[getID]?.values)){
                handleClosePopup();
                return;
            }
            
            formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
            
            await nxtdash_save_data(e, formData)

            setTimeout(() => {
                handleClosePopup();    
            }, 300);
        }
    };

    const updateAdvanceSecurityOption = (optionKey, val) => {
        const updatedSettings = { ...enabledSettings };
        if (!updatedSettings['advance-security']) {
            updatedSettings['advance-security'] = { values: {} };
        }
        if (!updatedSettings['advance-security'].values) {
            updatedSettings['advance-security'].values = {};
        }
        updatedSettings['advance-security'].values[optionKey] = val;
        setEnabledSettings(updatedSettings);
    };

    const advancedCheckbox = (key, val, field = 'advance-security') => {
        const updatedSettings = { ...enabledSettings };
        if (!updatedSettings[field]) {
            updatedSettings[field] = { values: {} };
        }
        if (!updatedSettings[field].values) {
            updatedSettings[field].values = {};
        }
        if (val) {
            if (key && !Object.values(updatedSettings[field].values).includes(key)) {
                const newIndex = getNextAvailableIndex(updatedSettings[field].values);
                updatedSettings[field].values[newIndex] = key;
            }
        } else {
            const keyToRemove = Object.keys(updatedSettings[field].values).find(
                (k) => updatedSettings[field].values[k] === key
            );
            if (keyToRemove) {
                delete updatedSettings[field].values[keyToRemove];
            }
        }
        setEnabledSettings(updatedSettings);
    };

    const handleAdvanceSecurityProToggle = (key, val) => {
        const item = adv_security_data_toggle2.find((i) => i.id === key);
        if (!nxtext_ajax_object.pro && item?.isPro) {
            setIsPopupProVisible((prev) => !prev);
            return;
        }
        advancedCheckbox(key, val, 'advance-security');
    };

    const handleRoleCheckbox = (roleId, checked, field, subKey) => {
        const updatedSettings = { ...enabledSettings };
        if (!updatedSettings[field].values[subKey]) {
            updatedSettings[field].values[subKey] = [];
        }
        const index = updatedSettings[field].values[subKey].indexOf(roleId);
        if (checked && index === -1) {
            updatedSettings[field].values[subKey].push(roleId);
        } else if (!checked && index !== -1) {
            updatedSettings[field].values[subKey].splice(index, 1);
        }
        setEnabledSettings(updatedSettings);
    };

    const handleCaptchaFormCheckbox = (formId, checked, field) => {
        handleRoleCheckbox(formId, checked, field, 'formType');
    };

    const handleProPanelChange = (key, values) => {
        setEnabledSettings((prev) => ({ ...prev, [key]: { ...prev[key], values } }));
    };

    const roleToggleItems = Object.entries(all_users_list).map(([id, name]) => ({ key: id, label: name }));

    /* Turning a feature off while its panel is open closes the panel: there is
       nothing left to configure, and the cards stay reachable beside the panel
       so this is a real thing to do. Only the panel needs it - the modal covers
       the page, so its feature's switch cannot be reached while it is open. */
    useEffect(() => {
        if (! usesSidePanel || ! popupData) return;
        if (enabledSettings?.[popupData.key]?.switch !== true) handleClosePopup();
    }, [usesSidePanel, popupData, enabledSettings]);

    /* The settings form, shared by the modal and the side panel so the two
       cannot drift apart. */
    const renderSettingFields = () => (
        <>
                    {Object.keys(popupData.formField).map((formKey) => {
                        const field = popupData.formField[formKey];
                        if (formKey === 'label') return null;
                        const captchaType = enabledSettings['captcha-security']?.values?.captcha_type || 'google';
                        const isGoogleCaptcha = captchaType === 'google';
                        return (
                            <div className="nxt_panel_stack" key={field} id={field}>
                                {field === 'advance-security' && (
                                    <>
                                        <NxPanelGroup title={__('Hardening', 'nexter-extension')}>
                                            <ToggleGrid
                                                columns={1}
                                                items={adv_security_data_toggle.map((item) => ({
                                                    key: item.id,
                                                    label: item.name,
                                                    tooltip: item.tooltip,
                                                    tooltipPosition: item.position
                                                }))}
                                                valueMap={Object.fromEntries(
                                                    adv_security_data_toggle.map((item) => [
                                                        item.id,
                                                        !!(enabledSettings[field]?.values &&
                                                            Object.values(enabledSettings[field].values).includes(item.id)),
                                                    ])
                                                )}
                                                onChange={(key, val) => advancedCheckbox(key, val, field)}
                                            />
                                        </NxPanelGroup>
                                        <NxPanelGroup title={__('Headers', 'nexter-extension')}>
                                            {adv_security_data_select.map((item) => (
                                                <NxPanelRow key={item.id} label={item.name} description={item.tooltip} stacked>
                                                    <Dropdown
                                                        options={Object.entries(item.options).map(([id, name]) => ({ label: name, value: id }))}
                                                        value={enabledSettings[field]?.values?.[item.id] ?? (item.id === 'iframe_security' ? 'disabled' : '')}
                                                        onChange={(val) => updateAdvanceSecurityOption(item.id, val)}
                                                        ariaLabel={item.name}
                                                    />
                                                </NxPanelRow>
                                            ))}
                                        </NxPanelGroup>
                                        <NxPanelGroup title={__('More protection', 'nexter-extension')}>
                                            <ToggleGrid
                                                columns={1}
                                                items={adv_security_data_toggle2.map((item) => ({
                                                    key: item.id,
                                                    label: item.name,
                                                    tooltip: item.tooltip,
                                                    isPro: ! nxtext_ajax_object.pro && !! item.isPro,
                                                    tooltipPosition: item.position
                                                }))}
                                                valueMap={Object.fromEntries(
                                                    adv_security_data_toggle2.map((item) => [
                                                        item.id,
                                                        !!(enabledSettings[field]?.values &&
                                                            Object.values(enabledSettings[field].values).includes(item.id) &&
                                                            ((nxtext_ajax_object.pro && item.isPro) || !item.isPro)),
                                                    ])
                                                )}
                                                onChange={(key, val) => handleAdvanceSecurityProToggle(key, val)}
                                            />
                                        </NxPanelGroup>
                                    </>
                                )}

                                {field === 'captcha-security' && (
                                    <>
                                        <NxPanelGroup>
                                            <NxPanelRow label={__('Provider', 'nexter-extension')} stacked>
                                                <NxSegmented
                                                    className="nxt_seg_fill"
                                                    ariaLabel={__('CAPTCHA provider', 'nexter-extension')}
                                                    options={[
                                                        { value: 'google', label: __('Google reCAPTCHA', 'nexter-extension') },
                                                        { value: 'cloudflare', label: __('Cloudflare Turnstile', 'nexter-extension') },
                                                    ]}
                                                    value={captchaType}
                                                    onChange={(val) => {
                                                        const updatedSettings = { ...enabledSettings };
                                                        updatedSettings[field].values.captcha_type = val;
                                                        setEnabledSettings(updatedSettings);
                                                    }}
                                                />
                                            </NxPanelRow>
                                        </NxPanelGroup>
                                        <NxPanelGroup title={__('Keys', 'nexter-extension')}>
                                            <NxField
                                                label={__('Site Key', 'nexter-extension')}
                                                htmlFor="captcha-site-key"
                                                tooltip={isGoogleCaptcha ? __('Add Google reCAPTCHA Site Key.', 'nexter-extension') : __('Add Cloudflare Turnstile reCAPTCHA Site Key.', 'nexter-extension')}
                                            >
                                                <input
                                                    id="captcha-site-key"
                                                    type="text"
                                                    className="nx-input"
                                                    value={enabledSettings[field]?.values?.[isGoogleCaptcha ? 'siteKey' : 'turnSiteKey'] || ''}
                                                    placeholder={isGoogleCaptcha ? __('Please Enter Site Key', 'nexter-extension') : __('Please Enter Turnstile Site Key', 'nexter-extension')}
                                                    onChange={(e) => {
                                                        const updatedSettings = { ...enabledSettings };
                                                        updatedSettings[field].values[isGoogleCaptcha ? 'siteKey' : 'turnSiteKey'] = e.target.value;
                                                        setEnabledSettings(updatedSettings);
                                                    }}
                                                />
                                            </NxField>
                                            <NxField
                                                label={__('Secret Key', 'nexter-extension')}
                                                htmlFor="captcha-secret-key"
                                                tooltip={isGoogleCaptcha ? __('Add Google reCAPTCHA Secret Key.', 'nexter-extension') : __('Add Cloudflare Turnstile reCAPTCHA Secret Key.', 'nexter-extension')}
                                                hint={
                                                    <>
                                                        {__('The Generate Site Key and Secret key', 'nexter-extension')}{' '}
                                                        {/* nx-link, not nx-btn--link: this sits inside a
                                                            sentence, and the button keeps its own font size
                                                            and inline-flex box, which broke the line. */}
                                                        <a
                                                            className="nx-link"
                                                            href={isGoogleCaptcha ? 'https://www.google.com/recaptcha/admin/create#list' : 'https://dash.cloudflare.com/?to=%2F:account%2Fturnstile'}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            {isGoogleCaptcha ? __('Google reCAPTCHA', 'nexter-extension') : __('Cloudflare Turnstile dashboard', 'nexter-extension')}
                                                        </a>
                                                    </>
                                                }
                                            >
                                                <input
                                                    id="captcha-secret-key"
                                                    type="text"
                                                    className="nx-input"
                                                    value={enabledSettings[field]?.values?.[isGoogleCaptcha ? 'secretKey' : 'turnSecretKey'] || ''}
                                                    placeholder={isGoogleCaptcha ? __('Please Enter Secret Key', 'nexter-extension') : __('Please Enter Turnstile Secret Key', 'nexter-extension')}
                                                    onChange={(e) => {
                                                        const updatedSettings = { ...enabledSettings };
                                                        updatedSettings[field].values[isGoogleCaptcha ? 'secretKey' : 'turnSecretKey'] = e.target.value;
                                                        setEnabledSettings(updatedSettings);
                                                    }}
                                                />
                                            </NxField>
                                        </NxPanelGroup>
                                        {captcha_options.map((section, sectionIndex) => {
                                            /* Sections other than the two wired up are not
                                               built yet, and WooCommerce needs the plugin;
                                               both say so beside the heading rather than
                                               leaving a row of dead switches unexplained. */
                                            const isSoon = section.name !== 'formType' && section.name !== 'nexter_recaptcha_woo';
                                            const needsWoo = section.name === 'nexter_recaptcha_woo' && !woocommerce_exists;

                                            return (
                                                <NxPanelGroup
                                                    key={sectionIndex}
                                                    title={section.title}
                                                    actions={
                                                        <>
                                                            {isSoon && <span className="nx-badge nx-badge--sm nx-badge--warning">{__('Coming Soon', 'nexter-extension')}</span>}
                                                            {needsWoo && <span className="nx-badge nx-badge--sm">{__('NOT INSTALLED', 'nexter-extension')}</span>}
                                                        </>
                                                    }
                                                >
                                                    {section.checkboxes.flat().map(({ id, label, disabled, locked }) => (
                                                        <NxPanelRow
                                                            key={id}
                                                            label={label}
                                                            disabled={disabled || !!locked}
                                                            control={locked
                                                                ? <span className="nx-badge nx-badge--sm nx-badge--primary">{__('PRO', 'nexter-extension')}</span>
                                                                : <Toggle
                                                                    id={`captcha-${id}`}
                                                                    label={'string' === typeof label ? label : id}
                                                                    disabled={!!disabled}
                                                                    checked={!!(enabledSettings[field]?.values?.formType?.includes(id))}
                                                                    onChange={(checked) => handleCaptchaFormCheckbox(id, checked, field)}
                                                                />
                                                            }
                                                        />
                                                    ))}
                                                </NxPanelGroup>
                                            );
                                        })}
                                    </>
                                )}

                                {isProPanel(field) && (
                                    <ProPanel module={field} values={enabledSettings[field]?.values} onChange={(values) => handleProPanelChange(field, values)} />
                                )}

                                {field === 'custom-login' && (
                                    <NxPanelGroup>
                                        <Field label={__('Change WP Admin Login Path', 'nexter-extension')} tooltip={__('Add the custom login path.', 'nexter-extension')} htmlFor="WPloginPath" tooltipPosition="bottom">
                                            <Input
                                                id="WPloginPath"
                                                type="text"
                                                className="nxp-w-full"
                                                placeholder={__('Please enter your custom path e.g. new-login-page', 'nexter-extension')}
                                                value={enabledSettings[field]?.values?.custom_login_url || ''}
                                                onChange={(e) => {
                                                    const updatedSettings = { ...enabledSettings };
                                                    if (updatedSettings[field]) {
                                                        updatedSettings[field].values.custom_login_url = e.target.value;
                                                    }
                                                    setEnabledSettings(updatedSettings);
                                                }}
                                            />
                                        </Field>
                                        <Field label={__('Login URL Behaviour', 'nexter-extension')} tooltip={__('Set the action for the old login URL.', 'nexter-extension')} htmlFor="nxt_login_behaviour">
                                            <Dropdown
                                                className="nxp-w-full"
                                                options={Object.entries(login_behaviour).map(([id, name]) => ({ label: name, value: id }))}
                                                value={enabledSettings[field]?.values?.disable_login_url_behavior || 'message'}
                                                onChange={(val) => {
                                                    const updatedSettings = { ...enabledSettings };
                                                    if (updatedSettings[field]) {
                                                        updatedSettings[field].values.disable_login_url_behavior = val;
                                                    }
                                                    setEnabledSettings(updatedSettings);
                                                }}
                                            />
                                        </Field>
                                        {enabledSettings[field]?.values?.disable_login_url_behavior === 'custom_url' && (
                                            <Field label={__('Redirect URL', 'nexter-extension')} tooltip={__('Send visitors who hit the old login URL to this page instead — e.g. your own front-end login page. Enter a slug (member-login) or a full URL on this site. Must stay on this site.', 'nexter-extension')} htmlFor="nxt-login-redirect-url">
                                                <Input
                                                    id="nxt-login-redirect-url"
                                                    className="nxp-w-full"
                                                    placeholder={__('member-login', 'nexter-extension')}
                                                    value={enabledSettings[field]?.values?.login_redirect_url || ''}
                                                    onChange={(e) => {
                                                        const updatedSettings = { ...enabledSettings };
                                                        if (updatedSettings[field]) {
                                                            updatedSettings[field].values.login_redirect_url = e.target.value;
                                                        }
                                                        setEnabledSettings(updatedSettings);
                                                    }}
                                                />
                                            </Field>
                                        )}
                                        {enabledSettings[field]?.values?.disable_login_url_behavior === 'message' && (
                                            <Field label={__('Custom Message', 'nexter-extension')} tooltip={__('Display a custom message for users accessing the old login URL.', 'nexter-extension')} htmlFor="custom-login-message">
                                                <Textarea
                                                    id="custom-login-message"
                                                    className="nxp-w-full"
                                                    rows={5}
                                                    value={enabledSettings[field]?.values?.login_page_message || ''}
                                                    onChange={(e) => {
                                                        const updatedSettings = { ...enabledSettings };
                                                        if (updatedSettings[field]) {
                                                            updatedSettings[field].values.login_page_message = e.target.value;
                                                        }
                                                        setEnabledSettings(updatedSettings);
                                                    }}
                                                />
                                            </Field>
                                        )}
                                    </NxPanelGroup>
                                )}

                                {field === 'svg-upload' && (
                                    <NxPanelGroup title={__('Roles allowed to upload SVG', 'nexter-extension')}>

                                    <ToggleGrid
                                        columns={3}
                                        className="nxp-w-full"
                                        items={roleToggleItems}
                                        valueMap={Object.fromEntries(
                                            roleToggleItems.map(({ key }) => [
                                                key,
                                                !!(enabledSettings[field]?.values?.includes(key)),
                                            ])
                                        )}
                                        onChange={(key, val) => {
                                            const updatedSettings = { ...enabledSettings };
                                            if (!Array.isArray(updatedSettings[field].values)) {
                                                updatedSettings[field].values = [];
                                            }
                                            const index = updatedSettings[field].values.indexOf(key);
                                            if (val && index === -1) {
                                                updatedSettings[field].values.push(key);
                                            } else if (!val && index !== -1) {
                                                updatedSettings[field].values.splice(index, 1);
                                            }
                                            setEnabledSettings(updatedSettings);
                                        }}
                                    />
                                    </NxPanelGroup>
                                )}

                                {field === 'limit-login-attempt' && (
                                    <>
                                        {viewLoginData === false ? (
                                            <>
                                                <NxPanelGroup title={__('Lockout', 'nexter-extension')}>
                                                    <NxPanelRow
                                                        label={__('Failed attempts allowed', 'nexter-extension')}
                                                        description={__('Lockout for 15 minutes after this many failed logins.', 'nexter-extension')}
                                                        control={
                                                            <Input
                                                                type="number"
                                                                min={1}
                                                                max={10}
                                                                step={1}
                                                                className="nx-input--sm nxt_num"
                                                                aria-label={__('Failed attempts allowed', 'nexter-extension')}
                                                                value={enabledSettings[field].values.failed_login}
                                                                onChange={(e) => {
                                                                    const updatedSettings = { ...enabledSettings };
                                                                    if (updatedSettings[field]) {
                                                                        updatedSettings[field].values.failed_login = e.target.value;
                                                                    }
                                                                    setEnabledSettings(updatedSettings);
                                                                }}
                                                            />
                                                        }
                                                    />
                                                    <NxPanelRow
                                                        label={__('Lockouts allowed', 'nexter-extension')}
                                                        description={__('After this many lockouts, logins are blocked for 30 minutes.', 'nexter-extension')}
                                                        control={
                                                            <Input
                                                                type="number"
                                                                min={1}
                                                                max={10}
                                                                step={1}
                                                                className="nx-input--sm nxt_num"
                                                                aria-label={__('Lockouts allowed', 'nexter-extension')}
                                                                value={enabledSettings[field].values.lockout_login}
                                                                onChange={(e) => {
                                                                    const updatedSettings = { ...enabledSettings };
                                                                    if (updatedSettings[field]) {
                                                                        updatedSettings[field].values.lockout_login = e.target.value;
                                                                    }
                                                                    setEnabledSettings(updatedSettings);
                                                                }}
                                                            />
                                                        }
                                                    />
                                                </NxPanelGroup>
                                                <NxPanelGroup title={__('IP detection', 'nexter-extension')}>
                                                    <Field
                                                        label={__('Never Block IP Addresses', 'nexter-extension')}
                                                        tooltip={__('Enter each IPv4 or IPv6 address on a new line.', 'nexter-extension')}
                                                        htmlFor="ip_address_list"
                                                    >
                                                        <Textarea
                                                            id="ip_address_list"
                                                            className="nxp-w-full"
                                                            rows={2}
                                                            placeholder={__('e.g. 103.250.148.152', 'nexter-extension')}
                                                            value={enabledSettings[field]?.values?.ip_address_list || ''}
                                                            onChange={(e) => {
                                                                const updatedSettings = { ...enabledSettings };
                                                                if (updatedSettings[field]) {
                                                                    updatedSettings[field].values.ip_address_list = e.target.value;
                                                                }
                                                                setEnabledSettings(updatedSettings);
                                                            }}
                                                        />
                                                    </Field>
                                                    <Field
                                                    label={__('Detect IP from Specific Header', 'nexter-extension')}
                                                    tooltip={__('Use HTTP_X_FORWARDED_FOR IP if behind proxy; leave blank for default detection', 'nexter-extension')}
                                                    htmlFor="header_override"
                                                >
                                                    <Input
                                                        id="header_override"
                                                        type="text"
                                                        className="nxp-w-full"
                                                        value={enabledSettings[field]?.values?.header_override || ''}
                                                        onChange={(e) => {
                                                            const updatedSettings = { ...enabledSettings };
                                                            if (updatedSettings[field]) {
                                                                updatedSettings[field].values.header_override = e.target.value;
                                                            }
                                                            setEnabledSettings(updatedSettings);
                                                        }}
                                                    />
                                                </Field>
                                                </NxPanelGroup>
                                                <button type="button" className="nx-btn nx-btn--secondary nx-btn--sm nxt_block_btn" onClick={() => setviewLoginData(true)}>
                                                    {__('View Logs', 'nexter-extension')}
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button type="button" className="nx-btn nx-btn--ghost nx-btn--sm nxt_disclosure" onClick={() => setviewLoginData(false)}>
                                                    <NxIcon.arrowLeft size={16} />
                                                    <span className="nx-btn__label">{__('Back', 'nexter-extension')}</span>
                                                </button>
                                                {processLoginData ? (
                                                    <div className="nxp-flex-center nxp-w-full nxp-py-20">
                                                        <Spinner />
                                                    </div>
                                                ) : (
                                                    <LoginAttemptTable data={loginData} />
                                                )}
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
        </>
    );

    return (
        <div className="nxp-flex nxp-flex-col nxt_page">
            <div className="nxt_page_head">
                <div className="nxp-section-cover nxp-flex-between nxt_page_titlebar">
                    <h3 className="nxp-subheading">{__('Security', 'nexter-extension')}</h3>
                </div>
            </div>
            <div className="nxt_page_body">
            <NxFeatureGrid>
                {SecurityData.map((setting) => (
                    <NxFeatureCard
                        key={setting.key}
                        icon={SECURITY_ICONS[setting.key] || FALLBACK_ICON}
                        title={setting.name}
                        description={setting.tooltip}
                        isEnabled={(enabledSettings && enabledSettings[setting.key]?.switch === true && ((nxtext_ajax_object.pro && setting.isPro) || !setting.isPro))}
                        isLocked={!extensionInstall || (!nxtext_ajax_object.pro && !!setting.isPro)}
                        onUpgradeClick={() => {
                            if (!extensionInstall) { setIsPopupExtensionInstall((prev) => !prev); }
                            else { setIsPopupProVisible((prev) => !prev); }
                        }}
                        planLabel={
                            !nxtext_ajax_object.pro && setting.isPro
                                ? __('PRO', 'nexter-extension')
                                : (!nxtext_ajax_object.pro && setting.isFreemium ? __('Freemium', 'nexter-extension') : '')
                        }
                        badge={setting.isNew ? __('NEW', 'nexter-extension') : ''}
                        onChange={(e) => {(extensionInstall && ((!setting.isPro) || (nxtext_ajax_object.pro && setting.isPro))) ? handleCheckboxChange(e, setting.key, 'security') : ''}}
                        onSettingsClick={() => {
                            if (!extensionInstall) { setIsPopupExtensionInstall((prev) => !prev); }
                            else if (!nxtext_ajax_object.pro && setting.isPro) { setIsPopupProVisible((prev) => !prev); }
                            else { handleOpenPopup(setting); }
                        }}
                        docsHref={setting.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on') ? setting.doclink : ''}
                        docsLabel={__('Read Docs', 'nexter-extension')}
                    />
                ))}
                <CookieConsent onBeforeOpen={() => { if (isPopupVisible) handleClosePopup(); }} />
            </NxFeatureGrid>

            <NxSidePanel
                open={!!usesSidePanel}
                title={popupData?.name}
                byline={popupData?.popDesc}
                onClose={handleClosePopup}
                footer={
                    <NxPanelFooter
                        docHref={(popupData?.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on')) ? popupData.doclink : ''}
                        docLabel={__('Read How it Works', 'nexter-extension')}
                        onSave={(e) => handlePopupSave(e, popupData.key)}
                        saveLabel={__('Save', 'nexter-extension')}
                    />
                }
            >
                {usesSidePanel && renderSettingFields()}
            </NxSidePanel>
            </div>

            {isPopupProVisible &&
                <ProNotice isPopupVisible={isPopupProVisible} setIsPopupVisible={setIsPopupProVisible} />
            }
            {isPopupExtensionInstall &&
                <ExtensionInstallPopup isPopupExtensionInstall={isPopupExtensionInstall} setIsPopupExtensionInstall={setIsPopupExtensionInstall} />
            }
        </div>
    )

}

export default Security;