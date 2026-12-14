import React, { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { nxtdash_save_data, nxtdash_install_theme, nxtdash_fetch_api } from '../../apicall';
import { Toggle } from '../../components/nx-controls';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import { iconFor } from '../../components/nx-icons';
import ThemeInstallPrompt from './theme_install_prompt';
import './theme_customizer.scss';

var activateTheme = nxtext_ajax_object?.dashData?.nexterThemeActive || false;
var nexterCustLink = nxtext_ajax_object?.dashData?.nexterCustLink || '';
const adminLink = nxtext_ajax_object?.adminUrl || '';

var Theme_cstm_crds = [
    {
        key: 'theme-performance',
        name: __('Nexter Theme Optimization Controls', 'nexter-extension'),
        crd_desc: __('Enable or disable core theme features to match your design needs.', 'nexter-extension'),
        popDesc: __('Enable or disable core theme features to match your design needs.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/nexter-theme-optimization-controls/",
        doclink: "https://nexterwp.com/docs/nexter-theme-optimization-controls/",
        formField: { key: 'theme-performance', label: __('Theme Performance', 'nexter-extension') },
    },
    {
        name: __('Global Color Palette', 'nexter-extension'),
        crd_desc: __('Manage the overall color scheme of your site using theme.json color palette, ensuring a consistent look across all elements.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/add-global-color-in-wordpress-with-nexter/",
        cust_link: nexterCustLink + "?autofocus[panel]=panel-styling-colors"
    },
    {
        name: __('Global Colors', 'nexter-extension'),
        crd_desc: __('Manage the overall color scheme of your site, ensuring a consistent look across all elements.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/styling-colors-option/",
        cust_link: nexterCustLink + "?autofocus[panel]=panel-styling-colors"
    },
    {
        name: __('Global Typography', 'nexter-extension'),
        crd_desc: __('Set your site’s default fonts and styles to maintain a uniform typography throughout.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/typography-options/",
        cust_link: nexterCustLink + "?autofocus[section]=section-general-typo"
    },
    {
        name: __('Site Logo & Favicon', 'nexter-extension'),
        crd_desc: __('Set your website logo and favicon.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/nexter-customiser-settings-explained/",
        cust_link: nexterCustLink + "?autofocus[section]=title_tagline"
    },
    {
        name: __('Blog Settings', 'nexter-extension'),
        crd_desc: __('Customize the layout and appearance of your blog posts and archive pages.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/customise-single-blog-post/",
        cust_link: nexterCustLink + "?autofocus[panel]=panel-blog-layout"
    },
    {
        name: __('Container Settings', 'nexter-extension'),
        crd_desc: __('Set the width and structure of your content areas to create a responsive and visually clean layout.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/enhance-appearance-with-general-settings/#Container",
        cust_link: nexterCustLink + "?autofocus[section]=section-site-layout-container"
    },
    {
        name: __('Header Settings', 'nexter-extension'),
        crd_desc: __('Enable or disable the default theme header.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/enhance-appearance-with-general-settings/#Header",
        cust_link: nexterCustLink + "?autofocus[section]=section-header-mode"
    },
    {
        name: __('Footer Settings', 'nexter-extension'),
        crd_desc: __('Enable or disable the default theme footer.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/enhance-appearance-with-general-settings/#Footer",
        cust_link: nexterCustLink + "?autofocus[section]=section-footer-mode"
    },
    {
        name: __('Body Style', 'nexter-extension'),
        crd_desc: __('Control the background and overall look of the main body of your site.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/enhance-appearance-with-general-settings/#Body-Style",
        cust_link: nexterCustLink + "?autofocus[section]=section-body-style"
    },
    {
        name: __('Selection Text Color', 'nexter-extension'),
        crd_desc: __('Change the highlight color when users select text on your site for a more personalized experience.', 'nexter-extension'),
        read_link: "https://nexterwp.com/docs/enhance-appearance-with-general-settings/#Select-Text-Color",
        cust_link: nexterCustLink + "?autofocus[section]=section-selected-text-style"
    },
];


var theme_perfomance_opt = [
    {
        name: __('Disable Theme Container', 'nexter-extension'),
        id: 'container_css',
        tooltip: __('Disable container settings from theme customizer.', 'nexter-extension'),
        bottom : true
    },
    {
        name: __('Disable Theme Header Footer', 'nexter-extension'),
        id: 'header_footer_css',
        tooltip: __('Disable theme header and footer from theme customizer.', 'nexter-extension'),
        bottom : true
    },
    {
        name: __('Disable Reset CSS', 'nexter-extension'),
        id: 'reset_min_css',
        tooltip: __('Remove reset CSS.', 'nexter-extension'),
        bottom : true
    },
    {
        name: __('Disable Theme Sidebar', 'nexter-extension'),
        id: 'sidebar_css',
        tooltip: __('Disable sidebar settings from theme customizer.', 'nexter-extension'),
        bottom : true
    },
    {
        name: __('Disable Theme CSS', 'nexter-extension'),
        id: 'theme_min_css',
        tooltip: __('Remove the default theme CSS', 'nexter-extension')
    },
    {
        name: __('Disable Theme Woo CSS', 'nexter-extension'),
        id: 'woocommerce_min_css',
        tooltip: __('Remove the WooCommerce CSS added by theme.', 'nexter-extension')
    },
    {
        name: __('Disable Skip Link', 'nexter-extension'),
        id: 'skip_link',
        tooltip: __('Remove the "Skip to content" link.', 'nexter-extension')
    },
]

/* The optimisation switches, split by what each one takes away. */
const THEME_PERF_GROUPS = [
    { title: __('Stylesheets', 'nexter-extension'), ids: ['theme_min_css', 'reset_min_css', 'woocommerce_min_css'] },
    { title: __('Layout features', 'nexter-extension'), ids: ['container_css', 'header_footer_css', 'sidebar_css'] },
    { title: __('Accessibility', 'nexter-extension'), ids: ['skip_link'] },
];

const ThemeCustomizer = () => {

    const [enabledSettings, setEnabledSettings] = useState(() => {
        let themeSettings = nxtext_ajax_object?.dashData?.nxtThemeSetting || {};
    
        // Initialize the settings object
        const defaultSettings = {
            'theme-performance': {
                switch: themeSettings.switch ? themeSettings.switch : false,
                values: {
                    container_css : 0,
                    header_footer_css : 0,
                    reset_min_css : 0,
                    sidebar_css : 0,
                    theme_min_css : 0,
                    woocommerce_min_css : 0,
                    skip_link : 0
                }
            }
        };
    
        // Check if keys are present and merge with defaults
        if (!themeSettings || !themeSettings['values']) {
            themeSettings = defaultSettings['theme-performance'];
        }else if(themeSettings && themeSettings['switch'] === undefined){
            themeSettings['switch'] = defaultSettings['theme-performance']['switch']
        }

        return {
            ...themeSettings,
        };
    });

    const [nexterThemeIntall, setNexterThemeIntall] = useState(nxtext_ajax_object?.dashData?.nexterThemeIntall || false);
    const [installingTheme, setInstallingTheme] = useState(false);

    const installNxtTheme = (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('action', 'nexter_ext_theme_install');
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        formData.append('slug', 'nexter');
        
        nxtdash_install_theme(e, formData, setNexterThemeIntall, setInstallingTheme);
    }

    const tooltipSVG = <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12.48 7A5.48 5.48 0 1 1 1.52 7 5.48 5.48 0 0 1 12.48 7z" stroke="#1A1A1A" strokeWidth="0.705882" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 9.333V7" stroke="#1A1A1A" strokeWidth="0.705882" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 4.666h.006" stroke="#1A1A1A" strokeWidth="0.705882" strokeLinecap="round" strokeLinejoin="round" /></svg>

    const features = [
        __("Bare-minimum core — no unnecessary code or hidden bloat", 'nexter-extension'),
        __("Lightning-fast performance with clean, optimized markup", 'nexter-extension'),
        __("Fully compatible with Gutenberg, Elementor & major builders", 'nexter-extension'),
        __("Built for SEO & Core Web Vitals from the ground up", 'nexter-extension'),
        __("A reliable base for any type of WordPress site — simple or complex", 'nexter-extension'),
    ];

    const [extType, setExtType] = useState('');
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [popupData, setPopupData] = useState(null);
    const [popupInputValue, setPopupInputValue] = useState({});

    const handleOpenPopup = (data) => {
        setExtType(data.key)
        setPopupData(data);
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
    };

    const handleCheckboxChange = (e) => {
        const updateSwitch = { ...enabledSettings }
        // Ensure the key exists with proper structure
        if (!updateSwitch) {
            updateSwitch = { switch: false, values: [] };
        }
        updateSwitch['switch'] = e.target.checked
        setEnabledSettings(updateSwitch)
        
        const formData = new FormData();
        formData.append('action', 'nexter_theme_settings_save');
        formData.append('themeopt', JSON.stringify(updateSwitch)); 
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        nxtdash_fetch_api(formData)
    };

    const handleCheckbox = (key, val) => {
        const updatedSettings = { ...enabledSettings };
        // Ensure updatedSettings.values exists as an object
        if(!updatedSettings?.values){
            updatedSettings.values = updatedSettings?.values || {};
        }

        // Get the current key being toggled
        updatedSettings.values[key] = val ===true ? 1 : 0;
        setEnabledSettings(updatedSettings);
    };
    
    const handlePopupSave = (e) => {
        const formData = new FormData();
        formData.append('action', 'nexter_theme_settings_save');
        formData.append('themeopt', JSON.stringify(enabledSettings)); 
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);

        nxtdash_save_data(e, formData)
    };

    return (
        <>
            <NxPage title={!activateTheme ? __('Nexter Theme', 'nexter-extension') : __('Theme Customizer', 'nexter-extension')}>
                <div className={ !activateTheme ? 'nxt_theme_preview nxp-relative' : undefined }>
                    <div className={ !activateTheme ? 'nxt_theme_preview__grid' : undefined } inert={ !activateTheme ? '' : undefined } aria-hidden={ !activateTheme || undefined }>
                    <NxFeatureGrid>
                        {Theme_cstm_crds.map((item) => (
                            <NxFeatureCard
                                key={item.key || item.name}
                                icon={iconFor(item.key)}
                                title={item.name}
                                description={item.crd_desc}
                                isEnabled={!item.cust_link ? enabledSettings?.switch || false : true}
                                onChange={!item.cust_link ? (e) => handleCheckboxChange(e) : undefined}
                                hideConfigure={!!item.cust_link}
                                onSettingsClick={!item.cust_link ? () => handleOpenPopup(item) : undefined}
                                manageHref={item.cust_link || undefined}
                                manageLabel={__('Customize', 'nexter-extension')}
                                docsHref={(item.read_link && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on')) ? (item.read_link || 'https://nexterwp.com/nexter-theme/?utm_source=wpbackend&utm_medium=theme&utm_campaign=nextersettings') : ''}
                                docsLabel={__('Read Docs', 'nexter-extension')}
                            />
                        ))}
                    </NxFeatureGrid>
                    </div>
                    { !activateTheme &&
                        <ThemeInstallPrompt
                            title={__('Start With the Lightest, Fastest Foundation for Your Website', 'nexter-extension')}
                            description={__('Nexter Theme gives you a rock-solid, super-clean base to build on — no heavy CSS frameworks, no bloated JavaScript, just a minimal, performance-first theme that keeps your site fast and stable while you design freely with Gutenberg or your favorite tools.', 'nexter-extension')}
                            features={features}
                            installed={nexterThemeIntall}
                            installing={installingTheme}
                            onInstall={installNxtTheme}
                            activateHref={`${adminLink}themes.php?theme=nexter`}
                            exploreHref="https://nexterwp.com/nexter-theme/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings"
                        />
                    }
                </div>
            </NxPage>
            { activateTheme &&
                <>
                {isPopupVisible &&
                    <Modal
                        open={isPopupVisible}
                        title={popupData.name}
                        byline={popupData.popDesc}
                        onClose={handleClosePopup}
                        footer={
                            <NxPanelFooter
                                docHref={(popupData.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on')) ? popupData.doclink : ''}
                                docLabel={__('Read How it Works', 'nexter-extension')}
                                onSave={handlePopupSave}
                                saveLabel={__('Save', 'nexter-extension')}
                            />
                        }
                    >
                        <div className="nxt_panel_stack">
                            {THEME_PERF_GROUPS.map((group) => (
                                <NxPanelGroup key={group.title} title={group.title}>
                                    {group.ids.map((id) => theme_perfomance_opt.find((item) => item.id === id)).filter(Boolean).map((item) => (
                                        <NxPanelRow
                                            key={item.id}
                                            label={item.name}
                                            description={item.tooltip}
                                            control={
                                                <Toggle
                                                    id={`theme-performance-${item.id}`}
                                                    label={item.name}
                                                    checked={!!enabledSettings?.values?.[item.id]}
                                                    onChange={(val) => handleCheckbox(item.id, val)}
                                                />
                                            }
                                        />
                                    ))}
                                </NxPanelGroup>
                            ))}
                        </div>
                    </Modal>
                }
                </>
            }
        </>

    )
}


export default ThemeCustomizer;
