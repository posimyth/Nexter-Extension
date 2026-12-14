import { displayName } from '../../wl-names';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
var plugin_url = nxtext_ajax_object.nxtex_url;
import NxPage, { NxSection } from '../../components/nx-page';
import { NxIcon } from '../../components/nx-ui-icons';

var activateTheme = nxtext_ajax_object?.dashData?.nexterThemeActive || false;
var nexterThemeDet = nxtext_ajax_object?.dashData?.nexterThemeDet || false;

import { nxtdash_install_plugin, nxtdash_install_theme  } from '../../apicall';

const proData = [
    {
        key : 'the-plus-addons-for-block-editor',
        name: __('Nexter Blocks', 'nexter-extension'),
        url: 'https://nexterwp.com/nexter-blocks/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/nexter-blocks-square.svg',
        desc: __('120+ Gutenberg blocks and 1000+ ready-made templates.', 'nexter-extension'),
    },
    {
        key : 'nexter-extension',
        name: __('Nexter Extension', 'nexter-extension'),
        url: 'https://nexterwp.com/nexter-extension/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/nexter-extension-square.svg',
        desc: __('50+ site tools: performance, security, SEO and more.', 'nexter-extension'),
    },
    {
        key : 'nexter-theme',
        name: __('Nexter WP Theme', 'nexter-extension'),
        url: 'https://nexterwp.com/nexter-theme/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/nexter-theme-square.png',
        desc: __('Lightweight block theme built to pair with Nexter.', 'nexter-extension'),
    },
    {
        key : 'the-plus-addons-for-elementor-page-builder',
        name: __('The Plus Addons for Elementor', 'nexter-extension'),
        url: 'https://theplusaddons.com/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/tpae-square.svg',
        desc: __('120+ widgets and extensions for Elementor.', 'nexter-extension'),
    },
    {
        key : 'wdesignkit',
        name: __('WDesignKit', 'nexter-extension'),
        url: 'https://wdesignkit.com/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/wdesignkit-square.svg',
        desc: __('Templates, widgets and cloud storage for your designs.', 'nexter-extension'),
    },
    {
        key : 'uichemy',
        name: __('UiChemy', 'nexter-extension'),
        url: 'https://uichemy.com/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/uichemy-square.png',
        desc: __('Convert Figma, prompts and AI builds to Elementor, Gutenberg and Bricks.', 'nexter-extension'),
    },
    {
        key : 'sticky-header-effects-for-elementor',
        name: __('Sticky Header Effects for Elementor', 'nexter-extension'),
        url: 'https://stickyheadereffects.com/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
        img: plugin_url + 'assets/svg/products/sticky-header-effects-square.svg',
        desc: __('Sticky and transparent headers with blur, shrink and hide-on-scroll effects.', 'nexter-extension'),
    },
];

const MoreProducts = () => {

    const Navigate = useNavigate();

    useEffect(() => {
        if ((nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && nxtext_ajax_object?.dashData?.whiteLabel?.nxt_plugin_ads == 'on') {
            Navigate('/');
        }
    }, [nxtext_ajax_object?.dashData?.whiteLabel?.nxt_plugin_ads]);

    const [nexterThemeIntall, setNexterThemeIntall] = useState(nxtext_ajax_object?.dashData?.nexterThemeIntall || false);
    const [themeInstalling, setThemeInstalling] = useState(false);
    const [installingSlug, setInstallingSlug] = useState(null);

    const [nxtOtherPluginInstall, setNxtOtherPluginInstall] = useState(() => ({
        'the-plus-addons-for-block-editor': {'active': nxtext_ajax_object?.dashData?.tpgbactivate || false, 'install' : nxtext_ajax_object.dashData.nexterBlock || false},
        'the-plus-addons-for-elementor-page-builder': {'active': nxtext_ajax_object?.dashData?.tpaeactive || false, 'install' : nxtext_ajax_object?.dashData?.tpaeAddon || false},
        'nexter-extension': {'active': nxtext_ajax_object?.dashData?.extensionactivate || false, 'install' : nxtext_ajax_object.dashData.extensioninstall || false},
        'wdesignkit': {'active': nxtext_ajax_object?.dashData?.wdkactive || false, 'install' : nxtext_ajax_object.dashData.wdkPlugin || false},
        'uichemy': {'active': nxtext_ajax_object?.dashData?.uichemyactive || false, 'install' : nxtext_ajax_object.dashData.uichemy || false},
        'sticky-header-effects-for-elementor': {'active': nxtext_ajax_object?.dashData?.sheactive || false, 'install' : nxtext_ajax_object.dashData.sheAddon || false},
    }));

    const installNxtTheme = (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('action', 'nexter_ext_theme_install');
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        formData.append('slug', 'nexter');
        
        nxtdash_install_theme(e, formData, setNexterThemeIntall, setThemeInstalling);
    }

    const installNxtPlugin = (e, slug) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('action', 'nexter_ext_plugin_install');
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        formData.append('slug', slug);
        
        nxtdash_install_plugin(e, formData, slug, setNxtOtherPluginInstall, 'more_products', setInstallingSlug);
    }

    /* Installed products and the rest are listed apart, so the screen reads
       as "what you have" and "what else there is" rather than one mixed list. */
    const isInstalled = (obj) => ('nexter-theme' === obj.key
        ? !!(activateTheme && nexterThemeIntall)
        : !!nxtOtherPluginInstall[obj.key]?.install);

    const installed = proData.filter(isInstalled);
    const available = proData.filter((obj) => !isInstalled(obj));

    const stateFor = (obj) => {
        if (isInstalled(obj)) {
            return (
                <span className="nx-badge nx-badge--success nxt_product__state">
                    <NxIcon.check size={14} />
                    {__('Activated', 'nexter-extension')}
                </span>
            );
        }
        if ('nexter-theme' === obj.key) {
            if (!activateTheme && (nexterThemeIntall || nexterThemeIntall == 'available')) {
                return <a className="nx-btn nx-btn--secondary nx-btn--sm" href={nexterThemeDet} target='_blank' rel="noopener noreferrer">{__('Activate', 'nexter-extension')}</a>;
            }
            return (
                <button
                    type="button"
                    className={'nx-btn nx-btn--secondary nx-btn--sm' + (themeInstalling ? ' nx-btn--loading' : '')}
                    onClick={(e) => { installNxtTheme(e); }}
                >{themeInstalling ? __('Installing…', 'nexter-extension') : __('Install', 'nexter-extension')}</button>
            );
        }
        return (
            <button
                type="button"
                className={'nx-btn nx-btn--secondary nx-btn--sm' + (installingSlug === obj.key ? ' nx-btn--loading' : '')}
                onClick={(e) => { installNxtPlugin(e, obj.key); }}
            >{nxtOtherPluginInstall[obj.key].active ? __('Activate', 'nexter-extension') : (installingSlug === obj.key ? __('Installing…', 'nexter-extension') : __('Install', 'nexter-extension'))}</button>
        );
    };

    const list = (items) => (
        <ul className="nxt_card nxt_list">
            {items.map((obj) => (
                <li className="nxt_list__row nxt_product" key={obj.key}>
                    <img src={obj.img} draggable={false} className="nxt_product__logo nxt_product__logo--square" alt="" />
                    <div className="nxt_product__text">
                        <h4 className="nxt_product__name">{displayName(obj)}</h4>
                        <p className="nxt_product__desc">{obj.desc}</p>
                    </div>
                    <div className="nxt_product__actions">
                        {stateFor(obj)}
                        <a
                            className="nx-iconbtn nx-iconbtn--sm"
                            href={obj.url}
                            target='_blank'
                            rel="nofollow noopener noreferrer"
                            aria-label={__('Learn more', 'nexter-extension') + ': ' + displayName(obj)}
                            title={__('Learn more', 'nexter-extension')}
                        >
                            <NxIcon.external size={16} />
                        </a>
                    </div>
                </li>
            ))}
        </ul>
    );

    return (
        <NxPage
            narrow
            title={__('More Products', 'nexter-extension')}
            actions={
                <a className="nx-btn nx-btn--primary nx-btn--sm" href='https://posimyth.com/' target='_blank' rel="nofollow noopener noreferrer">
                    {__('Visit official website', 'nexter-extension')}
                </a>
            }
        >
            {installed.length > 0 &&
                <NxSection
                    title={__('Installed', 'nexter-extension')}
                    description={__('POSIMYTH products already running on this site.', 'nexter-extension')}
                >
                    {list(installed)}
                </NxSection>
            }
            {available.length > 0 &&
                <NxSection
                    title={__('Available to install', 'nexter-extension')}
                    description={__('Free tools from the same team, one click away.', 'nexter-extension')}
                >
                    {list(available)}
                </NxSection>
            }
        </NxPage>
    );
}

export default MoreProducts