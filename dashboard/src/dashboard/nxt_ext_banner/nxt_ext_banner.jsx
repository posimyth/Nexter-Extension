import React from 'react';
var plugin_url = nxtext_ajax_object.nxtex_url;
import { __ } from '@wordpress/i18n';
import {Container, Button, FeatureList} from 'nexter-ui-component'
const NxtWidgetBanner = () => {
    return (
        <Container containerType="grid" cols={{ lg: 5, md: 3, sm: 1 }} gap="sm" className='nxp-bg-grad nxp-items-center nxp-p-24 nxp-rounded-md nxp-mt-20'>
            <Container.Item colSpan={3}>
                <p className='nxt_ext_banner_top_sm_strip'><img src={plugin_url + 'assets/svg/dashboard_tab/shield_icon.svg'} draggable={false} />{ __('30 days Money-Back Guarantee', 'nexter-extension')}</p>
                <h2 className='nxp-heading nxp-pb-20 nxp-text-white nxp-weight-medium'>{ __('Upgrade to Nexter Pro to Unlock 120+ AI-Powered WordPress', 'nexter-extension') } <br/>{ __(' Blocks, 1000+ Ready Made Templates &', 'nexter-extension') }<br/>{ __(' 50+ Extensions.', 'nexter-extension') } </h2>

                <div className='nxp-flex nxp-gap-16 nxp-items-center'>
                    <Button variant="primary" className="nxp-bg-secondary" size="md" target="_blank" rel="noopener noreferrer" href='https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings'><img src={plugin_url + 'assets/svg/premium_icon.svg'} draggable={false} />{ __('Upgrade Now', 'nexter-extension')}</Button>
                    <Button variant="underline" className='nxp-text-white nxp-text-hover-white' size="sm" target="_blank" rel="noopener noreferrer" href='https://nexterwp.com/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings'>{ __('Learn More', 'nexter-extension')} </Button>
                </div>

                <FeatureList
                    layout="horizontal"
                    icon={<img src={plugin_url + 'assets/svg/dashboard_tab/tpae_check_white_icon.svg'} draggable={false} />}
                    items={[ __('100% Performance Optimised', 'nexter-extension'), __('Create Websites in 60 Secs', 'nexter-extension'), __('Trusted by 20K+ Users', 'nexter-extension')]}
                    className='nxp-mt-24'
                    textClassName="nxp-text-white"
                />
            </Container.Item>
            <Container.Item colSpan={2}>
                <img className='nxp-w-full' src={plugin_url + 'assets/images/nexter_ext_banner.png'} draggable={false} style={{objectFit: 'contain'}}></img>
            </Container.Item>
        </Container>
    )
}

export default NxtWidgetBanner;