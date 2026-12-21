import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import { ProPopup } from 'nexter-ui-component';
import { nxtInstallCall } from '../../apicall';

const ExtensionInstallPopup = ({ isPopupExtensionInstall, setIsPopupExtensionInstall }) => {
    const installLabel = nxtext_ajax_object?.dashData?.extensionactivate
        ? __('Activate Now', 'nexter-extension')
        : __('Install Now', 'nexter-extension');

    const handleInstall = (e) => {
        nxtInstallCall(e, true, 'nexter-extension');
    };

    return (
        <ProPopup
            open={Boolean(isPopupExtensionInstall)}
            onClose={() => setIsPopupExtensionInstall(false)}
            closeOnOverlay={true}
            details={{
                title: __('Install Nexter Extension to Unlock this Feature.', 'nexter-extension'),
                list: [
                    __('Replace 50+ WordPress Plugins', 'nexter-extension'),
                    __('Theme Builder, Code Snippets & SEO', 'nexter-extension'),
                    __('Modular Code', 'nexter-extension'),
                ],
            }} 
            buttonText={installLabel}
            onButtonClick={handleInstall}
            portal={true}
            container={document.body}
        />
    );
};

export default ExtensionInstallPopup;
