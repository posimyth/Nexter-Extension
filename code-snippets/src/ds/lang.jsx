/**
 * The four snippet languages: their stored type, the names people know them
 * by, and their logos. The logos keep their own colours - they are the
 * languages' marks, not interface colour.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';

const PhpLogo = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18" aria-hidden="true"><path fill="#5c6eb3" d="M18 9A9.002 9.002 0 0 1 .317 11.377 9 9 0 1 1 18 9" /><path fill="#f0f0f1" d="M4.577 6.267H1.262l-.945 5.11a9 9 0 0 0 .882 2.115h.308l.366-1.979h1.821c2.218 0 2.814-1.991 2.957-2.969a2.03 2.03 0 0 0-2.074-2.277m.48 2.442c-.08.554-.49 1.683-1.747 1.683H2.08l.55-2.974H3.88c1.22 0 1.258.737 1.176 1.291M17.648 6.498a2.2 2.2 0 0 0-1.006-.231h-3.314l-1.335 7.225h1.58l.366-1.979h1.821c.986 0 1.652-.395 2.099-.918a9.06 9.06 0 0 0-.211-4.097m-.525 2.211c-.08.554-.49 1.683-1.748 1.683h-1.23l.55-2.974h1.252c1.22 0 1.257.737 1.176 1.291M10.872 6.29h-1.92l.36-1.949H7.74l-1.335 7.225h1.573l.768-4.154h1.006c.668 0 1.12.143 1.025.763s-.643 3.362-.643 3.362h1.597s.62-3.052.716-3.91c.095-.86-.692-1.336-1.574-1.336" /></svg>
);
const HtmlLogo = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 20 20" aria-hidden="true"><path fill="#f16529" d="m14.539 6.375.17-1.914H5.29l.5 5.84h6.52l-.233 2.5-2.1.574-2.087-.58-.141-1.526H5.888l.237 3.041 3.856 1.094h.04v-.011l3.825-1.083.529-5.95H7.518l-.16-1.985zM2.5 1.25h15l-1.364 15.729L9.98 18.75l-6.115-1.771z" /></svg>
);
const CssLogo = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 20 20" aria-hidden="true"><path fill="#264de4" d="M17.507 1.26 16.1 17l-6.316 1.751-6.299-1.749L2.083 1.26z" /><path fill="#fff" d="M5.3 8.389l.173 1.93h4.321V8.39zM9.794 4.479H4.952l.175 1.93h4.667zM9.794 15.41v-2.009l-.008.002-2.15-.58-.138-1.54H5.56l.27 3.032 3.955 1.098zM12.166 10.318l-.224 2.504-2.154.581v2.009l3.958-1.097.03-.326.453-5.084.047-.518.349-3.908H9.788v1.931h2.721l-.176 1.977H9.788v1.931z" /></svg>
);
const JsLogo = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 20 20" aria-hidden="true"><path fill="#f7df1e" d="M1 2.667C1 1.747 1.746 1 2.667 1h14.666C18.253 1 19 1.746 19 2.667v14.666c0 .92-.746 1.667-1.667 1.667H2.667C1.747 19 1 18.254 1 17.333z" /><path fill="#000" d="M9.95 9.26c.47 0 .85.38.85.85v4.93c0 1.75-1.03 2.55-2.53 2.55-.991 0-1.68-.377-2.135-.914-.278-.328-.125-.804.243-1.026.402-.241.87-.049 1.24.24.152.118.336.19.582.19.55 0 .9-.22.9-1.08v-4.89c0-.47.38-.85.85-.85M14.7 9.17c.816 0 1.463.215 1.969.743.284.297.165.764-.177.99-.379.252-.861.066-1.264-.145a1.1 1.1 0 0 0-.528-.118c-.5 0-.81.32-.81.73 0 .5.31.71 1.04 1.02l.42.18c1.44.62 2.25 1.25 2.25 2.66 0 1.53-1.2 2.36-2.8 2.36-1.209 0-2.084-.439-2.652-1.084-.29-.33-.14-.818.239-1.038.39-.226.87-.072 1.214.22.295.25.665.402 1.159.402.7 0 1.15-.35 1.15-.83 0-.58-.46-.79-1.24-1.13l-.42-.18c-1.22-.52-2.03-1.17-2.03-2.55 0-1.27.97-2.23 2.48-2.23" /></svg>
);

export const LANGS = [
	{ type: 'php', label: 'PHP', name: __( 'PHP', 'nexter-extension' ), hint: __( 'Functions that run on the server', 'nexter-extension' ), Logo: PhpLogo },
	{ type: 'htmlmixed', label: 'HTML', name: __( 'HTML', 'nexter-extension' ), hint: __( 'Markup and content blocks', 'nexter-extension' ), Logo: HtmlLogo },
	{ type: 'css', label: 'CSS', name: __( 'CSS', 'nexter-extension' ), hint: __( 'Styles for the site', 'nexter-extension' ), Logo: CssLogo },
	{ type: 'javascript', label: 'JS', name: __( 'JavaScript', 'nexter-extension' ), hint: __( 'Scripts that run in the browser', 'nexter-extension' ), Logo: JsLogo },
];

export const langOf = ( type ) => LANGS.find( ( l ) => l.type === type ) || LANGS[ 0 ];

export const LangBadge = ( { type } ) => {
	const l = langOf( type );
	return (
		<span className="nxt_cs_lang">
			<l.Logo />
			<span>{ l.label }</span>
		</span>
	);
};
