import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
import { nxtdash_fetch_api, appendFormData } from '../../apicall';
import { Alert } from '../../components/nx-controls';
import NxPage from '../../components/nx-page';
import { NxIcon } from '../../components/nx-ui-icons';

const plugin_url = nxtext_ajax_object.nxtex_url;
const keyResponse = nxtext_ajax_object.dashData?.keyActmsg || nxtext_ajax_object?.dashData?.tpgb_keyActmsg || {};
const ext_install = nxtext_ajax_object.dashData.extensioninstall;
const extensionPro = nxtext_ajax_object.dashData.extensionPro;

const STORE_DASHBOARD_URL = 'https://store.posimyth.com/dashboard/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings';
const TROUBLESHOOTING_URL = 'https://nexterwp.com/docs/how-to-install-and-activate-nexter-extension/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings';

const Activate_PRO = () => {
    const [activationKey, setActivationKey] = useState(
        nxtext_ajax_object.dashData?.nxtactivateKey?.nexter_activate_key
            || nxtext_ajax_object.dashData?.nxtactivateKey?.tpgb_activate_key
            || ''
    );
    const [activateRes, setactivateRes] = useState({ success: '', message: '' });
    const [isActivating, setIsActivating] = useState(false);
    const [isDeactivating, setIsDeactivating] = useState(false);

    const navigate = useNavigate();
    const isKeyValid = keyResponse.status === 'valid';

    useEffect(() => {
        if (
            (nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro)
            && nxtext_ajax_object.dashData.whiteLabel?.nxt_licence_tab === 'on'
        ) {
            navigate('/');
        }
    }, [navigate]);

    const handleInputChange = (event) => {
        setActivationKey(event.target.value);
    };

    const handlekeyAct = async (e) => {
        e.preventDefault();
        if (!activationKey) return;

        setIsActivating(true);
        const form = new FormData();
        const formData = {
            action: ext_install && extensionPro ? 'nexter_license_activate' : 'tpgb_license_activate',
            'submit-key': 'Activate',
            nexter_activate_key: activationKey,
            nexter_activte_nonce: nxtext_ajax_object.ajax_nonce,
        };
        appendFormData(form, formData);

        try {
            const res = await nxtdash_fetch_api(form);
            if (typeof res === 'string') {
                // Network or server failure: nothing was activated, so stay on the form.
                setactivateRes({ success: false, message: __('Could not reach the server. Please try again.', 'nexter-extension') });
                setIsActivating(false);
                return;
            }
            window.location.reload();
        } catch (error) {
            console.error('Error in Response:', error);
            setIsActivating(false);
        }
    };

    const formatKey = (key) => {
        if (isKeyValid && key.length > 4) {
            return '*'.repeat(key.length - 4) + key.slice(-4);
        }
        return key;
    };

    const handleDeactivate = async (e) => {
        e.preventDefault();
        setIsDeactivating(true);

        const form = new FormData();
        const formData = {
            action: ext_install && extensionPro ? 'nexter_license_deactivate' : 'tpgb_license_deactivate',
            'submit-key': 'Deactivate',
            nexter_deactivte_nonce: nxtext_ajax_object.ajax_nonce,
        };
        appendFormData(form, formData);

        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response;

            if (data && data.success) {
                setactivateRes({ success: '', message: '' });
                setActivationKey('');
                window.location.reload();
            } else {
                setactivateRes({ success: false, message: __('Could not deactivate the license. Please try again.', 'nexter-extension') });
                setIsDeactivating(false);
            }
        } catch (error) {
            console.error('Error in Response:', error);
            setIsDeactivating(false);
        }
    };

    /* The key field and the action that goes with the licence's state. */
    const keyRow = (
        <div className="nxt_activate__row">
            <input
                id="nxt-activation-key"
                className="nx-input"
                placeholder={__('Enter your key', 'nexter-extension')}
                type="text"
                autoComplete="off"
                spellCheck={false}
                disabled={isKeyValid}
                value={formatKey(activationKey)}
                onChange={handleInputChange}
                onKeyDown={(e) => { if ('Enter' === e.key && !isKeyValid) handlekeyAct(e); }}
            />
            {isKeyValid && keyResponse?.currentsite == true && (
                <button
                    type="button"
                    className={'nx-btn nx-btn--danger' + (isDeactivating ? ' nx-btn--loading' : '')}
                    disabled={isDeactivating}
                    onClick={handleDeactivate}
                >
                    {__('Deactivate', 'nexter-extension')}
                </button>
            )}
            {isKeyValid && keyResponse?.currentsite == false && keyResponse?.mainurl && (
                <a className="nx-btn nx-btn--primary" href={keyResponse.mainurl}>
                    {__('Manage', 'nexter-extension')}
                </a>
            )}
            {!isKeyValid && (
                <button
                    type="button"
                    className={'nx-btn nx-btn--primary' + (isActivating ? ' nx-btn--loading' : '')}
                    disabled={!activationKey || isActivating}
                    onClick={handlekeyAct}
                >
                    {__('Activate', 'nexter-extension')}
                </button>
            )}
        </div>
    );

    const alerts = (
        <>
            {activateRes.success === true && (
                <Alert variant="success" showIcon={false}>
                    {__('Congratulation! License Successfully Activated.', 'nexter-extension')}
                </Alert>
            )}
            {activateRes.success === false && (
                <Alert variant="error" showIcon={false}>
                    {activateRes.message}
                </Alert>
            )}
            {keyResponse.message && (
                <Alert variant={isKeyValid ? 'success' : 'error'} showIcon={false}>
                    <span dangerouslySetInnerHTML={{ __html: keyResponse.message }} />
                </Alert>
            )}
        </>
    );

    return (
        <NxPage narrow title={__('Activate PRO', 'nexter-extension')}>
            <section className="nxt_card nxt_activate" aria-labelledby="nxt-activate-title">
                <div className="nxt_activate__heading">
                    <h4 className="nxt_section__title nxt_activate__title" id="nxt-activate-title">
                        {isKeyValid ? __('License activated', 'nexter-extension') : __('Activate your license', 'nexter-extension')}
                        {isKeyValid && <span className="nx-badge nx-badge--success">{__('Active', 'nexter-extension')}</span>}
                    </h4>
                    <p className="nxt_section__desc">
                        {isKeyValid
                            ? __('PRO features and updates are switched on for this site.', 'nexter-extension')
                            : __('Unlock PRO blocks, extensions and updates on this site.', 'nexter-extension')}
                    </p>
                </div>

                <div className="nxt_activate__key">
                    <label className="nx-label" htmlFor="nxt-activation-key">{__('Enter your Activation Key', 'nexter-extension')}</label>
                    {keyRow}
                </div>

                {alerts}

                {/* Where the key comes from, said where the user needs it rather
                    than as a separate list of steps. */}
                {!isKeyValid && (
                    <div className="nxt_activate__hint">
                        <p className="nxt_activate__hint-title">
                            <NxIcon.info size={16} />
                            {__('Where can I find my key?', 'nexter-extension')}
                        </p>
                        <p className="nxt_activate__hint-text">
                            {__('Open the', 'nexter-extension')}{' '}
                            <a className="nx-link" href={STORE_DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
                                {__('POSIMYTH Store Dashboard', 'nexter-extension')}
                            </a>
                            {', '}{__('copy the license key listed under your subscription, then paste it above and hit Activate.', 'nexter-extension')}
                        </p>
                    </div>
                )}

                <p className="nxt_activate__help">
                    {__('Facing Issues?', 'nexter-extension')}{' '}
                    <a className="nx-link" href={TROUBLESHOOTING_URL} target="_blank" rel="noopener noreferrer">
                        {__('Check our troubleshooting guide', 'nexter-extension')}
                    </a>
                </p>
            </section>
        </NxPage>
    );
};

export default Activate_PRO;
