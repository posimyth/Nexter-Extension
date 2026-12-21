/**
 * One mark per security feature, matching the 24x24 stroke set the sidebar and
 * the block cards use so a card reads the same wherever it appears.
 */
import React from 'react';

const s = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 1.5, fill: 'none' };

export const SECURITY_ICONS = {
	'advance-security': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M21 5C18.8786 3.17 15.6351 2 12 2C8.36494 2 5.12137 3.17 3 5V11C3 19 12 22 12 22C12 22 21 19 21 11L21 5Z" {...s} />
			<path d="M9 12L11 14L15 10" {...s} />
		</svg>
	),
	'captcha-security': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M4 4H20V20H4V4Z" {...s} />
			<path d="M8 12L11 15L16 9" {...s} />
		</svg>
	),
	'custom-login': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M11 3H6C4.34315 3 3 4.34315 3 6V18C3 19.6569 4.34315 21 6 21H11" {...s} />
			<path d="M15 8L19 12L15 16" {...s} />
			<path d="M19 12H9" {...s} />
		</svg>
	),
	'svg-upload': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 15V3M12 3L8 7M12 3L16 7" {...s} />
			<path d="M3 15V18C3 19.6569 4.34315 21 6 21H18C19.6569 21 21 19.6569 21 18V15" {...s} />
		</svg>
	),
	'2-fac-authentication': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M8 3H6C4.34315 3 3 4.34315 3 6V18C3 19.6569 4.34315 21 6 21H8" {...s} />
			<path d="M16 3H18C19.6569 3 21 4.34315 21 6V18C21 19.6569 19.6569 21 18 21H16" {...s} />
			<path d="M12 8V12L15 14" {...s} />
			<path d="M12 17.5H12.01" {...s} strokeWidth={2} />
		</svg>
	),
	'wp-right-click-disable': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M3 3L21 21" {...s} />
			<path d="M10.7 5.1A7 7 0 0 1 19 12v5M5 8v9a7 7 0 0 0 9.5 6.5" {...s} />
			<path d="M9 2H15C17.2091 2 19 3.79086 19 6V10" {...s} />
		</svg>
	),
	'email-login-notification': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M3 7L10.2 11.65C11.3 12.35 12.7 12.35 13.8 11.65L21 7" {...s} />
			<path d="M5 19H19C20.1046 19 21 18.1046 21 17V7C21 5.89543 20.1046 5 19 5H5C3.89543 5 3 5.89543 3 7V17C3 18.1046 3.89543 19 5 19Z" {...s} />
		</svg>
	),
	'limit-login-attempt': (
		<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
			<path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" {...s} />
			<path d="M12 7V12L15 14" {...s} />
		</svg>
	),
};

/** Anything without its own mark falls back to a generic shield. */
export const FALLBACK_ICON = (
	<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
		<path d="M21 5C18.8786 3.17 15.6351 2 12 2C8.36494 2 5.12137 3.17 3 5V11C3 19 12 22 12 22C12 22 21 19 21 11L21 5Z" {...s} />
	</svg>
);
