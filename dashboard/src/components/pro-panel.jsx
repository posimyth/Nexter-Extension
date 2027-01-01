/*
 * Settings screens that belong to the Pro plugins.
 *
 * This plugin holds no settings screen or saving code for the modules below. When Nexter Pro Extensions
 * is active it registers its own screens in window.nexterExtProPanels, and they are shown here.
 * Full pages (PRO_SCREEN_KEYS) can come from Nexter Pro Extensions or Nexter Blocks Pro and have only
 * Component( { ui } ).
 * An entry has: Component( { ui, values, onChange, data } ), defaults, entries( values ) => [ [ key, value ], … ].
 */
import { Component } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import Components from '../dashboard/components/components';
import Nexter_Icons from '../dashboard/components/icons';
import { Container, FileUpload } from 'nexter-ui-component';
import { appendFormData, nxtdash_fetch_api } from '../apicall';
import { Checkbox, Dropdown, Field, Input, Slider, Spinner, Textarea, Toggle, ToggleGrid } from './nx-controls';
import { NxSegmented, NxTabs } from './nx-form';
import NxPage from './nx-page';
import { NxPanelGroup, NxPanelRow } from './nx-panel';
import NxUpsell from './nx-upsell';

const PRO_PANEL_KEYS = [
    'clean-user-profile',
    'wp-login-white-label',
    'public-preview-drafts',
    'taxonomy-order',
    'redirect-404-page',
    'wp-right-click-disable',
    'email-login-notification',
    '2-fac-authentication',
];

const PRO_SCREEN_KEYS = ['white-label'];

const ui = {
    ...Components,
    Nexter_Icons,
    Checkbox, Container, Dropdown, Field, FileUpload, Input, Slider, Spinner, Textarea, Toggle, ToggleGrid,
    NxPage, NxTabs, NxUpsell, appendFormData, nxtdash_fetch_api, NxSegmented, NxPanelGroup, NxPanelRow,
};

const isEmpty = (values) => !values || ('object' === typeof values && 0 === Object.keys(values).length);

const valuesOf = (panel, values) => (isEmpty(values) ? panel.defaults : values);

const getProPanel = (key) => (PRO_PANEL_KEYS.includes(key) ? window.nexterExtProPanels?.[key] : undefined);

export const isProPanel = (key) => PRO_PANEL_KEYS.includes(key);

/* Adds the Pro module's settings to the save request. False when there is no Pro screen to save. */
export const appendProPanel = (formData, key, values) => {
    const panel = getProPanel(key);
    if (!panel) return false;
    panel.entries(valuesOf(panel, values)).forEach(([name, value]) => formData.append(name, value));
    return true;
};

/* Keeps the dashboard on screen when a Pro screen fails to draw. */
class PanelBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <NxPanelGroup>
                <p className="nx-hint">
                    {__('This settings screen could not be loaded. Update your Nexter Pro plugin to the latest version and try again.', 'nexter-extension')}
                </p>
            </NxPanelGroup>
        );
    }
}

export default function ProPanel({ module, values, onChange }) {
    const panel = getProPanel(module);

    if (!panel) {
        return (
            <NxPanelGroup>
                <p className="nx-hint">
                    {nxtext_ajax_object?.pro
                        ? __('Update Nexter Pro Extensions to the latest version to change these settings. Your saved settings stay active until then.', 'nexter-extension')
                        : __('These settings are part of Nexter Pro Extensions.', 'nexter-extension')}
                </p>
            </NxPanelGroup>
        );
    }

    const { roles, post_list: postTypes, taxonomy_list: taxonomies } = nxtext_ajax_object?.dashData || {};
    const Panel = panel.Component;

    return (
        <PanelBoundary key={module}>
            <Panel
                ui={ui}
                values={valuesOf(panel, values)}
                onChange={onChange}
                data={{ roles: roles || {}, postTypes: postTypes || {}, taxonomies: taxonomies || {} }}
            />
        </PanelBoundary>
    );
}

const getProScreen = (key) => (PRO_SCREEN_KEYS.includes(key) ? window.nexterExtProPanels?.[key]?.Component : undefined);

/* True when an active Pro plugin has added this page. */
export const hasProScreen = (key) => !!getProScreen(key);

export function ProScreen({ name }) {
    const Screen = getProScreen(name);

    return Screen ? <PanelBoundary key={name}><Screen ui={ui} /></PanelBoundary> : null;
}
