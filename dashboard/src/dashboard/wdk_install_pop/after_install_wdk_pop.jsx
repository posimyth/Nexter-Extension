import React, { useState, useEffect, useCallback } from 'react';
import { __ } from '@wordpress/i18n';
import { Modal, Container } from 'nexter-ui-component';
import { Spinner } from '../../components/nx-controls';

const IFRAME_HEIGHT = 510;

const AfterInstallWDKPop = ({
    isAfterWDKPopupVisible,
    setIsAfterWDKPopupVisible,
    wUnique,
    wdblock,
}) => {
    const [wdkloader, setwdkloader] = useState(true);
    const [updateWdk, setUpdateWdk] = useState(false);

    useEffect(() => {
        const onMessage = (event) => {
            if (event.data === 'closePopup') {
                setUpdateWdk(true);
            }
            if (event.data === 'openPopup') {
                setwdkloader(false);
            }
        };

        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, []);

    const publishWdkBlock = useCallback(() => {
        const blockList = nxtext_ajax_object.dashData.blockList || {};

        Object.keys(blockList).forEach((widgetKey) => {
            const widget = blockList[widgetKey];
            if (widget?.block_cate === 'WDesignKit' && widget.uniqueId === wdblock) {
                blockList[widgetKey].w_type = 'Publish';
            }
        });

        nxtext_ajax_object.dashData.blockList = blockList;
    }, [wdblock]);

    const handleClose = useCallback(() => {
        if (updateWdk) {
            publishWdkBlock();
        }
        setIsAfterWDKPopupVisible(false);
    }, [updateWdk, publishWdkBlock, setIsAfterWDKPopupVisible]);

    return (
        <Modal
            open={Boolean(isAfterWDKPopupVisible)}
            onClose={handleClose}
            size="xl"
            className="nxp-change-modal-popup"
            aria-label={__('WDesignKit block download', 'nexter-extension')}
        >
            <Container
                containerType="flex"
                direction="column"
                align="center"
                justify="center"
                className="nxp-w-full nxp-relative"
                style={{ minHeight: IFRAME_HEIGHT }}
            >
                {wdkloader && (
                    <Container
                        containerType="flex"
                        align="center"
                        justify="center"
                        className="nxp-w-full"
                        style={{ minHeight: IFRAME_HEIGHT }}
                        aria-busy="true"
                        aria-live="polite"
                    >
                        <Spinner type="wdk" size="lg" />
                    </Container>
                )}
                {wUnique && (
                    <iframe
                        id="wdk-ifram-content"
                        title={__('WDesignKit', 'nexter-extension')}
                        src={wUnique}
                        className="nxp-w-full nxp-rounded-md"
                        style={{
                            height: IFRAME_HEIGHT,
                            border: 'none',
                            display: wdkloader ? 'none' : 'block',
                        }}
                    />
                )}
            </Container>
        </Modal>
    );
};

export default AfterInstallWDKPop;
