/**
 * Custom names of the two products, for the screens that list them.
 *
 * The server sends the name in force for each product (empty when nothing changes it) as
 * dashData.wlProductNames; a screen shows it in place of the stock name.
 */
const KEYS = {
	'the-plus-addons-for-block-editor': 'blocks',
	'nexter-extension': 'extension',
};

export const wlName = ( which ) => {
	const names = ( typeof nxtext_ajax_object !== 'undefined' && nxtext_ajax_object?.dashData?.wlProductNames ) || {};
	const v = names[ which ];
	return 'string' === typeof v ? v.trim() : '';
};

/* The name to show for a product entry that has a `key` (its plugin slug) and a stock `name`. */
export const displayName = ( product ) => wlName( KEYS[ product?.key ] ) || product?.name;
