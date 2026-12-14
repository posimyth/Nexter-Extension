/**
 * Interface glyphs - the small icons that sit inside buttons, inputs, menus
 * and table rows.
 *
 * Drawn from the same Hugeicons "Stroke Standard" set the design system's
 * showroom uses (design-system/specs.js), on a 24px grid with a 1.5 stroke, so
 * an icon in a button here is the icon the showroom shows. Every one strokes
 * with currentColor and takes its size from the design system (.nx-btn > svg is
 * 20px, the sm button 18px), so none of them sets a colour of its own.
 *
 *   import { NxIcon } from '…/nx-ui-icons';
 *   <NxButton icon={ <NxIcon.plus /> }>Add rule</NxButton>
 */
import React from 'react';

const s = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };

const make = ( paths ) => {
	const Icon = ( { size = 20, className = '', ...rest } ) => (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={ size }
			height={ size }
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			focusable="false"
			className={ className || undefined }
			{ ...rest }
		>
			{ paths }
		</svg>
	);
	return Icon;
};

export const NxIcon = {
	plus: make( <path d="M12 4v16M20 12H4" { ...s } /> ),
	search: make( <><path d="m17 17 4 4" { ...s } /><path d="M19 11a8 8 0 1 0-16 0 8 8 0 0 0 16 0Z" { ...s } /></> ),
	check: make( <path d="M4.25 13.5 8.75 18 19.75 6" { ...s } /> ),
	x: make( <path d="M18 6 6 18M18 18 6 6" { ...s } /> ),
	chevDown: make( <path d="m6 9 6 6 6-6" { ...s } /> ),
	chevUp: make( <path d="m18 15-6-6-6 6" { ...s } /> ),
	chevLeft: make( <path d="m15 6-6 6 6 6" { ...s } /> ),
	chevRight: make( <path d="m9 6 6 6-6 6" { ...s } /> ),
	arrowLeft: make( <><path d="M4 12h16" { ...s } /><path d="m9 17-5-5 5-5" { ...s } /></> ),
	arrowRight: make( <><path d="M20 12H4" { ...s } /><path d="m15 17 5-5-5-5" { ...s } /></> ),
	external: make( <><path d="M16.5 7.5 6 18" { ...s } /><path d="M8 6.2s7.8-.7 9 .5c1.2 1.2.5 9 .5 9" { ...s } /></> ),
	dots: make( <><circle cx="6" cy="12" r="1" { ...s } /><circle cx="12" cy="12" r="1" { ...s } /><circle cx="18" cy="12" r="1" { ...s } /></> ),
	edit: make( <><path d="m16.2 4.6 1.4-1.4a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8l-1.4 1.4" { ...s } /><path d="m16.2 4.6-10.3 10.3a2 2 0 0 0-.5.9L4 20l4.2-1.4a2 2 0 0 0 .9-.5L19.4 7.8" { ...s } /></> ),
	trash: make( <><path d="m19.5 5.5-.9 14.6A2 2 0 0 1 16.6 22H7.4a2 2 0 0 1-2-1.9L4.5 5.5" { ...s } /><path d="M3 5.5h18M16 5.5l-1.2-2.9A1 1 0 0 0 13.8 2h-3.7a1 1 0 0 0-.9.6L8 5.5" { ...s } /><path d="M9.5 16.5v-6M14.5 16.5v-6" { ...s } /></> ),
	copy: make( <><path d="M7 16V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2Z" { ...s } /><path d="M3 6v14a2 2 0 0 0 2 2h12" { ...s } /></> ),
	upload: make( <><path d="M21 17v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5V17" { ...s } /><path d="M7.5 7.5 12 3l4.5 4.5M12 4v12" { ...s } /></> ),
	download: make( <><path d="M21 17v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5V17" { ...s } /><path d="m7.5 11.5 4.5 4.5 4.5-4.5M12 15V3" { ...s } /></> ),
	info: make( <><circle cx="12" cy="12" r="10" { ...s } /><path d="M12 16v-4M12 8h.01" { ...s } /></> ),
	warning: make( <><path d="M3.6 21h16.8a1.6 1.6 0 0 0 1.4-2.4L13.5 3.9a1.7 1.7 0 0 0-3 0L2.2 18.6A1.6 1.6 0 0 0 3.6 21Z" { ...s } /><path d="M12 9v4M12 17h.01" { ...s } /></> ),
	error: make( <><circle cx="12" cy="12" r="10" { ...s } /><path d="m15 15-6-6M9 15l6-6" { ...s } /></> ),
	checkCircle: make( <><circle cx="12" cy="12" r="10" { ...s } /><path d="m8 12.5 2.5 2.5L16 9.5" { ...s } /></> ),
	settings: make( <><path d="M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" { ...s } /><path d="M9.8 2.7 9 5l-1.6 1-2.5-.6a1 1 0 0 0-1.1.5L2.4 8.1a1 1 0 0 0 .2 1.3l1.8 1.6v2.1l-1.8 1.5a1 1 0 0 0-.2 1.3l1.4 2.3a1 1 0 0 0 1.1.5l2.5-.6 1.5.8.7 2.4a1 1 0 0 0 1 .7h2.8a1 1 0 0 0 1-.7l.7-2.4 1.5-.8 2.5.6a1 1 0 0 0 1.1-.5l1.4-2.3a1 1 0 0 0-.2-1.2l-1.8-1.8v-1.7l1.8-1.8a1 1 0 0 0 .2-1.2l-1.4-2.4a1 1 0 0 0-1.1-.4l-2.5.6L15 5l-.8-2.3a1 1 0 0 0-.9-.7h-2.6a1 1 0 0 0-.9.7Z" { ...s } /></> ),
	refresh: make( <><path d="M20 12a8 8 0 1 1-2.3-5.6" { ...s } /><path d="M20 4v5h-5" { ...s } /></> ),
	clock: make( <><circle cx="12" cy="12" r="10" { ...s } /><path d="M12 7v5l3 2" { ...s } /></> ),
	play: make( <path d="M7 4.5v15l12-7.5-12-7.5Z" { ...s } /> ),
	link: make( <><path d="M9.1 10.7 9.4 10.5a5 5 0 0 1 7.1 7.1L13.6 20.5a5 5 0 0 1-7.1-7.1l.4-.5" { ...s } /><path d="m17 11.1.5-.5a5 5 0 0 0-7.1-7.1L7.5 6.4a5 5 0 0 0 7.1 7.1l.2-.2" { ...s } /></> ),
	eye: make( <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" { ...s } /><circle cx="12" cy="12" r="3" { ...s } /></> ),
	filter: make( <path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5Z" { ...s } /> ),
	calendar: make( <><rect x="3" y="4.5" width="18" height="16.5" rx="2" { ...s } /><path d="M16 2.5v4M8 2.5v4M3 10h18" { ...s } /></> ),
	code: make( <><path d="m16 7 5 5-5 5M8 7l-5 5 5 5" { ...s } /></> ),
	file: make( <><path d="M8 7h8M8 11h4" { ...s } /><path d="M13 22H6a2 2 0 0 1-2-2L4 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11l-7 7Z" { ...s } /><path d="M20 15h-5a2 2 0 0 0-2 2v5" { ...s } /></> ),
	grid: make( <><rect x="3" y="3" width="7.5" height="7.5" rx="1" { ...s } /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1" { ...s } /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1" { ...s } /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1" { ...s } /></> ),
	list: make( <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" { ...s } /> ),
	power: make( <><path d="M12 3v8" { ...s } /><path d="M6.4 6.5a8 8 0 1 0 11.2 0" { ...s } /></> ),
	lock: make( <><path d="M4.5 13.5a4 4 0 0 1 4-4h7a4 4 0 0 1 4 4v3.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4v-3.5Z" { ...s } /><path d="M16.5 9.5V7a4.5 4.5 0 0 0-9 0v2.5M12 14.5v2" { ...s } /></> ),
	sparkle: make( <path d="M15 2c.9 4.2 2.6 6 7 7-4.2.9-6 2.6-7 7-.9-4.2-2.6-6-7-7 4.4-1 6.1-2.8 7-7ZM7 12c.7 3.2 2 4.3 5 5-3.2.7-4.3 2-5 5-.7-3.2-2-4.3-5-5 3.2-.7 4.3-2 5-5Z" { ...s } /> ),
	globe: make( <><circle cx="12" cy="12" r="10" { ...s } /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" { ...s } /></> ),
	image: make( <><circle cx="8" cy="8" r="1.5" { ...s } /><path d="M21.5 19.5v-15a2 2 0 0 0-2-2h-15a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2Z" { ...s } /><path d="m5.5 21.5 8.8-8a2 2 0 0 1 2.5-.2l4.7 3.2" { ...s } /></> ),
	drag: make( <path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01" { ...s } strokeWidth="2.5" /> ),
};

export default NxIcon;
