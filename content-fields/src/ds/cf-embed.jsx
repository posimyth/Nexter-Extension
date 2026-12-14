/**
 * Content Fields as the main dashboard shows it (#/content_fields): the same app as the
 * Content Fields admin page, inside the dashboard's shell instead of its own.
 *
 * No Router here - the dashboard's own HashRouter already mounts this at
 * `/content_fields/*`, so AppShell's own <Routes> (`/cpt/new`, `/migrate`, `/`) match
 * as relative paths against the matched remainder. A second Router here would nest
 * inside the dashboard's, which react-router-dom refuses outright.
 *
 * basePath tells AppShell's own navigate()/Link calls where they're mounted, since
 * those targets have a leading "/" and so are resolved from the dashboard's true
 * root rather than this remainder - without it, e.g. "Add New" jumps to the
 * dashboard's own "/cpt/new" (no such route) instead of "/content_fields/cpt/new".
 */
import React from 'react';
import { Provider } from 'react-redux';
import { AppShell } from '../App';
import { store } from '../store';

const CustomFieldsEmbed = () => (
	<div className="nxt_cf_main nxt_cf_embed">
		<Provider store={ store }>
			<AppShell basePath="/content_fields" />
		</Provider>
	</div>
);

export default CustomFieldsEmbed;
