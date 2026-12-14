/**
 * Modal form for Add/Edit CPT or Taxonomy (fields in one array, same as backend meta).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Container, Button, Toggle, Spinner, Alert } from './ui/fields';
import { addItem, replaceItem } from '../slices/contentTypesSlice';
import { saveCpt, saveTaxonomy, saveFieldGroup, fetchDefinition } from '../api';
import { toast } from '../utils/toast';
import { useBasePath } from '../App';
import { reservedKeyMessage } from '../utils/labels';
import CptForm from './CptForm';
import TaxonomyForm from './TaxonomyForm';
import GroupFieldsForm from './GroupFieldsForm';

import { __ } from '@wordpress/i18n';

// Server error codes that belong to the key field; shown inline there instead of only in a toast.
const KEY_ERROR_CODES = [ 'nxt_ct_reserved', 'nxt_ct_reserved_var', 'nxt_ct_reserved_rest_base', 'nxt_ct_key_too_long', 'nxt_ct_key_conflict', 'nxt_ct_key_locked' ];

const defaultCptForm = {
	label: '',
	singular_label: '',
	post_type_key: '',
	public: true,
	show_ui: true,
	// No default (MB-35): left undefined so it's omitted from the save payload unless the user sets it,
	// letting the server derive show_in_rest from `public` (private CPT → not REST-exposed).
	show_in_rest: undefined,
	hierarchical: false,
	has_archive: false,
	rewrite_slug: '',
	rewrite_enabled: true,
	rewrite_with_front: false,
	rewrite_pages: true,
	rewrite_feeds: true,
	query_var: true,
	query_var_string: '',
	taxonomies: [],
	supports: {
		title: true,
		editor: true,
		author: false,
		thumbnail: true,
		excerpt: false,
		custom_fields: true,
		comments: false,
		revisions: false,
		trackbacks: false,
		page_attributes: false,
		post_formats: false,
	},
	description: '',
	labels: {},
	show_in_menu: true,
	show_in_admin_bar: true,
	show_in_nav_menus: true,
	exclude_from_search: false,
	publicly_queryable: true,
	can_export: true,
	delete_with_user: false,
	menu_position: '',
	menu_icon: '',
	capability_type: 'post',
	map_meta_cap: true,
	capabilities: {},
	rest_base: '',
	rest_controller_class: '',
	advanced_settings_enabled: false,
	active: true,
};

const defaultTaxForm = {
	taxonomy_key: '',
	label: '',
	singular_label: '',
	hierarchical: false,
	object_type: [ 'post' ],
	// Omitted from the payload unless the user sets it, so the server derives show_in_rest from `public`.
	show_in_rest: undefined,
	rewrite_slug: '',
	rewrite: true,
	rewrite_hierarchical: false,
	public: true,
	show_ui: true,
	show_admin_column: true,
	show_tag_cloud: true,
	show_in_nav_menus: true,
	query_var: true,
	query_var_string: '',
	labels: {},
	capabilities: {},
	rest_base: '',
	rest_controller_class: '',
	// No default: omitted from the save payload unless the user sets it, so the server leaves `sort`
	// out of register_taxonomy() and WordPress's own default (no term_order maintenance) applies.
	sort: undefined,
	default_term_enabled: false,
	default_term: { name: '', slug: '', description: '' },
	description: '',
	advanced_settings_enabled: false,
};

const defaultGroupFieldsForm = {
	title: '',
	key: '',
	description: '',
	fields: [],
	location_rules: [ { param: 'post_type', operator: '==', value: 'post' } ],
	position: 'normal',
	style: 'default',
	label_placement: 'top',
	instruction_placement: 'label',
	order_no: 0,
	active: true,
	show_in_rest: true,
};

/**
 * PHP / REST persist supports as a list of feature slugs; CptForm uses slug => boolean.
 * Without this, an array yields numeric keys ("0","1") in the custom-supports UI.
 *
 * @param {*} raw Supports from API or merged form state.
 * @return {Object<string, boolean>}
 */
// WP stores multi-word supports hyphenated (custom-fields, page-attributes, post-formats) but the UI keys
// them with underscores.
const SUPPORT_SLUG_TO_UI = {
	'custom-fields': 'custom_fields',
	'page-attributes': 'page_attributes',
	'post-formats': 'post_formats',
};

function normalizeCptSupports( raw ) {
	const base = { ...defaultCptForm.supports };
	if ( Array.isArray( raw ) ) {
		const next = { ...base };
		for ( const k of Object.keys( next ) ) {
			next[ k ] = false;
		}
		for ( const item of raw ) {
			if ( typeof item === 'string' && item.trim() !== '' ) {
				const slug = item.trim();
				if ( /^[0-9]+$/.test( slug ) ) {
					continue;
				}
				const key = SUPPORT_SLUG_TO_UI[ slug ] || slug;
				next[ key ] = true;
			}
		}
		return next;
	}
	if ( raw && typeof raw === 'object' ) {
		const next = { ...base };
		for ( const [ k, v ] of Object.entries( raw ) ) {
			if ( /^[0-9]+$/.test( String( k ) ) ) {
				continue;
			}
			const key = SUPPORT_SLUG_TO_UI[ k ] || k;
			next[ key ] = !! v;
		}
		return next;
	}
	return base;
}

const getInitialForm = ( mode, editing ) => {
	if ( mode === 'group_fields' ) {
		return { ...defaultGroupFieldsForm, ...( editing?.data || {} ) };
	}
	if ( mode === 'cpt' ) {
		const merged = { ...defaultCptForm, ...( editing?.data || {} ) };
		merged.supports = normalizeCptSupports( merged.supports );
		return merged;
	}
	return { ...defaultTaxForm, ...( editing?.data || {} ) };
};

export default function FormModal() {
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const basePath = useBasePath();
	const { id } = useParams();
	const location = useLocation();
	const { items, activeTab } = useSelector(
		( state ) => ( {
			items: state.contentTypes.items,
			activeTab: state.contentTypes.activeTab,
		} ),
		shallowEqual
	);
	const numericId = id ? parseInt( id, 10 ) : 0;
	const isGroupFields = location.pathname.includes( 'group-fields' );
	const fromRedux = numericId ? items.find( ( i ) => i.id === numericId ) : null;

	// The item being edited, resolved from Redux (if the list is already loaded) or fetched
	// on-demand for a deep-link / refresh where the list hasn't loaded yet.
	const [ resolved, setResolved ] = useState( fromRedux || null );
	// Show a spinner until a target item's data is available (editing an ID we don't have yet).
	const [ loading, setLoading ] = useState( numericId > 0 && ! fromRedux );
	// Set when the definition could not be loaded; Save is blocked so defaults never overwrite it.
	const [ loadError, setLoadError ] = useState( '' );

	useEffect( () => {
		if ( ! numericId ) {
			setResolved( null );
			setLoading( false );
			return undefined;
		}
		if ( fromRedux ) {
			setResolved( fromRedux );
			setLoading( false );
			return undefined;
		}
		let cancelled = false;
		setLoading( true );
		setLoadError( '' );
		fetchDefinition( numericId )
			.then( ( item ) => {
				if ( cancelled ) return;
				if ( item && item.id ) {
					setResolved( item );
				} else {
					setLoadError( __( 'Could not load this definition.', 'nexter-extension' ) );
				}
			} )
			.catch( ( err ) => {
				if ( ! cancelled ) {
					setLoadError( ( err && err.message ) || __( 'Could not load this definition.', 'nexter-extension' ) );
				}
			} )
			.finally( () => {
				if ( ! cancelled ) {
					setLoading( false );
				}
			} );
		return () => { cancelled = true; };
	}, [ numericId, fromRedux ] );

	// Derive the kind from the resolved item when editing (reliable on deep-link, before activeTab
	// is settled); otherwise from the route / active tab for the "new" case.
	const routeMode = isGroupFields ? 'group_fields' : activeTab === 'taxonomy' ? 'taxonomy' : 'cpt';
	const mode = ( resolved && resolved.kind )
		? ( resolved.kind === 'taxonomy' ? 'taxonomy' : resolved.kind === 'group_fields' ? 'group_fields' : 'cpt' )
		: routeMode;
	const isCpt = mode === 'cpt';

	const [ saving, setSaving ] = useState( false );
	// Transient post-save confirmation shown on the button: '' | 'saved' | 'updated'.
	const [ justSaved, setJustSaved ] = useState( '' );
	const savedTimerRef = useRef( null );
	useEffect( () => () => { if ( savedTimerRef.current ) { clearTimeout( savedTimerRef.current ); } }, [] );
	// Cmd/Ctrl+S submits the form, as the Save button's tooltip promises.
	const formRef = useRef( null );
	useEffect( () => {
		const onKeyDown = ( e ) => {
			if ( ( e.ctrlKey || e.metaKey ) && ! e.altKey && ( e.key === 's' || e.key === 'S' ) && formRef.current ) {
				e.preventDefault();
				// The submit button is disabled while a save is in flight; don't fire a second one.
				if ( ! formRef.current.querySelector( 'button[type="submit"]:disabled' ) ) {
					formRef.current.requestSubmit();
				}
			}
		};
		document.addEventListener( 'keydown', onKeyDown );
		return () => document.removeEventListener( 'keydown', onKeyDown );
	}, [] );
	const [ settingsTab, setSettingsTab ] = useState( 'general' );
	const [ form, setForm ] = useState( () => getInitialForm( mode, resolved ) );

	useEffect( () => {
		setForm( getInitialForm( mode, resolved ) );
	}, [ resolved, mode ] );

	/** Stable reference so child forms (GroupFields / CPT / Taxonomy) skip redundant reconciliation when parent re-renders for unrelated reasons. */
	const update = useCallback( ( key, value ) => {
		setForm( ( prev ) => ( { ...prev, [ key ]: value } ) );
	}, [] );

	const [ errors, setErrors ] = useState( {} );
	const validate = () => {
		const next = {};
		if ( mode === 'group_fields' ) {
			if ( ! ( form.title || '' ).trim() ) next.title = __( 'Please enter field group title.', 'nexter-extension' );
		} else if ( isCpt ) {
			if ( ! ( form.label || '' ).trim() ) next.label = __( 'Please Enter Post Type Name', 'nexter-extension' );
			if ( ! ( form.singular_label || '' ).trim() ) next.singular_label = __( 'Please enter singular label.', 'nexter-extension' );
			const cptKey = ( form.post_type_key || '' ).trim();
			if ( ! cptKey ) {
				next.post_type_key = __( 'Please enter post type key.', 'nexter-extension' );
			} else if ( reservedKeyMessage( 'cpt', cptKey ) ) {
				next.post_type_key = reservedKeyMessage( 'cpt', cptKey );
			} else if ( items.some( ( i ) => i.kind === 'cpt' && i.id !== numericId && ( ( i.data && i.data.post_type_key ) || '' ) === cptKey ) ) {
				// A6: catch a duplicate key up front (the list is already loaded) instead of failing late.
				next.post_type_key = __( 'A post type with this key already exists.', 'nexter-extension' );
			}
		} else {
			if ( ! ( form.label || '' ).trim() ) next.label = __( 'Please enter taxonomy name.', 'nexter-extension' );
			const taxKey = ( form.taxonomy_key || '' ).trim();
			if ( ! taxKey ) {
				next.taxonomy_key = __( 'Please enter taxonomy key.', 'nexter-extension' );
			} else if ( reservedKeyMessage( 'taxonomy', taxKey ) ) {
				next.taxonomy_key = reservedKeyMessage( 'taxonomy', taxKey );
			} else if ( items.some( ( i ) => i.kind === 'taxonomy' && i.id !== numericId && ( ( i.data && i.data.taxonomy_key ) || '' ) === taxKey ) ) {
				next.taxonomy_key = __( 'A taxonomy with this key already exists.', 'nexter-extension' );
			}
		}
		setErrors( next );
		return Object.keys( next ).length === 0;
	};

	// Returns true when the error was shown inline on the key field.
	const showKeyError = ( err ) => {
		if ( ! err || ! err.code || ! KEY_ERROR_CODES.includes( err.code ) || mode === 'group_fields' ) return false;
		setErrors( { [ isCpt ? 'post_type_key' : 'taxonomy_key' ]: err.message } );
		const el = document.getElementById( isCpt ? 'nxt-ct-field-post_type_key' : 'nxt-ct-tax-field-taxonomy_key' );
		if ( el && el.focus ) el.focus();
		return true;
	};

	const submit = ( e ) => {
		e.preventDefault();
		if ( loadError || ( numericId > 0 && ! resolved ) ) return;
		if ( ! validate() ) return;
		const wasEdit = numericId > 0;
		setSaving( true );
		setJustSaved( '' );
		// confirm is only ever set on a retry, after the server refused the save with its content-impact guard
		// (deactivating a CPT/taxonomy that still has content) and the user accepted the consequence.
		const runSave = ( confirm = false ) => ( mode === 'group_fields'
			? saveFieldGroup( numericId || 0, form )
			: isCpt
			? saveCpt( numericId || 0, form, confirm )
			: saveTaxonomy( numericId || 0, form, confirm ) );
		const promise = runSave();
		const titleField = mode === 'group_fields' ? 'title' : 'label';
		const kind = mode === 'group_fields' ? 'group_fields' : isCpt ? 'cpt' : 'taxonomy';
		// The id we SENT: a renamed key yields a new id, so matching the response id would append a duplicate row.
		const sentId = numericId || 0;
		const onSaved = ( res ) => {
			const savedId = res.id || sentId;
			// Prefer the server-normalized definition when the response carries one.
			const savedData = res.data && typeof res.data === 'object' ? res.data : form;
			// Stamp the row so "Last Update" is not blank until the next reload.
			const now = new Date();
			const pad = ( n ) => String( n ).padStart( 2, '0' );
			const lastUpdate = res.last_update || `${ now.getFullYear() }-${ pad( now.getMonth() + 1 ) }-${ pad( now.getDate() ) } ${ pad( now.getHours() ) }:${ pad( now.getMinutes() ) }:00`;
			if ( ! sentId ) {
				dispatch( addItem( { id: savedId, title: res.title || form[ titleField ], kind, status: 'publish', data: savedData, last_update: lastUpdate } ) );
			} else {
				dispatch( replaceItem( { sentId, item: { id: savedId, title: res.title || form[ titleField ], data: savedData, last_update: lastUpdate } } ) );
			}
			// The save succeeded, but the server may report configuration that was stored and will NOT take effect
			// (e.g.
			if ( Array.isArray( res.warnings ) ) {
				res.warnings.filter( Boolean ).forEach( ( w ) => toast.warning( w ) );
			}
			// Stay on the form (do NOT redirect to the list). Show a transient confirmation label.
			setJustSaved( wasEdit ? 'updated' : 'saved' );
			if ( savedTimerRef.current ) { clearTimeout( savedTimerRef.current ); }
			savedTimerRef.current = setTimeout( () => setJustSaved( '' ), 2500 );
			// Rebind the route whenever the id the form is sitting on is no longer the definition's: on create
			// (there was no id), and on a key rename (the id moved).
			if ( savedId && savedId !== sentId ) {
				const seg = mode === 'group_fields' ? 'group-fields' : isCpt ? 'cpt' : 'taxonomy';
				navigate( basePath + `/${ seg }/${ savedId }`, { replace: true } );
			}
		};
		promise.then( onSaved ).catch( ( err ) => {
			// 409 requires_confirmation: the save was refused because it would hide existing content.
			if ( err && err.data && err.data.requires_confirmation && window.confirm( err.message ) ) {
				return runSave( true )
					.then( onSaved )
					.catch( ( retryError ) => {
						if ( ! showKeyError( retryError ) ) toast.error( ( retryError && retryError.message ) || __( 'Save failed.', 'nexter-extension' ) );
					} );
			}
			if ( ! showKeyError( err ) ) {
				toast.error( ( err && err.message ) || __( 'Save failed.', 'nexter-extension' ) );
			}
			return null;
		} ).finally( () => setSaving( false ) );
	};

	const pageTitle = mode === 'group_fields'
		? __( 'Group Fields', 'nexter-extension' )
		: isCpt
		? __( 'Post Types', 'nexter-extension' )
		: __( 'Taxonomies', 'nexter-extension' );
	const breadcrumbTitle = numericId
		? ( form.title || form.label || ( mode === 'group_fields' ? __( 'Edit Group Field', 'nexter-extension' ) : isCpt ? __( 'Edit Post Type', 'nexter-extension' ) : __( 'Edit Taxonomy', 'nexter-extension' ) ) )
		: __( 'Create New', 'nexter-extension' );
	const submitLabel = numericId ? __( 'Update', 'nexter-extension' ) : __( 'Create', 'nexter-extension' );

	// Editing an item whose data isn't available yet — fetch it first, spinner until ready.
	if ( loading ) {
		return (
			<Container justify="center" align="center" className="nxt_cf_toolbar nxt_cf_state">
				<Spinner size="lg" />
			</Container>
		);
	}

	if ( loadError ) {
		return (
			<Container direction="column" gap="md" className="nxt_cf_toolbar" style={ { maxWidth: '1100px' } }>
				<Alert variant="error">{ loadError }</Alert>
				<Container gap="sm">
					<Button variant="primary" onClick={ () => navigate( basePath + '/' ) }>{ __( 'Back to list', 'nexter-extension' ) }</Button>
				</Container>
			</Container>
		);
	}

	return (
		<Container direction="column" className="nxt_cf_toolbar" style={ { maxWidth: '1100px' } }>
			<form ref={ formRef } onSubmit={ submit } className="nxt_cf_form">
				<Container
					justify="between"
					align="center"
					wrap="wrap"
					gap="md"
					className="nxt_cf_stickybar"
				>
					<Container align="center" gap="sm" wrap="wrap" className="nxt_cf_minw0">
						<span className="nxt_cf_heading">{ pageTitle }</span>
						<span className="nx-muted">/</span>
						<span className="nxt_cf_label nx-muted nxt_cf_crumb" title={ breadcrumbTitle }>{ breadcrumbTitle }</span>
					</Container>
					<Container align="center" gap="md" wrap="wrap">
						{ ( isCpt || mode === 'group_fields' ) && (
							<Container align="center" gap="sm">
								<span className={ form.active !== false ? 'nxt_cf_label' : 'nxt_cf_label nx-muted' }>
									{ form.active !== false ? __( 'Active', 'nexter-extension' ) : __( 'Inactive', 'nexter-extension' ) }
								</span>
								<Toggle
									checked={ form.active !== false }
									onChange={ ( v ) => update( 'active', v ) }
									label={ __( 'Active', 'nexter-extension' ) }
								/>
							</Container>
						) }
						<Button
							type="submit"
							variant="primary"
							size="md"
							loading={ saving }
							disabled={ saving }
							title={ __( 'Command / Ctrl + S to save', 'nexter-extension' ) }
							style={{width: '115px'}}
						>
							{ saving
								? ( numericId ? __( 'Updating…', 'nexter-extension' ) : __( 'Saving…', 'nexter-extension' ) )
								: justSaved === 'updated'
								? __( 'Updated', 'nexter-extension' )
								: justSaved === 'saved'
								? __( 'Saved', 'nexter-extension' )
								: submitLabel }
						</Button>
					</Container>
				</Container>

				{ mode === 'group_fields' ? (
					<GroupFieldsForm
						form={ form }
						update={ update }
						settingsTab={ settingsTab }
						setSettingsTab={ setSettingsTab }
						errors={ errors }
					/>
					) : isCpt ? (
					<CptForm
						form={ form }
						update={ update }
						settingsTab={ settingsTab }
						setSettingsTab={ setSettingsTab }
						errors={ errors }
					/>
					) : (
					<TaxonomyForm
						form={ form }
						update={ update }
						settingsTab={ settingsTab }
						setSettingsTab={ setSettingsTab }
						errors={ errors }
					/>
				) }
			</form>
		</Container>
	);
}
