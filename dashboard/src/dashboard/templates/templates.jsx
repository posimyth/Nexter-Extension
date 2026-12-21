import React, { useState, useEffect, useRef } from 'react';
import './templates.scss';
import { __, sprintf } from '@wordpress/i18n';
import { nxtdash_fetch_api, appendFormData } from '../../apicall';
import { Wkit_template_Skeleton } from './skeleton'
import { useNavigate } from 'react-router-dom';
import { Button, Container, Search } from 'nexter-ui-component';
import { Toggle } from '../../components/nx-controls';
import NxPage from '../../components/nx-page';
import { NxSegmented, NxCheck } from '../../components/nx-form';
import NxSwitch from '../../components/nx-switch';
import { ToastContainer, toast, Slide } from 'react-toastify';

const PER_PAGE = 12;

// Defense-in-depth: the WDesignKit API response drives window.open/href/img-src,
// so only ever trust it when it's actually an https URL (blocks javascript:, data:, etc).
const isSafeHttpsUrl = (url) => 'string' === typeof url && /^https:\/\//i.test(url);

// Page numbers with ellipsis, e.g. 1 2 … 10
const getPageItems = (current, total) => {
    if (total <= 4) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }

    const items = [1];

    // Only the page next to the current one, so the run stays short.
    let start = current;
    let end = current;

    if (current <= 2) {
        start = 2;
        end = 2;
    } else if (current >= total - 1) {
        start = total - 1;
        end = total - 1;
    }

    if (start > 2) {
        items.push('...');
    }

    for (let i = start; i <= end; i++) {
        items.push(i);
    }

    if (end < total - 1) {
        items.push('...');
    }

    items.push(total);

    return items;
};

const FREE_PRO_OPTIONS = [
    { value: 'all', label: __('All', 'nexter-extension') },
    { value: 'free', label: __('Free', 'nexter-extension') },
    {
        value: 'pro',
        label: __('Pro', 'nexter-extension'),
        tooltip: __('Free with Nexter Blocks PRO', 'nexter-extension'),
    },
];

// Same Pro check the rest of the dashboard uses (see blocks.jsx).
const isProUser = () =>
    (nxtext_ajax_object.pro && undefined == nxtext_ajax_object.tpgb_pro) || '1' == nxtext_ajax_object.tpgb_pro;

const ProRequiredToast = () => (
    <div className="nxt_wdk_pro_toast">
        <span className="nxt_wdk_pro_toast_text">
            { __( 'This is a Pro template. Upgrade to Nexter Pro to import it.', 'nexter-extension' ) }
        </span>
        <span className="nxt_wdk_pro_toast_close" onClick={() => toast.dismiss()}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 20 20"><path fill="currentColor" d="m11.474 10 3.977 3.977-1.473 1.473L10 11.473 6.023 15.45 4.55 13.977 8.527 10 4.55 6.022 6.023 4.55 10 8.527l3.978-3.978 1.473 1.473L11.474 10Z" /></svg>
        </span>
    </div>
);

const Wdtemplates = () => {
    const [templates, setTemplates] = useState(nxtext_ajax_object?.dashData?.wdTemplates || []);
    const [isFetching, setIsFetching] = useState(false);
    const [freePro, setFreePro] = useState('all');
    const [aiCompatible, setAiCompatible] = useState(false);
    const [categories, setCategories] = useState([]);
    const [categoryCheck, setCategoryCheck] = useState([]);
    const [catOpen, setCatOpen] = useState(false);
    const filtersRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const [wdActiveState, setWdActiveState] = useState(!!nxtext_ajax_object?.dashData?.wdadded);
    // wdkactive is true when WDesignKit is installed but inactive.
    const wdkInactive = !!nxtext_ajax_object?.dashData?.wdkactive;
    const [installingId, setInstallingId] = useState(null);
    // Template awaiting the install prompt.
    const [promptTemplate, setPromptTemplate] = useState(null);
    const Navigate = useNavigate();

    // Land on the kit's import screen, not WDesignKit's browse listing.
    const importUrlFor = (templateId) => `?page=wdesign-kit#/import-kit/${templateId}`;

    const handleImportClick = async (e, template) => {
        e.preventDefault();

        // Pro template on a free licence: stop before installing anything.
        if ('pro' === template.free_pro && !isProUser()) {
            toast(<ProRequiredToast />, {
                position: 'top-right',
                autoClose: 3000,
                limit: 1,
                closeOnClick: true,
                closeButton: false,
                pauseOnHover: false,
                hideProgressBar: true,
                transition: Slide,
                className: 'nxt_wdk_pro_toast_wrap',
            });
            return;
        }

        if (wdActiveState) {
            window.open(importUrlFor(template.id), '_blank', 'noopener,noreferrer');
            return;
        }

        // WDesignKit is missing — explain what's about to happen rather than
        // installing a plugin silently.
        setPromptTemplate(template);
    };

    const closePrompt = () => {
        if (null !== installingId) {
            return;
        }

        setPromptTemplate(null);
    };

    // Esc closes the install prompt, but not while an install is in flight —
    // the same guard closePrompt applies to the overlay and ✕.
    useEffect(() => {
        if (!promptTemplate) {
            return;
        }

        const onKeyDown = (e) => {
            if ('Escape' === e.key && null === installingId) {
                setPromptTemplate(null);
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [promptTemplate, installingId]);

    const confirmInstall = () => {
        const template = promptTemplate;

        if (template) {
            runInstall(template);
        }
    };

    const runInstall = async (template) => {
        const importUrl = importUrlFor(template.id);

        setInstallingId(template.id);

        try {
            let ajxData = new FormData();
            appendFormData(ajxData, {
                action: 'nexter_ext_plugin_install',
                slug: 'wdesignkit',
                nexter_nonce: nxtext_ajax_object.ajax_nonce,
            });

            const data = await nxtdash_fetch_api(ajxData);

            if (data && typeof data === 'object' && data.success !== false) {
                nxtext_ajax_object.dashData.wdadded = true;
                setWdActiveState(true);
                window.open(importUrl, '_blank', 'noopener,noreferrer');
            } else {
                window.alert(data?.data?.content || __('Could not install the plugin. Please install it manually from WordPress.org.', 'nexter-extension'));
            }
        } catch (error) {
            console.error('Error installing WDesignKit:', error);
        }

        setInstallingId(null);
        setPromptTemplate(null);
    };

    useEffect(() => {
        const fetchTemplates = async () => {
            setIsFetching(true);

            try {
                // Same endpoint WDesignKit's own browse panel uses, so search and
                // every filter resolve server-side. Note: free_pro must be '' for
                // "all" ('all' returns zero results), and builder is a real array
                // while page_type/category are JSON strings.
                var api_body = {
                    page: currentPage,
                    perpage: PER_PAGE,
                    builder: [1002],
                    page_type: JSON.stringify(['websitekit']),
                    category: JSON.stringify(categoryCheck),
                    free_pro: 'all' === freePro ? '' : freePro,
                    search: searchQuery,
                    ai_compatibility: aiCompatible ? 'yes' : ''
                };

                var wdk_api = nxtext_ajax_object.dashData.nxt_wdkit_url;
                var api_url = wdk_api + 'api/wp/browse_page';
                var nonce = nxtext_ajax_object.ajax_nonce;
                var ajax_url = nxtext_ajax_object.ajax_url;

                let form = new FormData();
                form.append('action', 'nexter_temp_api_call');
                form.append('nexter_nonce', nonce);
                form.append('method', 'POST');
                form.append('api_url', api_url);
                form.append('url_body', JSON.stringify(api_body));

                var response = await fetch(ajax_url, {
                    method: 'POST',
                    body: form
                });

                var data = await response.json();

                if (data.HTTP_CODE === 200 && Array.isArray(data.template)) {
                    nxtext_ajax_object.dashData.wdTemplates = data.template;
                    setTemplates(data.template);
                    setTotalCount(data.totalcount || 0);

                    // Category list rides along on the same response.
                    if (Array.isArray(data.category)) {
                        setCategories(data.category.filter((c) => c.parent === 1003));
                    }
                }
            } catch (error) {
                console.error('Error fetching templates:', error);
            }

            setIsFetching(false);
        };

        // Debounced so typing in the search box doesn't fire a request per keystroke.
        const timer = setTimeout(fetchTemplates, searchQuery ? 400 : 0);
        return () => clearTimeout(timer);
    }, [freePro, aiCompatible, categoryCheck, currentPage, searchQuery]);

    // Close the Page Kits dropdown when clicking anywhere outside the filter bar.
    useEffect(() => {
        if (!catOpen) {
            return;
        }

        const onDocClick = (e) => {
            if (filtersRef.current && !filtersRef.current.contains(e.target)) {
                setCatOpen(false);
            }
        };

        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
    }, [catOpen]);

    const toggleAiCompatible = () => {
        setCurrentPage(1);
        setAiCompatible((prev) => !prev);
    };

    const handleCategoryToggle = (termId) => {
        setCurrentPage(1);
        setCategoryCheck((prev) =>
            prev.includes(termId) ? prev.filter((id) => id !== termId) : [...prev, termId]
        );
    };

    useEffect(() => {
        if ( (nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && nxtext_ajax_object.dashData.whiteLabel?.nxt_template_tab == 'on') {
            Navigate('/');
        }
    }, [nxtext_ajax_object.dashData.whiteLabel?.nxt_template_tab]);

    // Search is server-side now, so the fetched page is already the result set.
    const visibleTemplates = templates;

    const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));

    return (
        <NxPage
            title={__('WordPress Templates', 'nexter-extension')}
            head={
                <div className="nxt_wdk_filters" ref={filtersRef}>
                    <div className="nxt_wdk_filters_row">
                        <div className="nx-inputwrap nxt_wdk_search_wrap">
                            <span className="nx-inputwrap__icon" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="m20 20-3.2-3.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>
                            </span>
                            <input
                                type="search"
                                className="nx-input"
                                value={searchQuery}
                                onChange={(e) => { setCurrentPage(1); setSearchQuery(e.target.value); }}
                                placeholder={__('Search templates…', 'nexter-extension')}
                                aria-label={__('Search templates', 'nexter-extension')}
                            />
                        </div>

                        <NxSegmented
                            className="nxt_wdk_type"
                            ariaLabel={__('Template type', 'nexter-extension')}
                            options={FREE_PRO_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                            value={freePro}
                            onChange={(val) => { setCurrentPage(1); setFreePro(val); }}
                        />

                        <div className="nxt_wdk_cat_filter">
                            <button
                                type="button"
                                className={'nx-select nxt_wdk_cat_head' + (categoryCheck.length > 0 ? ' has-value' : '')}
                                onClick={() => setCatOpen(!catOpen)}
                                aria-expanded={catOpen}
                            >
                                <span className="nxt_wdk_cat_head_text">
                                    { categoryCheck.length > 0
                                        ? sprintf(
                                            /* translators: %d: number of selected categories */
                                            __('%d Categories', 'nexter-extension'),
                                            categoryCheck.length
                                        )
                                        : __('All Categories', 'nexter-extension') }
                                </span>
                            </button>

                            { catOpen &&
                                <div className="nx-menu nxt_wdk_cat_list">
                                    { categories.length === 0 ?
                                        <span className="nx-menu__label">{__('Loading…', 'nexter-extension')}</span>
                                    :
                                        <>
                                            { categoryCheck.length > 0 &&
                                                <>
                                                    <button type="button" className="nx-menu__item" onClick={() => { setCurrentPage(1); setCategoryCheck([]); }}>
                                                        {__('Clear all', 'nexter-extension')}
                                                    </button>
                                                    <div className="nx-menu__sep" role="separator" />
                                                </>
                                            }
                                            { categories.map((cat) => (
                                                <NxCheck
                                                    key={cat.term_id}
                                                    className="nxt_wdk_cat_item"
                                                    label={cat.term_name}
                                                    checked={categoryCheck.includes(cat.term_id)}
                                                    onChange={() => handleCategoryToggle(cat.term_id)}
                                                />
                                            )) }
                                        </>
                                    }
                                </div>
                            }
                        </div>

                        {/* The label and icon are the switch's own label, so the
                            whole row is one control rather than a div pretending
                            to be one with a dead toggle inside it. */}
                        <label className="nxt_wdk_ai_filter">
                            <span className="nxt_wdk_ai_icon" aria-hidden="true">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
                                    <rect width="24" height="24" rx="8" fill="url(#nxt_wdk_ai_grad)" />
                                    <path d="M11.518 6.80653L11.5357 6.86293C12.4439 9.76784 14.712 11.994 17.5561 12.772L18.0361 12.9033L17.5561 13.0346C14.712 13.8125 12.4439 16.0387 11.5357 18.9436L11.518 19L11.5004 18.9436C10.5922 16.0387 8.32408 13.8125 5.48004 13.0346L5 12.9033L5.48004 12.772C8.32409 11.994 10.5922 9.76784 11.5004 6.86293L11.518 6.80653Z" fill="white" />
                                    <path d="M16.3445 5C16.719 6.1978 17.6542 7.11573 18.8269 7.43651L19 7.48386L18.8269 7.5312C17.6542 7.85199 16.719 8.76991 16.3445 9.96771C15.97 8.76991 15.0348 7.85199 13.8621 7.5312L13.689 7.48386L13.8621 7.43651C15.0348 7.11573 15.97 6.1978 16.3445 5Z" fill="white" />
                                    <defs>
                                        <linearGradient id="nxt_wdk_ai_grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                                            <stop stopColor="#3434FF" />
                                            <stop offset="0.251559" stopColor="#3636FF" />
                                            <stop offset="0.770851" stopColor="#FF0087" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                            </span>
                            <span className="nxt_wdk_filter_label">{__('AI Compatible', 'nexter-extension')}</span>
                            <NxSwitch
                                checked={aiCompatible}
                                onChange={toggleAiCompatible}
                                label={__('AI Compatible', 'nexter-extension')}
                            />
                        </label>
                    </div>
                </div>
            }
        >

                <div className="nxt_feature_grid nxt_wdk_grid">

                    {!isFetching && visibleTemplates.length > 0 ? visibleTemplates.map((template) => {

                        // Only the kit's lead page is shown, not the fanned stack of pages.
                        const previewImage = [template.post_image, template.image_url].find(isSafeHttpsUrl);

                        return(
                        <div
                            key={template.id}
                            className={'nxt_wdk_card' + (installingId !== null ? ' is-installing' : '')}
                            role="link"
                            tabIndex={0}
                            title={__('Live Preview', 'nexter-extension')}
                            onClick={() => {
                                if (installingId === null && isSafeHttpsUrl(template.post_url)) {
                                    window.open(template.post_url, '_blank', 'noopener,noreferrer');
                                }
                            }}
                            onKeyDown={(e) => {
                                if ('Enter' === e.key && installingId === null && isSafeHttpsUrl(template.post_url)) {
                                    window.open(template.post_url, '_blank', 'noopener,noreferrer');
                                }
                            }}
                        >
                            <div className="nxt_wdk_card_media">
                                { 'yes' === template.ai_compatible &&
                                    <span className="nx-badge nx-badge--sm nxt_wdk_badge nxt_wdk_badge_ai">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M11.518 6.80653L11.5357 6.86293C12.4439 9.76784 14.712 11.994 17.5561 12.772L18.0361 12.9033L17.5561 13.0346C14.712 13.8125 12.4439 16.0387 11.5357 18.9436L11.518 19L11.5004 18.9436C10.5922 16.0387 8.32408 13.8125 5.48004 13.0346L5 12.9033L5.48004 12.772C8.32409 11.994 10.5922 9.76784 11.5004 6.86293L11.518 6.80653Z" fill="currentColor" /><path d="M16.3445 5C16.719 6.1978 17.6542 7.11573 18.8269 7.43651L19 7.48386L18.8269 7.5312C17.6542 7.85199 16.719 8.76991 16.3445 9.96771C15.97 8.76991 15.0348 7.85199 13.8621 7.5312L13.689 7.48386L13.8621 7.43651C15.0348 7.11573 15.97 6.1978 16.3445 5Z" fill="currentColor" /></svg>
                                        {__('AI Compatible', 'nexter-extension')}
                                    </span>
                                }
                                { 'pro' === template.free_pro &&
                                    <span className="nx-badge nx-badge--sm nx-badge--primary nxt_wdk_badge nxt_wdk_badge_pro">{__('PRO', 'nexter-extension')}</span>
                                }
                                { previewImage &&
                                    <img
                                        className="nxt_wdk_card_img"
                                        src={previewImage}
                                        draggable={false}
                                        alt={template.title}
                                    />
                                }
                            </div>
                            <div className="nxt_wdk_card_footer">
                                <h4 className='nxt_wdk_card_title nxt_wordpress_template_title'>{template.title}</h4>
                                {/* Card itself opens the preview, so keep button clicks from bubbling to it. */}
                                <div
                                    className="nxt_wdk_card_actions"
                                    onClick={(e) => e.stopPropagation()}
                                    role="presentation"
                                >
                                    <a
                                        className="nx-iconbtn nx-iconbtn--bordered"
                                        href={isSafeHttpsUrl(template.post_url) ? template.post_url : undefined}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title={__('Live Preview', 'nexter-extension')}
                                        aria-label={__('Live Preview', 'nexter-extension')}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 20 20"><path fill="currentColor" d="M10 3.708c2.73 0 4.83 1.559 6.211 3.031a14.6 14.6 0 0 1 1.995 2.711l.105.194.028.053.008.016.003.005.001.002a.63.63 0 0 1 .028.492l-.028.067v.003l-.004.004-.008.016a7 7 0 0 1-.133.248 14.6 14.6 0 0 1-1.994 2.71c-1.381 1.473-3.483 3.03-6.211 3.031-2.73 0-4.832-1.558-6.212-3.03a14.6 14.6 0 0 1-1.994-2.711l-.106-.195-.028-.053-.011-.022a.63.63 0 0 1 0-.56v-.002l.003-.005.008-.016.028-.053.106-.194a14.6 14.6 0 0 1 1.993-2.71c1.381-1.473 3.484-3.032 6.213-3.032m0 1.25c-2.229 0-4.024 1.275-5.3 2.636a13.3 13.3 0 0 0-1.78 2.405 13.3 13.3 0 0 0 1.78 2.406c1.276 1.36 3.071 2.636 5.3 2.636 2.23 0 4.024-1.275 5.3-2.636A13.3 13.3 0 0 0 17.078 10a13.3 13.3 0 0 0-1.78-2.405c-1.275-1.36-3.07-2.636-5.298-2.636m0 2.292a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5m0 1.25a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3"/></svg>
                                    </a>
                                    <button
                                        type="button"
                                        className={'nx-btn nx-btn--primary nx-btn--sm nxt_wdk_get' + (installingId === template.id ? ' nx-btn--loading' : '')}
                                        onClick={(e) => handleImportClick(e, template)}
                                        disabled={installingId !== null && installingId !== template.id}
                                        title={installingId === template.id ? __('Installing WDesignKit…', 'nexter-extension') : __('Download Now', 'nexter-extension')}
                                    >
                                        {/* The loading modifier hides the label and draws its own
                                            spinner, so both stay in place while it installs. */}
                                        { installingId !== template.id &&
                                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 20 20"><path d="M17.5 13.543c.345 0 .625.28.625.625 0 .735.005 1.225-.106 1.643a3.13 3.13 0 0 1-2.21 2.209c-.418.111-.908.106-1.642.106H5.833c-.734 0-1.224.005-1.642-.107a3.13 3.13 0 0 1-2.21-2.208c-.111-.418-.106-.909-.106-1.643a.625.625 0 1 1 1.25 0c0 .814.005 1.1.063 1.318.174.647.68 1.153 1.327 1.326.218.059.503.064 1.318.064h8.334c.815 0 1.1-.005 1.318-.064l.12-.036c.589-.2 1.044-.683 1.206-1.29.059-.218.064-.504.064-1.318 0-.345.28-.625.625-.625M10 1.875c.345 0 .625.28.625.625v9.745c.358-.321.762-.75 1.148-1.196a32 32 0 0 0 1.358-1.68l.087-.117.022-.03.005-.007.001-.002h.001a.625.625 0 0 1 1.07.632l-.064.11-.002.002-.007.009-.024.033a25 25 0 0 1-.424.555 33 33 0 0 1-1.078 1.314c-.414.477-.873.97-1.301 1.348a4.6 4.6 0 0 1-.65.491c-.197.12-.47.251-.767.251s-.57-.132-.768-.251a4.6 4.6 0 0 1-.649-.491 15 15 0 0 1-1.3-1.348A33 33 0 0 1 5.78 10l-.024-.033-.007-.009-.002-.002a.625.625 0 1 1 1.006-.742l.002.002.005.007.022.03.087.116a34 34 0 0 0 1.358 1.68c.386.446.79.876 1.148 1.197V2.5c0-.345.28-.625.625-.625" fill='currentColor' /></svg>
                                        }
                                        {__('Import', 'nexter-extension')}
                                    </button>
                                </div>
                            </div>
                        </div>
                        );
                    }) : (!isFetching && <div className="nxp-w-full">{__('No templates found.', 'nexter-extension')}</div>) }
                    { isFetching && <Wkit_template_Skeleton /> }
                </div>

                { !isFetching && visibleTemplates.length > 0 &&
                    <div className="nxt_wdk_pagination_bar">
                        <span className="nxt_wdk_result_count">
                            { sprintf(
                                /* translators: 1: number shown on this page, 2: total number of templates */
                                __( 'Showing %1$s of %2$s Templates', 'nexter-extension' ),
                                visibleTemplates.length,
                                totalCount
                            ) }
                        </span>

                        { totalPages > 1 &&
                            <nav className="nxp-pagination" aria-label={__('Pagination', 'nexter-extension')}>
                                <button
                                    type="button"
                                    className="nxp-pagination__item nxp-pagination__item--prev"
                                    onClick={() => setCurrentPage(currentPage - 1)}
                                    disabled={currentPage <= 1}
                                    aria-label={__('Previous page', 'nexter-extension')}
                                >
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                </button>

                                { getPageItems(currentPage, totalPages).map((item, index) => (
                                    item === '...' ?
                                        <span className="nxt_wdk_page_gap" key={`gap-${index}`}>…</span>
                                    :
                                        <button
                                            type="button"
                                            key={item}
                                            className={'nxp-pagination__item' + (currentPage === item ? ' is-active' : '')}
                                            onClick={() => setCurrentPage(item)}
                                            aria-current={currentPage === item ? 'page' : undefined}
                                        >{item}</button>
                                )) }

                                <button
                                    type="button"
                                    className="nxp-pagination__item nxp-pagination__item--next"
                                    onClick={() => setCurrentPage(currentPage + 1)}
                                    disabled={currentPage >= totalPages}
                                    aria-label={__('Next page', 'nexter-extension')}
                                >
                                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M8 5l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                </button>
                            </nav>
                        }
                    </div>
                }

            { promptTemplate &&
                <div className="nxt_wdk_modal_overlay" onClick={closePrompt} role="presentation">
                    <div
                        className="nxt_wdk_modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="nxt_wdk_modal_title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="nxt_wdk_modal_top">
                            <button type="button" className="nxt_wdk_modal_close" onClick={closePrompt} aria-label={__('Close', 'nexter-extension')}>
                                <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                            </button>
                        </div>

                        <div className="nxt_wdk_modal_body">
                            <h2 className="nxt_wdk_modal_title" id="nxt_wdk_modal_title">
                                { __( 'Get Ready-to-Use Gutenberg Templates', 'nexter-extension' ) }
                            </h2>
                            <p className="nxt_wdk_modal_desc">
                                { wdkInactive
                                    ? __( 'Choose from professionally designed Gutenberg templates. Activate the WDesignKit plugin to download and import your selected designs into WordPress.', 'nexter-extension' )
                                    : __( 'Choose from professionally designed Gutenberg templates. Install the WDesignKit plugin to download and import your selected designs into WordPress.', 'nexter-extension' ) }
                            </p>

                            <div className="nxt_wdk_modal_actions">
                                <button
                                    type="button"
                                    className="nxt_wdk_modal_cta"
                                    onClick={confirmInstall}
                                    disabled={null !== installingId}
                                >
                                    { null !== installingId
                                        ? ( wdkInactive ? __( 'Activating WDesignKit…', 'nexter-extension' ) : __( 'Installing WDesignKit…', 'nexter-extension' ) )
                                        : ( wdkInactive ? __( 'Activate WDesignKit', 'nexter-extension' ) : __( 'Install WDesignKit', 'nexter-extension' ) ) }
                                </button>
                                <a
                                    className="nxt_wdk_modal_secondary"
                                    href="https://wdesignkit.com/templates?temp_type_req=websitekit&builder_req=1002"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    { __( 'Explore More', 'nexter-extension' ) }
                                </a>
                            </div>
                        </div>

                        <div className="nxt_wdk_modal_strip">
                            <img
                                src={ (nxtext_ajax_object.nxtex_url || '') + 'assets/images/wdkit-frame.png' }
                                alt=""
                                draggable={false}
                            />
                        </div>
                    </div>
                </div>
            }

            <ToastContainer
                className="nxt_wdk_toast_container"
                position="top-right"
                autoClose={3000}
                limit={1}
                closeOnClick={true}
                closeButton={false}
                pauseOnHover={false}
                hideProgressBar={true}
                transition={Slide}
            />
        </NxPage>
    );
};

export default Wdtemplates;
