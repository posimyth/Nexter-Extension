/**
 * Theme Builder as the main dashboard shows it (#/theme-builder/<type>):
 * the same screen as the full-screen page, with its redux store, minus the
 * page's own shell and sidebar - the dashboard's sidebar lists the types.
 */
import React from 'react';
import TbApp from './tb-app';
import { Providers } from '../redux/provider';
import './tb.scss';

const ThemeBuilderEmbed = ( { type } ) => (
	<Providers>
		<TbApp embedded type={ type } />
	</Providers>
);

export default ThemeBuilderEmbed;
