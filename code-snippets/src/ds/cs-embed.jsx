/**
 * Code Snippets as the main dashboard shows it (#/code_snippets): the same
 * list and editor as the snippets admin page, inside the dashboard's shell
 * instead of their own. The base path is set first so every link and
 * navigation stays under #/code_snippets.
 */
import React from 'react';
import SnippetList from './snippet-list';
import Create_Edit_Snippet from '../edit_snippet/edit_snippet';
import { CsToasts } from './toast';
import { setCsBase } from './paths';
import './cs.scss';

setCsBase( '/code_snippets' );

/* The snippets styles are scoped to the admin page's main wrapper; this one
   carries the same class without adding a box of its own. */
const Scope = ( { children } ) => <div className="nxt_cs_main nxt_cs_embed">{ children }</div>;

export const CodeSnippetsList = () => (
	<Scope>
		<SnippetList />
		<CsToasts />
	</Scope>
);

export const CodeSnippetsEditor = () => (
	<Scope>
		<Create_Edit_Snippet />
		<CsToasts />
	</Scope>
);
