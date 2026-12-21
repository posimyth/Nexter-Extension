/**
 * Whether the SEO module is on, and turning it on or off.
 *
 * "On" means two things together: the switch is saved as on, and the server
 * loaded the module for this request - which is what puts nxtContentSeoConfig
 * on the page and registers the REST routes the SEO screens call. The two can
 * disagree for exactly one page load after the switch flips, so flipping it
 * reloads the dashboard rather than showing screens with nothing behind them.
 */
import { nxtdash_fetch_api } from '../../apicall';

export const seoConfig = () => ( typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : null );

export const isSeoSwitchOn = () => !! nxtext_ajax_object?.dashData?.nxtExtra?.seo?.switch;

export const isSeoActive = () => isSeoSwitchOn() && !! seoConfig();

/** Brand label for the SEO product ("Nexter SEO", or the white-label name). */
export const seoBrand = () => seoConfig()?.whiteLabelData?.brandname || 'Nexter SEO';

/**
 * Save the module switch, then reload onto the given hash so the server
 * loads (or unloads) the module. Resolves false if the save failed, in which
 * case nothing reloads and the caller should say so.
 */
export const setSeoModule = async ( on, hash = '#/seo' ) => {
	const form = new FormData();
	form.append( 'action', on ? 'nexter_extra_ext_active' : 'nexter_extra_ext_deactivate' );
	form.append( 'extension_type', 'seo' );
	form.append( 'active_deactive', on ? 'active' : 'deactive' );
	form.append( 'nexter_nonce', nxtext_ajax_object.ajax_nonce );

	const res = await nxtdash_fetch_api( form );
	if ( ! res || 'object' !== typeof res || false === res.success ) return false;

	if ( nxtext_ajax_object?.dashData?.nxtExtra ) {
		nxtext_ajax_object.dashData.nxtExtra.seo = { ...( nxtext_ajax_object.dashData.nxtExtra.seo || {} ), switch: !! on };
	}

	if ( typeof window !== 'undefined' ) {
		if ( window.location.hash === hash ) {
			window.location.reload();
		} else {
			window.location.hash = hash;
			window.location.reload();
		}
	}
	return true;
};
