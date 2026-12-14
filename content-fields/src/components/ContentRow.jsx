/**
 * Content row – Name cell: clickable title that opens the editor.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBasePath } from '../App';

import { __ } from '@wordpress/i18n';

function getItemTitle( item ) {
	if ( ! item || typeof item !== 'object' ) return '';
	return item.title || ( item.data && ( item.data.label || item.data.post_type_key || item.data.taxonomy_key ) ) || item.id || '';
}

function editPath( activeTab, id ) {
	return activeTab === 'group_fields' ? `/group-fields/${ id }` : activeTab === 'taxonomy' ? `/taxonomy/${ id }` : `/cpt/${ id }`;
}

function ContentRow( { item, activeTab } ) {
	const navigate = useNavigate();
	const basePath = useBasePath();
	const itemId = item && item.id;

	const handleEdit = useCallback( ( e ) => {
		if ( ! itemId ) {
			return;
		}
		e.preventDefault();
		navigate( basePath + editPath( activeTab, itemId ) );
	}, [ navigate, basePath, activeTab, itemId ] );

	return (
		<a
			href={ `#${ basePath }${ editPath( activeTab, itemId ) }` }
			className="nxt_cf_label"
			style={ { textDecoration: 'none' } }
			onClick={ handleEdit }
		>
			{ getItemTitle( item ) }
		</a>
	);
}

export default memo( ContentRow );
