import React from 'react';
import { __ } from '@wordpress/i18n';
import { ProPopup } from 'nexter-ui-component';
import { nxtInstallCall } from '../../apicall';

/* The Blocks counterpart of the Extension install offer: shown when an item of Nexter Blocks
   is clicked while Nexter Blocks is not installed (or not active). */
const BlocksInstallPopup = ({ isPopupBlocksInstall, setIsPopupBlocksInstall }) => {
    const installLabel = nxtext_ajax_object?.dashData?.tpgbactivate
        ? __('Activate Now', 'nexter-extension')
        : __('Install Now', 'nexter-extension');

    const handleInstall = (e) => {
        nxtInstallCall(e, true, 'the-plus-addons-for-block-editor');
    };

    return (
        <ProPopup
            open={Boolean(isPopupBlocksInstall)}
            onClose={() => setIsPopupBlocksInstall(false)}
            closeOnOverlay={true}
            details={{
                title: __('Install Nexter Blocks to Unlock this Feature.', 'nexter-extension'),
                list: [
                    __('120+ AI-Powered WordPress Blocks', 'nexter-extension'),
                    __('1000+ Pre-made Starter Templates', 'nexter-extension'),
                    __('Performance Optimized', 'nexter-extension'),
                ],
            }}
            buttonText={installLabel}
            onButtonClick={handleInstall}
            portal={true}
            container={document.body}
        />
    );
};

export default BlocksInstallPopup;
