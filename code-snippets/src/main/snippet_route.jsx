import React from 'react';
import { Route, HashRouter as Router, Routes } from 'react-router-dom';

import SnippetList from '../ds/snippet-list';
import CsShell from '../ds/shell';
import { CsToasts } from '../ds/toast';
import Create_Edit_Snippet from '../edit_snippet/edit_snippet';
import '../ds/cs.scss';

/* Every screen sits in the same shell; toasts are mounted once, here. */
const SnippetRoute = () => (
	<Router>
		<CsShell>
			<Routes>
				<Route path="/" element={ <SnippetList /> } />
				<Route path="/all_list" element={ <SnippetList /> } />
				<Route path="/edit/:id" element={ <Create_Edit_Snippet /> } />
				<Route path="/new" element={ <Create_Edit_Snippet /> } />
			</Routes>
		</CsShell>
		<CsToasts />
	</Router>
);

export default SnippetRoute;
