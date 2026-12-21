import React, { useState } from 'react';
import './custom_css_js.scss';
import AceEditor from 'react-ace-builds';
import 'ace-builds/src-noconflict/theme-twilight';
import 'ace-builds/src-noconflict/mode-css';
import 'ace-builds/src-noconflict/mode-javascript';
import { __ } from '@wordpress/i18n';
import NxPage, { NxSection } from '../../components/nx-page';
import { NxToasts, useNxToasts } from '../../components/nx-toast';

import { nxtdash_save_data } from '../../apicall';

const Custom_CSS_JS = () => {
    const [customCSS, setCustomCSS] = useState(nxtext_ajax_object.dashData.customCode.tpgb_custom_css_editor || '');
    const [customJS, setCustomJS] = useState(nxtext_ajax_object.dashData.customCode.tpgb_custom_js_editor || '');

    const toasts = useNxToasts();

    const handleSaveSettings = async (e) => {
        e.preventDefault();

        const saved = await nxtdash_save_data(e, {
            action: 'tpgb_custom_css_js_save',
            'submit-key': 'Save',
            tpgb_custom_css_editor: customCSS || '',
            tpgb_custom_js_editor: customJS || '',
            nonce_tpgb_custom_css_js: nxtext_ajax_object.ajax_nonce,
        });

        if (saved) {
            toasts.push({ tone: 'success', title: __('Saved', 'nexter-extension') });
        } else {
            toasts.push({ tone: 'error', title: __('Could not save. Please try again.', 'nexter-extension') });
        }
    };

    /* The editor draws its own chrome, so it is given no border of its own -
       the card around it is the frame. Height and font stay inline because Ace
       reads them as options rather than as CSS. */
    const editorOptions = {
        enableBasicAutocompletion: false,
        enableLiveAutocompletion: false,
        enableSnippets: false,
        showLineNumbers: true,
        tabSize: 2,
        useWorker: false,
    };

    const editorStyle = { width: '100%', height: '320px', resize: 'none' };

    return (
        <NxPage
            title={__('Custom CSS & JS', 'nexter-extension')}
            actions={
                <button type="button" className="nx-btn nx-btn--primary nx-btn--sm" onClick={handleSaveSettings}>
                    {__('Save settings', 'nexter-extension')}
                </button>
            }
        >
            <NxSection
                title={__('Custom CSS', 'nexter-extension')}
                description={__('Styles added here load on every page of your site.', 'nexter-extension')}
            >
                <div className="nxt_card nxt_code_card">
                    <AceEditor
                        mode="css"
                        theme="twilight"
                        className="nxt_code_editor"
                        onChange={setCustomCSS}
                        fontSize={14}
                        showPrintMargin={false}
                        showGutter={true}
                        value={customCSS}
                        setOptions={editorOptions}
                        style={editorStyle}
                    />
                </div>
            </NxSection>

            <NxSection
                title={__('Custom JS', 'nexter-extension')}
                description={__('Scripts added here run on every page of your site.', 'nexter-extension')}
            >
                <div className="nxt_card nxt_code_card">
                    <AceEditor
                        mode="javascript"
                        theme="twilight"
                        className="nxt_code_editor"
                        onChange={setCustomJS}
                        fontSize={14}
                        showPrintMargin={false}
                        showGutter={true}
                        value={customJS}
                        setOptions={editorOptions}
                        style={editorStyle}
                    />
                </div>
            </NxSection>

            <NxToasts items={toasts.items} dismiss={toasts.dismiss} />
        </NxPage>
    );
};

export default Custom_CSS_JS;