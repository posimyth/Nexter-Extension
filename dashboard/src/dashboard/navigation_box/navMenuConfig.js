import { hasProScreen } from '../../components/pro-panel';
import { wlName } from '../../wl-names';
import React from 'react';
import { __ } from '@wordpress/i18n';
import { TYPES as TB_TYPES, TypeIcon } from 'nxt-theme-builder/ds/tb-types';

const pluginUrl = nxtext_ajax_object?.nxtex_url || '';
const adminUrl = nxtext_ajax_object?.adminUrl || '';

/* The logo the PHP falls back to when the site has not re-branded. */
const DEFAULT_BRAND_LOGO = 'assets/svg/navbox/nexter-logo.svg';

const ActivatedCheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 11 12"><path fill="#14c38e" d="M5.086.778c-.798.076-1.404.245-2.067.579A5.7 5.7 0 0 0 .806 3.386C.421 4 .141 4.794.027 5.589a8.4 8.4 0 0 0 0 1.354c.09.634.259 1.189.52 1.72a5.1 5.1 0 0 0 1.063 1.485c.476.473.887.767 1.465 1.051a4.8 4.8 0 0 0 1.075.398 5.46 5.46 0 0 0 3.205-.153 6.7 6.7 0 0 0 1.162-.582 5.9 5.9 0 0 0 1.654-1.694c.154-.243.404-.759.505-1.045a5.45 5.45 0 0 0-.247-4.284 5.3 5.3 0 0 0-.985-1.393 5.3 5.3 0 0 0-1.53-1.113A5.3 5.3 0 0 0 5.98.785a7 7 0 0 0-.893-.007Z"/><path fill="#fff" d="M7.604 4.47c-.029.012-.759.73-1.621 1.597L4.41 7.64l-.585-.587c-.632-.632-.637-.634-.82-.598a.36.36 0 0 0-.244.245c-.035.187-.047.173.753.975.8.803.784.79.973.755.07-.012.273-.208 1.806-1.743 1.254-1.258 1.731-1.748 1.748-1.8a.34.34 0 0 0-.13-.383.41.41 0 0 0-.308-.035Z"/></svg>
);

const NavIcon = {
    home: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9.5 3H4C3.44772 3 3 3.44772 3 4V9.5C3 10.0523 3.44772 10.5 4 10.5H9.5C10.0523 10.5 10.5 10.0523 10.5 9.5V4C10.5 3.44772 10.0523 3 9.5 3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M20 3H14.5C13.9477 3 13.5 3.44772 13.5 4V9.5C13.5 10.0523 13.9477 10.5 14.5 10.5H20C20.5523 10.5 21 10.0523 21 9.5V4C21 3.44772 20.5523 3 20 3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M9.5 13.5H4C3.44772 13.5 3 13.9477 3 14.5V20C3 20.5523 3.44772 21 4 21H9.5C10.0523 21 10.5 20.5523 10.5 20V14.5C10.5 13.9477 10.0523 13.5 9.5 13.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="2" /><path d="M20 13.5H14.5C13.9477 13.5 13.5 13.9477 13.5 14.5V20C13.5 20.5523 13.9477 21 14.5 21H20C20.5523 21 21 20.5523 21 20V14.5C21 13.9477 20.5523 13.5 20 13.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="3" /></svg>
    ),
    blocks: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 3H5C3.89543 3 3 3.89543 3 5V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V5C21 3.89543 20.1046 3 19 3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M12 3V21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M21.0059 11.9941H3.00586" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    templates: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.5 9H21.5" stroke="currentColor" strokeWidth="1.5" key="0" /><path d="M8 21.5V9" stroke="currentColor" strokeWidth="1.5" key="1" /><path d="M5.5 21.5H18.5C20.1569 21.5 21.5 20.1569 21.5 18.5V5.5C21.5 3.84315 20.1569 2.5 18.5 2.5H5.5C3.84315 2.5 2.5 3.84315 2.5 5.5V18.5C2.5 20.1569 3.84315 21.5 5.5 21.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    settings: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5H10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M13 5H20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M16 12L20 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /><path d="M12 19L20 19" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="3" /><path d="M4 12L13 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="4" /><path d="M4 19H9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="5" /><path d="M10 2V8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="6" /><path d="M16 9V15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="7" /><path d="M12 16V22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="8" /></svg>
    ),
    asset: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 3L14 10H19L8 21L10 13H5L9.5 3H18Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /></svg>
    ),
    code: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 8L21 11.5L18 15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M6 8L3 11.5L6 15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M9.5 20L14.5 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    ai: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 2C15.944 6.19089 17.579 8.00412 22 9C17.8091 9.94405 15.9959 11.579 15 16C14.056 11.8091 12.421 9.99588 8 9C12.421 8.00412 14.056 6.19089 15 2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M7 12C7.71134 15.1579 9.00651 16.3257 12 17C8.84214 17.7113 7.67432 19.0065 7 22C6.28866 18.8421 4.99349 17.6743 2 17C5.15786 16.2887 6.32568 14.9935 7 12Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /></svg>
    ),
    themeBuilder: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11.5343 2.24513L4.18134 6.11508C3.46901 6.49 3.46901 7.51 4.18134 7.88492L11.5343 11.7549C11.8258 11.9083 12.1742 11.9083 12.4657 11.7549L19.8187 7.88492C20.531 7.51 20.531 6.49 19.8187 6.11508L12.4657 2.24513C12.1742 2.09169 11.8258 2.09169 11.5343 2.24513Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M3.5 11L3.45978 11.0402C2.98334 11.5167 3.10489 12.3184 3.70116 12.6322L11.5343 16.7549C11.8258 16.9084 12.1742 16.9084 12.4657 16.7549L20.2988 12.6322C20.8951 12.3184 21.0167 11.5167 20.5402 11.0402L20.5 11" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M3.5 16L3.45978 16.0402C2.98334 16.5167 3.10489 17.3184 3.70116 17.6322L11.5343 21.7549C11.8258 21.9084 12.1742 21.9084 12.4657 21.7549L20.2988 17.6322C20.8951 17.3184 21.0167 16.5167 20.5402 16.0402L20.5 16" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    customFields: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M7 9H12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M7 13H17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /><path d="M7 17H14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="3" /></svg>
    ),
    snippets: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M16 7L21 12L16 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M8 7L3 12L8 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /></svg>
    ),
    seo: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M17 17L21 21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /></svg>
    ),
    utilities: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 14.5L7.32842 20.6716C6.22386 21.7761 4.433 21.7761 3.32843 20.6716C2.22386 19.567 2.22386 17.7761 3.32843 16.6716L9.5 10.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" key="0" /><path d="M5.50896 18.5H5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" key="1" /><path d="M9.5 11.5V5.5C9.5 3.84315 10.8431 2.5 12.5 2.5H19L15.25 6.25C14.5596 6.94036 14.5596 8.05964 15.25 8.75C15.9404 9.44036 17.0596 9.44036 17.75 8.75L21.5 5V11.5C21.5 13.1569 20.1569 14.5 18.5 14.5H12.5C10.8431 14.5 9.5 13.1569 9.5 11.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    performance: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" key="0" /><path d="M18 12C18 8.68629 15.3137 6 12 6C8.68629 6 6 8.68629 6 12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" key="1" /><circle cx="12" cy="16" r="2" stroke="currentColor" strokeWidth="1.5" key="2" /><path d="M12 14V10" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" key="3" /></svg>
    ),
    security: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 5C18.8786 3.17002 15.6351 2 12 2C8.36494 2 5.12137 3.17002 3 5V11C3 19 12 22 12 22C12 22 21 19 21 11L21 5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /></svg>
    ),
    adminUi: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 3H5C3.89543 3 3 3.89543 3 5V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V5C21 3.89543 20.1046 3 19 3Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M9 3V21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /></svg>
    ),
    customizer: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 22H19.8461C21.0356 22 21.9999 21.1046 21.9999 20V15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M13 16.4444V3.11111C13 2.49746 12.5075 2 11.9 2H3.1C2.49249 2 2 2.49746 2 3.11111V16.4444C2 19.5127 4.46243 22 7.5 22C10.5376 22 13 19.5127 13 16.4444Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M7.5 17.5H7.50898" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" key="2" /><path d="M2 8H13M2 13H13" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="3" /><path d="M16.1106 4C16.6197 4.45408 17.1963 5.02182 17.8884 5.70324C19.9628 7.74567 21 8.76689 21 10.0359C21 11.3049 19.9628 12.3261 17.8884 14.3685L10.8476 21.3008C10.5818 21.5625 10.298 21.7955 10 22" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" key="4" /></svg>
    ),
    chevron: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" /></svg>
    ),
    back: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /><path d="m9 17-5-5 5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg>
    ),
    general: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" /><path d="M7.5 12h.01M12 12h.01M16.5 12h.01" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" /></svg>
    ),
    lock: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M12 13C13.1046 13 14 12.1046 14 11C14 9.89543 13.1046 9 12 9C10.8954 9 10 9.89543 10 11C10 12.1046 10.8954 13 12 13ZM12 13V16.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /></svg>
    ),
    importExport: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M10.6939 3.0513C20.8432 2.13597 23.8223 13.711 18.1713 18.5238M17 16V19.5H20.5M13.2951 20.9599C3.19461 21.763 0.166669 10.3002 5.81774 5.48738M7 7.5V4.5H3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /></svg>
    ),
    whitelabel: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7.42857 3.36201C11.3996 0.664089 17.136 2.12432 19.2301 6.41803M10.8571 21.9236C15.5839 22.5822 20 18.8952 20 14.2103V10.3333M7.42857 20.6058C5.35602 19.1977 4 16.8583 4 14.2103V9.75757C4 8.57285 4.27144 7.44988 4.75704 6.44444" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M16 13.8C16 16.1196 14.2091 18 12 18C9.79086 18 8 16.1196 8 13.8V10.2C8 9.55584 8.13811 8.94555 8.38493 8.4M12 6C14.2091 6 16 7.8804 16 10.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M12 10.5L12 13.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    rollback: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.5 9C4.5 6 8.08132 3 12 3C16.9705 3 21 7.02944 21 12C21 16.9706 16.9705 21 12 21C8.06846 21 4.72573 18.4791 3.5 14.9656" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M7.5 9H3V4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M12 7V12L15 14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /></svg>
    ),
    products: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 22V14H10V22H2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M10 22V14H18V22H10Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M6 14V6H14V14H6Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /><path d="M22 18V10L18 14V22L22 18Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="3" /><path d="M18 10H22M6 10L2 14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="4" /><path d="M18 10V2L14 6V14L18 10Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="5" /><path d="M10 2L6 6H14L18 2H10Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="6" /></svg>
    ),
    pro: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13 17C12.9961 19 13.9961 21 14.9961 22H8.99609C9.99609 21 10.9961 19 11 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="0" /><path d="M18.0049 4H20.5102C21.0638 4 21.5181 4.44619 21.4994 4.99816C21.414 7.52614 20.7751 12.2009 16 13.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="1" /><path d="M5.99513 4H3.48979C2.93616 4 2.48189 4.44619 2.50056 4.99816C2.58602 7.52614 3.22485 12.2009 8 13.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="2" /><path d="M12.0875 17C16.2376 17 17.772 8.18946 17.9991 3.01061C18.0234 2.45432 17.5708 2 17.0113 2H6.98875C6.4295 2 5.97689 2.45415 6.00091 3.01026C6.22555 8.2103 7.75795 17 11.8337 17H12.0875Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" key="3" /></svg>
    ),
};

/* A product group's row carries a dot saying whether that product is
   installed: green when it is, red when its pages are locked. The row's own
   title says the rest. */
const StatusDot = ({ installed }) => (
    <span
        className={`nxt-nav__dot nxt-nav__dot--${installed ? 'active' : 'install'}`}
        title={installed ? __('Active', 'nexter-extension') : __('Not installed', 'nexter-extension')}
    />
);

/* Items belonging to a product that is not installed read as locked. */
const LockIcon = () => <span className="nxt-nav__lock">{NavIcon.lock}</span>;

const productItem = (item, installed) =>
    installed ? item : { ...item, suffix: <LockIcon />, disabled: true };

/**
 * Build the full navigation menu tree from dashboard data and click handlers.
 */
export function buildNavMenuItems({
    dashData = {},
    isPro = false,
    whiteLabel = {},
    keyStatus = '',
    handlers = {},
}) {
    const {
        handleThemeBuilderClick,
        handleCodeSnippetsClick,
    } = handlers;

    const tpgbinstall = dashData?.tpgbinstall;
    const extensioninstall = dashData?.extensioninstall;
    const nexterThemeActive = dashData?.nexterThemeActive;
    // The module defaults to on until its switch is first saved.
    const codeSnippetsSwitch = dashData?.nxtExtra?.['code-snippets']?.switch;
    const codeSnippetsOn = typeof codeSnippetsSwitch === 'undefined' ? true : !!codeSnippetsSwitch;

    const extraOptionsChildren = [
        {
            key: 'blocks-settings',
            label: __('Settings', 'nexter-extension'),
            to: '/blocks-settings',
            visible: !!(tpgbinstall || extensioninstall),
        },
        {
            key: 'asset-delivery',
            label: __('Asset Delivery', 'nexter-extension'),
            to: '/asset-delivery',
            visible: !!tpgbinstall,
        },
        {
            key: 'custom-css-js',
            label: __('Custom CSS & JS', 'nexter-extension'),
            to: '/custom-css-js',
            visible: !!tpgbinstall,
        },
        {
            key: 'ai-compatibility',
            label: __('AI Integration', 'nexter-extension'),
            to: '/ai-compatibility',
            visible: !!tpgbinstall,
        },
        {
            key: 'rollback_plugin',
            label: __('Roll Back Plugin', 'nexter-extension'),
            to: '/rollback_plugin',
            visible:
                !!(tpgbinstall || extensioninstall) &&
                whiteLabel?.nxt_rollback_tab !== 'on',
        },
        {
            key: 'whitelabel',
            label: __('White Label', 'nexter-extension'),
            to: '/whitelabel',
            /* No menu row unless a Pro plugin has added the screen. */
            visible:
                hasProScreen('white-label') &&
                !!(tpgbinstall || extensioninstall) &&
                (whiteLabel === false ||
                    whiteLabel?.nxt_hidden_label !== 'on' ||
                    whiteLabel?.tpgb_hidden_label !== 'on'),
        },
        {
            key: 'import-export',
            label: __('Import/Export', 'nexter-extension'),
            to: '/import-export',
            visible: !!extensioninstall,
        },
        {
            key: 'ai-access',
            label: __('AI Access', 'nexter-extension'),
            to: '/ai-access',
            visible: !!extensioninstall,
        },
        {
            key: 'more_products',
            label: __('More Products', 'nexter-extension'),
            to: '/more_products',
            visible: whiteLabel?.nxt_plugin_ads !== 'on',
        },
    ];

    /* ------------------------------------------------------------------
       Sidebar structure: Home, then one section per product, then a general
       section for everything that belongs to neither, then the licence item.
       ------------------------------------------------------------------ */
    const blocksItems = [
        /* Not locked either: the Blocks screen already offers to install or activate Nexter Blocks
           in its own content, so a popup on top of it would only repeat that. */
        { key: 'blocks', label: __('Blocks', 'nexter-extension'), to: '/blocks', icon: NavIcon.blocks },
        /* Its own screen (dashboard_main.jsx registers /templates unconditionally) renders the
           WordPress Templates library from this plugin's own assets, with no Nexter Blocks
           dependency - unlike Blocks and Settings, it works with Nexter Blocks absent, so it must
           not get the same locked-link treatment or clicking it only offers to install Blocks
           instead of ever opening the templates list. */
        {
            key: 'templates',
            label: __('WordPress Templates', 'nexter-extension'),
            to: '/templates',
            icon: NavIcon.templates,
            visible: whiteLabel?.nxt_template_tab !== 'on',
        },
        /* Opens the Settings menu in place of this one, the way SEO does. Without Nexter Blocks there
           are no settings to open, so the row is not locked: its own path shows the Blocks screen, whose
           banner offers to install or activate Nexter Blocks, instead of raising a popup. */
        tpgbinstall
            ? { key: 'blocks-settings', label: __('Settings', 'nexter-extension'), to: '/blocks-settings', icon: NavIcon.settings, suffix: <span className="nxt-nav__drill">{NavIcon.chevron}</span> }
            : { key: 'blocks-settings', label: __('Settings', 'nexter-extension'), to: '/blocks-settings', icon: NavIcon.settings },
    ];

    /* Theme Builder opens inside the dashboard unless the site is set to the
       classic table view, in which case clicking it redirects out - its own
       branch, so the blanket lock below would only get in the way: disabling
       the row makes the nav's lock-click interceptor swallow the click before
       that onClick ever runs. Code Snippets always opens inside the dashboard:
       its own screen already renders the "off" intro card and the install
       popup when the extension is missing, the same as it does once the
       module is on, so there is nothing for a redirect to the standalone page
       to add. */
    const themeBuilderItem = themeBuilderInDashboard()
        ? { key: 'theme-builder', label: __('Theme Builder', 'nexter-extension'), to: '/theme-builder', icon: NavIcon.themeBuilder, suffix: <span className="nxt-nav__drill">{NavIcon.chevron}</span> }
        : { key: 'theme-builder', label: __('Theme Builder', 'nexter-extension'), onClick: handleThemeBuilderClick, icon: NavIcon.themeBuilder };
    const codeSnippetsItem = { key: 'code_snippets', label: __('Code Snippets', 'nexter-extension'), to: '/code_snippets', icon: NavIcon.snippets };
    const customFieldsItem = { key: 'content_fields', label: __('Content Fields', 'nexter-extension'), to: '/content_fields', icon: NavIcon.customFields };

    /* Not locked: each of these screens lists its features whether or not the extension is there
       (the WordPress admin menu opens them the same way), and the install popup appears when a
       feature is toggled or configured. A popup on the menu click itself hid the lists. */
    const extensionItems = [
        themeBuilderItem,
        codeSnippetsItem,
        customFieldsItem,
        { key: 'seo', label: __('SEO', 'nexter-extension'), to: '/seo', icon: NavIcon.seo },
        { key: 'utilities', label: __('Utilities', 'nexter-extension'), to: '/utilities', icon: NavIcon.utilities },
        { key: 'performance', label: __('Performance', 'nexter-extension'), to: '/performance', icon: NavIcon.performance },
        { key: 'security', label: __('Security', 'nexter-extension'), to: '/security', icon: NavIcon.security },
        { key: 'admin_interface', label: __('Admin Interface', 'nexter-extension'), to: '/admin_interface', icon: NavIcon.adminUi },
    ];

    /* Its own screen renders real, working settings whenever the Nexter Theme is active,
       independent of the Nexter Extension plugin - unlike the rest of this group, so it is
       excluded from the blanket lock above (same reasoning as WordPress Templates). */
    extensionItems.push(
        productItem({ key: 'theme_customizer', label: __('Theme Customizer', 'nexter-extension'), to: '/theme_customizer', icon: NavIcon.customizer }, !!(extensioninstall || nexterThemeActive))
    );

    /* Neither product owns these, so they get a group of their own rather
       than being dropped from the nav. */
    const generalItems = [
        {
            key: 'import-export',
            label: __('Import/Export', 'nexter-extension'),
            to: '/import-export',
            icon: NavIcon.importExport,
            visible: !!extensioninstall,
        },
        {
            key: 'ai-access',
            label: __('AI Access', 'nexter-extension'),
            to: '/ai-access',
            icon: NavIcon.ai,
            visible: !!extensioninstall,
        },
        {
            key: 'whitelabel',
            label: __('White Label', 'nexter-extension'),
            to: '/whitelabel',
            icon: NavIcon.whitelabel,
            /* No menu row unless a Pro plugin has added the screen. */
            visible:
                hasProScreen('white-label') &&
                !!(tpgbinstall || extensioninstall) &&
                (whiteLabel === false ||
                    whiteLabel?.nxt_hidden_label !== 'on' ||
                    whiteLabel?.tpgb_hidden_label !== 'on'),
        },
        {
            key: 'rollback_plugin',
            label: __('Roll Back Plugin', 'nexter-extension'),
            to: '/rollback_plugin',
            icon: NavIcon.rollback,
            visible:
                !!(tpgbinstall || extensioninstall) &&
                whiteLabel?.nxt_rollback_tab !== 'on',
        },
        {
            key: 'more_products',
            label: __('More Products', 'nexter-extension'),
            to: '/more_products',
            icon: NavIcon.products,
            visible: whiteLabel?.nxt_plugin_ads !== 'on',
        },
    ];

    /* ------------------------------------------------------------------
       Sidebar structure: Home, then one folding group per product, then a
       group for everything that belongs to neither, then the licence item.
       A site sees the same short list whichever products it has; a product
       that is not installed keeps its group, marked and locked.
       ------------------------------------------------------------------ */
    const items = [
        { key: 'welcome', label: __('Home', 'nexter-extension'), to: '/', icon: NavIcon.home },
        {
            key: 'grp-blocks',
            label: wlName('blocks') || __('Nexter Blocks', 'nexter-extension'),
            icon: NavIcon.blocks,
            suffix: <StatusDot installed={!!tpgbinstall} />,
            children: blocksItems,
        },
        {
            key: 'grp-extension',
            label: wlName('extension') || __('Nexter Extension', 'nexter-extension'),
            icon: NavIcon.themeBuilder,
            suffix: <StatusDot installed={!!extensioninstall} />,
            children: extensionItems,
        },
        {
            key: 'grp-general',
            label: __('General', 'nexter-extension'),
            icon: NavIcon.general,
            children: generalItems,
            visible: generalItems.some((i) => i.visible !== false),
        },

        { key: 'div-1', type: 'divider' },
    ];

    if (isPro) {
        if (whiteLabel?.nxt_licence_tab !== 'on') {
            items.push({
                key: 'activate_pro',
                label:
                    keyStatus === 'valid'
                        ? __('Activated', 'nexter-extension')
                        : __('Activate PRO', 'nexter-extension'),
                to: '/activate_PRO',
                suffix: keyStatus === 'valid' ? <ActivatedCheckIcon /> : null,
            });
        }
    } else {
        items.push({
            key: 'upgrade',
            label: __('Upgrade Now', 'nexter-extension'),
            href: 'https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings',
            target: '_blank',
            suffix: (
                <img
                    src={`${pluginUrl}assets/svg/premium_icon.svg`}
                    draggable={false}
                    alt=""
                />
            ),
        });
    }

    return items;
}

/* Nexter Blocks' configuration screens. Any of them in the address bar
   swaps the sidebar for the Settings menu below. */
/** Theme Builder opens in the dashboard unless it is set to the table view. */
export const themeBuilderInDashboard = () => {
    const status = nxtext_ajax_object?.themebuilderStatus;
    return status === undefined || status == '1'; // eslint-disable-line eqeqeq
};

/**
 * The Theme Builder menu: a way back, then every template type with its
 * count - the same list the Theme Builder page has in its own sidebar.
 */
export function buildThemeBuilderMenu(counts = null) {
    const count = (key) => (counts && 'number' === typeof counts[key]
        ? <span className="nxt-nav__count">{counts[key]}</span>
        : null);
    return [
        { key: 'tb-back', label: __('Main menu', 'nexter-extension'), to: '/', icon: NavIcon.back },
        { key: 'tb-div-0', type: 'divider' },
        { key: 'tb-sec', type: 'section', label: <span className="nxt-nav__section-title">{__('Theme Builder', 'nexter-extension')}</span> },
        { key: 'tb:all', label: __('All templates', 'nexter-extension'), to: '/theme-builder', icon: <TypeIcon type="all" size={18} />, suffix: count('all') },
        ...TB_TYPES.map((t) => ({
            key: `tb:${t.key}`,
            label: t.navLabel || t.label,
            to: `/theme-builder/${t.key}`,
            icon: <TypeIcon type={t.key} size={18} />,
            suffix: count(t.key),
        })),
    ];
}

/** Exact match: "All templates" must not stay lit on a type's page. */
export const createExactIsActive = (pathname) => (item) => !!item.to && '/' !== item.to && item.to === pathname;

export const BLOCKS_SETTINGS_PATHS = ['/blocks-settings', '/asset-delivery', '/custom-css-js', '/ai-compatibility'];

/**
 * The Settings menu: a way back, then Blocks' four configuration screens.
 * Built like the SEO menu so the two drill-ins behave the same.
 */
export function buildBlocksSettingsMenu() {
    return [
        { key: 'settings-back', label: __('Main menu', 'nexter-extension'), to: '/', icon: NavIcon.back },
        { key: 'settings-div-0', type: 'divider' },
        { key: 'settings-sec', type: 'section', label: <span className="nxt-nav__section-title">{__('Settings', 'nexter-extension')}</span> },
        { key: 'blocks-settings', label: __('General', 'nexter-extension'), to: '/blocks-settings', icon: NavIcon.settings },
        { key: 'asset-delivery', label: __('Asset Delivery', 'nexter-extension'), to: '/asset-delivery', icon: NavIcon.asset },
        { key: 'custom-css-js', label: __('Custom CSS & JS', 'nexter-extension'), to: '/custom-css-js', icon: NavIcon.code },
        { key: 'ai-compatibility', label: __('AI Integration', 'nexter-extension'), to: '/ai-compatibility', icon: NavIcon.ai },
    ];
}

/**
 * Keys of every group that holds the page at `pathname`, outermost first, so
 * the sidebar can open the whole path down to it - the menu itself only opens
 * the top level.
 */
export function ancestorGroupKeys(items, pathname, trail = []) {
    for (const item of items) {
        if (item.visible === false) continue;
        if (Array.isArray(item.children)) {
            const found = ancestorGroupKeys(item.children, pathname, [...trail, item.key]);
            if (found) return found;
        } else if (
            item.to &&
            (pathname === item.to || (item.to !== '/' && pathname.startsWith(`${item.to}/`)))
        ) {
            return trail;
        }
    }
    return null;
}

/**
 * Resolve active menu key from the current pathname (prefix-aware).
 */
export function pathnameToActiveKey(pathname, menuItems) {
    const paths = [];

    const collectPaths = (items) => {
        items.forEach((item) => {
            if (item.to) paths.push({ key: item.key, to: item.to });
            if (item.children) collectPaths(item.children);
        });
    };

    collectPaths(menuItems);
    paths.sort((a, b) => b.to.length - a.to.length);

    const match = paths.find(
        (p) =>
            pathname === p.to ||
            (p.to !== '/' && pathname.startsWith(`${p.to}/`))
    );

    return match?.key ?? (pathname.replace(/^\//, '') || 'welcome');
}

/**
 * Active matcher for VerticalNavigationMenu — matches navbox isActive logic.
 */
export function createNavIsActive(pathname) {
    return (item, _activeKey) => {
        if (!item.to) return false;
        return (
            pathname === item.to ||
            (item.to !== '/' && pathname.startsWith(`${item.to}/`))
        );
    };
}

/**
 * Full navigation config: menuItems, logo, headerBadge, footer.
 */
export function createNavigationMenuConfig({
    dashData = {},
    isPro = false,
    whiteLabel = {},
    whiteLabelData = {},
    keyStatus = '',
    handlers = {},
}) {
    const menuItems = buildNavMenuItems({
        dashData,
        isPro,
        whiteLabel,
        keyStatus,
        handlers,
    });

    /* Header: the 30px logomark beside the product wordmark, per the Figma.

       brandlogo/brandname are NOT a white-label signal on their own - the PHP
       fills both with defaults ("Nexter" and the bundled wordmark SVG) on every
       install, so testing brandlogo for truthiness matches everywhere. A site
       has actually re-branded only when the logo is not that bundled file, and
       in that case its own logo stands alone, as it did before. */
    const brandLogo = whiteLabelData?.brandlogo;
    const brandName = whiteLabelData?.brandname;
    const customLogo =
        brandLogo && !brandLogo.endsWith(DEFAULT_BRAND_LOGO) ? brandLogo : null;

    const logo = customLogo ? (
        <img
            className="nxp-nav__logo-img"
            src={customLogo}
            draggable={false}
            alt={brandName || 'Brand Logo'}
        />
    ) : (
        <>
            <img
                className="nxt-nav__logomark"
                src={`${pluginUrl}assets/svg/navbox/nexter-logomark.svg`}
                width="30"
                height="30"
                draggable={false}
                alt=""
            />
            <span className="nxt-nav__wordmark">
                {__('Nexter WP', 'nexter-extension')}
            </span>
        </>
    );

    /* The design's header carries the wordmark alone - no Free/Pro pill - so
       the badge slot is left empty rather than rendered beside it. */
    const headerBadge = null;

    const footer =
        whiteLabel?.brandname ? (
            <>
                <span>
                    {__('Version ', 'nexter-extension') + (dashData?.pluginVer || '')}
                </span>
                <span aria-hidden="true">|</span>
                <a
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    href={`${adminUrl}site-health.php?tab=debug`}
                >
                    {__('System Info', 'nexter-extension')}
                </a>
            </>
        ) : null;

    return {
        menuItems,
        logo,
        headerBadge,
        footer,
    };
}
