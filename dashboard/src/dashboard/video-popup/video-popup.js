import React from 'react';
import { useLocation } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
import { Modal, Container } from 'nexter-ui-component';

const VIDEO_EMBED_URL =
    'https://www.youtube.com/embed/GyvnQ9iRy2k?autoplay=1&mute=1&controls=1&rel=0&playsinline=1';

const IFRAME_HEIGHT = 405;

const VideoPopup = ({ isVideoPopupVisible, setIsVideoPopupVisible }) => {
    const location = useLocation();
    const isDashboardPage = location.pathname.startsWith('/');

    const videoTitle = __(
        'WordPress Image Optimization WebP/AVIF, AI in Every Block, Form Submissions',
        'nexter-extension',
    );

    if (!isDashboardPage) {
        return null;
    }

    return (
        <Modal
            open={Boolean(isVideoPopupVisible)}
            onClose={() => setIsVideoPopupVisible(false)}
            size="xl"
            align="center"
            className="nxp-change-modal-popup nxp-rounded-lg"
            title={videoTitle}
            aria-label={videoTitle}
        >
            <Container
                containerType="flex"
                direction="column"
                align="center"
                className="nxp-w-full"
            >
                <iframe
                    src={VIDEO_EMBED_URL}
                    title={videoTitle}
                    className="nxp-w-full nxp-rounded-md"
                    style={{
                        height: IFRAME_HEIGHT,
                        border: 'none',
                        aspectRatio: '16 / 9',
                    }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                />
            </Container>
        </Modal>
    );
};

export default VideoPopup;
