/**
 * List of CPT or Taxonomies: AdminHeader, Toolbar, Tabs, ContentTable.
 * Search, bulk actions (Activate, Deactivate, Export, Trash), status toggle, inline row actions.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { Spinner, Alert } from 'nxt-dashboard/components/nx-controls';
import { NxPagination } from 'nxt-dashboard/components/nx-data-table';
import { toast } from '../utils/toast';
import Toolbar from './Toolbar';
import ContentTable from './ContentTable';
import EmptyContentTypes from './EmptyContentTypes';
import { setItems, setActiveTab, removeItems, addItem } from '../slices/contentTypesSlice';
import { deleteItem, updateItemActive, duplicateFieldGroup, config, fetchTrash, restoreItem, deleteItemPermanently, fetchBootstrap } from '../api';

import { __, _n, sprintf } from '@wordpress/i18n';

// Export envelope schema version. Bump when the item shape changes so importers can migrate/warn.
const EXPORT_SCHEMA_VERSION = 1;

const ITEMS_PER_PAGE = 10;

// Row fade-out duration before it's dropped from the list — keep in sync with the
// .nxt-ct-cell--removing transition in app.css.
const ROW_EXIT_MS = 300;

function filterItems( items, activeTab, searchTerm ) {
	const kind = activeTab === 'taxonomy' ? 'taxonomy' : activeTab === 'group_fields' ? 'group_fields' : 'cpt';
	const term = searchTerm.trim().toLowerCase();
	return items
		.filter( ( i ) => i.kind === kind )
		.filter( ( i ) => {
			if ( ! term ) return true;
			const title = i.title || ( i.data && ( i.data.label || i.data.post_type_key || i.data.taxonomy_key || i.data.title ) ) || '';
			const key = ( i.data && ( i.data.post_type_key || i.data.taxonomy_key || i.data.key ) ) || '';
			const typeLabel = activeTab === 'cpt' ? 'post type' : activeTab === 'taxonomy' ? 'taxonomy' : 'field group';
			return (
				String( title ).toLowerCase().includes( term ) ||
				String( key ).toLowerCase().includes( term ) ||
				typeLabel.includes( term )
			);
		} );
}

/** Keep only the portable fields; drop internal id/status/last_update (re-derived on import). */
function stripInternalFields( item ) {
	return {
		kind: item && item.kind ? item.kind : 'cpt',
		title: item && item.title ? item.title : '',
		data: item && item.data && typeof item.data === 'object' ? item.data : {},
	};
}

/** Slug from the current host for the export filename. */
function exportSiteSlug() {
	try {
		const host = ( window.location && window.location.hostname ) || 'site';
		return host.replace( /[^a-z0-9]+/gi, '-' ).replace( /^-+|-+$/g, '' ).toLowerCase() || 'site';
	} catch ( e ) {
		return 'site';
	}
}

/**
 * Download definitions as a versioned envelope so imports have a compatibility guardrail
 * (schema_version) and provenance (generator / plugin_version / exported_at).
 *
 * @param {Array|Object} items One or more list rows.
 */
function downloadExport( items ) {
	const list = ( Array.isArray( items ) ? items : [ items ] ).map( stripInternalFields );
	const envelope = {
		generator: 'Content Fields',
		plugin_version: ( config && config.pluginVer ) ? config.pluginVer : '',
		schema_version: EXPORT_SCHEMA_VERSION,
		exported_at: new Date().toISOString(),
		items: list,
	};
	const date = new Date().toISOString().slice( 0, 10 );
	const filename = `nexter-fields-${ exportSiteSlug() }-${ date }.json`;

	const blob = new Blob( [ JSON.stringify( envelope, null, 2 ) ], { type: 'application/json' } );
	const url = URL.createObjectURL( blob );
	const a = document.createElement( 'a' );
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL( url );
}

export default function List() {
	const dispatch = useDispatch();
	const { items, loading, error, activeTab } = useSelector( ( state ) => state.contentTypes );
	const [ search, setSearch ] = useState( '' );
	const [ currentPage, setCurrentPage ] = useState( 1 );
	const [ selectedIds, setSelectedIds ] = useState( new Set() );
	const [ bulkAction, setBulkAction ] = useState( '' );
	const [ statusMap, setStatusMap ] = useState( () => new Map() );
	// Per-row delete lifecycle: id → 'deleting' (request in flight) | 'removing' (fading out).
	const [ deleteStatus, setDeleteStatus ] = useState( () => new Map() );
	// Which bulk action is currently running ('' = idle), used to label/disable the Apply button.
	const [ bulkBusy, setBulkBusy ] = useState( '' );
	// Trash view. Trashed definitions are not in Redux (the bootstrap/list endpoints exclude them),
	// so they are held separately and fetched on demand.
	const [ trashMode, setTrashMode ] = useState( false );
	const [ trashItems, setTrashItems ] = useState( [] );
	const [ trashLoading, setTrashLoading ] = useState( false );
	// Empty Trash runs outside the bulk dropdown (it ignores the selection), so it needs its own
	// busy flag — sharing bulkBusy would leave the Apply button spinning for an unrelated action.
	const [ emptyingTrash, setEmptyingTrash ] = useState( false );

	// Three things write trashItems — loadTrash(), the [items] refresh below, and the optimistic removal in
	// restore / delete-permanently — and fetches are not guaranteed to resolve in the order they were issued.
	const trashSeqRef = useRef( 0 );
	// deleteStatus only disables from the next render; this ref blocks a double-click within the same one.
	const inFlightRef = useRef( new Set() );

	const loadTrash = useCallback( () => {
		const seq = ++trashSeqRef.current;
		setTrashLoading( true );
		return fetchTrash()
			.then( ( res ) => {
				if ( seq !== trashSeqRef.current ) return;
				setTrashItems( Array.isArray( res && res.items ) ? res.items : [] );
			} )
			.catch( ( e ) => {
				if ( seq !== trashSeqRef.current ) return;
				toast.error( e.message || __( 'Could not load the Trash.', 'nexter-extension' ) );
			} )
			.finally( () => {
				if ( seq === trashSeqRef.current ) setTrashLoading( false );
			} );
	}, [] );

	// Keep the "Trash (N)" count honest without the user having to open the view: refresh it
	// whenever the active list changes, since that is when something was just trashed or restored.
	useEffect( () => {
		const seq = ++trashSeqRef.current;
		fetchTrash()
			.then( ( res ) => {
				if ( seq !== trashSeqRef.current ) return;
				setTrashItems( Array.isArray( res && res.items ) ? res.items : [] );
			} )
			.catch( () => { /* count is cosmetic — a failure here must not disrupt the list */ } );
	}, [ items ] );

	// Re-entering the list (or refocusing the tab) re-syncs, so definitions created elsewhere show up.
	// The first load is App's; skip it here (loading is still true then).
	const firstLoadRef = useRef( loading );
	const lastSyncRef = useRef( 0 );
	const syncList = useCallback( () => {
		lastSyncRef.current = Date.now();
		fetchBootstrap()
			.then( ( data ) => dispatch( setItems( [ ...( data.cpt_tax_items || [] ), ...( data.field_group_items || [] ) ] ) ) )
			.catch( () => { /* keep the list we already have */ } );
	}, [ dispatch ] );
	useEffect( () => {
		if ( ! firstLoadRef.current ) {
			syncList();
		}
		const onFocus = () => {
			if ( Date.now() - lastSyncRef.current > 10000 && ! inFlightRef.current.size ) {
				syncList();
			}
		};
		window.addEventListener( 'focus', onFocus );
		return () => window.removeEventListener( 'focus', onFocus );
	}, [ syncList ] );

	const onToggleTrash = useCallback( () => {
		setTrashMode( ( prev ) => {
			const next = ! prev;
			if ( next ) { loadTrash(); }
			return next;
		} );
		setSelectedIds( new Set() );
		setBulkAction( '' );
		setCurrentPage( 1 );
	}, [ loadTrash ] );

	const handleRestore = useCallback( ( item ) => {
		if ( inFlightRef.current.has( item.id ) ) { return; }
		inFlightRef.current.add( item.id );
		// The row's label is read from this value, so it has to name the operation actually running.
		setDeleteStatus( ( prev ) => new Map( prev ).set( item.id, 'restoring' ) );
		restoreItem( item.id )
			.then( ( res ) => {
				// Invalidate any fetchTrash() still in flight before removing the row locally, so a
				// response issued before this restore cannot land afterwards and re-add it.
				++trashSeqRef.current;
				setTrashItems( ( prev ) => prev.filter( ( i ) => i.id !== item.id ) );
				toast.success( __( 'Restored.', 'nexter-extension' ) );
				// The definition is active again, so the main list must pick it up.
				fetchBootstrap()
					.then( ( data ) => {
						const next = [ ...( data.cpt_tax_items || [] ), ...( data.field_group_items || [] ) ];
						dispatch( setItems( next ) );
					} )
					.catch( () => { /* the toast already told the user it worked */ } );
			} )
			.catch( ( e ) => {
				// A key conflict is not a failure the user can do nothing about: another definition took this one's key
				// while it was in the trash, and the message names it.
				if ( e && e.code === 'nxt_ct_key_conflict' ) {
					toast.warning( e.message );
					loadTrash();
					return;
				}
				toast.error( e.message || __( 'Restore failed.', 'nexter-extension' ) );
			} )
			.finally( () => {
				inFlightRef.current.delete( item.id );
				setDeleteStatus( ( prev ) => {
					const next = new Map( prev );
					next.delete( item.id );
					return next;
				} );
			} );
	}, [ dispatch, loadTrash ] );

	const handleDeletePermanently = useCallback( ( item ) => {
		if ( inFlightRef.current.has( item.id ) ) { return; }
		inFlightRef.current.add( item.id );
		setDeleteStatus( ( prev ) => new Map( prev ).set( item.id, 'deleting' ) );
		deleteItemPermanently( item.id )
			.then( () => {
				// Same ordering guard as restore: discard any in-flight trash fetch first.
				++trashSeqRef.current;
				setTrashItems( ( prev ) => prev.filter( ( i ) => i.id !== item.id ) );
				toast.success( __( 'Permanently deleted.', 'nexter-extension' ) );
			} )
			.catch( ( e ) => toast.error( e.message || __( 'Delete failed.', 'nexter-extension' ) ) )
			.finally( () => {
				inFlightRef.current.delete( item.id );
				setDeleteStatus( ( prev ) => {
					const next = new Map( prev );
					next.delete( item.id );
					return next;
				} );
			} );
	}, [] );

	/**
	 * Run Restore or Delete Permanently over a set of trashed rows.
	 *
	 * @param {Array}  rows Trashed items to act on.
	 * @param {string} mode 'restore' or 'delete'.
	 */
	const runTrashBatch = useCallback( async ( rows, mode ) => {
		// inFlightRef, not deleteStatus: state lands next render, so a row already restoring would be sent twice.
		const targets = rows.filter( ( i ) => ! inFlightRef.current.has( i.id ) );
		if ( ! targets.length ) return { done: 0, conflicts: 0, failed: 0 };
		targets.forEach( ( i ) => inFlightRef.current.add( i.id ) );
		// Empty Trash and a bulk restore both come through here, so the stamp follows the mode —
		// otherwise every row of an Empty reads "Restoring…" while it is being deleted.
		const pendingLabel = 'restore' === mode ? 'restoring' : 'deleting';
		setDeleteStatus( ( prev ) => {
			const next = new Map( prev );
			targets.forEach( ( i ) => next.set( i.id, pendingLabel ) );
			return next;
		} );

		const done = [];
		// A restore refused because another definition took this one's key while it sat in the trash is not a
		// failure the user can do anything about from this screen, and the row is still there afterwards.
		const conflicts = [];
		let failed = 0;

		for ( const item of targets ) {
			try {
				await ( 'restore' === mode ? restoreItem( item.id ) : deleteItemPermanently( item.id ) );
				done.push( item.id );
			} catch ( e ) {
				if ( 'restore' === mode && e && 'nxt_ct_key_conflict' === e.code ) {
					conflicts.push( e.message );
				} else {
					failed++;
				}
			}
		}

		// Invalidate any fetchTrash() issued before this batch so a response still in flight cannot
		// land afterwards and put the finished rows back on screen — same guard as the inline paths.
		++trashSeqRef.current;
		const doneSet = new Set( done );
		setTrashItems( ( prev ) => prev.filter( ( i ) => ! doneSet.has( i.id ) ) );
		setSelectedIds( ( prev ) => {
			const next = new Set( prev );
			done.forEach( ( id ) => next.delete( id ) );
			return next;
		} );
		setDeleteStatus( ( prev ) => {
			const next = new Map( prev );
			targets.forEach( ( i ) => next.delete( i.id ) );
			return next;
		} );
		targets.forEach( ( i ) => inFlightRef.current.delete( i.id ) );

		if ( done.length && 'restore' === mode ) {
			// Restored definitions are registered again, so the main list has to pick them up.
			try {
				const data = await fetchBootstrap();
				dispatch( setItems( [ ...( data.cpt_tax_items || [] ), ...( data.field_group_items || [] ) ] ) );
			} catch ( e ) { /* the toast already told the user the restore worked */ }
		}

		if ( done.length ) {
			toast.success( sprintf(
				'restore' === mode
					? /* translators: %s: number of definitions restored */ _n( 'Restored %s item.', 'Restored %s items.', done.length, 'nexter-extension' )
					: /* translators: %s: number of definitions deleted */ _n( 'Permanently deleted %s item.', 'Permanently deleted %s items.', done.length, 'nexter-extension' ),
				done.length
			) );
		}
		if ( conflicts.length ) {
			toast.warning( conflicts.join( ' ' ) );
		}
		if ( failed ) {
			toast.error( sprintf(
				/* translators: %s: number of definitions that failed */
				_n( '%s item could not be processed.', '%s items could not be processed.', failed, 'nexter-extension' ),
				failed
			) );
		}
		return { done: done.length, conflicts: conflicts.length, failed };
	}, [ dispatch ] );

	const onTabChange = useCallback( ( tab ) => {
		// Selection / bulk action / page are per-tab — reset them so a previous
		// tab's checked rows don't carry over (and keep showing "N selected").
		setSelectedIds( new Set() );
		setBulkAction( '' );
		setCurrentPage( 1 );
		dispatch( setActiveTab( tab ) );
	}, [ dispatch ] );

	const filtered = useMemo( () => filterItems( items, activeTab, search ), [ items, activeTab, search ] );
	// Trash is per-tab too: the endpoint returns every trashed definition regardless of kind.
	const trashFiltered = useMemo( () => filterItems( trashItems, activeTab, search ), [ trashItems, activeTab, search ] );
	// What Empty Trash acts on: the tab, ignoring the search box. Emptying only the rows a search
	// term happens to leave visible would report "Trash emptied" and then still show a Trash (N).
	const trashForTab = useMemo( () => filterItems( trashItems, activeTab, '' ), [ trashItems, activeTab ] );

	const handleEmptyTrash = useCallback( async () => {
		// Scoped to the tab, and deliberately not to the search box or the selection.
		const rows = trashForTab;
		if ( ! rows.length ) return;
		// eslint-disable-next-line no-alert
		const proceed = window.confirm( sprintf(
			/* translators: %s: number of definitions in the Trash */
			_n( 'Permanently delete %s item from the Trash? This cannot be undone. Any content stored under it stays in the database but remains inaccessible.', 'Permanently delete %s items from the Trash? This cannot be undone. Any content stored under them stays in the database but remains inaccessible.', rows.length, 'nexter-extension' ),
			rows.length
		) );
		if ( ! proceed ) return;
		setEmptyingTrash( true );
		try {
			await runTrashBatch( rows, 'delete' );
		} finally {
			setEmptyingTrash( false );
		}
	}, [ trashForTab, runTrashBatch ] );
	const hasAnyDefinitions = useMemo(
		() => items.some( ( i ) => i && ( i.kind === 'cpt' || i.kind === 'taxonomy' || i.kind === 'group_fields' ) ),
		[ items ]
	);
	const showWelcomeEmpty = ! hasAnyDefinitions && ! search.trim();
	// Nothing to act on or search through: hide bulk actions / search (the Trash view keeps them).
	const hideListControls = ! trashMode && ! search.trim() && filtered.length === 0;

	const totalPages = Math.max( 1, Math.ceil( filtered.length / ITEMS_PER_PAGE ) );
	const paginated = useMemo(
		() => filtered.slice( ( currentPage - 1 ) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE ),
		[ filtered, currentPage ]
	);

	// The Trash view is not paginated, so its header checkbox covers everything on screen; the live list's
	// stays scoped to the current page.
	const visibleRows = trashMode ? trashFiltered : paginated;

	const getStatus = useCallback( ( item ) => {
		if ( statusMap.has( item.id ) ) return statusMap.get( item.id );
		return item.data && item.data.active !== false;
	}, [ statusMap ] );

	const setStatus = useCallback( ( item, active ) => {
		setStatusMap( ( prev ) => {
			const next = new Map( prev );
			next.set( item.id, active );
			return next;
		} );
	}, [] );

	const handleStatusChange = useCallback( ( item, checked ) => {
		setStatus( item, checked );
		// Deactivating a CPT/taxonomy that still has content unregisters the type and hides that content, so the
		// server refuses with 409 requires_confirmation + a count.
		const run = ( confirmDeactivate ) => {
			updateItemActive( item, checked, confirmDeactivate )
				.then( () => {
					toast.success( checked ? __( 'Activated.', 'nexter-extension' ) : __( 'Deactivated.', 'nexter-extension' ) );
				} )
				.catch( ( e ) => {
					if ( ! confirmDeactivate && e && e.data && e.data.requires_confirmation ) {
						// eslint-disable-next-line no-alert
						if ( window.confirm( e.message ) ) {
							run( true );
							return;
						}
						// Declined — put the toggle back where it was.
						setStatus( item, ! checked );
						return;
					}
					setStatus( item, ! checked );
					toast.error( e.message || __( 'Update failed.', 'nexter-extension' ) );
				} );
		};
		run( false );
	}, [ setStatus ] );

	const toggleRowSelection = useCallback( ( id, checked ) => {
		setSelectedIds( ( prev ) => {
			const next = new Set( prev );
			if ( checked ) next.add( id );
			else next.delete( id );
			return next;
		} );
	}, [] );

	const toggleSelectAllPage = useCallback( ( checked ) => {
		if ( checked ) {
			setSelectedIds( ( prev ) => {
				const next = new Set( prev );
				visibleRows.forEach( ( i ) => next.add( i.id ) );
				return next;
			} );
		} else {
			setSelectedIds( ( prev ) => {
				const next = new Set( prev );
				visibleRows.forEach( ( i ) => next.delete( i.id ) );
				return next;
			} );
		}
	}, [ visibleRows ] );

	const handleExport = useCallback( ( item ) => {
		downloadExport( item );
		toast.success( __( 'Exported.', 'nexter-extension' ) );
	}, [] );

	const handleDuplicate = useCallback( ( item ) => {
		if ( item.kind !== 'group_fields' ) return;
		const copyLabel = __( 'Copy', 'nexter-extension' );
		const newTitle = ( item.data?.title || item.title ) + ' (' + copyLabel + ')';
		duplicateFieldGroup( item )
			.then( ( res ) => {
				if ( res.id ) {
					// #16: build the row from the response, which carries the finalized de-duplicated key, not from the source item.
					const newItem = {
						id: res.id,
						title: res.title || newTitle,
						kind: 'group_fields',
						status: res.status || 'publish',
						data: res.data && typeof res.data === 'object'
							? res.data
							: { ...( item.data || {} ), title: newTitle },
					};
					dispatch( addItem( newItem ) );
					toast.success( __( 'Duplicated.', 'nexter-extension' ) );
				}
			} )
			.catch( ( e ) => toast.error( e.message || __( 'Duplicate failed.', 'nexter-extension' ) ) );
	}, [ dispatch ] );

	const handleTrash = useCallback( ( id ) => {
		// Row confirmation ("Delete this item?") is handled inline by the ConfirmButton (ContentTable).
		const runDelete = ( confirmDelete ) => {
			setDeleteStatus( ( prev ) => new Map( prev ).set( id, 'deleting' ) );
			deleteItem( id, confirmDelete ).then( () => {
				setDeleteStatus( ( prev ) => new Map( prev ).set( id, 'removing' ) );
				setTimeout( () => {
					dispatch( removeItems( [ id ] ) );
					setSelectedIds( ( prev ) => {
						const next = new Set( prev );
						next.delete( id );
						return next;
					} );
					setStatusMap( ( prev ) => {
						const next = new Map( prev );
						next.delete( id );
						return next;
					} );
					setDeleteStatus( ( prev ) => {
						const next = new Map( prev );
						next.delete( id );
						return next;
					} );
					toast.success( __( 'Moved to Trash.', 'nexter-extension' ) );
				}, ROW_EXIT_MS );
			} ).catch( ( e ) => {
				setDeleteStatus( ( prev ) => {
					const next = new Map( prev );
					next.delete( id );
					return next;
				} );
				if ( ! confirmDelete && e && e.data && e.data.requires_confirmation ) {
					// eslint-disable-next-line no-alert
					if ( window.confirm( e.message ) ) {
						runDelete( true );
					}
					return;
				}
				toast.error( e.message || __( 'Delete failed.', 'nexter-extension' ) );
			} );
		};
		runDelete( false );
	}, [ dispatch ] );

	const handleBulkApply = useCallback( async () => {
		if ( ! bulkAction ) {
			toast.info( __( 'Please choose a bulk action first.', 'nexter-extension' ) );
			return;
		}
		if ( selectedIds.size === 0 ) {
			toast.info( __( 'Please select at least one item.', 'nexter-extension' ) );
			return;
		}

		// Trashed definitions live in local state, not Redux, so the batch must read trashFiltered instead of `items`.
		if ( trashMode ) {
			const rows = trashFiltered.filter( ( i ) => selectedIds.has( i.id ) );
			if ( ! rows.length ) {
				toast.info( __( 'Please select at least one item.', 'nexter-extension' ) );
				return;
			}
			if ( 'delete_permanently' === bulkAction ) {
				// eslint-disable-next-line no-alert
				const proceed = window.confirm( sprintf(
					/* translators: %s: number of selected definitions */
					_n( 'Permanently delete %s selected item? This cannot be undone. Any content stored under it stays in the database but remains inaccessible.', 'Permanently delete %s selected items? This cannot be undone. Any content stored under them stays in the database but remains inaccessible.', rows.length, 'nexter-extension' ),
					rows.length
				) );
				if ( ! proceed ) return;
			} else if ( 'restore' !== bulkAction ) {
				// A live-list action left selected somehow — refuse rather than guess at a mapping.
				toast.info( __( 'Please choose a bulk action first.', 'nexter-extension' ) );
				return;
			}
			setBulkBusy( bulkAction );
			try {
				await runTrashBatch( rows, 'restore' === bulkAction ? 'restore' : 'delete' );
			} finally {
				setBulkAction( '' );
				setBulkBusy( '' );
			}
			return;
		}

		const ids = Array.from( selectedIds );
		const toUpdate = items.filter( ( i ) => ids.includes( i.id ) );

		if ( bulkAction === 'trash' ) {
			if ( ! window.confirm( __( 'Move these items to Trash?', 'nexter-extension' ) ) ) return;
			setBulkBusy( 'trash' );
			// Mark all selected rows as deleting, then fade each out as its request completes.
			setDeleteStatus( ( prev ) => {
				const next = new Map( prev );
				ids.forEach( ( id ) => next.set( id, 'deleting' ) );
				return next;
			} );
			const removed = [];
			for ( const id of ids ) {
				let done = false;
				try {
					await deleteItem( id );
					done = true;
				} catch ( e ) {
					// Server content-impact gate: this CPT/taxonomy still has content.
					if ( e && e.data && e.data.requires_confirmation ) {
						// eslint-disable-next-line no-alert
						if ( window.confirm( e.message ) ) {
							try {
								await deleteItem( id, true );
								done = true;
							} catch ( e2 ) {
								toast.error( e2.message || __( 'Bulk action failed.', 'nexter-extension' ) );
							}
						}
					} else {
						toast.error( e.message || __( 'Bulk action failed.', 'nexter-extension' ) );
					}
				}
				if ( done ) {
					removed.push( id );
					setDeleteStatus( ( prev ) => new Map( prev ).set( id, 'removing' ) );
				} else {
					setDeleteStatus( ( prev ) => {
						const next = new Map( prev );
						next.delete( id );
						return next;
					} );
				}
			}
			setTimeout( () => {
				const removedSet = new Set( removed );
				dispatch( removeItems( Array.from( removedSet ) ) );
				setSelectedIds( new Set() );
				setStatusMap( ( prev ) => {
					const next = new Map( prev );
					removed.forEach( ( id ) => next.delete( id ) );
					return next;
				} );
				setDeleteStatus( ( prev ) => {
					const next = new Map( prev );
					ids.forEach( ( id ) => next.delete( id ) );
					return next;
				} );
				setBulkAction( '' );
				setBulkBusy( '' );
				if ( removed.length ) {
					toast.success( __( 'Moved to Trash.', 'nexter-extension' ) );
				}
			}, ROW_EXIT_MS );
			return;
		}

		if ( bulkAction === 'export' ) {
			downloadExport( toUpdate );
			toast.success( __( 'Exported.', 'nexter-extension' ) );
			setBulkAction( '' );
			return;
		}

		const active = bulkAction === 'activate';
		setBulkBusy( bulkAction );
		// #9: apply each row's status as its request resolves and continue past failures, so a mid-batch
		// error no longer aborts the loop and leaves already-succeeded rows out of sync with the server.
		let failed = 0;
		// Deactivating a CPT/taxonomy that still has content is refused with 409 requires_confirmation + a count.
		const needsConfirm = [];
		for ( const item of toUpdate ) {
			try {
				await updateItemActive( item, active );
				setStatus( item, active );
			} catch ( e ) {
				if ( ! active && e && e.data && e.data.requires_confirmation ) {
					needsConfirm.push( item );
				} else {
					failed++;
				}
			}
		}
		if ( needsConfirm.length ) {
			const titles = needsConfirm.map( ( i ) => `• ${ i.title }` ).join( '\n' );
			// eslint-disable-next-line no-alert
			const proceed = window.confirm(
				sprintf(
					/* translators: %s: bulleted list of content type names */
					__( 'These still have content stored under them:\n\n%s\n\nDeactivating them hides that content — it stays in the database but becomes inaccessible until they are reactivated. Continue?', 'nexter-extension' ),
					titles
				)
			);
			if ( proceed ) {
				for ( const item of needsConfirm ) {
					try {
						await updateItemActive( item, active, true );
						setStatus( item, active );
					} catch ( e ) {
						failed++;
					}
				}
			} else {
				// Declined: those rows keep their previous status, and are not reported as errors.
				failed += needsConfirm.length;
			}
		}
		const done = toUpdate.length - failed;
		if ( done > 0 ) {
			toast.success( active ? __( 'Activated.', 'nexter-extension' ) : __( 'Deactivated.', 'nexter-extension' ) );
		}
		if ( failed > 0 ) {
			toast.error( __( 'Some items could not be updated.', 'nexter-extension' ) );
		}
		setBulkAction( '' );
		setBulkBusy( '' );
	}, [ bulkAction, selectedIds, items, dispatch, setStatus, trashMode, trashFiltered, runTrashBatch ] );

	const statusMapForPage = useMemo( () => {
		const m = new Map();
		visibleRows.forEach( ( item ) => m.set( item.id, getStatus( item ) ) );
		return m;
	}, [ visibleRows, getStatus ] );

	if ( loading ) {
		return (
			<div className="nxt_cf_state nxt_cf_toolbar">
				<Spinner size="lg" />
			</div>
		);
	}

	if ( error ) {
		return (
			<div className="nxt_cf_toolbar" role="alert">
				<Alert variant="error">{ error }</Alert>
			</div>
		);
	}

	return (
		<>
			<Toolbar
				activeTab={ activeTab }
				onTabChange={ onTabChange }
				search={ search }
				onSearchChange={ setSearch }
				hideListControls={ hideListControls }
				bulkAction={ bulkAction }
				onBulkActionChange={ setBulkAction }
				selectedCount={ selectedIds.size }
				onApplyBulk={ handleBulkApply }
				bulkBusy={ bulkBusy }
				trashMode={ trashMode }
				trashCount={ trashFiltered.length }
				onToggleTrash={ onToggleTrash }
				emptyTrashCount={ trashForTab.length }
				emptyTrashBusy={ emptyingTrash }
				onEmptyTrash={ handleEmptyTrash }
			>
				{ trashMode ? (
					trashLoading ? (
						<div className="nxt_cf_state"><Spinner size="lg" /></div>
					) : trashFiltered.length === 0 ? (
						<div className="nxt_cf_state">
							<span className="nx-muted">
								{ trashItems.length === 0
									? __( 'The Trash is empty.', 'nexter-extension' )
									: __( 'Nothing in the Trash for this tab.', 'nexter-extension' ) }
							</span>
						</div>
					) : (
						<ContentTable
							items={ trashFiltered }
							searching={ !! search.trim() }
							activeTab={ activeTab }
							selectedIds={ selectedIds }
							toggleRowSelection={ toggleRowSelection }
							toggleSelectAllPage={ toggleSelectAllPage }
							statusMap={ statusMapForPage }
							deleteStatus={ deleteStatus }
							onStatusChange={ handleStatusChange }
							onExport={ handleExport }
							onTrash={ handleTrash }
							trashMode
							onRestore={ handleRestore }
							onDeletePermanently={ handleDeletePermanently }
						/>
					)
				) : showWelcomeEmpty ? (
					<EmptyContentTypes />
				) : (
					<>
						<ContentTable
							items={ paginated }
							searching={ !! search.trim() }
							activeTab={ activeTab }
							selectedIds={ selectedIds }
							toggleRowSelection={ toggleRowSelection }
							toggleSelectAllPage={ toggleSelectAllPage }
							statusMap={ statusMapForPage }
							deleteStatus={ deleteStatus }
							onStatusChange={ handleStatusChange }
							onExport={ handleExport }
							onTrash={ handleTrash }
							onDuplicate={ handleDuplicate }
						/>
						{ totalPages > 1 && (
							<div className="nxt_cf_pager">
								<NxPagination
									page={ currentPage }
									pages={ totalPages }
									onChange={ setCurrentPage }
								/>
							</div>
						) }
					</>
				) }
			</Toolbar>
		</>
	);
}
