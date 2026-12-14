/**
 * The frame every Code Snippets screen sits in.
 *
 * The same shell as the main dashboard - one rounded panel that scrolls on
 * its own, plus the side panel slot beside it - minus the Nexter sidebar,
 * because Code Snippets stays on its own admin page. Reusing the dashboard's
 * class names means its stylesheet (already loaded on this page) lays it out,
 * and NxSidePanel finds the slot it portals into.
 */
import React from 'react';

const CsShell = ( { children } ) => (
	<div className="nxt-ds nxtext_dashboard_main_cover nxt_cs_shell">
		<div className="nxp-container--flex nxt_cs_row">
			<div className="nxtext_dashinn_main_cover nxt_cs_main">{ children }</div>
			<div id="nxt-shell-panel" className="nxt_shell_panel" />
		</div>
	</div>
);

export default CsShell;
