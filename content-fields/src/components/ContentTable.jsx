/**
 * Content list table (design-system NxTable): select, status toggle, name, type key,
 * last update + per-row actions (Edit / Duplicate / Export / Trash).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { NxTable } from 'nxt-dashboard/components/nx-data-table';
import { Checkbox, Button, Toggle, Separator } from 'nxt-dashboard/components/nx-controls';
import { Container, ConfirmButton } from './ui/fields';
import ContentRow from './ContentRow';
import { useBasePath } from '../App';
import { config } from '../api';

import { __, sprintf } from '@wordpress/i18n';

function getTypeKey( item ) {
	// Test the KEY, not item.data.
	const key = ( item && item.data && ( item.data.post_type_key || item.data.taxonomy_key ) ) || '';
	if ( ! key ) {
		return '';
	}
	return <span className="nx-chip">{ key }</span>;
}

/**
 * Post types a taxonomy is attached to, as chips — the list-table view of the form's "Post Type(s)" field
 * (object_type).
 *
 * @param {Object} item      List row.
 * @param {Object} labelsMap post type key => label.
 */
function getObjectTypes( item, labelsMap ) {
	const keys = ( item && item.data && Array.isArray( item.data.object_type ) ) ? item.data.object_type : [];
	if ( keys.length === 0 ) {
		return '—';
	}
	return (
		<Container align="center" gap="sm" wrap="wrap" style={{ maxWidth: '306px' }}>
			{ keys.map( ( key ) => (
				<span key={ key } className="nx-chip">{ labelsMap[ key ] || key }</span>
			) ) }
		</Container>
	);
}

/**
 * How many fields a field group defines.
 *
 * @param {Object} item List row.
 */
function getFieldCount( item ) {
	if ( item && typeof item.field_count === 'number' ) {
		return item.field_count;
	}
	const fields = item && item.data && item.data.fields;
	return Array.isArray( fields ) ? fields.length : 0;
}

// Mirrors ContentRow's title resolution — needed here to build a per-row accessible name for the status
// toggle, which otherwise announces as an unlabeled "switch" to screen reader users (WCAG 4.1.2).
function getItemTitle( item ) {
	if ( ! item || typeof item !== 'object' ) return '';
	return item.title || ( item.data && ( item.data.label || item.data.post_type_key || item.data.taxonomy_key ) ) || item.id || '';
}

// Format a MySQL "Y-m-d H:i:s" modified date into a short, readable date (site-local).
function formatLastUpdate( raw ) {
	if ( ! raw ) {
		return '—';
	}
	const d = new Date( String( raw ).replace( ' ', 'T' ) );
	if ( Number.isNaN( d.getTime() ) ) {
		return String( raw );
	}
	try {
		return d.toLocaleDateString( undefined, { year: 'numeric', month: 'short', day: 'numeric' } );
	} catch ( e ) {
		return String( raw );
	}
}

function ContentTable( {
	items,
	activeTab,
	selectedIds,
	toggleRowSelection,
	toggleSelectAllPage,
	statusMap,
	onStatusChange,
	onExport,
	onTrash,
	onDuplicate,
	deleteStatus,
	// Trash view: the same table, but rows are recoverable rather than editable.
	trashMode = false,
	onRestore,
	onDeletePermanently,
	// A search is active, so an empty table means "no match" rather than "nothing created".
	searching = false,
} ) {
	const navigate = useNavigate();
	const basePath = useBasePath();
	const allSelected = items.length > 0 && items.every( ( i ) => selectedIds.has( i.id ) );

	// post type key => label, for the Taxonomies tab's Post Type(s) column. Built once from the
	// localized config rather than per row.
	const postTypeLabels = useMemo( () => {
		const map = {};
		( config.postTypesList || [] ).forEach( ( pt ) => {
			if ( pt && pt.value ) {
				map[ pt.value ] = pt.label || pt.value;
			}
		} );
		return map;
	}, [] );

	const goEdit = useCallback( ( item ) => {
		const path = activeTab === 'group_fields' ? `/group-fields/${ item.id }` : activeTab === 'cpt' ? `/cpt/${ item.id }` : `/taxonomy/${ item.id }`;
		navigate( basePath + path );
	}, [ navigate, basePath, activeTab ] );

	const columns = [
		// Selection is offered in both views, but the actions behind it differ: Activate / Export / Move-to-Trash
		// on the live list, Restore / Delete Permanently in the Trash.
		{
			key: 'select',
			width: '48px',
			label: (
				<Checkbox
					checked={ items.length > 0 ? allSelected : false }
					onChange={ toggleSelectAllPage }
					label={ <span className="screen-reader-text">{ __( 'Select all', 'nexter-extension' ) }</span> }
				/>
			),
		},
		{ key: 'status', width: '88px', label: __( 'Status', 'nexter-extension' ) },
		{ key: 'name', label: __( 'Name', 'nexter-extension' ) },
		// Type Key only applies to Post Types / Taxonomies — hide it on the Group Fields tab.
		...( 'group_fields' !== activeTab ? [ { key: 'typeKey', label: __( 'Type Key', 'nexter-extension' ) } ] : [] ),
		// Post Type(s) is taxonomy-only: it is the taxonomy's object_type. Post types have no
		// equivalent single value here, and group fields use location rules instead.
		...( 'taxonomy' === activeTab ? [ { key: 'objectType', label: __( 'Post Type(s)', 'nexter-extension' ) } ] : [] ),
		// Total Fields is group-only: a post type or taxonomy has no field list of its own, so the column would
		// be an empty cell on every row of those two tabs.
		...( 'group_fields' === activeTab ? [ { key: 'totalFields', label: <span className="nxt-ct-center">{ __( 'Total Fields', 'nexter-extension' ) }</span> } ] : [] ),
		{ key: 'lastUpdate', label: __( 'Last Update', 'nexter-extension' ) },
	];

	const renderActions = ( item ) => {

		const isDeleting = !! ( deleteStatus && deleteStatus.get( item.id ) );

		// A trashed definition is not registered, so Edit / Export / Activate are meaningless here.
		// Offer only the two things that can be done with it.
		if ( trashMode ) {
			// Which operation is pending, not merely that one is: Empty Trash marks every row busy,
			// and a shared flag made each of them announce a restore while it was being deleted.
			const pending = deleteStatus ? deleteStatus.get( item.id ) : undefined;
			const isRestoring = 'restoring' === pending;
			const isRemoving = 'deleting' === pending || 'removing' === pending;

			return (
				<Container align="center" gap="sm" wrap="wrap">
					<Button
						variant="link"
						className="nxt_cf_link"
						disabled={ !! pending }
						onClick={ () => onRestore( item ) }
					>
						{ isRestoring ? __( 'Restoring…', 'nexter-extension' ) : __( 'Restore', 'nexter-extension' ) }
					</Button>
					<Separator orientation="vertical" />
					{ isRemoving ? (
						// No confirm prompt on a delete that is already running — there is nothing left to agree to.
						<Button
							variant="link"
							className="nxt_cf_link nxt_cf_danger_link"
							disabled
						>
							{ __( 'Deleting…', 'nexter-extension' ) }
						</Button>
					) : (
						<ConfirmButton
							variant="link"
							btnClassName="nxt_cf_link"
							message={ __( 'Delete this permanently? This cannot be undone. Any content stored under it stays in the database but remains inaccessible.', 'nexter-extension' ) }
							confirmText={ __( 'Delete', 'nexter-extension' ) }
							cancelText={ __( 'Cancel', 'nexter-extension' ) }
							onConfirm={ () => onDeletePermanently( item ) }
						>
							{ __( 'Delete Permanently', 'nexter-extension' ) }
						</ConfirmButton>
					) }
				</Container>
			);
		}

		const actions = [
			<Button key="edit" variant="link" className="nxt_cf_link" onClick={ () => goEdit( item ) }>
				{ __( 'Edit', 'nexter-extension' ) }
			</Button>,
			( activeTab === 'group_fields' && onDuplicate ) ? (
				<Button key="duplicate" variant="link" className="nxt_cf_link" onClick={ () => onDuplicate( item ) }>
					{ __( 'Duplicate', 'nexter-extension' ) }
				</Button>
			) : null,
			<Button key="export" variant="link" className="nxt_cf_link" onClick={ () => onExport( item ) }>
				{ __( 'Export', 'nexter-extension' ) }
			</Button>,
			<ConfirmButton
				key="trash"
				variant="link"
				btnClassName="nxt_cf_link"
				message={ __( 'Move this item to Trash?', 'nexter-extension' ) }
				confirmText={ __( 'Trash', 'nexter-extension' ) }
				cancelText={ __( 'Cancel', 'nexter-extension' ) }
				onConfirm={ () => onTrash( item.id ) }
			>
				{isDeleting ? __( 'Moving to Trash…', 'nexter-extension' ) : __( 'Move to Trash', 'nexter-extension' ) }
			</ConfirmButton>,
		].filter( Boolean );

		return (
			<Container align="center" gap="sm" wrap="wrap">
				{ actions.map( ( node, i ) => (
					<React.Fragment key={ node.key }>
						{ i > 0 && <Separator orientation="vertical" /> }
						{ node }
					</React.Fragment>
				) ) }
			</Container>
		);
	};

	// While a row is being deleted, dim + fade it (see .nxt-ct-cell--deleting/removing in app.css)
	// and swap its inline actions for a "Deleting…" indicator.
	const cellClassFor = ( item ) => {
		const ds = deleteStatus ? deleteStatus.get( item.id ) : undefined;
		return ds === 'removing' ? 'nxt-ct-cell--removing' : ds === 'deleting' ? 'nxt-ct-cell--deleting' : '';
	};

	const rows = items.map( ( item ) => {
		const checked = statusMap.has( item.id ) ? statusMap.get( item.id ) : ( item.data && item.data.active !== false );
		const isDeleting = !! ( deleteStatus && deleteStatus.get( item.id ) );
		const cellCls = cellClassFor( item );
		const wrap = ( node ) => ( cellCls ? <span className={ cellCls }>{ node }</span> : node );
		return {
			_item: item,
			select: wrap(
				<Checkbox
					checked={ selectedIds.has( item.id ) }
					onChange={ ( c ) => toggleRowSelection( item.id, c ) }
					/* translators: %s: content type or field group title */
					label={ <span className="screen-reader-text">{ sprintf( __( 'Select %s', 'nexter-extension' ), getItemTitle( item ) ) }</span> }
					disabled={ isDeleting }
				/>
			),
			// A trashed definition is not registered, so an Active toggle would be a control that
			// cannot do anything. Show its state instead.
			status: wrap( trashMode
				? <span className="nx-muted">{ __( 'Trashed', 'nexter-extension' ) }</span>
				: <Toggle
						checked={ !! checked }
						onChange={ ( c ) => onStatusChange( item, c ) }
						label={ `${ __( 'Active', 'nexter-extension' ) }: ${ getItemTitle( item ) }` }
					/> ),
			name: wrap(
				<Container direction='column' gap='sm'>
					<ContentRow item={ item } activeTab={ activeTab } />
					{renderActions( item )}
				</Container>
			),
			typeKey: wrap( getTypeKey( item ) || '—' ),
			// The centering span goes OUTSIDE wrap(): wrap() returns an inline span while a row is
			// being deleted, and a block child inside an inline parent has no width to centre in.
			totalFields: <span className="nxt-ct-center">{ wrap( getFieldCount( item ) ) }</span>,
			objectType: wrap( getObjectTypes( item, postTypeLabels ) ),
			lastUpdate: wrap( formatLastUpdate( item && item.last_update ) ),
		};
	} );

	// NxTable draws each cell from render(); the row objects above carry the ready-made nodes per key.
	const tableColumns = columns.map( ( c ) => ( { ...c, render: ( row ) => row[ c.key ] } ) );

	return (
		<NxTable
			columns={ tableColumns }
			rows={ rows }
			rowKey={ ( row ) => row._item.id }
			empty={ <span className="nx-muted">{ searching ? __( 'No items match your search.', 'nexter-extension' ) : __( 'No items yet. Add one above.', 'nexter-extension' ) }</span> }
		/>
	);
}

export default memo( ContentTable );
