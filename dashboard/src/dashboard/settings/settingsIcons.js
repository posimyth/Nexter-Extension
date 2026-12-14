/**
 * One mark per setting, drawn to the same 24px grid and 1.5 stroke as the
 * security icons so a card reads the same on either screen.
 */
import React from 'react';

const s = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const wrap = ( children ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ children }</svg>
);

export const SETTINGS_ICONS = {
	/* Map pin */
	gmap_api_switch: wrap( <><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" { ...s } /><circle cx="12" cy="10" r="2.5" { ...s } /></> ),
	/* Letterform */
	gfont_load: wrap( <><path d="M5 19 12 5l7 14" { ...s } /><path d="M8 14h8" { ...s } /></> ),
	/* Brackets */
	gbl_css: wrap( <><path d="M9 6 4 12l5 6" { ...s } /><path d="m15 6 5 6-5 6" { ...s } /></> ),
	/* Gauge */
	assets_performance: wrap( <><path d="M4 18a8 8 0 1 1 16 0" { ...s } /><path d="m12 14 4-4" { ...s } /></> ),
	/* Star */
	fontawesome_load: wrap( <><path d="m12 4 2.3 5 5.2.6-3.9 3.6 1.1 5.3L12 15.8 7.3 18.5l1.1-5.3L4.5 9.6 9.7 9 12 4Z" { ...s } /></> ),
	/* Stacked sheets */
	tpgb_template_load: wrap( <><rect x="4" y="4" width="12" height="12" rx="2" { ...s } /><path d="M8 20h10a2 2 0 0 0 2-2V8" { ...s } /></> ),
	/* Downward arrow into a tray */
	tpgb_lazy_render: wrap( <><path d="M12 4v9" { ...s } /><path d="m8.5 10 3.5 3.5L15.5 10" { ...s } /><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1" { ...s } /></> ),
	/* Crossed-out square */
	tpgb_dashicons_icon: wrap( <><rect x="4" y="4" width="16" height="16" rx="3" { ...s } /><path d="m8.5 15.5 7-7" { ...s } /></> ),
	/* Button with a slash */
	tpgb_preset_import: wrap( <><rect x="3" y="8" width="18" height="8" rx="3" { ...s } /><path d="m7 17 10-10" { ...s } /></> ),
	/* Toolbar */
	nxt_qab_enable: wrap( <><rect x="3" y="6" width="18" height="6" rx="2" { ...s } /><path d="m7 20 10-10" { ...s } /></> ),
	/* Plug */
	nxt_enable_mcp_abilities: wrap( <><path d="M9 3v5M15 3v5" { ...s } /><path d="M6 8h12v3a6 6 0 0 1-12 0V8Z" { ...s } /><path d="M12 17v4" { ...s } /></> ),
	/* Envelope with a tick */
	mailchmp: wrap( <><rect x="3" y="5" width="18" height="14" rx="2" { ...s } /><path d="m3.5 7 8.5 6 8.5-6" { ...s } /></> ),
	/* Shield with a tick */
	recaptcha: wrap( <><path d="M12 3 5 6v5.5c0 4 3 7.7 7 9.5 4-1.8 7-5.5 7-9.5V6l-7-3Z" { ...s } /><path d="m9 12 2 2 4-4" { ...s } /></> ),
	/* Chart */
	tpgb_event_tracking: wrap( <><path d="M4 20V10M10 20V5M16 20v-7M22 20H2" { ...s } /></> ),
	/* Form lines */
	nxt_form_submission_Disable: wrap( <><rect x="4" y="3" width="16" height="18" rx="2" { ...s } /><path d="M8 8h8M8 12h8M8 16h4" { ...s } /></> ),
	/* Palette */
	tpgb_swatches_enable: wrap( <><circle cx="12" cy="12" r="8.5" { ...s } /><circle cx="9" cy="10" r="1.3" { ...s } /><circle cx="15" cy="10" r="1.3" { ...s } /><circle cx="12" cy="15" r="1.3" { ...s } /></> ),
	/* Share — the analytics consent card, which is not in settingData */
	share_analytics: wrap( <><circle cx="18" cy="6" r="2.5" { ...s } /><circle cx="6" cy="12" r="2.5" { ...s } /><circle cx="18" cy="18" r="2.5" { ...s } /><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" { ...s } /></> ),
};

/* A sliders mark, for a setting added after this map was written. */
export const SETTINGS_FALLBACK_ICON = wrap(
	<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" { ...s } /><circle cx="16" cy="7" r="2" { ...s } /><circle cx="10" cy="17" r="2" { ...s } /></>
);

export default SETTINGS_ICONS;
