import React, { useState, useEffect } from 'react';
import { __ } from '@wordpress/i18n';
import { nxtdash_save_data } from '../../apicall';
import { ToastContainer, toast ,Slide } from 'react-toastify';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import { SETTINGS_ICONS, SETTINGS_FALLBACK_ICON } from './settingsIcons';

var SettingData = nxtext_ajax_object?.dashData?.settingData || [];

// Keys whose toggle should be ON when the user has never explicitly set them.
const DEFAULT_ON_KEYS = new Set([
    'gfont_load',
    'gbl_css',
    'nxt_enable_mcp_abilities',
    'nxt_form_submission_Disable',
]);

const Tpgb_Settings = ({ CustomSuccessToast = () => { } }) => {
    const [enabledSettings, setEnabledSettings] = useState(nxtext_ajax_object?.dashData?.extOption || {});
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [popupData, setPopupData] = useState(null);
    const [popupInputValue, setPopupInputValue] = useState({});
    // Shared "Share Non-Sensitive Details" consent (opt-in, default OFF). Same option the
    // onboarding checkbox and the inline notice use; fully reversible from here.
    const [shareAnalytics, setShareAnalytics] = useState(!!(nxtext_ajax_object?.dashData?.shareAnalytics));

    const handleShareAnalyticsChange = async (e) => {
        const next = !shareAnalytics;
        setShareAnalytics(next);
        try {
            const form = new FormData();
            form.append('action', 'nxt_set_share_analytics');
            form.append('security', nxtext_ajax_object.ajax_nonce);
            form.append('enabled', next ? '1' : '0');
            await fetch(nxtext_ajax_object.ajax_url, { method: 'POST', body: form });
        } catch (err) {
            console.error('Consent save failed:', err);
        }
        toast(<CustomSuccessToast />, {
            position: "top-right",
            autoClose: 800,
            limit: 1,
            closeOnClick: true,
            closeButton: false,
            pauseOnHover: false,
            hideProgressBar: true,
            transition: Slide,
            className: 'nxt-blocks-success-toast',
        });
    };


    const saveBlockStates = async (e, updatedStates) => {

        nxtdash_save_data(e, {
            'action': 'tpgb_connection_data_save',
            'submit-key': 'Save',
            'tpgb_connection_data': JSON.stringify(updatedStates),
            'nonce_tpgb_connection_data': nxtext_ajax_object.ajax_nonce
        })

        toast(<CustomSuccessToast />, {
            position: "top-right",
            autoClose: 800,
            limit: 1,
            closeOnClick: true,
            closeButton: false,
            pauseOnHover: false,
            hideProgressBar: true,
            transition: Slide,
            className: 'nxt-blocks-success-toast',
        });
    };

    const handleCheckboxChange = async (e, key) => {
        const newSettings = {
            ...enabledSettings,
            [key]: enabledSettings[key] === "enable" ? "disable" : "enable",
        };

        setEnabledSettings(newSettings);
        await saveBlockStates(e, newSettings);

    };

    useEffect(() => {

        setEnabledSettings(prev => {
            const defaults = {};
            DEFAULT_ON_KEYS.forEach(key => {
                if (!prev[key]) defaults[key] = "enable";
            });
            return { ...prev, ...defaults };
        });
        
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

    const handlePopupInputChange = (key, value) => {
        setPopupInputValue(prevState => ({
            ...prevState,
            [key]: value,
        }));
    };

    const handlePopupSave = async (e) => {
        if (popupData) {
            const updatedSettings = {
                ...enabledSettings,
                ...popupInputValue,
            };

            setEnabledSettings(updatedSettings);
            await saveBlockStates(e, updatedSettings);
            handleClosePopup();
        }
    };

    const helpOff = nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on';

    return (
        <NxPage narrow title={__('Settings', 'nexter-extension')}>
            <NxFeatureGrid>
                <NxFeatureCard
                    icon={SETTINGS_ICONS.share_analytics}
                    title={__('Share Non-Sensitive Details', 'nexter-extension')}
                    description={__('Help make Nexter faster and more stable. Share basic, non-sensitive info so we can catch conflicts and ship fixes quicker — no personal data, ever.', 'nexter-extension')}
                    isEnabled={shareAnalytics}
                    onChange={handleShareAnalyticsChange}
                    hideConfigure
                    docsHref={!helpOff ? (nxtext_ajax_object?.dashData?.shareAnalyticsDocs || 'https://nexterwp.com/docs/data-sharing/?utm_source=wpbackend&utm_medium=admin&utm_campaign=datasharingsettings') : ''}
                    docsLabel={__("See what's shared", 'nexter-extension')}
                />

                {SettingData.map((setting) => {
                    /* Each card carries one action across the full footer. A
                       setting that opens a form gets Configure, since that is
                       where the work is; one that only documents itself gets
                       Read Docs. Nothing here needs both. */
                    const hasPopup = !!setting.popDesc;
                    const docsHref = (!hasPopup && setting.docLink && !helpOff) ? setting.docLink : '';

                    return (
                        <NxFeatureCard
                            key={setting.key}
                            icon={SETTINGS_ICONS[setting.key] || SETTINGS_FALLBACK_ICON}
                            title={setting.name}
                            description={setting.desc}
                            isEnabled={enabledSettings[setting.key] === "enable" || (enabledSettings[setting.key] === undefined && DEFAULT_ON_KEYS.has(setting.key))}
                            onChange={(e) => handleCheckboxChange(e, setting.key)}
                            hideConfigure={!hasPopup}
                            onSettingsClick={hasPopup ? () => handleOpenPopup(setting) : undefined}
                            docsHref={docsHref}
                            docsLabel={__('Read Docs', 'nexter-extension')}
                        />
                    );
                })}
            </NxFeatureGrid>

            {isPopupVisible &&
                <>
                <Modal
                    open={isPopupVisible}
                    title={popupData.name}
                    byline={popupData.popDesc}
                    onClose={handleClosePopup}
                    footer={
                        <NxPanelFooter
                            docHref={(popupData.docLink && !helpOff) ? popupData.docLink : ''}
                            docLabel={__('Read How it Works', 'nexter-extension')}
                            onSave={(e) => handlePopupSave(e)}
                            saveLabel={__('Save', 'nexter-extension')}
                        />
                    }>
                    <NxPanelGroup>
                        {Object.keys(popupData.formField).map((key) => (
                            <NxPanelRow key={key} label={popupData.formField[key]} htmlFor={key} stacked>
                                <input
                                    id={key}
                                    type="text"
                                    className="nx-input"
                                    autoComplete="off"
                                    spellCheck={false}
                                    placeholder={popupData.formField[key]}
                                    value={popupInputValue[key] || ''}
                                    onChange={(e) => handlePopupInputChange(key, e.target.value)}
                                />
                            </NxPanelRow>
                        ))}
                    </NxPanelGroup>
                  </Modal>
                </>
            }
            <ToastContainer
                position="top-right"
                autoClose={500}
                limit={1}
                closeOnClick={true}
                closeButton={false}
                pauseOnHover={false}
                hideProgressBar={true}
                transition={Slide}
            />
        </NxPage>
    );
}

export default Tpgb_Settings;