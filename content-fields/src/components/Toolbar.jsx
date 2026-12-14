/**
 * Toolbar: bulk actions + tab row (tabs + right-side search / add new).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dropdown } from 'nxt-dashboard/components/nx-controls';
import { NxSearch } from 'nxt-dashboard/components/nx-data-table';
import { Container, Button } from './ui/fields';
import Tabs from './Tabs';
import { useBasePath } from '../App';

import { __, _n, sprintf } from '@wordpress/i18n';

const PlusIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
		<path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.333" d="M8 3.332v9.333M3.333 8h9.333" />
	</svg>
);

function Toolbar( {
	activeTab,
	onTabChange,
	search,
	onSearchChange,
	hideListControls = false,
	bulkAction,
	onBulkActionChange,
	selectedCount,
	onApplyBulk,
	bulkBusy = '',
	trashMode = false,
	trashCount = 0,
	onToggleTrash,
	// Trash view only: empties everything trashed on the current tab, regardless of selection.
	emptyTrashCount = 0,
	emptyTrashBusy = false,
	onEmptyTrash,
	children,
} ) {
	const navigate = useNavigate();
	const basePath = useBasePath();

	const applyLabel = ( 'trash' === bulkBusy || 'delete_permanently' === bulkBusy )
		? __( 'Deleting…', 'nexter-extension' )
		: 'restore' === bulkBusy
		? __( 'Restoring…', 'nexter-extension' )
		: bulkBusy
		? __( 'Applying…', 'nexter-extension' )
		: __( 'Apply', 'nexter-extension' );

	const handleAddNewClick = useCallback( ( e ) => {
		e.preventDefault();
		const path = activeTab === 'cpt' ? '/cpt/new' : activeTab === 'taxonomy' ? '/taxonomy/new' : '/group-fields/new';
		navigate( basePath + path );
	}, [ navigate, basePath, activeTab ] );

	// The two views share one dropdown but never share options: Activate / Export / Move-to-Trash are
	// meaningless on a definition that is not registered, and Restore is meaningless on one that is.
	const bulkOptions = trashMode
		? [
			{ value: '', label: __( 'Bulk Actions', 'nexter-extension' ) },
			{ value: 'restore', label: __( 'Restore', 'nexter-extension' ) },
			{ value: 'delete_permanently', label: __( 'Delete Permanently', 'nexter-extension' ) },
		]
		: [
			{ value: '', label: __( 'Bulk Actions', 'nexter-extension' ) },
			{ value: 'activate', label: __( 'Activate', 'nexter-extension' ) },
			{ value: 'deactivate', label: __( 'Deactivate', 'nexter-extension' ) },
			{ value: 'export', label: __( 'Export', 'nexter-extension' ) },
			{ value: 'trash', label: __( 'Move to Trash', 'nexter-extension' ) },
		];

	const addNewLabel = activeTab === 'cpt'
		? __( 'Add New Post Type', 'nexter-extension' )
		: activeTab === 'taxonomy'
			? __( 'Add New Taxonomy', 'nexter-extension' )
			: __( 'Add New Field Group', 'nexter-extension' );

	const addNewHref = activeTab === 'cpt' ? '#/cpt/new' : activeTab === 'taxonomy' ? '#/taxonomy/new' : '#/group-fields/new';

	return (
		<Container direction="column" gap="sm" className="nxt_cf_toolbar">
			<Container align="center" gap="sm" wrap="wrap">
				{ ! hideListControls && (
					<>
						<Dropdown
							options={ bulkOptions }
							value={ bulkAction || '' }
							onChange={ onBulkActionChange }
							placeholder={ __( 'Bulk Actions', 'nexter-extension' ) }
						/>
						<Button variant="secondary" onClick={ onApplyBulk } loading={ !! bulkBusy } disabled={ !! bulkBusy || emptyTrashBusy }>
							{ applyLabel }
						</Button>
					</>
				) }
				{ selectedCount > 0 && (
					<span className="nx-muted">
						{ sprintf(
							/* translators: %s: number of selected items */
							_n( '%s item selected', '%s items selected', selectedCount, 'nexter-extension' ),
							selectedCount
						) }
					</span>
				) }
				{ /* Empty Trash ignores the selection on purpose — it is the "clear it all" escape
				     hatch, and the confirm names the exact count it is about to destroy. */ }
				{ trashMode && emptyTrashCount > 0 && onEmptyTrash && (
					<Button
						variant="danger"
						onClick={ onEmptyTrash }
						loading={ emptyTrashBusy }
						disabled={ emptyTrashBusy || !! bulkBusy }
					>
						{ emptyTrashBusy
							? __( 'Emptying…', 'nexter-extension' )
								: sprintf( /* translators: %d: number of items in the Trash */ __( 'Empty Trash (%d)', 'nexter-extension' ), emptyTrashCount ) }
					</Button>
				) }
				{ /* Only surfaced when something is recoverable, so it stays out of the way otherwise. */ }
				{ ( trashMode || trashCount > 0 ) && onToggleTrash && (
					<Button
						variant="link"
						className="nxt_cf_trash_toggle"
						onClick={ onToggleTrash }
						aria-pressed={ trashMode }
					>
						{ trashMode
							? __( '← Back to list', 'nexter-extension' )
								: sprintf( /* translators: %d: number of items in the Trash */ __( 'Trash (%d)', 'nexter-extension' ), trashCount ) }
					</Button>
				) }
			</Container>

			<div className="nx-card nxt_tablecard">
				<div className="nxt_tablecard__tabs">
					<Tabs activeTab={ activeTab } onTabChange={ onTabChange } />
				</div>
				<div className="nxt_tablecard__toolbar">
					<div className="nxt_tablecard__filters">
						{ ! hideListControls && (
							<NxSearch
								value={ search }
								onChange={ onSearchChange }
								placeholder={ __( 'Search', 'nexter-extension' ) }
								ariaLabel={ __( 'Search', 'nexter-extension' ) }
							/>
						) }
					</div>
					<div className="nxt_tablecard__actions">
						<Button
							variant="primary"
							href={ addNewHref }
							onClick={ handleAddNewClick }
							aria-label={ activeTab === 'group_fields' ? __( 'Add New Field Group', 'nexter-extension' ) : undefined }
						>
							<PlusIcon />
							{ addNewLabel }
						</Button>
					</div>
				</div>
				<div className="nxt_tablecard__body" role="tabpanel" id="nxt-ct-tabpanel" aria-label={ __( 'Content Types', 'nexter-extension' ) }>
					{ children }
				</div>
			</div>
		</Container>
	);
}

export default memo( Toolbar );
