import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { extraOptionsSave, nxtdash_fetch_api } from '../../apicall';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import NxFeatureCard from '../../components/nx-feature-card';
import NxSidePanel from '../../components/nx-side-panel';
import { NxPanelGroup, NxPanelRow, NxPanelFooter, NxChoiceList } from '../../components/nx-panel';
import { NxSegmented } from '../../components/nx-form';
import { NxTable } from '../../components/nx-data-table';
import { NxToasts, useNxToasts } from '../../components/nx-toast';
import { Alert, Badge, Button, Input, Toggle } from '../../components/nx-controls';

// Category IDs are frozen server-side (Nxt_Cookie_Consent::CATEGORY_IDS); this list only
// fixes the render order and must never invent or rename a category.
const CATEGORY_IDS = ['necessary', 'functional', 'analytics', 'marketing'];

// What each preset label on the Setup tab actually sets, matching the copy shown next to it.
// Only touches the handful of fields a preset can meaningfully speak for; everything else
// (categories, legal URLs, Consent Mode) is left alone regardless of preset.
const PRESET_RECIPES = {
    simple: { blocking: { enabled: true }, records: { enabled: false } },
    balanced: { blocking: { enabled: true }, records: { enabled: true, ip_mode: 'truncated', retention: 365 } },
    strict: { blocking: { enabled: true }, records: { enabled: true, ip_mode: 'hashed', retention: 730 } },
};
const PRESET_FIELD_KEYS = ['blocking.enabled', 'records.enabled', 'records.ip_mode', 'records.retention'];

const DOC_LINK = 'https://nexterwp.com/help/nexter-extension/cookie-consent/';

// Loose http(s) URL check for aria-invalid on the Legal tab's link fields — flags obvious
// typos (a bare domain, a stray space) without rejecting anything a real policy URL might use.
const isLikelyUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (e) {
        return false;
    }
};

let extensionInstall = (nxtext_ajax_object?.dashData?.extensioninstall) ? true : false;

const STATUS_VARIANT = { pass: 'success', warn: 'warning', fail: 'danger', unavailable: 'default' };

const s = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 1.5, fill: 'none' };
const COOKIE_ICON = (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 12.5A9 9 0 1 1 11.5 3a4 4 0 0 0 4.5 4.5 3 3 0 0 0 5 5Z" {...s} />
        <path d="M8.5 11.5h.01M12 16h.01M15.5 13.5h.01M9 15.5h.01" {...s} strokeWidth={2} />
    </svg>
);

/**
 * Cookie Consent: one feature card (master switch) whose Configure opens a side panel with the
 * full settings, the same card-and-panel pattern every other Security feature uses.
 *
 * Self-contained on purpose. Security mounts it inside its own card grid but it owns its panel,
 * its save and its toasts; the panel slot holds one panel at a time, so `onBeforeOpen` lets the
 * host close its own first, and a click on another card's Configure closes this one.
 */
const CookieConsent = ({ onBeforeOpen }) => {
    const dashData = nxtext_ajax_object?.dashData || {};

    // Merged defaults + stored option, sent once by PHP (Nxt_Cookie_Consent::get_settings()),
    // so no client-side default reconstruction is needed.
    const initial = dashData?.cookieConsent || {};
    const hasSettings = !!initial && Object.keys(initial).length > 0;

    const toasts = useNxToasts();
    const cellRef = useRef(null);

    const [switchOn, setSwitchOn] = useState(!!dashData?.nxtExtra?.['cookie-consent']?.switch);
    const [settings, setSettings] = useState(initial);
    const [open, setOpen] = useState(false);
    const [isPopupExtensionInstall, setIsPopupExtensionInstall] = useState(false);
    const [saving, setSaving] = useState(false);
    const [compliance, setCompliance] = useState(null);
    const [loadingCompliance, setLoadingCompliance] = useState(false);
    // A failed check must not leave an empty report: it reads as a clean bill of health.
    const [complianceError, setComplianceError] = useState('');
    const [activeTab, setActiveTab] = useState('setup');
    const [cookies, setCookies] = useState(null);
    const [cookieBusy, setCookieBusy] = useState('');

    const STATUS_LABEL = useMemo(() => ({
        pass: __('Pass', 'nexter-extension'),
        warn: __('Warning', 'nexter-extension'),
        fail: __('Fail', 'nexter-extension'),
        unavailable: __('Not available', 'nexter-extension'),
    }), []);

    // Fields a preset can set, once the admin has changed one by hand directly (not through
    // the preset itself) - this session only, matching "switching presets never overwrites
    // values you already customised" without needing a persisted dirty-flag per field.
    const customizedRef = useRef(new Set());

    const updatePath = useCallback((path, value) => {
        const key = path.join('.');
        if (PRESET_FIELD_KEYS.includes(key)) {
            customizedRef.current.add(key);
        }
        setSettings((prev) => {
            const next = JSON.parse(JSON.stringify(prev));
            let node = next;
            for (let i = 0; i < path.length - 1; i++) {
                if (!node[path[i]]) node[path[i]] = {};
                node = node[path[i]];
            }
            node[path[path.length - 1]] = value;
            return next;
        });
    }, []);

    // Applies a preset's recipe to the fields its own copy describes (Script Blocking, consent
    // records, IP mode, retention), skipping any the admin has already set by hand.
    const applyPreset = useCallback((preset) => {
        const recipe = PRESET_RECIPES[preset] || {};
        setSettings((prev) => {
            const next = JSON.parse(JSON.stringify(prev));
            next.preset = preset;
            if (recipe.blocking && !customizedRef.current.has('blocking.enabled')) {
                next.blocking = { ...(next.blocking || {}), enabled: recipe.blocking.enabled };
            }
            if (recipe.records) {
                next.records = { ...(next.records || {}) };
                if (!customizedRef.current.has('records.enabled') && 'enabled' in recipe.records) {
                    next.records.enabled = recipe.records.enabled;
                }
                if (!customizedRef.current.has('records.ip_mode') && recipe.records.ip_mode) {
                    next.records.ip_mode = recipe.records.ip_mode;
                }
                if (!customizedRef.current.has('records.retention') && recipe.records.retention) {
                    next.records.retention = recipe.records.retention;
                }
            }
            return next;
        });
    }, []);

    // The GTM blocking rule has no editor here, so choosing GTM-managed must align it or Compliance
    // Check warns about a rule the admin cannot reach. The prior action is kept so switching back
    // to Direct gtag.js restores blocking instead of leaving GTM unblocked.
    const gtmRuleBackup = useRef(null);
    const setConsentMode = useCallback((mode) => {
        setSettings((prev) => {
            const next = JSON.parse(JSON.stringify(prev));
            next.consent_mode = { ...(next.consent_mode || {}), mode };
            const rule = (next.blocking?.rules || []).find((r) => r.service === 'Google Tag Manager');
            if (rule) {
                if (mode === 'gtm' && rule.action !== 'never') {
                    gtmRuleBackup.current = rule.action;
                    rule.action = 'never';
                } else if (mode !== 'gtm' && gtmRuleBackup.current) {
                    rule.action = gtmRuleBackup.current;
                    gtmRuleBackup.current = null;
                }
            }
            return next;
        });
    }, []);

    const handleToggleSwitch = (e) => {
        setSwitchOn(e.target.checked);
        extraOptionsSave(e, 'cookie-consent', 'extra');
    };

    const handleClose = useCallback(() => setOpen(false), []);

    const handleOpen = () => {
        if (!extensionInstall) {
            setIsPopupExtensionInstall((prev) => !prev);
            return;
        }
        if (onBeforeOpen) onBeforeOpen();
        setActiveTab('setup');
        setOpen(true);
    };

    // Configure and the switch opt out of the panel's click-away (data-nxt-panel-keep), so another
    // card's Configure would otherwise leave this panel open beside the one it just opened.
    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            const keep = e.target.closest && e.target.closest('[data-nxt-panel-keep]');
            if (keep && cellRef.current && !cellRef.current.contains(keep)) {
                setOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    const handleSave = async () => {
        setSaving(true);
        const formData = new FormData();
        formData.append('action', 'nexter_cookie_consent_save');
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        formData.append('settings', JSON.stringify(settings));

        try {
            const response = await nxtdash_fetch_api(formData);
            if (response?.success) {
                if (response.data?.settings) {
                    setSettings(response.data.settings);
                }
                toasts.push({ tone: 'success', title: __('Settings saved', 'nexter-extension') });
                handleClose();
            } else {
                toasts.push({ tone: 'error', title: response?.data?.message || __('Could not save settings.', 'nexter-extension') });
            }
        } catch (err) {
            toasts.push({ tone: 'error', title: __('Could not save settings.', 'nexter-extension') });
        } finally {
            setSaving(false);
        }
    };

    const loadCompliance = useCallback(async () => {
        setLoadingCompliance(true);
        setComplianceError('');
        const formData = new FormData();
        formData.append('action', 'nexter_cookie_consent_compliance_check');
        formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
        try {
            const response = await nxtdash_fetch_api(formData);
            if (response?.success && Array.isArray(response?.data?.checks)) {
                setCompliance(response.data.checks);
            } else {
                // Keep the last good report on screen rather than blanking it.
                setComplianceError(
                    response?.data?.message ||
                        __('The compliance check could not be completed.', 'nexter-extension')
                );
            }
        } catch (err) {
            setComplianceError(__('The compliance check could not reach the server.', 'nexter-extension'));
        } finally {
            setLoadingCompliance(false);
        }
    }, []);

    // Only the Compliance Check tab needs this - it runs a live wp_remote_get() scan of the
    // site, so opening the panel on Setup (the default tab) must not trigger it.
    useEffect(() => {
        if (open && activeTab === 'compliance') {
            loadCompliance();
        }
    }, [open, activeTab, loadCompliance]);

    // Cookies tab: scanner endpoints use their own nonce, localised on every Nexter admin page.
    const scannerPost = useCallback(async (action, fields = {}) => {
        const cfg = window.nexterConsentScannerAdminConfig || {};
        const body = new URLSearchParams({ action, nonce: cfg.nonce || '', ...fields });
        const r = await fetch(cfg.ajaxUrl || window.ajaxurl, { method: 'POST', body, credentials: 'same-origin' });
        return r.json();
    }, []);

    const loadCookies = useCallback(async () => {
        try {
            const res = await scannerPost('nexter_consent_list_cookies');
            setCookies(res?.success ? res.data.cookies : []);
        } catch (err) {
            setCookies([]);
            toasts.push({ tone: 'error', title: __('Could not load the cookie list.', 'nexter-extension') });
        }
    }, [scannerPost]);

    useEffect(() => {
        if (open && activeTab === 'cookies') {
            loadCookies();
        }
    }, [open, activeTab, loadCookies]);

    const handleScanNow = async () => {
        if (!window.NexterConsentScanner) {
            toasts.push({ tone: 'error', title: __('The scanner could not be loaded. Reload the dashboard and try again.', 'nexter-extension') });
            return;
        }
        setCookieBusy('scan');
        try {
            await window.NexterConsentScanner.scanNow();
            await loadCookies();
            toasts.push({ tone: 'success', title: __('Scan complete. The cookie list is up to date.', 'nexter-extension') });
        } catch (err) {
            toasts.push({ tone: 'error', title: __('The scan could not be completed.', 'nexter-extension') });
        } finally {
            setCookieBusy('');
        }
    };

    const handleDeleteCookie = async (name) => {
        setCookieBusy(name);
        try {
            const res = await scannerPost('nexter_consent_delete_cookie', { name });
            if (!res?.success) throw new Error('delete');
            setCookies((prev) => (prev || []).filter((c) => c.name !== name));
        } catch (err) {
            toasts.push({ tone: 'error', title: __('Could not delete the cookie.', 'nexter-extension') });
        } finally {
            setCookieBusy('');
        }
    };

    const complianceCounts = useMemo(() => {
        const counts = { pass: 0, warn: 0, fail: 0, unavailable: 0 };
        (compliance || []).forEach((check) => {
            if (counts[check.status] !== undefined) counts[check.status]++;
        });
        return counts;
    }, [compliance]);

    const complianceRows = useMemo(
        () => (compliance || []).map((check, index) => ({ id: index, ...check })),
        [compliance]
    );

    // ── Setup tab ──────────────────────────────────────────────────────

    const setupTab = (
        <div className="nxt_panel_stack">
            <NxPanelGroup title={__('Preset', 'nexter-extension')}>
                <NxChoiceList
                    name="cookie_consent_preset"
                    ariaLabel={__('Preset', 'nexter-extension')}
                    value={settings.preset || 'balanced'}
                    onChange={applyPreset}
                    options={[
                        { value: 'simple', label: __('Simple', 'nexter-extension'), description: __('Blog / low-risk site: blocking on, consent log off.', 'nexter-extension') },
                        { value: 'balanced', label: __('Balanced', 'nexter-extension'), description: __('Most sites: consent log on, truncated IP, 12 months.', 'nexter-extension') },
                        { value: 'strict', label: __('Strict', 'nexter-extension'), description: __('Agencies / EU-facing: hashed IP, 24 months, blocking overlay.', 'nexter-extension') },
                    ]}
                />
            </NxPanelGroup>
            <p className="nx-prow__desc">{__('Switching presets never overwrites values you already customised.', 'nexter-extension')}</p>
            <Alert variant="info">
                {__('The banner itself (design, position, preferences modal) is built in Nexter Blocks. This screen configures the logic behind it: categories, blocking, records and integrations.', 'nexter-extension')}
            </Alert>

            <NxPanelGroup title={__('Categories & Cookies', 'nexter-extension')}>
                {CATEGORY_IDS.map((id) => {
                    const cat = settings.categories?.[id] || {};
                    const locked = id === 'necessary';
                    const enabled = locked ? true : !!cat.default;
                    return (
                        <NxPanelRow
                            key={id}
                            stacked
                            label={cat.label || id}
                            description={
                                locked
                                    ? __('Always on — required for the site to work, never shown to visitors as a choice.', 'nexter-extension')
                                    : __('Off by default until a visitor consents. Rename it below if it should read differently in the banner.', 'nexter-extension')
                            }
                            htmlFor={`cat-${id}`}
                            control={
                                <>
                                    {locked && <Badge variant="primary">{__('Locked', 'nexter-extension')}</Badge>}
                                    <Toggle
                                        checked={enabled}
                                        disabled={locked}
                                        label={cat.label || id}
                                        onChange={(checked) => !locked && updatePath(['categories', id, 'default'], checked)}
                                    />
                                </>
                            }
                        >
                            <Input
                                type="text"
                                id={`cat-${id}`}
                                value={cat.label || ''}
                                // The label is only editable while the category is enabled; Necessary is
                                // always enabled, the other three grey out with their toggle.
                                disabled={!enabled}
                                onChange={(e) => updatePath(['categories', id, 'label'], e.target.value)}
                            />
                        </NxPanelRow>
                    );
                })}
            </NxPanelGroup>

            <NxPanelGroup title={__('Script Blocking', 'nexter-extension')}>
                <NxPanelRow
                    label={__('Block non-essential scripts before consent', 'nexter-extension')}
                    description={__('18 default vendors (Google Analytics, Meta Pixel, YouTube, TikTok and more) are held until a visitor consents. Without this, the banner is decoration.', 'nexter-extension')}
                    control={
                        <Toggle
                            checked={!!settings.blocking?.enabled}
                            label={__('Block non-essential scripts before consent', 'nexter-extension')}
                            onChange={(val) => updatePath(['blocking', 'enabled'], val)}
                        />
                    }
                />
            </NxPanelGroup>
            <Alert variant="warning">
                {__('Blocking covers scripts that plugins and themes register with WordPress. A tag pasted directly into a page, a header/footer code box or a theme template is printed straight into the HTML and loads before consent; this plugin cannot stop it. Run Compliance Check to see whether your site has any.', 'nexter-extension')}
            </Alert>

            <NxPanelGroup title={__('Consent Records', 'nexter-extension')}>
                <NxPanelRow
                    label={__('Record consent decisions', 'nexter-extension')}
                    description={__('Turning this off means no proof of consent is stored.', 'nexter-extension')}
                    control={
                        <Toggle
                            checked={!!settings.records?.enabled}
                            label={__('Record consent decisions', 'nexter-extension')}
                            onChange={(val) => updatePath(['records', 'enabled'], val)}
                        />
                    }
                />
                {settings.records?.enabled && (
                    <>
                        <NxPanelRow label={__('IP address handling', 'nexter-extension')} stacked>
                            <NxChoiceList
                                name="cookie_consent_ip_mode"
                                ariaLabel={__('IP address handling', 'nexter-extension')}
                                value={settings.records?.ip_mode || 'truncated'}
                                onChange={(val) => updatePath(['records', 'ip_mode'], val)}
                                options={[
                                    { value: 'none', label: __('None', 'nexter-extension'), description: __('No IP is stored at all. Strongest option, but a record then carries no evidence of where it came from.', 'nexter-extension') },
                                    { value: 'truncated', label: __('Truncated', 'nexter-extension'), description: __('IPv4 /24, IPv6 /48; never the full address.', 'nexter-extension') },
                                    { value: 'hashed', label: __('Hashed', 'nexter-extension'), description: __('A one-way hash: it can confirm a given address matches a record, but cannot be read back.', 'nexter-extension') },
                                    { value: 'full', label: __('Full', 'nexter-extension'), description: __('Opt-in only. Stores the raw IP.', 'nexter-extension') },
                                ]}
                            />
                        </NxPanelRow>
                        <NxPanelRow
                            label={__('Delete consent records on uninstall', 'nexter-extension')}
                            description={__('Off by default. Records are your proof that consent was given, but once the plugin is deleted nothing can remove them later: the retention schedule and this screen go with it.', 'nexter-extension')}
                            control={
                                <Toggle
                                    checked={!!settings.records?.delete_on_uninstall}
                                    label={__('Delete consent records on uninstall', 'nexter-extension')}
                                    onChange={(val) => updatePath(['records', 'delete_on_uninstall'], val)}
                                />
                            }
                        />
                        <NxPanelRow label={__('Retention (days)', 'nexter-extension')} htmlFor="cc-retention" stacked>
                            <Input
                                type="number"
                                id="cc-retention"
                                min={1}
                                max={3650}
                                value={settings.records?.retention || 365}
                                onChange={(e) => updatePath(['records', 'retention'], Math.min(3650, Math.max(1, parseInt(e.target.value || '365', 10) || 365)))}
                            />
                        </NxPanelRow>
                    </>
                )}
            </NxPanelGroup>

            <NxPanelGroup title={__('Google Consent Mode', 'nexter-extension')}>
                <NxPanelRow
                    label={__('Enable Google Consent Mode v2', 'nexter-extension')}
                    description={__('Sends consent signals to Google on every decision, for ad personalisation and remarketing.', 'nexter-extension')}
                    control={
                        <Toggle
                            checked={!!settings.consent_mode?.enabled}
                            label={__('Enable Google Consent Mode v2', 'nexter-extension')}
                            onChange={(val) => updatePath(['consent_mode', 'enabled'], val)}
                        />
                    }
                />
                {settings.consent_mode?.enabled && (
                    <NxPanelRow
                        label={__('Integration path', 'nexter-extension')}
                        description={__('If Google Tag Manager manages Consent Mode itself, choose GTM-managed; GTM is then never blocked by this plugin.', 'nexter-extension')}
                        stacked
                    >
                        <NxChoiceList
                            name="cookie_consent_mode_path"
                            ariaLabel={__('Integration path', 'nexter-extension')}
                            value={settings.consent_mode?.mode || 'gtag'}
                            onChange={setConsentMode}
                            options={[
                                { value: 'gtag', label: __('Direct gtag.js', 'nexter-extension') },
                                { value: 'gtm', label: __('GTM-managed', 'nexter-extension') },
                            ]}
                        />
                    </NxPanelRow>
                )}
            </NxPanelGroup>

            <NxPanelGroup title={__('Legal', 'nexter-extension')}>
                <NxPanelRow label={__('Privacy Policy URL', 'nexter-extension')} htmlFor="cc-privacy-url" stacked>
                    <Input
                        type="url"
                        id="cc-privacy-url"
                        value={settings.legal?.privacy_policy_url || ''}
                        aria-invalid={!!settings.legal?.privacy_policy_url && !isLikelyUrl(settings.legal.privacy_policy_url)}
                        onChange={(e) => updatePath(['legal', 'privacy_policy_url'], e.target.value)}
                    />
                </NxPanelRow>
                <NxPanelRow label={__('Cookie Policy URL', 'nexter-extension')} htmlFor="cc-cookie-url" stacked>
                    <Input
                        type="url"
                        id="cc-cookie-url"
                        value={settings.legal?.cookie_policy_url || ''}
                        aria-invalid={!!settings.legal?.cookie_policy_url && !isLikelyUrl(settings.legal.cookie_policy_url)}
                        onChange={(e) => updatePath(['legal', 'cookie_policy_url'], e.target.value)}
                    />
                </NxPanelRow>
            </NxPanelGroup>
            <Alert variant="info">
                {__('This plugin never writes your privacy or cookie policy text; link your own page here. Add the [nexter_cookie_declaration] shortcode inside it for the factual cookie table.', 'nexter-extension')}
            </Alert>
        </div>
    );

    // ── Compliance tab ─────────────────────────────────────────────────

    const complianceTab = (
        <div className="nxt_panel_stack">
            <NxPanelGroup title={__('Compliance Check', 'nexter-extension')}>
                <NxPanelRow
                    label={__('Check the current configuration', 'nexter-extension')}
                    description={__('Reads the live configuration and reports pass, warning or fail for each documented check. Never shows a false pass.', 'nexter-extension')}
                    control={
                        <Button variant="secondary" size="sm" onClick={loadCompliance} disabled={loadingCompliance}>
                            {loadingCompliance ? __('Checking…', 'nexter-extension') : __('Re-check', 'nexter-extension')}
                        </Button>
                    }
                />
            </NxPanelGroup>

            <span className="screen-reader-text" role="status" aria-live="polite">
                {loadingCompliance
                    ? __('Running compliance check…', 'nexter-extension')
                    : Array.isArray(compliance) && compliance.length > 0
                        ? sprintf(
                              /* translators: %d: number of compliance checks run */
                              __('Compliance check complete: %d checks.', 'nexter-extension'),
                              compliance.length
                          )
                        : ''}
            </span>

            {complianceError && (
                <Alert variant="error">
                    <span role="alert">{complianceError}</span>{' '}
                    <Button variant="secondary" size="sm" onClick={loadCompliance} disabled={loadingCompliance}>
                        {__('Try again', 'nexter-extension')}
                    </Button>
                </Alert>
            )}

            {Array.isArray(compliance) && compliance.length > 0 && (
                <>
                    <NxPanelGroup>
                        <NxPanelRow label={__('Pass', 'nexter-extension')} control={<Badge variant="success">{complianceCounts.pass}</Badge>} />
                        <NxPanelRow label={__('Warning', 'nexter-extension')} control={<Badge variant="warning">{complianceCounts.warn}</Badge>} />
                        <NxPanelRow label={__('Fail', 'nexter-extension')} control={<Badge variant="danger">{complianceCounts.fail}</Badge>} />
                        <NxPanelRow label={__('Not available', 'nexter-extension')} control={<Badge>{complianceCounts.unavailable}</Badge>} />
                    </NxPanelGroup>
                    <NxTable
                        rows={complianceRows}
                        caption={__('Compliance check results', 'nexter-extension')}
                        columns={[
                            {
                                key: 'status',
                                label: __('Status', 'nexter-extension'),
                                width: '120px',
                                render: (row) => (
                                    <Badge variant={STATUS_VARIANT[row.status] || 'default'}>
                                        {STATUS_LABEL[row.status] || row.status}
                                    </Badge>
                                ),
                            },
                            { key: 'label', label: __('Check', 'nexter-extension') },
                            { key: 'message', label: __('Details', 'nexter-extension') },
                        ]}
                    />
                </>
            )}
        </div>
    );

    // ── Cookies tab ────────────────────────────────────────────────────

    const cookiesTab = (
        <div className="nxt_panel_stack">
            <NxPanelGroup title={__('Detected Cookies', 'nexter-extension')}>
                <NxPanelRow
                    label={__('Scan the site again', 'nexter-extension')}
                    description={__('Loads your main pages in the background and removes scanned cookies that are no longer found. A deleted cookie will not come back on later scans.', 'nexter-extension')}
                    control={
                        <Button variant="secondary" size="sm" onClick={handleScanNow} disabled={!!cookieBusy}>
                            {'scan' === cookieBusy ? __('Scanning…', 'nexter-extension') : __('Scan Now', 'nexter-extension')}
                        </Button>
                    }
                />
            </NxPanelGroup>
            <span className="screen-reader-text" role="status" aria-live="polite">
                {'scan' === cookieBusy ? __('Scanning the site…', 'nexter-extension') : ''}
            </span>
            <NxTable
                rows={cookies || []}
                rowKey="name"
                loading={null === cookies}
                caption={__('Cookies shown in the cookie declaration', 'nexter-extension')}
                empty={__('No cookies detected yet. Click Scan Now.', 'nexter-extension')}
                columns={[
                    { key: 'name', label: __('Name', 'nexter-extension'), className: 'is-wrap' },
                    { key: 'type', label: __('Type', 'nexter-extension'), width: '120px' },
                    { key: 'category', label: __('Category', 'nexter-extension'), width: '110px' },
                    {
                        key: 'actions',
                        label: __('Actions', 'nexter-extension'),
                        width: '90px',
                        render: (row) =>
                            row.own ? null : (
                                <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={() => handleDeleteCookie(row.name)}
                                    disabled={!!cookieBusy}
                                    aria-label={sprintf(
                                        /* translators: %s: cookie name */
                                        __('Delete %s', 'nexter-extension'),
                                        row.name
                                    )}
                                >
                                    {row.name === cookieBusy ? __('Deleting…', 'nexter-extension') : __('Delete', 'nexter-extension')}
                                </Button>
                            ),
                    },
                ]}
            />
        </div>
    );

    const docHref = nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on' ? '' : DOC_LINK;

    return (
        <>
            {/* display: contents keeps the card a direct grid item of the host's NxFeatureGrid. */}
            <div ref={cellRef} style={{ display: 'contents' }}>
                <NxFeatureCard
                    icon={COOKIE_ICON}
                    title={__('Cookie Consent', 'nexter-extension')}
                    description={__('Collect, store and honour visitor cookie consent, with prior script blocking.', 'nexter-extension')}
                    badge={__('NEW', 'nexter-extension')}
                    isEnabled={extensionInstall && switchOn}
                    isLocked={!extensionInstall}
                    onUpgradeClick={() => setIsPopupExtensionInstall((prev) => !prev)}
                    onChange={(e) => { if (extensionInstall) handleToggleSwitch(e); }}
                    onSettingsClick={handleOpen}
                    docsHref={docHref}
                    docsLabel={__('Read Docs', 'nexter-extension')}
                />
            </div>

            <NxSidePanel
                open={open}
                wide={activeTab !== 'setup'}
                title={__('Cookie Consent', 'nexter-extension')}
                byline={__('Collect, store and honour visitor cookie consent.', 'nexter-extension')}
                onClose={handleClose}
                footer={
                    <NxPanelFooter
                        docHref={docHref}
                        docLabel={__('Read How it Works', 'nexter-extension')}
                        onSave={activeTab === 'setup' && hasSettings ? handleSave : undefined}
                        saving={saving}
                        disabled={saving}
                        saveLabel={saving ? __('Saving…', 'nexter-extension') : __('Save', 'nexter-extension')}
                    />
                }
            >
                {hasSettings ? (
                    <div className="nxt_panel_stack">
                        <NxSegmented
                            ariaLabel={__('Cookie Consent sections', 'nexter-extension')}
                            options={[
                                { value: 'setup', label: __('Setup', 'nexter-extension') },
                                { value: 'cookies', label: __('Cookies', 'nexter-extension') },
                                { value: 'compliance', label: __('Compliance Check', 'nexter-extension') },
                            ]}
                            value={activeTab}
                            onChange={setActiveTab}
                        />
                        {activeTab === 'setup' ? setupTab : activeTab === 'cookies' ? cookiesTab : complianceTab}
                    </div>
                ) : (
                    <Alert variant="error">
                        {__('Cookie Consent settings could not be loaded. Reload the dashboard and try again.', 'nexter-extension')}
                    </Alert>
                )}
            </NxSidePanel>

            <NxToasts items={toasts.items} dismiss={toasts.dismiss} />

            {isPopupExtensionInstall &&
                <ExtensionInstallPopup isPopupExtensionInstall={isPopupExtensionInstall} setIsPopupExtensionInstall={setIsPopupExtensionInstall} />
            }
        </>
    );
};

export default CookieConsent;
