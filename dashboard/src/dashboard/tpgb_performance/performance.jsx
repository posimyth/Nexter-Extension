import React, { useState, useEffect } from 'react';
import { __ } from '@wordpress/i18n';
import { nxtdash_fetch_api , appendFormData } from '../../apicall';
import NxPage, { NxFeatureGrid, NxSection } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import NxSelect from '../../components/nx-select';
import { NxToasts, useNxToasts } from '../../components/nx-toast';

const iconProps = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const svg = ( children ) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{children}</svg>
);

/* A clock, for work put off until the visitor acts; a stopwatch, for work
   moved out of the render path. */
const PERF_ICONS = {
    'tp-delay-js-opt': svg(<><circle cx="12" cy="12" r="8.5" {...iconProps} /><path d="M12 7.5V12l3 1.8" {...iconProps} /></>),
    'tp-defer-js-opt': svg(<><path d="M13 3 5 13.5h5.5L11 21l8-10.5h-5.5L13 3Z" {...iconProps} /></>),
};

const perforData = [
    {
        key: 'tp-delay-js-opt',
        name: __('Delay 3rd Party JS', 'nexter-extension'),
        desc: __('If this option enabled, Some 3rd party JS like FontAwesome Pro, Google Map, Lottiefiles will be delayed. It will be loaded based on Mouse event by user after page load.', 'nexter-extension'),
        field: 'toggle'
    },
    {
        key: 'tp-defer-js-opt',
        name: __('Defer CSS & JS', 'nexter-extension'),
        desc: __('If you enable this option, Your JS and CSS will be loaded with Defer Attribute. It will make HTML render of page faster and help getting better scores in Google Page Speed.', 'nexter-extension'),
        field: 'toggle'
    }
];


const Tpgb_Performance = () => {
    const [cacheOpt, setCacheOpt] = useState('combine');
    const [toggleState, setToggleState] = useState({
        'tp-delay-js-opt': 'false',
        'tp-defer-js-opt': 'false'
    });

    useEffect(() => {
        if (nxtext_ajax_object.dashData && nxtext_ajax_object.dashData.cacheData) {
            const cacheData = nxtext_ajax_object.dashData.cacheData;
            setCacheOpt(cacheData[0]);
            setToggleState({
                'tp-delay-js-opt': cacheData[1] || 'false',
                'tp-defer-js-opt': cacheData[2] || 'false'
            });
        }
    }, []);

    /* Was a hidden badge revealed by writing inline styles onto a ref, and two
       buttons that reported progress by assigning innerHTML - which React
       overwrites on its next render. Saving now says so with the design
       system's notification, and the buttons carry their state. */
    const toasts = useNxToasts();
    const [busy, setBusy] = useState(null);

    
    const createFormData = (cacheOpt, toggleState) => {
        let form = new FormData();
        const formData = {
            action: 'tpgb_performance_opt_cache',
            security: nxtext_ajax_object.tpgb_nonce || nxtext_ajax_object.ajax_nonce,
            perf_caching: cacheOpt,
            delay_js: toggleState['tp-delay-js-opt'] === 'true',
            defer_js: toggleState['tp-defer-js-opt'] === 'true'
        };
        appendFormData(form, formData);
        return form;
    };
    
    const handleResponse = () => {
        toasts.push({ tone: 'success', title: __('Saved', 'nexter-extension') });
    };
    
    const updateCacheData = (cacheOpt, toggleState) => {
        nxtext_ajax_object.dashData.cacheData = [cacheOpt, toggleState['tp-delay-js-opt'], toggleState['tp-defer-js-opt']];
    };

    const setperOption = async (key) => {
        setCacheOpt(key);
        const form = createFormData(key, toggleState);
        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response;
    
            if (data) {
                handleResponse();
                updateCacheData(key, toggleState);
            }
        } catch (error) {
            console.error('Error scanning unused blocks:', error);
        }
    };
    
    const handleToggleChange = async (key) => {
        const newState = { ...toggleState, [key]: toggleState[key] === 'true' ? 'false' : 'true' };
        setToggleState(newState);
        const form = createFormData(cacheOpt, newState);
        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response;
    
            if (data) {
                handleResponse();
                updateCacheData(cacheOpt, newState);
            }
        } catch (error) {
            console.error('Error scanning unused blocks:', error);
        }
    };

    const handleButtonClick = async (key) => {
        const isPurge = 'purge' === key;

        /* Both wipe generated files, so both ask first - the wording is the
           same because the consequence is. */
        const confirmed = window.confirm(__('Are you sure you want to remove all cache files? This will remove all cached JS and CSS files from your server. They will be regenerated automatically on your next page visit.', 'nexter-extension'));
        if (!confirmed) return;

        const ajxData = new FormData();
        appendFormData(ajxData, {
            action: isPurge ? 'tpgb_all_perf_clear_cache' : 'tpgb_all_dynamic_clear_style',
            security: nxtext_ajax_object.tpgb_nonce || nxtext_ajax_object.ajax_nonce,
        });

        setBusy(isPurge ? 'purge' : 'regen');
        try {
            const data = await nxtdash_fetch_api(ajxData);
            if (data) {
                toasts.push({
                    tone: 'success',
                    title: isPurge
                        ? __('All assets purged', 'nexter-extension')
                        : __('All assets regenerated', 'nexter-extension'),
                });
            }
        } catch (error) {
            console.error('Error in Cache :', error);
            toasts.push({ tone: 'error', title: __('That did not work. Please try again.', 'nexter-extension') });
        } finally {
            setBusy(null);
        }
    };

    return (
        <NxPage narrow title={__('Asset Delivery', 'nexter-extension')}>
            <NxSection
                title={__('Asset Manager', 'nexter-extension')}
                description={__('How Nexter combines and serves the CSS and JS its blocks need.', 'nexter-extension')}
                actions={cacheOpt === 'combine' && (
                    <button
                        type="button"
                        className="nx-btn nx-btn--secondary nx-btn--sm"
                        onClick={() => handleButtonClick('purge')}
                        disabled={busy === 'purge'}
                    >
                        {busy === 'purge' ? __('Purging…', 'nexter-extension') : __('Purge all assets', 'nexter-extension')}
                    </button>
                )}
            >
                <div className="nxt_card nxt_panel_card">
                    {/* cacheData[0] is false until a method has been chosen, which
                        matches no option - the placeholder says so rather than
                        leaving the control blank. */}
                    <NxSelect
                        className="nxt_asset_method"
                        placeholder={__('Select cache method', 'nexter-extension')}
                        ariaLabel={__('Cache method', 'nexter-extension')}
                        options={[
                            { label: __('Smart Optimised (Recommended)', 'nexter-extension'), value: 'combine' },
                            { label: __('On Demand Assets', 'nexter-extension'), value: 'separate' },
                        ]}
                        value={cacheOpt}
                        onChange={(value) => setperOption(value)}
                    />
                    <p className="nxt_card__note">
                        {__('In "Smart Optimised" method of caching, We use detect widgets used in each page, combine and minify all JS and CSS of page in two separate files for the best possible performance with least possible requests. All Cache stored at "SiteURL/wp-content/uploads/nxt-addons/".', 'nexter-extension')}
                    </p>
                </div>
            </NxSection>

            <NxFeatureGrid>
                {perforData.map((obj) => (
                    <NxFeatureCard
                        key={obj.key}
                        icon={PERF_ICONS[obj.key]}
                        title={obj.name}
                        description={obj.desc}
                        isEnabled={toggleState[obj.key] == 'true'}
                        onChange={obj.field === 'toggle' ? () => handleToggleChange(obj.key) : undefined}
                        hideConfigure
                    />
                ))}
            </NxFeatureGrid>

            <NxSection
                title={__('Regenerate Files', 'nexter-extension')}
                actions={
                    <button
                        type="button"
                        className="nx-btn nx-btn--secondary nx-btn--sm"
                        onClick={() => handleButtonClick('regen')}
                        disabled={busy === 'regen'}
                    >
                        {busy === 'regen' ? __('Regenerating…', 'nexter-extension') : __('Regenerate all assets', 'nexter-extension')}
                    </button>
                }
            >
                <div className="nxt_card nxt_panel_card">
                    <p className="nxt_card__note">
                        {__('If you notice any discrepancies between the frontend and backend design, we recommend clicking the button above to regenerate the assets dynamically. This will ensure the design reflects the latest changes. We strongly suggest using this feature when changing domains or moving from a staging environment to live.', 'nexter-extension')}
                    </p>
                </div>
            </NxSection>

            <NxToasts items={toasts.items} dismiss={toasts.dismiss} />
        </NxPage>
    );
};

export default Tpgb_Performance;