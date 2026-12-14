/**
 * Feature marks for the screens whose cards had none.
 *
 * One flat map keyed by the feature's own key, because a key is unique across
 * the dashboard - a screen looks its features up here rather than keeping a
 * map of its own. All drawn to the same 24px grid and 1.5 stroke as the
 * security icons, so a card reads the same wherever it appears.
 */
import React from 'react';

const k = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const i = ( children ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ children }</svg>
);

export const NX_FEATURE_ICONS = {
	/* ---- Utilities ---- */
	'adobe-font':            i( <><path d="M5 19 12 5l7 14" { ...k } /><path d="M9 14h6" { ...k } /></> ),
	'custom-upload-font':    i( <><path d="M12 15V4" { ...k } /><path d="m8.5 7.5 3.5-3.5 3.5 3.5" { ...k } /><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" { ...k } /></> ),
	'content-post-order':    i( <><path d="M4 7h10M4 12h13M4 17h7" { ...k } /><path d="m19 8 2 2-2 2" { ...k } /></> ),
	'taxonomy-order':        i( <><path d="M5 6h4M5 12h7M5 18h10" { ...k } /><circle cx="18" cy="6" r="2" { ...k } /></> ),
	'disable-gutenberg':     i( <><rect x="4" y="4" width="16" height="16" rx="3" { ...k } /><path d="m8.5 15.5 7-7" { ...k } /></> ),
	'frontend_style':        i( <><circle cx="12" cy="12" r="8.5" { ...k } /><circle cx="9.5" cy="10" r="1.2" { ...k } /><circle cx="14.5" cy="10" r="1.2" { ...k } /><circle cx="12" cy="15" r="1.2" { ...k } /></> ),
	'local-user-avatar':     i( <><circle cx="12" cy="9" r="3.5" { ...k } /><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" { ...k } /></> ),
	'media-replacement':     i( <><rect x="3.5" y="5" width="17" height="14" rx="2.5" { ...k } /><circle cx="9" cy="10" r="1.5" { ...k } /><path d="m4.5 17 4.5-4.5 4 4 3-2.5 3.5 3" { ...k } /></> ),
	'public-preview-drafts': i( <><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" { ...k } /><circle cx="12" cy="12" r="2.5" { ...k } /></> ),
	'redirect-404-page':     i( <><path d="M4 12h12" { ...k } /><path d="m13 8 4 4-4 4" { ...k } /><path d="M20 5v14" { ...k } /></> ),
	'regenerate-thumbnails': i( <><path d="M20 12a8 8 0 1 1-2.3-5.6" { ...k } /><path d="M20 4v5h-5" { ...k } /></> ),
	'rollback-manager':      i( <><path d="M4 12a8 8 0 1 0 2.3-5.6" { ...k } /><path d="M4 4v5h5" { ...k } /></> ),
	'smtp-email':            i( <><rect x="3" y="5" width="18" height="14" rx="2" { ...k } /><path d="m3.5 7 8.5 6 8.5-6" { ...k } /></> ),
	'view-admin-role':       i( <><circle cx="12" cy="8.5" r="3.5" { ...k } /><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" { ...k } /><path d="m16 5 1.5 1.5L21 3" { ...k } /></> ),
	'wp-debug-mode':         i( <><rect x="7" y="8" width="10" height="11" rx="5" { ...k } /><path d="M9 7.5 8 5M15 7.5 16 5M4 12h3M17 12h3M5 17l2-1M17 16l2 1" { ...k } /></> ),
	'wp-duplicate-post':     i( <><rect x="4" y="4" width="11" height="13" rx="2" { ...k } /><path d="M9 20h8a2 2 0 0 0 2-2V9" { ...k } /></> ),
	'wp-replace-url':        i( <><path d="M9.5 14.5 14.5 9.5" { ...k } /><path d="M10 6.5 11.5 5a4 4 0 0 1 5.7 5.7l-1.5 1.5" { ...k } /><path d="M14 17.5 12.5 19a4 4 0 0 1-5.7-5.7l1.5-1.5" { ...k } /></> ),

	/* ---- Performance ---- */
	'advance-performance':      i( <><path d="M4 18a8 8 0 1 1 16 0" { ...k } /><path d="m12 14 4-4" { ...k } /></> ),
	'disable-comments':         i( <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" { ...k } /><path d="m9 11 6-4" { ...k } /></> ),
	'disable-elementor-icons':  i( <><rect x="4" y="4" width="16" height="16" rx="3" { ...k } /><path d="M8.5 8.5v7M12 8.5v7M15.5 8.5v7" { ...k } /></> ),
	'disabled-image-sizes':     i( <><rect x="3.5" y="5" width="17" height="14" rx="2.5" { ...k } /><path d="m5 17 4.5-4.5 4 4 3-2.5 3 2.5" { ...k } /></> ),
	'google-fonts':             i( <><path d="M5 19 12 5l7 14" { ...k } /><path d="M9 14h6" { ...k } /></> ),
	'heartbeat-control':        i( <><path d="M3 12h4l2-5 3 10 2.5-6 1.5 3h5" { ...k } /></> ),
	'image-upload-optimize':    i( <><rect x="3.5" y="5" width="17" height="14" rx="2.5" { ...k } /><path d="M12 15V9" { ...k } /><path d="m9.5 11.5 2.5-2.5 2.5 2.5" { ...k } /></> ),
	'nexter-custom-image-sizes':i( <><rect x="4" y="4" width="16" height="16" rx="2.5" { ...k } /><path d="M9 4v16M4 9h16" { ...k } /></> ),
	'post-revision-control':    i( <><circle cx="12" cy="12" r="8.5" { ...k } /><path d="M12 7.5V12l3 1.8" { ...k } /></> ),
	'auto_convert':             i( <><path d="M4 8h11M4 8l3-3M4 8l3 3" { ...k } /><path d="M20 16H9M20 16l-3-3M20 16l-3 3" { ...k } /></> ),

	/* ---- Admin Interface ---- */
	'admin-menu-organizer':      i( <><rect x="4" y="4" width="6" height="16" rx="2" { ...k } /><path d="M13 8h7M13 12h7M13 16h4" { ...k } /></> ),
	'clean-up-admin-bar':        i( <><rect x="3" y="5" width="18" height="5" rx="2" { ...k } /><path d="m7 19 10-10" { ...k } /></> ),
	'clean-user-profile':        i( <><circle cx="12" cy="8.5" r="3.5" { ...k } /><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" { ...k } /></> ),
	'disable-admin-setting':     i( <><circle cx="12" cy="12" r="3" { ...k } /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.5 1.5M16.5 16.5 18 18M18 6l-1.5 1.5M7.5 16.5 6 18" { ...k } /></> ),
	'display-plugin-active-first': i( <><path d="M4 6h16M4 12h16M4 18h16" { ...k } /><path d="m6 6 2 2 3-3" { ...k } /></> ),
	'elementor-adfree':          i( <><rect x="3.5" y="5" width="17" height="14" rx="2.5" { ...k } /><path d="m8 16 8-8" { ...k } /></> ),
	'wider-admin-menu':          i( <><rect x="4" y="4" width="16" height="16" rx="2.5" { ...k } /><path d="M10 4v16" { ...k } /><path d="m13 10 2 2-2 2" { ...k } /></> ),
	'wp-login-white-label':      i( <><rect x="4" y="9" width="16" height="11" rx="2.5" { ...k } /><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" { ...k } /></> ),

	/* ---- Theme Customizer ---- */
	'theme-performance': i( <><path d="M4 18a8 8 0 1 1 16 0" { ...k } /><path d="m12 14 4-4" { ...k } /></> ),
};

/** Sliders, for a feature added after this map was written. */
export const NX_FALLBACK_ICON = i(
	<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" { ...k } /><circle cx="16" cy="7" r="2" { ...k } /><circle cx="10" cy="17" r="2" { ...k } /></>
);

export const iconFor = ( key ) => NX_FEATURE_ICONS[ key ] || NX_FALLBACK_ICON;

export default NX_FEATURE_ICONS;
