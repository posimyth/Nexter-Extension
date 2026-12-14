/**
 * The prompt shown when someone picks a block or a setting their plan does
 * not cover.
 *
 * It is the White Label tab's upgrade card - NxUpsell - raised as a dialog,
 * so a locked control and a locked screen make the same offer in the same
 * words and the same shape. The package's ProPopup it replaced was a solid
 * blue slab that matched nothing else in the dashboard.
 */
import { useLocation } from 'react-router-dom';
import { __ } from '@wordpress/i18n';
import { NxUpsellDialog } from '../../components/nx-upsell';

const PRICING_URL = 'https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings';

const ProNotice = ( { isPopupVisible, setIsPopupVisible, isPopupType } ) => {
    const location = useLocation();
    const whiteLabel = location.pathname.startsWith( '/whitelabel' );
    const isBlocks = 'blocks' === isPopupType;

    /* Blocks is sold separately from the Extension, so each names its own
       plan, and White Label is only on the unlimited tier. */
    const offer = whiteLabel
        ? {
            title: __( 'White Label is a PRO feature', 'nexter-extension' ),
            description: __( 'Replace the Nexter name, logo and links with your own, so the dashboard carries your brand for your clients.', 'nexter-extension' ),
            plan: isBlocks
                ? __( 'Nexter Blocks PRO · Unlimited Sites', 'nexter-extension' )
                : __( 'Nexter PRO · Unlimited Sites', 'nexter-extension' ),
            features: [
                __( 'Your brand name, logo and links', 'nexter-extension' ),
                __( 'Better Performance & Security', 'nexter-extension' ),
                __( '50+ Extension Feature', 'nexter-extension' ),
            ],
        }
        : isBlocks
            ? {
                title: __( 'This block is a PRO feature', 'nexter-extension' ),
                description: __( 'Unlock every block and the full template library, and keep everything you have already set up.', 'nexter-extension' ),
                plan: __( 'Nexter Blocks PRO', 'nexter-extension' ),
                features: [
                    __( 'Performance Optimized', 'nexter-extension' ),
                    __( '120+ AI-Powered WordPress Blocks', 'nexter-extension' ),
                    __( '1000+ Pre-made Starter Templates', 'nexter-extension' ),
                ],
            }
            : {
                title: __( 'This feature is a PRO feature', 'nexter-extension' ),
                description: __( 'Unlock all 50+ extensions, and keep everything you have already set up.', 'nexter-extension' ),
                plan: __( 'Nexter PRO', 'nexter-extension' ),
                features: [
                    __( '50+ Extension Features', 'nexter-extension' ),
                    __( 'Better Performance & Security', 'nexter-extension' ),
                    __( 'Whitelabel Nexter Extension', 'nexter-extension' ),
                ],
            };

    return (
        <NxUpsellDialog
            open={ isPopupVisible }
            onClose={ () => setIsPopupVisible( false ) }
            title={ offer.title }
            description={ offer.description }
            plan={ offer.plan }
            features={ offer.features }
            ctaLabel={ __( 'Upgrade Now', 'nexter-extension' ) }
            ctaHref={ PRICING_URL }
            ctaIcon={
                <img
                    src={ nxtext_ajax_object.nxtex_url + 'assets/svg/premium_icon.svg' }
                    alt=""
                    draggable={ false }
                    width={ 18 }
                    height={ 18 }
                />
            }
            note={ __( "Use Code 'FIRST20' for FLAT 20%. (Offer applicable for 1st time only)", 'nexter-extension' ) }
        />
    );
};

export default ProNotice;
