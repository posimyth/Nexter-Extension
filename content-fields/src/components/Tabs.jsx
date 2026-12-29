/**
 * Tabs: Post Types | Taxonomies | Group Fields.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { memo } from 'react';
import { NxTabs } from 'nxt-dashboard/components/nx-form';

import { __ } from '@wordpress/i18n';

function Tabs( { activeTab, onTabChange } ) {
	const options = [
		{ value: 'cpt', label: __( 'Post Types', 'nexter-extension' ), panelId: 'nxt-ct-tabpanel' },
		{ value: 'taxonomy', label: __( 'Taxonomies', 'nexter-extension' ), panelId: 'nxt-ct-tabpanel' },
		{ value: 'group_fields', label: __( 'Group Fields', 'nexter-extension' ), panelId: 'nxt-ct-tabpanel' },
	];

	return (
		<NxTabs
			options={ options }
			value={ activeTab }
			onChange={ onTabChange }
			ariaLabel={ __( 'Content Types', 'nexter-extension' ) }
		/>
	);
}

export default memo( Tabs );
