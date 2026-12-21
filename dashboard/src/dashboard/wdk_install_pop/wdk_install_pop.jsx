import React, { useMemo } from 'react';
import { __ } from '@wordpress/i18n';
import NxSidePanel from '../../components/nx-side-panel';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import { NxIcon } from '../../components/nx-ui-icons';
import { nxtInstallCall } from '../../apicall';

const WDK_LEARN_MORE_URL =
    'https://wdesignkit.com/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings';

const WdkInstallPopup = ({ isWDKPopupVisible, setIsWDKPopupVisible }) => {
    const featureItems = useMemo(
        () => [
            __('Get Access to 1000+ WordPress Templates', 'nexter-extension'),
            __('50+ Unique Gutenberg Blocks', 'nexter-extension'),
            __('Custom Gutenberg Block Builder', 'nexter-extension'),
            __('100% Customizable Blocks', 'nexter-extension'),
        ],
        [],
    );

    const accordionItems = useMemo(
        () => [
            {
                id: 'why-install',
                title: __('Why Do I Need to Install WDesignKit If I Already Have Nexter Blocks?', 'nexter-extension'),
                content: __(
                    'Using WDesignKit you will get access of extra Gutenberg Blocks, which is not part of Nexter Blocks. Those blocks built from Block Builder of WDesignKit and You can edit them from our Easy to Use Gutenberg Block Builder as well.',
                    'nexter-extension',
                ),
            },
            {
                id: 'why-not-nexter',
                title: __('Why Can’t These Blocks Be Part of Nexter Blocks?', 'nexter-extension'),
                content: __(
                    'We designed Nexter Blocks to focus on essential and core blocks that are required for most websites. WDesignKit, on the other hand, is a library with specialized creative blocks. You can download only those you want to use in WDesignKit.',
                    'nexter-extension',
                ),
            },
            {
                id: 'remove-wdk',
                title: __('Will the Blocks Remain If I Remove WDesignKit?', 'nexter-extension'),
                content: __(
                    'No, the Blocks will be removed if you delete WDesignKit, as it is required for blocks used from WDesignKit.',
                    'nexter-extension',
                ),
            },
            {
                id: 'performance',
                title: __('Will This Affect My Website Performance?', 'nexter-extension'),
                content: __(
                    'Not at all. Performance is our priority. WDesignKit will load assets of only blocks you downloaded and used on on that page. No extra assets will be loaded ever.',
                    'nexter-extension',
                ),
            },
        ],
        [],
    );

    const handleEnableBlocks = (e) => {
        nxtInstallCall(e, true, 'wdesignkit');
    };

    return (
        <NxSidePanel
            open={Boolean(isWDKPopupVisible)}
            onClose={() => setIsWDKPopupVisible(false)}
            title={__('Get 50+ more blocks from WDesignKit', 'nexter-extension')}
            byline={__('A free plugin by the same team, with creative Gutenberg blocks Nexter Blocks leaves out.', 'nexter-extension')}
            footer={
                <NxPanelFooter
                    docHref={WDK_LEARN_MORE_URL}
                    docLabel={__('Learn More', 'nexter-extension')}
                    onSave={handleEnableBlocks}
                    saveLabel={__('Enable Blocks', 'nexter-extension')}
                />
            }
        >
            <div className="nxt_panel_stack">
                <NxPanelGroup title={__('What you get', 'nexter-extension')}>
                    {featureItems.map((item) => (
                        <NxPanelRow key={item} icon={<NxIcon.check size={16} />} label={item} />
                    ))}
                </NxPanelGroup>
                <div className="nx-pgroup-stack">
                    {accordionItems.map((item, i) => (
                        <NxPanelGroup key={item.id} collapsible defaultOpen={0 === i} title={item.title}>
                            <NxPanelRow description={item.content} />
                        </NxPanelGroup>
                    ))}
                </div>
            </div>
        </NxSidePanel>
    );
};

export default WdkInstallPopup;
