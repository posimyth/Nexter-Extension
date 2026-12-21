import React, { useId } from 'react';
import { __ } from '@wordpress/i18n';
import NxButton from '../../components/nx-button';
import { NxIcon } from '../../components/nx-ui-icons';

const ThemeInstallPrompt = ({ title, description, features, installed, installing, onInstall, activateHref, exploreHref }) => {
    const titleId = useId();

    return (
        <div className="nxt_upsell">
            <section className="nx-modal nxt_upsell__card" role="region" aria-labelledby={titleId}>
                <div className="nx-modal__header nxt_upsell__head">
                    <span className="nx-badge nx-badge--primary nxt_upsell__badge">
                        <NxIcon.sparkle size={14} />
                        {__('Ultra-Lightweight WordPress Theme', 'nexter-extension')}
                    </span>
                    <h3 className="nx-modal__title" id={titleId}>{title}</h3>
                    <p className="nxt_upsell__desc">{description}</p>
                </div>
                <div className="nx-modal__body nxt_upsell__body">
                    <div className="nxt_upsell__plan">
                        <ul className="nxt_upsell__list">
                            {features.map((feature) => (
                                <li className="nxt_upsell__item" key={feature}>
                                    <NxIcon.check size={16} />
                                    {feature}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="nxt_upsell__actions">
                        <NxButton variant="primary" block href={installed ? activateHref : undefined} target={installed ? '_blank' : undefined} onClick={installed ? undefined : onInstall} loading={installing}>
                            {installed ? __('Activate Theme', 'nexter-extension') : __('Install Nexter Theme', 'nexter-extension')}
                        </NxButton>
                        <NxButton variant="secondary" block href={exploreHref} target="_blank">
                            {__('Explore All Features ', 'nexter-extension')}
                        </NxButton>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default ThemeInstallPrompt;
