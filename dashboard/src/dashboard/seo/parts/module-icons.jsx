/**
 * One mark per SEO module, on the same 24px grid and 1.5 stroke as the
 * dashboard's feature icons (components/nx-icons.jsx) so an SEO card reads like
 * every other card.
 */
import React from 'react';

const s = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const svg = ( children ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{ children }</svg>
);

const ICONS = {
	'meta-template': svg( <><path { ...s } d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path { ...s } d="M14 2v6h6" /><path { ...s } d="M8 13h8M8 17h5" /></> ),
	social: svg( <><circle { ...s } cx="12" cy="12" r="9" /><path { ...s } d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></> ),
	schema: svg( <><path { ...s } d="m4 7 8-4 8 4-8 4-8-4z" /><path { ...s } d="m4 12 8 4 8-4M4 17l8 4 8-4" /></> ),
	'image-seo': svg( <><rect { ...s } x="3" y="5" width="18" height="14" rx="2" /><circle { ...s } cx="9" cy="10" r="2" /><path { ...s } d="m3 16 5-5 4 4 3-3 6 6" /></> ),
	'home-page': svg( <><path { ...s } d="M3 11.5 12 4l9 7.5" /><path { ...s } d="M5 10v9h14v-9" /><path { ...s } d="M10 19v-6h4v6" /></> ),
	'archive-pages': svg( <><path { ...s } d="M4 7h16v12H4z" /><path { ...s } d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path { ...s } d="M8 12h8M8 16h5" /></> ),
	sitemaps: svg( <><circle { ...s } cx="12" cy="5" r="2" /><path { ...s } d="M12 7v4M6 15v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" /><circle { ...s } cx="6" cy="17" r="2" /><circle { ...s } cx="18" cy="17" r="2" /></> ),
	'robots-instructions': svg( <><rect { ...s } x="6" y="8" width="12" height="11" rx="2" /><path { ...s } d="M9 8V6a3 3 0 0 1 6 0v2" /><path { ...s } d="M10 13h.01M14 13h.01M10 16.5h4" /></> ),
	'robots-txt-editor': svg( <><path { ...s } d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path { ...s } d="M14 2v6h6" /><path { ...s } d="m10 13-2 2 2 2M14 13l2 2-2 2" /></> ),
	'instant-indexing': svg( <path { ...s } d="M13 3 5 14h6l-1 7 8-12h-6l1-6z" /> ),
	llms: svg( <><path { ...s } d="M15 2c.9 4.2 2.6 6 7 7-4.2.9-6 2.6-7 7-.9-4.2-2.6-6-7-7 4.4-1 6.1-2.8 7-7Z" /><path { ...s } d="M7 12c.7 3.2 2 4.3 5 5-3.2.7-4.3 2-5 5-.7-3.2-2-4.3-5-5 3.2-.7 4.3-2 5-5Z" /></> ),
	validation: svg( <><path { ...s } d="M12 3 20 7v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z" /><path { ...s } d="m9 12 2 2 4-4" /></> ),
	'redirection-manager': svg( <><path { ...s } d="M4 7h11a4 4 0 0 1 0 8H9" /><path { ...s } d="m7 4-3 3 3 3M12 12l-3 3 3 3" /></> ),
	'404-monitor': svg( <><path { ...s } d="M12 9v4M12 16.5h.01" /><path { ...s } d="M10.3 4.5h3.4L20 20H4L10.3 4.5z" /></> ),
};

export const ModuleIcon = ( { id } ) => ICONS[ id ] || svg( <><circle { ...s } cx="12" cy="12" r="9" /><path { ...s } d="M12 8v4M12 16h.01" /></> );

export default ModuleIcon;
