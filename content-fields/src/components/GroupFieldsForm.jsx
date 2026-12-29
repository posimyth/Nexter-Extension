/**
 * Group Fields form: Field Group Title, Description, Fields Builder, Location Rules, Group Settings.
 * Uses nxt-ct- prefix for all CSS classes.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useCallback, useEffect, useRef, useMemo, memo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Modal from 'nxt-dashboard/components/nx-modal-panel';
import { NxTabs } from 'nxt-dashboard/components/nx-form';
import { NxSearch } from 'nxt-dashboard/components/nx-data-table';
import { NxUpsellDialog } from 'nxt-dashboard/components/nx-upsell';
import { config, fetchPostObjectTermChoices, fetchLocationChoices } from '../api';
import {
	Container, Field, Input, Textarea, Toggle, MultiSelect, Dropdown, Button, Segmented, ConfirmButton, Checkbox, Separator, Radio, Tooltip, Typography,
	TextField,
	FormToggleRow,
	SelectField,
	RadioField,
	FormatRadioList,
	WEEK_DAY_OPTIONS,
	MultiSelectField as Select2MultiSelect,
} from './ui/fields';

import { __, sprintf } from '@wordpress/i18n';

/**
 * Whether a location-rule AND group already contains the default condition that the "And" button would add
 * ({ post_type, ==, post } ).
 */
function groupHasDefaultRule( group ) {
	return Array.isArray( group ) && group.some( ( r ) => (
		r && r.param === 'post_type' && ( r.operator || '==' ) === '==' && String( r.value == null ? '' : r.value ) === 'post'
	) );
}

/* Inline SVG icons (replace WP dashicons; 16×16, currentColor, decorative). */
const SVG_PROPS = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg', 'aria-hidden': 'true' };

/** Close / remove (was dashicons-no-alt). */
const IconClose = () => (
	<svg { ...SVG_PROPS }><path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Info circle (tooltip trigger). */
const IconInfo = () => (
	<svg { ...SVG_PROPS }><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Drag handle (was dashicons-menu). */
const IconDrag = () => (
	<svg { ...SVG_PROPS }><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Add / plus (was dashicons-plus-alt2). */
const IconPlus = () => (
	<svg { ...SVG_PROPS }><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Expand chevron — points up when expanded (was dashicons-arrow-up/down). */
const IconChevron = ( { up = false } ) => (
	<svg { ...SVG_PROPS } style={ { transform: up ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' } }><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Directional move arrow (was dashicons-arrow-up-alt2 / arrow-down-alt2). */
const IconArrow = ( { dir = 'down' } ) => (
	<svg { ...SVG_PROPS } style={ { transform: dir === 'up' ? 'rotate(180deg)' : 'none' } }><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** Settings / gear (was dashicons-admin-generic). */
const IconSettings = () => (
	<svg { ...SVG_PROPS }>
		<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="2" />
		<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
	</svg>
);

/**
 * Delete control: a Nexter UI ConfirmButton (Are you sure? / Remove / Cancel).
 * memo: skips re-render when parent re-renders but props are unchanged.
 *
 * @param {Function} onConfirm Called when the user confirms.
 * @param {string}   label     Trigger text.
 */
const DeleteFieldConfirmButton = memo( function DeleteFieldConfirmButton( {
	onConfirm,
	label,
} ) {
	// alignBarEnd dropped along with the panel-footer "Delete Field" buttons it existed for — the
	// only remaining delete sits inline in the field row and needs no end-of-bar alignment.
	return (
		<ConfirmButton
			onConfirm={ onConfirm }
			message={ __( 'Are you sure?', 'nexter-extension' ) }
			confirmText={ __( 'Remove', 'nexter-extension' ) }
			cancelText={ __( 'Cancel', 'nexter-extension' ) }
			variant="link"
			btnClassName="nxt_cf_link"
		>
			{ label }
		</ConfirmButton>
	);
} );

const FIELD_TYPES = [
	[ 'text', __( 'Text', 'nexter-extension' ) ],
	[ 'textarea', __( 'Textarea', 'nexter-extension' ) ],
	[ 'number', __( 'Number', 'nexter-extension' ) ],
	[ 'range', __( 'Range', 'nexter-extension' ) ],
	[ 'email', __( 'Email', 'nexter-extension' ) ],
	[ 'url', __( 'URL', 'nexter-extension' ) ],
	// 'password' removed (VULN-001): it stored values as cleartext in postmeta with no encrypted backing, and
	// a "password" label implies a secrecy the storage doesn't provide.
	[ 'select', __( 'Select', 'nexter-extension' ) ],
	[ 'checkbox', __( 'Checkbox', 'nexter-extension' ) ],
	[ 'radio', __( 'Radio Button', 'nexter-extension' ) ],
	[ 'true_false', __( 'True / False', 'nexter-extension' ) ],
	[ 'wysiwyg', __( 'WYSIWYG Editor', 'nexter-extension' ) ],
	[ 'image', __( 'Image', 'nexter-extension' ) ],
	[ 'file', __( 'File', 'nexter-extension' ) ],
	[ 'repeater', __( 'Repeater', 'nexter-extension' ) ],
	[ 'link', __( 'Link', 'nexter-extension' ) ],
	[ 'post_object', __( 'Post Object', 'nexter-extension' ) ],
	[ 'page_link', __( 'Page Link', 'nexter-extension' ) ],
	[ 'relationship', __( 'Relationship', 'nexter-extension' ) ],
	[ 'taxonomy', __( 'Taxonomy', 'nexter-extension' ) ],
	[ 'user', __( 'User', 'nexter-extension' ) ],
	[ 'date', __( 'Date Picker', 'nexter-extension' ) ],
	[ 'time', __( 'Time Picker', 'nexter-extension' ) ],
	[ 'datetime', __( 'Date Time Picker', 'nexter-extension' ) ],
	[ 'color', __( 'Color Picker', 'nexter-extension' ) ],
];

/** Stable fallback for missing `fields` arrays (avoids allocating a new `[]` each render). */
const EMPTY_FIELDS = [];

/** O(1) field-type label lookup for table rows (replaces per-row FIELD_TYPES.find). */
const FIELD_TYPE_LABEL_MAP = new Map( FIELD_TYPES );

/**
 * Labels for types that are no longer offered for new fields but still exist on saved groups.
 */
const LEGACY_FIELD_TYPE_LABELS = new Map( [
	[ 'password', __( 'Password (legacy)', 'nexter-extension' ) ],
	[ 'gallery', __( 'Gallery (legacy)', 'nexter-extension' ) ],
] );

/**
 * Display label for a field's type badge.
 *
 * @param {string} type Stored field type.
 * @return {string} Human label.
 */
const fieldTypeLabel = ( type ) => {
	const t = type || 'text';
	return FIELD_TYPE_LABEL_MAP.get( t ) || LEGACY_FIELD_TYPE_LABELS.get( t ) || t;
};

/**
 * Stable identity for one row of the fields table.
 *
 * @param {Object} field Field config.
 * @param {number} index Position in the list.
 * @return {string} Row id.
 */
const fieldRowId = ( field, index ) => ( field && field.key ) ? field.key : `idx:${ index }`;

/**
 * Field types grouped for the Field Type dropdown, matching how editors think about them (and how ACF
 * presents the same list).
 */
const FIELD_TYPE_GROUPS = [
	[ __( 'Basic', 'nexter-extension' ), [ 'text', 'textarea', 'number', 'range', 'email', 'url' ] ],
	[ __( 'Content', 'nexter-extension' ), [ 'image', 'file', 'wysiwyg' ] ],
	[ __( 'Choice', 'nexter-extension' ), [ 'select', 'checkbox', 'radio', 'true_false' ] ],
	[ __( 'Relational', 'nexter-extension' ), [ 'link', 'post_object', 'page_link', 'relationship', 'taxonomy', 'user' ] ],
	[ __( 'Advanced', 'nexter-extension' ), [ 'date', 'time', 'datetime', 'color' ] ],
	[ __( 'Layout', 'nexter-extension' ), [ 'repeater' ] ],
];

// Rendered and saved by Nexter Pro; without it they carry a PRO badge and cannot be picked.
const PRO_FIELD_TYPES = new Set( [ 'relationship', 'repeater' ] );
const isProFieldLocked = ( type ) => ! config.isPro && PRO_FIELD_TYPES.has( type );
// White label: the brand replaces "Nexter", and hide_ads drops the upgrade popup and pricing link.
const WL_BRAND = config.whiteLabel?.brand || '';
const WL_HIDE_ADS = !! config.whiteLabel?.hide_ads;
const proName = WL_BRAND ? `${ WL_BRAND } Pro` : __( 'Nexter Extension Pro', 'nexter-extension' );

/**
 * Field Type dropdown options minus Pro types, keeping the current type so an existing field still shows its label.
 */
const fieldTypeOptionsFor = ( current ) => FIELD_TYPE_OPTIONS
	.filter( ( o ) => ! o.value || ! isProFieldLocked( o.value ) || o.value === current )
	.filter( ( o, i, arr ) => ! o.header || ( arr[ i + 1 ] && ! arr[ i + 1 ].header ) );

/**
 * Dropdown options with `{ header }` separators between groups.
 */
const FIELD_TYPE_OPTIONS = ( () => {
	const out = [];
	const placed = new Set();

	FIELD_TYPE_GROUPS.forEach( ( [ heading, values ] ) => {
		const items = values
			.filter( ( v ) => FIELD_TYPE_LABEL_MAP.has( v ) )
			.map( ( v ) => ( { value: v, label: FIELD_TYPE_LABEL_MAP.get( v ) } ) );
		if ( ! items.length ) {
			return;
		}
		out.push( { header: heading } );
		items.forEach( ( item ) => {
			out.push( item );
			placed.add( item.value );
		} );
	} );

	const leftovers = FIELD_TYPES.filter( ( [ value ] ) => ! placed.has( value ) );
	if ( leftovers.length ) {
		out.push( { header: __( 'Other', 'nexter-extension' ) } );
		leftovers.forEach( ( [ value, label ] ) => out.push( { value, label } ) );
	}

	return out;
} )();


const POST_OBJECT_STATUS_OPTIONS = [
	[ 'publish', __( 'Published', 'nexter-extension' ) ],
	[ 'future', __( 'Scheduled', 'nexter-extension' ) ],
	[ 'draft', __( 'Draft', 'nexter-extension' ) ],
	[ 'pending', __( 'Pending', 'nexter-extension' ) ],
	[ 'private', __( 'Private', 'nexter-extension' ) ],
];

/** Pre-shaped options for Select2 post status fields (avoids mapping on every settings render). */
const POST_OBJECT_STATUS_OPTIONS_SELECT = POST_OBJECT_STATUS_OPTIONS.map( ( [ v, l ] ) => ( { value: v, label: l } ) );

let cachedPostObjectTermOptions = null;
let cachedPostObjectTermPromise = null;

function loadPostObjectTermOptions() {
	if ( cachedPostObjectTermOptions ) {
		return Promise.resolve( cachedPostObjectTermOptions );
	}
	if ( ! cachedPostObjectTermPromise ) {
		cachedPostObjectTermPromise = fetchPostObjectTermChoices()
			.then( ( data ) => {
				const results = ( data && data.results ) ? data.results : [];
				cachedPostObjectTermOptions = results.map( ( r ) => ( { value: String( r.id ), label: r.text } ) );
				return cachedPostObjectTermOptions;
			} )
			.catch( () => {
				cachedPostObjectTermOptions = [];
				return cachedPostObjectTermOptions;
			} );
	}
	return cachedPostObjectTermPromise;
}

function PostObjectFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const [ termOptions, setTermOptions ] = useState( () => cachedPostObjectTermOptions || [] );
	useEffect( () => {
		let cancel = false;
		loadPostObjectTermOptions().then( ( opts ) => {
			if ( ! cancel ) {
				setTermOptions( opts );
			}
		} );
		return () => {
			cancel = true;
		};
	}, [] );

	const ptOpts = config.postTypesList || [];
	const postTypesVal = Array.isArray( field.post_object_post_types ) && field.post_object_post_types.length
		? field.post_object_post_types
		: [ 'post' ];
	const statusVal = Array.isArray( field.post_object_post_status ) && field.post_object_post_status.length
		? field.post_object_post_status
		: [ 'publish' ];
	const termsVal = Array.isArray( field.post_object_taxonomy_terms ) ? field.post_object_taxonomy_terms : [];

	return (
		<Container direction="column" gap="20">
			<Field label={ __( 'Filter by Post Type', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ ptOpts }
					value={ postTypesVal }
					onChange={ ( v ) => updateField( index, 'post_object_post_types', v.length ? v : [ 'post' ] ) }
					placeholder={ __( 'Filter by post type', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Post Status', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ POST_OBJECT_STATUS_OPTIONS_SELECT }
					value={ statusVal }
					onChange={ ( v ) => updateField( index, 'post_object_post_status', v.length ? v : [ 'publish' ] ) }
					placeholder={ __( 'Filter by status', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Taxonomy', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ termOptions }
					value={ termsVal }
					onChange={ ( v ) => updateField( index, 'post_object_taxonomy_terms', v ) }
					placeholder={ __( 'All taxonomies', 'nexter-extension' ) }
				/>
			</Field>
			<RadioField
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'Specify the returned value on the front end', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-po-ret-${ field.key }` }
				value={ field.post_object_return_format || 'object' }
				onChange={ ( v ) => updateField( index, 'post_object_return_format', v ) }
				options={ [ [ 'object', __( 'Post Object', 'nexter-extension' ) ], [ 'id', __( 'Post ID', 'nexter-extension' ) ] ] }
			/>
			<FormToggleRow
				label={ __( 'Select Multiple', 'nexter-extension' ) }
				checked={ !! field.multiple }
				onChange={ ( v ) => updateField( index, 'multiple', v ) }
				help={ __( 'Let editors pick more than one value.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

function PageLinkFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const [ termOptions, setTermOptions ] = useState( () => cachedPostObjectTermOptions || [] );
	useEffect( () => {
		let cancel = false;
		loadPostObjectTermOptions().then( ( opts ) => {
			if ( ! cancel ) {
				setTermOptions( opts );
			}
		} );
		return () => {
			cancel = true;
		};
	}, [] );

	const ptOpts = config.postTypesList || [];
	const postTypesVal = Array.isArray( field.page_link_post_types ) ? field.page_link_post_types : [];
	const statusVal = Array.isArray( field.page_link_post_status ) ? field.page_link_post_status : [];
	const termsVal = Array.isArray( field.page_link_taxonomy_terms ) ? field.page_link_taxonomy_terms : [];

	return (
		<Container direction="column" gap="20">
			<Field label={ __( 'Filter by Post Type', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ ptOpts }
					value={ postTypesVal }
					onChange={ ( v ) => updateField( index, 'page_link_post_types', Array.isArray( v ) ? v : [] ) }
					placeholder={ __( 'All post types', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Post Status', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ POST_OBJECT_STATUS_OPTIONS_SELECT }
					value={ statusVal }
					onChange={ ( v ) => updateField( index, 'page_link_post_status', Array.isArray( v ) ? v : [] ) }
					placeholder={ __( 'Any post status', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Taxonomy', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ termOptions }
					value={ termsVal }
					onChange={ ( v ) => updateField( index, 'page_link_taxonomy_terms', v ) }
					placeholder={ __( 'All taxonomies', 'nexter-extension' ) }
				/>
			</Field>
			<FormToggleRow
				label={ __( 'Allow Archives URLs', 'nexter-extension' ) }
				checked={ field.page_link_allow_archives !== false }
				onChange={ ( v ) => updateField( index, 'page_link_allow_archives', v ) }
				layout= 'card'
			/>
			<FormToggleRow
				label={ __( 'Select Multiple', 'nexter-extension' ) }
				checked={ !! field.multiple }
				onChange={ ( v ) => updateField( index, 'multiple', v ) }
				help={ __( 'Let editors pick more than one value.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

function RelationshipFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const [ termOptions, setTermOptions ] = useState( () => cachedPostObjectTermOptions || [] );
	useEffect( () => {
		let cancel = false;
		loadPostObjectTermOptions().then( ( opts ) => {
			if ( ! cancel ) {
				setTermOptions( opts );
			}
		} );
		return () => {
			cancel = true;
		};
	}, [] );

	const ptOpts = config.postTypesList || [];
	const postTypesVal = Array.isArray( field.relationship_post_types ) ? field.relationship_post_types : [];
	const statusVal = Array.isArray( field.relationship_post_status ) ? field.relationship_post_status : [];
	const termsVal = Array.isArray( field.relationship_taxonomy_terms ) ? field.relationship_taxonomy_terms : [];

	return (
		<Container direction="column" gap="20">
			<Field label={ __( 'Filter by Post Type', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ ptOpts }
					value={ postTypesVal }
					onChange={ ( v ) => updateField( index, 'relationship_post_types', Array.isArray( v ) ? v : [] ) }
					placeholder={ __( 'All post types', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Post Status', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ POST_OBJECT_STATUS_OPTIONS_SELECT }
					value={ statusVal }
					onChange={ ( v ) => updateField( index, 'relationship_post_status', Array.isArray( v ) ? v : [] ) }
					placeholder={ __( 'Any post status', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filter by Taxonomy', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ termOptions }
					value={ termsVal }
					onChange={ ( v ) => updateField( index, 'relationship_taxonomy_terms', v ) }
					placeholder={ __( 'All taxonomies', 'nexter-extension' ) }
				/>
			</Field>
			<Field label={ __( 'Filters', 'nexter-extension' ) }>
				<Container containerType="grid" cols={ { md: 3, sm: 1 } } gap="sm">
					<FormToggleRow
						label={ __( 'Search', 'nexter-extension' ) }
						checked={ field.relationship_ui_search !== false }
						onChange={ ( v ) => updateField( index, 'relationship_ui_search', v ) }
						layout="card"
					/>
					<FormToggleRow
						label={ __( 'Post Type', 'nexter-extension' ) }
						checked={ field.relationship_ui_post_type !== false }
						onChange={ ( v ) => updateField( index, 'relationship_ui_post_type', v ) }
						layout="card"
					/>
					<FormToggleRow
						label={ __( 'Taxonomy', 'nexter-extension' ) }
						checked={ field.relationship_ui_taxonomy !== false }
						onChange={ ( v ) => updateField( index, 'relationship_ui_taxonomy', v ) }
						layout="card"
					/>
				</Container>
			</Field>
			<RadioField
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'Specify the returned value on the front end', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-rel-ret-${ field.key }` }
				value={ field.relationship_return_format || 'object' }
				onChange={ ( v ) => updateField( index, 'relationship_return_format', v ) }
				options={ [ [ 'object', __( 'Post Object', 'nexter-extension' ) ], [ 'id', __( 'Post ID', 'nexter-extension' ) ] ] }
			/>
		</Container>
	);
}

function TaxonomyFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const taxOpts = config.taxonomiesList || [];
	const taxVal = field.taxonomy_name || ( taxOpts[ 0 ] && taxOpts[ 0 ].value ) || 'category';
	const appearance = field.taxonomy_appearance || 'checkbox';
	return (
		<Container direction="column" gap="20">
			<SelectField
				label={ __( 'Taxonomy', 'nexter-extension' ) }
				help={ __( 'Which taxonomy supplies the terms', 'nexter-extension' ) }
				id={ `${ radioNamePrefix }-tax-name-${ field.key }` }
				value={ taxVal }
				onChange={ ( v ) => updateField( index, 'taxonomy_name', v ) }
				options={ taxOpts.length ? taxOpts : [ { value: 'category', label: __( 'Category', 'nexter-extension' ) } ] }
			/>
			<FormToggleRow
				label={ __( 'Save Terms', 'nexter-extension' ) }
				checked={ !! field.taxonomy_save_terms }
				onChange={ ( v ) => updateField( index, 'taxonomy_save_terms', v ) }
				help={ __( 'Also file the item under the terms chosen here', 'nexter-extension' ) }
				layout= 'card'
			/>
			<FormToggleRow
				label={ __( 'Load Terms', 'nexter-extension' ) }
				checked={ !! field.taxonomy_load_terms }
				onChange={ ( v ) => updateField( index, 'taxonomy_load_terms', v ) }
				help={ __( 'Load value from post terms', 'nexter-extension' ) }
				layout= 'card'
			/>
			<RadioField
				label={ __( 'Return Value', 'nexter-extension' ) }
				help={ __( 'Specify the returned value on the front end', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-tax-ret-${ field.key }` }
				value={ field.taxonomy_return_format || 'id' }
				onChange={ ( v ) => updateField( index, 'taxonomy_return_format', v ) }
				options={ [ [ 'object', __( 'Term Object', 'nexter-extension' ) ], [ 'id', __( 'Term ID', 'nexter-extension' ) ] ] }
			/>
			<SelectField
				label={ __( 'Appearance', 'nexter-extension' ) }
				id={ `${ radioNamePrefix }-tax-app-${ field.key }` }
				value={ appearance }
				onChange={ ( v ) => updateField( index, 'taxonomy_appearance', v ) }
				options={ [
					{ header: __( 'Multiple Values', 'nexter-extension' ) },
					{ value: 'checkbox', label: __( 'Checkbox', 'nexter-extension' ) },
					{ value: 'multi_select', label: __( 'Multi Select', 'nexter-extension' ) },
					{ header: __( 'Single Value', 'nexter-extension' ) },
					{ value: 'radio', label: __( 'Radio Buttons', 'nexter-extension' ) },
					{ value: 'select', label: __( 'Select', 'nexter-extension' ) },
				] }
			/>
		</Container>
	);
}

function UserFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const roleOptions = Array.isArray( config.userRolesList ) ? config.userRolesList : [];
	const rolesVal = Array.isArray( field.user_role_filter ) ? field.user_role_filter : [];
	return (
		<Container direction="column" gap="20">
			<Field label={ __( 'Filter by Role', 'nexter-extension' ) }>
				<Select2MultiSelect
					options={ roleOptions }
					value={ rolesVal }
					onChange={ ( v ) => updateField( index, 'user_role_filter', Array.isArray( v ) ? v : [] ) }
					placeholder={ __( 'All user roles', 'nexter-extension' ) }
				/>
			</Field>
			<RadioField
				label={ __( 'Return Format', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-usr-ret-${ field.key }` }
				value={ field.user_return_format || 'array' }
				onChange={ ( v ) => updateField( index, 'user_return_format', v ) }
				options={ [ [ 'array', __( 'User Array', 'nexter-extension' ) ], [ 'object', __( 'User Object', 'nexter-extension' ) ], [ 'id', __( 'User ID', 'nexter-extension' ) ] ] }
			/>
			<FormToggleRow
				label={ __( 'Select Multiple', 'nexter-extension' ) }
				checked={ !! field.multiple }
				onChange={ ( v ) => updateField( index, 'multiple', v ) }
				help={ __( 'Let editors pick more than one value.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

const DATE_DISPLAY_FORMAT_OPTIONS = [
	[ 'd/m/Y', '09/04/2026' ],
	[ 'm/d/Y', '04/09/2026' ],
	[ 'F j, Y', 'April 9, 2026' ],
	[ 'custom', __( 'Custom', 'nexter-extension' ) + ':' ],
];

const DATE_RETURN_FORMAT_OPTIONS = [
	[ 'd/m/Y', '09/04/2026' ],
	[ 'm/d/Y', '04/09/2026' ],
	[ 'F j, Y', 'April 9, 2026' ],
	[ 'Ymd', '20260409' ],
];

const DATETIME_DISPLAY_FORMAT_OPTIONS = [
	[ 'd/m/Y g:i a', '09/04/2026 12:34 pm' ],
	[ 'm/d/Y g:i a', '04/09/2026 12:34 pm' ],
	[ 'F j, Y g:i a', 'April 9, 2026 12:34 pm' ],
	[ 'Y-m-d H:i:s', '2026-04-09 12:34:22' ],
	[ 'custom', __( 'Custom', 'nexter-extension' ) + ':' ],
];

const DATETIME_RETURN_FORMAT_OPTIONS = [
	[ 'd/m/Y g:i a', '09/04/2026 12:34 pm' ],
	[ 'm/d/Y g:i a', '04/09/2026 12:34 pm' ],
	[ 'F j, Y g:i a', 'April 9, 2026 12:34 pm' ],
	[ 'Y-m-d H:i:s', '2026-04-09 12:34:22' ],
];

const TIME_DISPLAY_FORMAT_OPTIONS = [
	[ 'g:i a', '5:30 am' ],
	[ 'H:i:s', '05:30:35' ],
	[ 'custom', __( 'Custom', 'nexter-extension' ) + ':' ],
];

const TIME_RETURN_FORMAT_OPTIONS = [
	[ 'g:i a', '5:30 am' ],
	[ 'H:i:s', '05:30:35' ],
	[ 'custom', __( 'Custom', 'nexter-extension' ) + ':' ],
];

function DateFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const displayFmt = field.date_display_format || 'd/m/Y';
	const returnFmt = field.date_return_format || 'd/m/Y';
	const weekStarts = field.date_week_starts !== undefined && field.date_week_starts !== '' ? String( field.date_week_starts ) : '1';
	const customFmt = field.date_custom_display_format || 'd/m/Y';

	return (
		<Container direction="column" gap="20">
			<FormatRadioList
				label={ __( 'Display Format', 'nexter-extension' ) }
				help={ __( 'Format shown in the editor picker', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-date-display-${ field.key }` }
				value={ displayFmt }
				onChange={ ( v ) => updateField( index, 'date_display_format', v ) }
				options={ DATE_DISPLAY_FORMAT_OPTIONS }
				custom={
					<TextField
						id={ `${ radioNamePrefix }-date-custom-${ field.key }` }
						value={ customFmt }
						onChange={ ( v ) => updateField( index, 'date_custom_display_format', v ) }
						placeholder="d/m/Y"
					/>
				}
			/>
			<FormatRadioList
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'Format a template receives', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-date-return-${ field.key }` }
				value={ returnFmt }
				onChange={ ( v ) => updateField( index, 'date_return_format', v ) }
				options={ DATE_RETURN_FORMAT_OPTIONS }
			/>
			<SelectField
				label={ __( 'Week Starts On', 'nexter-extension' ) }
				id={ `${ radioNamePrefix }-date-week-${ field.key }` }
				value={ weekStarts }
				onChange={ ( v ) => updateField( index, 'date_week_starts', v ) }
				options={ WEEK_DAY_OPTIONS }
			/>
			<FormToggleRow
				label={ __( 'Start on the current date', 'nexter-extension' ) }
				checked={ !! field.date_default_today }
				onChange={ ( v ) => updateField( index, 'date_default_today', v ) }
				help={ __( 'Start new items on the current date.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

function DateTimeFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const displayFmt = field.datetime_display_format || 'd/m/Y g:i a';
	const returnFmt = field.datetime_return_format || 'd/m/Y g:i a';
	const weekStarts = field.datetime_week_starts !== undefined && field.datetime_week_starts !== '' ? String( field.datetime_week_starts ) : '1';
	const customFmt = field.datetime_custom_display_format || 'd/m/Y g:i a';

	return (
		<Container direction="column" gap="20">
			<FormatRadioList
				label={ __( 'Display Format', 'nexter-extension' ) }
				help={ __( 'Format shown in the editor picker', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-datetime-display-${ field.key }` }
				value={ displayFmt }
				onChange={ ( v ) => updateField( index, 'datetime_display_format', v ) }
				options={ DATETIME_DISPLAY_FORMAT_OPTIONS }
				custom={
					<TextField
						id={ `${ radioNamePrefix }-datetime-custom-${ field.key }` }
						value={ customFmt }
						onChange={ ( v ) => updateField( index, 'datetime_custom_display_format', v ) }
						placeholder="d/m/Y g:i a"
					/>
				}
			/>
			<FormatRadioList
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'Format a template receives', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-datetime-return-${ field.key }` }
				value={ returnFmt }
				onChange={ ( v ) => updateField( index, 'datetime_return_format', v ) }
				options={ DATETIME_RETURN_FORMAT_OPTIONS }
			/>
			<SelectField
				label={ __( 'Week Starts On', 'nexter-extension' ) }
				id={ `${ radioNamePrefix }-datetime-week-${ field.key }` }
				value={ weekStarts }
				onChange={ ( v ) => updateField( index, 'datetime_week_starts', v ) }
				options={ WEEK_DAY_OPTIONS }
			/>
			<FormToggleRow
				label={ __( 'Start on the current date', 'nexter-extension' ) }
				checked={ !! field.datetime_default_today }
				onChange={ ( v ) => updateField( index, 'datetime_default_today', v ) }
				help={ __( 'Start new items on the current date.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

function TimeFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const displayFmt = field.time_display_format || 'g:i a';
	const returnFmt = field.time_return_format || 'g:i a';
	const customDisplay = field.time_custom_display_format || 'g:i a';
	const customReturn = field.time_custom_return_format || 'g:i a';

	return (
		<Container direction="column" gap="20">
			<FormatRadioList
				label={ __( 'Display Format', 'nexter-extension' ) }
				help={ __( 'Format shown in the editor picker', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-time-display-${ field.key }` }
				value={ displayFmt }
				onChange={ ( v ) => updateField( index, 'time_display_format', v ) }
				options={ TIME_DISPLAY_FORMAT_OPTIONS }
				custom={
					<TextField
						id={ `${ radioNamePrefix }-time-custom-display-${ field.key }` }
						value={ customDisplay }
						onChange={ ( v ) => updateField( index, 'time_custom_display_format', v ) }
						placeholder="g:i a"
					/>
				}
			/>
			<FormatRadioList
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'Format a template receives', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-time-return-${ field.key }` }
				value={ returnFmt }
				onChange={ ( v ) => updateField( index, 'time_return_format', v ) }
				options={ TIME_RETURN_FORMAT_OPTIONS }
				custom={
					<TextField
						id={ `${ radioNamePrefix }-time-custom-return-${ field.key }` }
						value={ customReturn }
						onChange={ ( v ) => updateField( index, 'time_custom_return_format', v ) }
						placeholder="g:i a"
					/>
				}
			/>
			<FormToggleRow
				label={ __( 'Default to the current time', 'nexter-extension' ) }
				checked={ !! field.time_default_now }
				onChange={ ( v ) => updateField( index, 'time_default_now', v ) }
				help={ __( 'Use the current time as the default value for this field.', 'nexter-extension' ) }
				layout= 'card'
			/>
		</Container>
	);
}

function ColorFieldSettings( { field, index, updateField, radioNamePrefix } ) {
	const transp = !! field.color_enable_transparency;
	let rf = field.color_return_format || ( transp ? 'rgba_string' : 'hex' );
	if ( ! transp && rf !== 'hex' && rf !== 'rgba_array' ) {
		rf = 'hex';
	}
	if ( transp && rf !== 'rgba_string' && rf !== 'rgba_array' ) {
		rf = 'rgba_string';
	}
	return (
		<Container direction="column" gap="20">
			<TextField
				id={ `${ radioNamePrefix }-color-default-${ field.key }` }
				label={ __( 'Default Value', 'nexter-extension' ) }
				value={ field.default_value || '' }
				onChange={ ( v ) => updateField( index, 'default_value', v ) }
				help={ __( 'Hex or rgba value used when the field has no saved value yet.', 'nexter-extension' ) }
			/>
			<FormToggleRow
				label={ __( 'Enable Transparency', 'nexter-extension' ) }
				checked={ transp }
				onChange={ ( v ) => updateField( index, 'color_enable_transparency', v ) }
				layout= 'card'
			/>
			<RadioField
				label={ __( 'Return Format', 'nexter-extension' ) }
				help={ __( 'How the value is stored and returned.', 'nexter-extension' ) }
				name={ `${ radioNamePrefix }-color-return-${ field.key }` }
				value={ rf }
				onChange={ ( v ) => updateField( index, 'color_return_format', v ) }
				options={ transp
					? [ [ 'rgba_string', __( 'RGBA String', 'nexter-extension' ) ], [ 'rgba_array', __( 'RGBA Array', 'nexter-extension' ) ] ]
					: [ [ 'hex', __( 'Hex String', 'nexter-extension' ) ], [ 'rgba_array', __( 'RGBA Array', 'nexter-extension' ) ] ]
				}
			/>
		</Container>
	);
}

const LOCATION_PARAM_GROUPS = [
	{
		label: __( 'Post', 'nexter-extension' ),
		options: [
			[ 'post_type', __( 'Post Type', 'nexter-extension' ) ],
			[ 'post_template', __( 'Post Template', 'nexter-extension' ) ],
			[ 'post_status', __( 'Post Status', 'nexter-extension' ) ],
			[ 'post_format', __( 'Post Format', 'nexter-extension' ) ],
			[ 'post_category', __( 'Post Category', 'nexter-extension' ) ],
			[ 'post_taxonomy', __( 'Post Taxonomy', 'nexter-extension' ) ],
			[ 'post', __( 'Post', 'nexter-extension' ) ],
		],
	},
	{
		label: __( 'Page', 'nexter-extension' ),
		options: [
			[ 'page_template', __( 'Page Template', 'nexter-extension' ) ],
			[ 'page_type', __( 'Page Type', 'nexter-extension' ) ],
			[ 'page_parent', __( 'Page Parent', 'nexter-extension' ) ],
			[ 'page', __( 'Page', 'nexter-extension' ) ],
		],
	},
	{
		label: __( 'User', 'nexter-extension' ),
		options: [
			[ 'current_user', __( 'Current User', 'nexter-extension' ) ],
			[ 'current_user_role', __( 'Current User Role', 'nexter-extension' ) ],
			[ 'user_form', __( 'User Form', 'nexter-extension' ) ],
			[ 'user_role', __( 'User Role', 'nexter-extension' ) ],
		],
	},
	{
		label: __( 'Extras', 'nexter-extension' ),
		options: [
			[ 'taxonomy', __( 'Taxonomy', 'nexter-extension' ) ],
			[ 'attachment', __( 'Attachment', 'nexter-extension' ) ],
			[ 'comment', __( 'Comment', 'nexter-extension' ) ],
			[ 'widget', __( 'Widget', 'nexter-extension' ) ],
			[ 'nav_menu', __( 'Menu', 'nexter-extension' ) ],
			[ 'nav_menu_item', __( 'Menu Item', 'nexter-extension' ) ],
		],
	},
];

/** LOCATION_PARAM_GROUPS flattened to Nexter UI Dropdown options ({ header } per group). */
const LOCATION_PARAM_DROPDOWN_OPTIONS = LOCATION_PARAM_GROUPS.reduce( ( acc, group ) => {
	acc.push( { header: group.label } );
	group.options.forEach( ( [ value, label ] ) => acc.push( { value, label } ) );
	return acc;
}, [] );

/** Build the value Dropdown options for a non-post_type location param from fetched choices. */
function buildLocationValueOptions( choiceData ) {
	const options = [];
	if ( choiceData && Array.isArray( choiceData.groups ) && choiceData.groups.length ) {
		choiceData.groups.forEach( ( group ) => {
			options.push( { header: group.label } );
			( group.options || [] ).forEach( ( item ) => options.push( { value: item.value, label: item.label } ) );
		} );
		return options;
	}
	const flatItems = choiceData && Array.isArray( choiceData.items )
		? choiceData.items
		: ( Array.isArray( choiceData ) ? choiceData : [] );
	flatItems.forEach( ( item ) => options.push( { value: item.value, label: item.label } ) );
	return options;
}

const OPERATORS = [
	[ '==', __( 'Equals', 'nexter-extension' ) ],
	[ '!=', __( 'Not equals', 'nexter-extension' ) ],
	[ 'contains', __( 'Contains', 'nexter-extension' ) ],
	[ 'empty', __( 'Empty', 'nexter-extension' ) ],
	[ '!empty', __( 'Not empty', 'nexter-extension' ) ],
];

// Operators that only mean anything against a number.
const OPERATORS_NUMERIC = [
	[ '>', __( 'Greater than', 'nexter-extension' ) ],
	[ '<', __( 'Less than', 'nexter-extension' ) ],
	[ 'all_set', __( 'All set', 'nexter-extension' ) ],
	[ 'range', __( 'In range', 'nexter-extension' ) ],
];

/**
 * Operators offered for a rule targeting this field.
 *
 * @param {string} fieldType     Target field type.
 * @param {string} currentOperator Operator already saved on the rule, kept even when it is no
 *                                 longer offered for the target's type — see below.
 * @return {Array<Array<string>>}
 */
function getConditionOperatorsForField( fieldType, currentOperator = '' ) {
	const type = ( fieldType || '' ).toLowerCase();
	const isNumberOrRange = type === 'number' || type === 'range';
	const list = isNumberOrRange ? [ ...OPERATORS, ...OPERATORS_NUMERIC ] : OPERATORS;

	// Drop an operator the current field type no longer offers, so the control can't silently rewrite a saved rule.
	if ( currentOperator && ! list.some( ( [ val ] ) => val === currentOperator ) ) {
		const known = OPERATORS_NUMERIC.find( ( [ val ] ) => val === currentOperator );
		const label = known ? known[1] : currentOperator;
		return [ ...list, [ currentOperator, `${ label } — ${ __( 'numeric fields only', 'nexter-extension' ) }` ] ];
	}

	return list;
}

function isOperatorNoValue( operator ) {
	return operator === 'empty' || operator === '!empty' || operator === 'all_set';
}

function isOperatorRange( operator ) {
	return operator === 'range';
}

/** Field types that define their own list of choices. Mirrors nexter_mcp_ct_choice_field_types(). */
const CONDITION_CHOICE_TYPES = [ 'select', 'checkbox', 'radio' ];

/**
 * Parse a field's `choices` into { value, label } pairs.
 *
 * @param {string|Object} choices Raw choices as stored on the field.
 * @return {Array<{value:string,label:string}>}
 */
function parseFieldChoices( choices ) {
	if ( choices && typeof choices === 'object' && ! Array.isArray( choices ) ) {
		return Object.entries( choices ).map( ( [ value, label ] ) => ( {
			value: String( value ),
			label: String( label === undefined || label === '' ? value : label ),
		} ) );
	}
	if ( typeof choices !== 'string' || '' === choices.trim() ) {
		return [];
	}
	return choices
		.split( /\r\n|\r|\n/ )
		.map( ( line ) => line.trim() )
		.filter( ( line ) => '' !== line )
		.map( ( line ) => {
			const at = line.indexOf( ':' );
			if ( at === -1 ) {
				return { value: line, label: line };
			}
			const value = line.slice( 0, at ).trim();
			const label = line.slice( at + 1 ).trim();
			return { value, label: '' === label ? value : label };
		} )
		.filter( ( o ) => '' !== o.value );
}

/**
 * Options for a conditional rule's Value control, or null when it should stay free text.
 *
 * @param {Object} field Resolved target field of the rule.
 * @return {Array<{value:string,label:string}>|null}
 */
function conditionValueOptions( field ) {
	const type = ( field?.type || '' ).toLowerCase();

	// true_false has no choices list: it stores '1' or '0' (see the hidden companion input in the renderer,
	// which is what makes an unchecked box submit '0' at all).
	if ( 'true_false' === type ) {
		return [
			{ value: '1', label: field?.on_text || __( 'Yes', 'nexter-extension' ) },
			{ value: '0', label: field?.off_text || __( 'No', 'nexter-extension' ) },
		];
	}

	if ( ! CONDITION_CHOICE_TYPES.includes( type ) ) {
		return null;
	}

	const options = parseFieldChoices( field?.choices );
	// A choice field with no choices defined yet keeps the text input rather than offering an empty
	// dropdown, which would look broken and leave no way to enter anything.
	return options.length ? options : null;
}

const POSITION_OPTIONS = [
	[ 'acf_after_title', __( 'High (after title)', 'nexter-extension' ) ],
	[ 'normal', __( 'Normal (after content)', 'nexter-extension' ) ],
	[ 'side', __( 'Side', 'nexter-extension' ) ],
];

const STYLE_OPTIONS = [
	[ 'default', __( 'Standard (WP metabox)', 'nexter-extension' ) ],
	[ 'seamless', __( 'Seamless (no metabox)', 'nexter-extension' ) ],
];

const LABEL_PLACEMENT_OPTIONS = [
	[ 'top', __( 'Top aligned', 'nexter-extension' ) ],
	[ 'left', __( 'Left aligned', 'nexter-extension' ) ],
];

const INSTRUCTION_PLACEMENT_OPTIONS = [
	[ 'label', __( 'Below labels', 'nexter-extension' ) ],
	[ 'field', __( 'Below fields', 'nexter-extension' ) ],
];

function generateFieldKey() {
	return 'field_' + Math.random().toString( 36 ).slice( 2, 11 );
}

function slugFromLabel( label ) {
	if ( ! label || typeof label !== 'string' ) return '';
	return label
		.toLowerCase()
		.trim()
		.replace( /\s+/g, '_' )
		.replace( /[^a-z0-9_]/g, '' )
		.slice( 0, 50 );
}

// Types whose Validation tab carries more than the Required toggle. Everything else shows
// Required in General instead, and hides the tab.
const VALIDATION_EXTRA_TYPES = [ 'image', 'file', 'relationship' ];

const FIELD_TAB_GENERAL = 'general';
const FIELD_TAB_VALIDATION = 'validation';
const FIELD_TAB_PRESENTATION = 'presentation';
const FIELD_TAB_CONDITIONAL = 'conditional';

/** Per-field settings tabs (rendered as a Button group, matching CptForm/TaxonomyForm). */
const FIELD_SETTINGS_TABS = [
	{ value: FIELD_TAB_GENERAL, label: __( 'General', 'nexter-extension' ) },
	{ value: FIELD_TAB_VALIDATION, label: __( 'Validation', 'nexter-extension' ) },
	{ value: FIELD_TAB_PRESENTATION, label: __( 'Presentation', 'nexter-extension' ) },
	{ value: FIELD_TAB_CONDITIONAL, label: __( 'Conditional Logic', 'nexter-extension' ) },
];

function getTypeInitial( type ) {
	const t = ( type || 'text' ).toLowerCase();
	if ( t === 'page_link' ) {
		return 'L';
	}
	if ( t === 'relationship' ) {
		return 'R';
	}
	if ( t === 'taxonomy' ) {
		return 'X';
	}
	return t.charAt( 0 ).toUpperCase();
}

function normalizeConditionalLogic( conditional ) {
	if ( ! conditional || ! Array.isArray( conditional ) || ! conditional.length ) {
		return [ [ { field: '', operator: '==', value: '' } ] ];
	}
	return conditional.map( ( group ) => ( Array.isArray( group ) && group.length ? group : [ { field: '', operator: '==', value: '' } ] ) );
}

/**
 * Stable identity for a field in a conditional rule.
 *
 * @param {Object} f Field config.
 * @return {string}
 */
function fieldIdent( f ) {
	return ( f && ( f.name || f.key ) ) || '';
}

function FieldConditionalBuilder( { fields, currentFieldKey, conditional, onChange } ) {
	const groups = useMemo( () => normalizeConditionalLogic( conditional ), [ conditional ] );
	// Excluding by `key` alone emptied the whole picker for any group whose fields have no key: undefined !==
	// undefined is false, so every field was filtered out and no rule could be built.
	const availableFields = useMemo(
		() => fields.filter( ( f ) => {
			const id = fieldIdent( f );
			return '' !== id && id !== currentFieldKey;
		} ),
		[ fields, currentFieldKey ]
	);

	const updateRule = useCallback( ( groupIndex, ruleIndex, key, value ) => {
		const next = groups.map( ( g, gi ) => ( gi === groupIndex ? [ ...g ] : g ) );
		const group = next[ groupIndex ];
		if ( ! group[ ruleIndex ] ) return;
		group[ ruleIndex ] = { ...group[ ruleIndex ], [ key ]: value };
		onChange( next );
	}, [ groups, onChange ] );

	const addRule = useCallback( ( groupIndex ) => {
		const next = groups.map( ( g, gi ) => ( gi === groupIndex ? [ ...g, { field: '', operator: '==', value: '' } ] : g ) );
		onChange( next );
	}, [ groups, onChange ] );

	const addGroup = useCallback( () => {
		onChange( [ ...groups, [ { field: '', operator: '==', value: '' } ] ] );
	}, [ groups, onChange ] );

	// Removing a rule: if it is the only rule in its group, drop the whole group.
	// Otherwise drop just that rule. Always keep at least one group with one rule.
	const removeRule = useCallback( ( groupIndex, ruleIndex ) => {
		const group = groups[ groupIndex ] || [];
		let next;
		if ( group.length <= 1 ) {
			next = groups.filter( ( _, gi ) => gi !== groupIndex );
		} else {
			next = groups.map( ( g, gi ) => ( gi === groupIndex ? g.filter( ( _, ri ) => ri !== ruleIndex ) : g ) );
		}
		onChange( next.length ? next : [ [ { field: '', operator: '==', value: '' } ] ] );
	}, [ groups, onChange ] );

	return (
		<Container direction="column" gap="md" className="nxt_cf_w100">
			{ groups.map( ( group, groupIndex ) => (
				<React.Fragment key={ groupIndex }>
					{ groupIndex > 0 && (
						<Separator label={ __( 'OR', 'nexter-extension' ) } />
					) }
					<Container direction="column" gap="sm">
						{ group.map( ( rule, ruleIndex ) => {
							const selectedField = availableFields.find( ( f ) => ( f.name || f.key ) === ( rule.field || '' ) );
							const ruleOperators = getConditionOperatorsForField( selectedField?.type, rule.operator || '' );
							const noValueOp = isOperatorNoValue( rule.operator );
							const rangeOp = isOperatorRange( rule.operator );
							const rangeParts = ( rule.value || '' ).split( ',' ).map( ( s ) => s.trim() );
							const rangeMin = rangeParts[0] ?? '';
							const rangeMax = rangeParts[1] ?? '';
							// Choice fields get an options dropdown, except under 'contains' where free text is the point of the operator.
							const valueOptions = 'contains' === rule.operator ? null : conditionValueOptions( selectedField );
							// A rule saved before this existed — or against a choice since renamed — may hold a value that is no
							// longer in the list.
							const ruleValue = rule.value || '';
							const valueOptionsWithCurrent = ( valueOptions && '' !== ruleValue && ! valueOptions.some( ( o ) => o.value === ruleValue ) )
								? [ ...valueOptions, { value: ruleValue, label: `${ ruleValue } — ${ __( 'not in choices', 'nexter-extension' ) }` } ]
								: valueOptions;
							return (
							<Container key={ ruleIndex } className="nxt-ct-rule-row nxt-ct-rule-row--stack" align="center" gap="sm" wrap="wrap">
								{ ruleIndex === 0 ? (
									<span className="nxt_cf_label" style={ { minWidth: '108px', flexShrink: 0 } }>{ __( 'Show this field if', 'nexter-extension' ) }</span>
								) : (
									<span style={ { minWidth: '108px', flexShrink: 0 } } aria-hidden="true" />
								) }
								<Dropdown
									className="nxt_cf_grow"
									value={ rule.field || '' }
									onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'field', val ) }
									options={ [ { value: '', label: __( 'Select field', 'nexter-extension' ) }, ...availableFields.map( ( f ) => ( { value: f.name || f.key, label: f.label || f.name || f.key } ) ) ] }
									aria-label={ __( 'Conditional field', 'nexter-extension' ) }
									size="sm"
								/>
								<Dropdown
									className="nxt_cf_grow"
									value={ rule.operator || '==' }
									onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'operator', val ) }
									options={ ruleOperators.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
									aria-label={ __( 'Conditional operator', 'nexter-extension' ) }
									size="sm"
								/>
								{ ! noValueOp && ! rangeOp && valueOptionsWithCurrent && (
									<Dropdown
										className="nxt_cf_grow"
										value={ ruleValue }
										onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'value', val ) }
										options={ [ { value: '', label: __( 'Select value', 'nexter-extension' ) }, ...valueOptionsWithCurrent ] }
										aria-label={ __( 'Conditional value', 'nexter-extension' ) }
										size="sm"
									/>
								) }
								{ ! noValueOp && ! rangeOp && ! valueOptionsWithCurrent && (
									<Input
										className="nxt_cf_grow"
										type="text"
										value={ ruleValue }
										onChange={ ( e ) => updateRule( groupIndex, ruleIndex, 'value', e.target.value ) }
										placeholder={ __( 'Value', 'nexter-extension' ) }
										aria-label={ __( 'Conditional value', 'nexter-extension' ) }
										style={{height : '36px', minHeight : '36px'}}
									/>
								) }
								{ noValueOp && (
									<span className="nxt_cf_grow" aria-hidden="true" />
								) }
								{ rangeOp && (
									<Container className="nxt_cf_grow" align="center" gap="sm">
										<Input
											className="nxt_cf_grow"
											type="number"
											value={ rangeMin }
											onChange={ ( e ) => updateRule( groupIndex, ruleIndex, 'value', e.target.value + ',' + rangeMax ) }
											placeholder={ __( 'Min', 'nexter-extension' ) }
											aria-label={ __( 'Min value', 'nexter-extension' ) }
											style={{height : '36px', minHeight : '36px'}}
										/>
										<Input
											className="nxt_cf_grow"
											type="number"
											value={ rangeMax }
											onChange={ ( e ) => updateRule( groupIndex, ruleIndex, 'value', rangeMin + ',' + e.target.value ) }
											placeholder={ __( 'Max', 'nexter-extension' ) }
											aria-label={ __( 'Max value', 'nexter-extension' ) }
											style={{height : '36px', minHeight : '36px'}}
										/>
									</Container>
								) }
								<Button variant="outline" size="md" onClick={ () => addRule( groupIndex ) }>
									{ __( 'And', 'nexter-extension' ) }
								</Button>
								<Button variant="ghost" size="md" className="nx-error nxt_cf_iconbtn" onClick={ () => removeRule( groupIndex, ruleIndex ) } aria-label={ __( 'Remove condition', 'nexter-extension' ) }>
									<IconClose />
								</Button>
							</Container>
						); } ) }
					</Container>
				</React.Fragment>
			) ) }
			<Container>
				<Button variant="primary" size="md" onClick={ addGroup }>
				<IconPlus />{ __( 'Add rule group', 'nexter-extension' ) }
				</Button>
			</Container>
		</Container>
	);
}

const IconTrash = () => (
	<svg { ...SVG_PROPS }><path d="M4 7h16M10 11v6M14 11v6M5 7l1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-13M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
);
/**
 * Choices for select / checkbox / radio.
 *
 * Two views over ONE stored value. The rows view is easier to read and reorder; the list view is
 * the textarea this used to be, kept because pasting 40 options is still the fastest way to enter
 * 40 options. Both serialise to the same `value : label` lines the server already parses — the
 * storage format is untouched, only the way you edit it changed.
 */
function ChoicesBuilder( { value, onChange, instanceId, fieldKey } ) {
	const [ listView, setListView ] = useState( false );

	const text = useMemo( () => {
		if ( typeof value === 'string' ) {
			return value;
		}
		if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
			return Object.entries( value ).map( ( [ v, l ] ) => ( l !== v ? v + ' : ' + l : v ) ).join( '\n' );
		}
		return '';
	}, [ value ] );

	const rows = useMemo( () => parseFieldChoices( text ), [ text ] );

	// A row with neither side filled in still has to survive a re-render, or typing a label into a
	// blank row would drop it the moment the text round-trips.
	const serialise = useCallback( ( next ) => {
		const lines = next
			.filter( ( r ) => '' !== String( r.value || '' ).trim() || '' !== String( r.label || '' ).trim() )
			.map( ( r ) => {
				const v = String( r.value || '' ).trim();
				const l = String( r.label || '' ).trim();
				if ( '' === l || l === v ) {
					return v;
				}
				return v + ' : ' + l;
			} );
		onChange( lines.join( '\n' ) );
	}, [ onChange ] );

	// Kept in component state so a half-typed row is not lost to the round trip through text.
	const [ draft, setDraft ] = useState( null );
	const current = draft || rows;

	const update = ( i, key, v ) => {
		const next = current.map( ( r, idx ) => ( idx === i ? { ...r, [ key ]: v } : r ) );
		setDraft( next );
		serialise( next );
	};

	const addRow = () => {
		const next = [ ...current, { value: '', label: '' } ];
		setDraft( next );
	};

	const removeRow = ( i ) => {
		const next = current.filter( ( _, idx ) => idx !== i );
		setDraft( next );
		serialise( next );
	};

	const onDragEnd = ( result ) => {
		if ( ! result.destination || result.destination.index === result.source.index ) {
			return;
		}
		const next = [ ...current ];
		const [ moved ] = next.splice( result.source.index, 1 );
		next.splice( result.destination.index, 0, moved );
		setDraft( next );
		serialise( next );
	};

	if ( listView ) {
		return (
			<div className="nxt-ct-choices">
				<div className="nxt-ct-choices__head">
					<span className="nxt_cf_label">{ __( 'Choices', 'nexter-extension' ) }</span>
					<Button variant="underline" size="sm" onClick={ () => { setDraft( null ); setListView( false ); } }>
						{ __( 'Row view', 'nexter-extension' ) }
					</Button>
				</div>
				<TextField
					id={ `nxt-ct-gf-choices-${ instanceId }-${ fieldKey }` }
					value={ text }
					onChange={ onChange }
					multiline={ 5 }
					placeholder={ __( 'One option per line', 'nexter-extension' ) }
					help={ __( 'Enter each choice on a new line. For more control, you may specify both a value and label like this: red : Red', 'nexter-extension' ) }
				/>
			</div>
		);
	}

	return (
		<div className="nxt-ct-choices">
			<div className="nxt-ct-choices__head">
				<span className="nxt_cf_label">{ __( 'Choices', 'nexter-extension' ) }</span>
				<Button variant="underline" size="sm" onClick={ () => { setDraft( null ); setListView( true ); } }>
					{ __( 'List view', 'nexter-extension' ) }
				</Button>
			</div>

			<div className="nxt-ct-choices__rows">
				<DragDropContext onDragEnd={ onDragEnd }>
					<Droppable droppableId={ `nxt-ct-choices-${ instanceId }-${ fieldKey }` }>
						{ ( dp ) => (
							<div ref={ dp.innerRef } { ...dp.droppableProps }>
								{ current.map( ( row, i ) => (
									<Draggable key={ `choice-${ i }` } draggableId={ `choice-${ instanceId }-${ fieldKey }-${ i }` } index={ i }>
										{ ( drag ) => (
											<div
												ref={ drag.innerRef }
												{ ...drag.draggableProps }
												className="nxt-ct-choice-row"
											>
												<span
													className="nxt-ct-choice-row__drag"
													{ ...drag.dragHandleProps }
													title={ __( 'Drag to reorder', 'nexter-extension' ) }
													aria-label={ sprintf( /* translators: %s: label of the row being dragged */ __( 'Drag to reorder %s', 'nexter-extension' ), row.label || row.value || String( i + 1 ) ) }
												>
													<IconDrag />
												</span>
												<Input
													value={ row.label || '' }
													onChange={ ( e ) => update( i, 'label', e && e.target ? e.target.value : e ) }
													placeholder={ __( 'Label', 'nexter-extension' ) }
													aria-label={ __( 'Choice label', 'nexter-extension' ) }
												/>
												<Input
													value={ row.value || '' }
													onChange={ ( e ) => update( i, 'value', e && e.target ? e.target.value : e ) }
													placeholder={ __( 'Value', 'nexter-extension' ) }
													aria-label={ __( 'Choice value', 'nexter-extension' ) }
												/>
												<Button
													variant="ghost"
													size="sm"
													onClick={ () => removeRow( i ) }
													aria-label={ __( 'Remove choice', 'nexter-extension' ) }
												>
													<IconTrash />
												</Button>
											</div>
										) }
									</Draggable>
								) ) }
								{ dp.placeholder }
							</div>
						) }
					</Droppable>
				</DragDropContext>

				<button
					type="button"
					className={ 'nxt-ct-choices__add' + ( current.length ? '' : ' nxt-ct-choices__add--alone' ) }
					onClick={ addRow }
				>
					<IconPlus />
					{ __( 'Add choice', 'nexter-extension' ) }
				</button>
			</div>
		</div>
	);
}
/**
 * Pick a field type.
 *
 * Grouped and searchable rather than a dropdown, because 25 types in a select is a list you scroll
 * past rather than read. The groups are FIELD_TYPE_GROUPS — the same ones the dropdown used — so a
 * type added there appears here without a second list to remember.
 */
function FieldTypePickerModal( { open, onClose, onPick } ) {
	const [ query, setQuery ] = useState( '' );
	const [ upsellOpen, setUpsellOpen ] = useState( false );

	// A stale search from last time makes the grid look half-empty on open.
	useEffect( () => {
		if ( open ) {
			setQuery( '' );
		}
	}, [ open ] );

	const groups = useMemo( () => {
		const needle = query.trim().toLowerCase();
		return FIELD_TYPE_GROUPS
			.map( ( [ heading, types ] ) => [
				heading,
				types.filter( ( type ) => {
					if ( ! FIELD_TYPE_LABEL_MAP.has( type ) ) {
						return false;
					}
					if ( ! needle ) {
						return true;
					}
					return type.toLowerCase().includes( needle )
						|| String( FIELD_TYPE_LABEL_MAP.get( type ) ).toLowerCase().includes( needle );
				} ),
			] )
			.filter( ( [ , types ] ) => types.length > 0 );
	}, [ query ] );

	const total = useMemo( () => groups.reduce( ( n, [ , types ] ) => n + types.length, 0 ), [ groups ] );

	return (
		<Modal
			open={ open }
			onClose={ onClose }
			title={ __( 'Add Field', 'nexter-extension' ) }
			byline={ __( 'Pick what this field collects. You can change it later.', 'nexter-extension' ) }
		>
			<Container direction="column" gap="20" className="nxt_cf_w100">
				<NxSearch
					value={ query }
					onChange={ setQuery }
					placeholder={ __( 'Search field types…', 'nexter-extension' ) }
					ariaLabel={ __( 'Search field types', 'nexter-extension' ) }
				/>

				{ 0 === total && (
					<Typography as="p" className="nx-muted">
						{ __( 'No field type matches that search.', 'nexter-extension' ) }
					</Typography>
				) }

				{ /* Only the list scrolls. Putting the search inside it would scroll the box you are
				     typing in out of view as the results shrink. */ }
				<div className="nxt-ct-type-list">
					<Container direction="column" gap="20" className="nxt_cf_w100">
						{ groups.map( ( [ heading, types ] ) => (
							<Container key={ heading } direction="column" gap="sm" className="nxt_cf_w100">
								<span className="nxt_cf_label nx-muted nxt-ct-type-list__heading">{ heading }</span>
								<Container containerType="grid" cols={ 2 } gap="sm" className="nxt_cf_w100 nxt-ct-type-grid">
									{ types.map( ( type ) => (
										<button
											key={ type }
											type="button"
											className={ 'nxt-ct-type-card' + ( isProFieldLocked( type ) ? ' is-locked' : '' ) }
											aria-disabled={ isProFieldLocked( type ) || undefined }
											title={ isProFieldLocked( type ) ? sprintf( /* translators: %s: Pro plugin name */ __( 'Available in %s', 'nexter-extension' ), proName ) : undefined }
											onClick={ () => ( isProFieldLocked( type ) ? ( ! WL_HIDE_ADS && setUpsellOpen( true ) ) : onPick( type ) ) }
										>
											<span className="nxt-ct-type-card__icon">{ getTypeInitial( type ) }</span>
											<span className="nxt-ct-type-card__label">{ FIELD_TYPE_LABEL_MAP.get( type ) }</span>
											{ isProFieldLocked( type ) && <span className="nx-badge nx-badge--sm nx-badge--primary">{ __( 'PRO', 'nexter-extension' ) }</span> }
										</button>
									) ) }
								</Container>
							</Container>
						) ) }
					</Container>
				</div>
			</Container>
			{ ! WL_HIDE_ADS && <NxUpsellDialog
				open={ upsellOpen }
				onClose={ () => setUpsellOpen( false ) }
				title={ __( 'This field type is a PRO feature', 'nexter-extension' ) }
				description={ sprintf( /* translators: %s: Pro plugin name */ __( 'Upgrade to %s to use this field type.', 'nexter-extension' ), proName ) }
				plan={ WL_BRAND ? `${ WL_BRAND } PRO` : __( 'Nexter PRO', 'nexter-extension' ) }
				features={ [ __( 'Repeater and Relationship fields', 'nexter-extension' ), __( '50+ Extension Features', 'nexter-extension' ) ] }
				ctaLabel={ __( 'Upgrade Now', 'nexter-extension' ) }
				ctaHref="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=custom-fields&utm_campaign=nextersettings"
			/> }
		</Modal>
	);
}

/**
 * The field's settings, in a modal.
 *
 * It used to expand inline under the row, which pushed every field below it off the screen while
 * you edited one. The contents are unchanged — same tabs, same per-type blocks, same handlers.
 */
function FieldSettingsModal( {
	open,
	field,
	index,
	instanceId,
	updateField,
	fieldSettingsTab,
	setFieldSettingsTab,
	siblingFields,
	onChangeSiblings,
	closeField,
	closeAndAddField,
} ) {
	if ( ! field ) {
		return null;
	}

	const typeLabel = fieldTypeLabel( field.type );

	// Validation holds nothing but Required for every type except these three, and a tab with one
	// toggle behind it is a click to reach a control that could have been in front of you.
	const hasValidationExtras = VALIDATION_EXTRA_TYPES.includes( field.type || 'text' );
	const visibleTabs = FIELD_SETTINGS_TABS.filter(
		( t ) => hasValidationExtras || FIELD_TAB_VALIDATION !== t.value
	);
	// Switching type must not strand the modal on a tab that no longer exists. Resolved during
	// render rather than with a setState, which would fire an extra pass on every type change.
	const activeTab = visibleTabs.some( ( t ) => t.value === fieldSettingsTab )
		? fieldSettingsTab
		: FIELD_TAB_GENERAL;

	return (
		<Modal
			open={ open }
			onClose={ closeField }
			title={ field.label || typeLabel }
			footer={
				<div className="nxt_cf_actions">
					{ /* No type switcher here: the General tab's Field Type dropdown is the one control
					     that writes this key. Two of them is a question about which one wins. */ }
					<Button size="md" variant="outline" onClick={ closeAndAddField } className="nxt_cf_text">
						{ __( 'Close and Add Field', 'nexter-extension' ) }
					</Button>
					<Button size="md" variant="primary" onClick={ closeField }>
						{ __( 'Done', 'nexter-extension' ) }
					</Button>
					{ /* No delete here: the field row behind this modal already carries Edit / Duplicate /
					     Delete. Two delete controls for the same field is a second thing to aim at with no
					     second meaning. */ }
				</div>
			}
		>
			<Container direction="column" gap="20" className="nxt_cf_w100">
				<div className="nxt-ct-field-settings__tabs">
					<NxTabs
						variant="pill"
						options={ visibleTabs.map( ( t ) => ( { value: t.value, label: t.label } ) ) }
						value={ activeTab }
						onChange={ ( id ) => setFieldSettingsTab( id ) }
					/>
				</div>
				{ activeTab === FIELD_TAB_GENERAL && (
					<div className="nxt_cf_stack">
						<SelectField label={ __( 'Field Type', 'nexter-extension' ) } value={ field.type || 'text' } onChange={ ( v ) => updateField( index, 'type', v ) } options={ fieldTypeOptionsFor( field.type || 'text' ) } />
						{ isProFieldLocked( field.type ) && (
							<p className="nx-muted">{ sprintf( /* translators: %s: Pro plugin name */ __( 'This field type requires %s. Its saved data is kept.', 'nexter-extension' ), proName ) }</p>
						) }
						<TextField
							id={ `nxt-ct-gf-label-${ instanceId }-${ field.key }` }
							label={ __( 'Field Label', 'nexter-extension' ) }
							value={ field.label || '' }
							onChange={ ( v ) => updateField( index, 'label', v ) }
							placeholder={ __( 'Field Label', 'nexter-extension' ) }
							help={ __( 'Heading editors see above this field', 'nexter-extension' ) }
						/>
						<TextField
							id={ `nxt-ct-gf-name-${ instanceId }-${ field.key }` }
							label={ __( 'Field Name', 'nexter-extension' ) }
							value={ field.name || '' }
							onChange={ ( v ) => updateField( index, 'name', v ) }
							placeholder={ __( 'field_name', 'nexter-extension' ) }
							help={ __( 'No spaces. Join words with an underscore or a dash', 'nexter-extension' ) }
						/>
						{ ( field.type || 'text' ) === 'link' && (
							<Field label={ __( 'Return Value', 'nexter-extension' ) } hint={ __( 'What a template receives when it reads this field', 'nexter-extension' ) }><Container align="center" wrap="wrap" gap="md">{ [ [ 'array', __( 'Link Array', 'nexter-extension' ) ], [ 'url', __( 'Link URL', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-link-return-${ instanceId }-${ field.key }` } value={ val } checked={ ( field.return_format || 'array' ) === val } onChange={ () => updateField( index, 'return_format', val ) } label={ lbl } /> ) ) }</Container></Field>
						) }
						{ ( field.type || 'text' ) === 'post_object' && (
							<PostObjectFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-po-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'page_link' && (
							<PageLinkFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-pl-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'relationship' && (
							<RelationshipFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-rel-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'taxonomy' && (
							<TaxonomyFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-tax-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'user' && (
							<UserFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-usr-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'date' && (
							<DateFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-date-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'datetime' && (
							<DateTimeFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-datetime-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'time' && (
							<TimeFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-time-${ instanceId }` }
							/>
						) }
						{ ( field.type || 'text' ) === 'color' && (
							<ColorFieldSettings
								field={ field }
								index={ index }
								updateField={ updateField }
								radioNamePrefix={ `nxt-ct-gf-color-${ instanceId }` }
							/>
						) }
						{ ( ( field.type || 'text' ) === 'select' || ( field.type || 'text' ) === 'checkbox' || ( field.type || 'text' ) === 'radio' || ( field.type || 'text' ) === 'wysiwyg' ) && (
							<>
								{ ( field.type || 'text' ) !== 'wysiwyg' && (
								<ChoicesBuilder
									value={ field.choices }
									onChange={ ( v ) => updateField( index, 'choices', v ) }
									instanceId={ instanceId }
									fieldKey={ field.key }
								/>
								) }
								{ ( field.type || 'text' ) !== 'radio' && ( field.type || 'text' ) === 'wysiwyg' && (
									<TextField
										id={ `nxt-ct-gf-select-default-${ instanceId }-${ field.key }` }
										label={ __( 'Default Value', 'nexter-extension' ) }
										value={ Array.isArray( field.default_value ) ? ( field.default_value || [] ).join( '\n' ) : ( field.default_value || '' ) }
										onChange={ ( v ) => updateField( index, 'default_value', v ) }
										multiline={ 3 }
										placeholder={ ( field.type || 'text' ) === 'wysiwyg' ? __( 'Default content', 'nexter-extension' ) : __( 'One value per line', 'nexter-extension' ) }
										help={ ( field.type || 'text' ) === 'wysiwyg' ? __( 'Default content for the wysiwyg editor', 'nexter-extension' ) : __( 'One value per line', 'nexter-extension' ) }
									/>
								) }
								{ ( field.type || 'text' ) !== 'wysiwyg' && (
									<>
									<Field label={ __( 'Return Format', 'nexter-extension' ) } hint={ __( 'What a template receives when it reads this field', 'nexter-extension' ) }><Container align="center" wrap="wrap" gap="md">{ [ [ 'value', __( 'Value', 'nexter-extension' ) ], [ 'label', __( 'Label', 'nexter-extension' ) ], [ 'both', __( 'Both (Array)', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-return-format-${ field.key }` } value={ val } checked={ ( field.return_format || 'value' ) === val } onChange={ () => updateField( index, 'return_format', val ) } label={ lbl } /> ) ) }</Container></Field>
									{ ( field.type || 'text' ) !== 'checkbox' && ( field.type || 'text' ) !== 'radio' && (
									<FormToggleRow
										id={ `nxt-ct-gf-multiple-${ instanceId }-${ field.key }` }
										label={ __( 'Select Multiple', 'nexter-extension' ) }
										checked={ !! field.multiple }
										onChange={ ( v ) => updateField( index, 'multiple', v ) }
										help={ __( 'Let editors pick more than one value.', 'nexter-extension' ) }
										layout= 'card'
									/>
									) }
									</>
								) }
							</>
						) }
						{ ( field.type || 'text' ) !== 'password' && ( field.type || 'text' ) !== 'select' && ( field.type || 'text' ) !== 'checkbox' && ( field.type || 'text' ) !== 'true_false' && ( field.type || 'text' ) !== 'wysiwyg' && ( field.type || 'text' ) !== 'image' && ( field.type || 'text' ) !== 'file' && ( field.type || 'text' ) !== 'repeater' && ( field.type || 'text' ) !== 'link' && ( field.type || 'text' ) !== 'post_object' && ( field.type || 'text' ) !== 'page_link' && ( field.type || 'text' ) !== 'relationship' && ( field.type || 'text' ) !== 'taxonomy' && ( field.type || 'text' ) !== 'user' && ( field.type || 'text' ) !== 'date' && ( field.type || 'text' ) !== 'datetime' && ( field.type || 'text' ) !== 'time' && ( field.type || 'text' ) !== 'color' && (
							<TextField
								id={ `nxt-ct-gf-default-${ instanceId }-${ field.key }` }
								label={ __( 'Default Value', 'nexter-extension' ) }
								value={ field.default_value || '' }
								onChange={ ( v ) => updateField( index, 'default_value', v ) }
								placeholder={ __( 'Default Value', 'nexter-extension' ) }
								help={ __( 'Value a brand-new item starts with', 'nexter-extension' ) }
							/>
						) }
						{ ( ( field.type || 'text' ) === 'image' || ( field.type || 'text' ) === 'file' ) && (
							<>
								<Field label={ __( 'Return Format', 'nexter-extension' ) }><Container align="center" wrap="wrap" gap="md">{ [ [ 'array', __( 'Array', 'nexter-extension' ) ], [ 'url', __( 'URL', 'nexter-extension' ) ], [ 'id', __( 'ID', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-media-return-format-${ field.key }` } value={ val } checked={ ( field.return_format || 'array' ) === val } onChange={ () => updateField( index, 'return_format', val ) } label={ lbl } /> ) ) }</Container></Field>
								<Field label={ __( 'Library', 'nexter-extension' ) }><Container align="center" wrap="wrap" gap="md">{ [ [ 'all', __( 'All', 'nexter-extension' ) ], [ 'uploadedTo', __( 'Uploaded to post', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-media-library-${ field.key }` } value={ val } checked={ ( field.library || 'all' ) === val } onChange={ () => updateField( index, 'library', val ) } label={ lbl } /> ) ) }</Container></Field>
							</>
						) }
						{ ( field.type || 'text' ) === 'true_false' && (
							<>
								<TextField
									id={ `nxt-ct-gf-message-${ instanceId }-${ field.key }` }
									label={ __( 'Message', 'nexter-extension' ) }
									value={ field.message || '' }
									onChange={ ( v ) => updateField( index, 'message', v ) }
									placeholder=""
									help={ __( 'Wording printed next to the checkbox', 'nexter-extension' ) }
								/>
								<FormToggleRow
									id={ `nxt-ct-gf-true-false-default-${ instanceId }-${ field.key }` }
									label={ __( 'Default Value', 'nexter-extension' ) }
									checked={ !! field.default_value }
									onChange={ ( v ) => updateField( index, 'default_value', v ) }
									help={ __( 'Checked by default', 'nexter-extension' ) }
									layout= 'card'
								/>
							</>
						) }
						{ ( field.type || 'text' ) === 'repeater' && (
							<>
								<TextField
									id={ `nxt-ct-gf-repeater-label-${ instanceId }-${ field.key }` }
									label={ __( 'Repeater Label', 'nexter-extension' ) }
									value={ field.repeater_label || '' }
									onChange={ ( v ) => updateField( index, 'repeater_label', v ) }
									placeholder={ __( 'Repeater Label', 'nexter-extension' ) }
									help={ __( 'Heading editors see above this field', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-repeater-min-rows-${ instanceId }-${ field.key }` }
									type="number"
									label={ __( 'Minimum Rows', 'nexter-extension' ) }
									value={ field.repeater_min_rows !== undefined && field.repeater_min_rows !== '' ? String( field.repeater_min_rows ) : '' }
									onChange={ ( v ) => updateField( index, 'repeater_min_rows', v === '' ? '' : ( parseInt( v, 10 ) || 0 ) ) }
									placeholder={ __( 'No minimum', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-repeater-max-rows-${ instanceId }-${ field.key }` }
									type="number"
									label={ __( 'Maximum Rows', 'nexter-extension' ) }
									value={ field.repeater_max_rows !== undefined && field.repeater_max_rows !== '' ? String( field.repeater_max_rows ) : '' }
									onChange={ ( v ) => updateField( index, 'repeater_max_rows', v === '' ? '' : ( parseInt( v, 10 ) || 0 ) ) }
									placeholder={ __( 'No maximum', 'nexter-extension' ) }
								/>
								<FieldsBuilderSection
									fields={ Array.isArray( field.fields ) ? field.fields : [] }
									onChangeFields={ ( nextSubFields ) => {
										const next = [ ...siblingFields ];
										next[ index ] = { ...next[ index ], fields: nextSubFields };
										onChangeSiblings( next );
									} }
									title={ __( 'Repeater Sub Fields', 'nexter-extension' ) }
									dense
								/>
							</>
						) }
						{ /* Required lives here for the types whose Validation tab would otherwise hold
						     nothing else. VALIDATION_EXTRA_TYPES decides, so the two cannot disagree. */ }
						{ ! hasValidationExtras && (
							<FormToggleRow
								id={ `nxt-ct-required-${ instanceId }-${ field.key }` }
								label={ __( 'Required', 'nexter-extension' ) }
								checked={ !! field.required }
								onChange={ ( v ) => updateField( index, 'required', v ) }
								layout='card'
							/>
						) }
					</div>
				) }
				{ activeTab === FIELD_TAB_VALIDATION && (
					<div className="nxt_cf_stack">
						<FormToggleRow
							id={ `nxt-ct-required-${ field.key }` }
							label={ __( 'Required', 'nexter-extension' ) }
							checked={ !! field.required }
							onChange={ ( v ) => updateField( index, 'required', v ) }
							layout= 'card'
						/>
						{ ( ( field.type || 'text' ) === 'image' || ( field.type || 'text' ) === 'file' ) && (
							<>
								<TextField
									id={ `nxt-ct-gf-media-allowed-types-${ instanceId }-${ field.key }` }
									label={ __( 'Allowed File Types', 'nexter-extension' ) }
									value={ field.allowed_types || '' }
									onChange={ ( v ) => updateField( index, 'allowed_types', v ) }
									placeholder={ __( 'jpg, png, gif, pdf', 'nexter-extension' ) }
									help={ __( 'Separate entries with commas, or leave empty to accept every type', 'nexter-extension' ) }
								/>
								{ ( field.type || 'text' ) === 'file' && (
									<>
										<TextField
											id={ `nxt-ct-gf-file-min-size-${ instanceId }-${ field.key }` }
											label={ __( 'Minimum', 'nexter-extension' ) }
											value={ field.min_size || '' }
											onChange={ ( v ) => updateField( index, 'min_size', v ) }
											placeholder={ __( 'File size (MB)', 'nexter-extension' ) }
											help={ __( 'Limit the file types this field accepts', 'nexter-extension' ) }
										/>
										<TextField
											id={ `nxt-ct-gf-file-max-size-${ instanceId }-${ field.key }` }
											label={ __( 'Maximum', 'nexter-extension' ) }
											value={ field.max_size || '' }
											onChange={ ( v ) => updateField( index, 'max_size', v ) }
											placeholder={ __( 'File size (MB)', 'nexter-extension' ) }
											help={ __( 'Limit the file types this field accepts', 'nexter-extension' ) }
										/>
									</>
								) }
							</>
						) }
						{ ( field.type || 'text' ) === 'relationship' && (
							<>
								<TextField
									id={ `nxt-ct-gf-rel-min-posts-${ instanceId }-${ field.key }` }
									label={ __( 'Minimum Posts', 'nexter-extension' ) }
									type="number"
									min={ 0 }
									value={ field.relationship_min_posts !== undefined && field.relationship_min_posts !== '' ? String( field.relationship_min_posts ) : '' }
									onChange={ ( v ) => updateField( index, 'relationship_min_posts', v === '' ? '' : ( parseInt( v, 10 ) || 0 ) ) }
									placeholder="0"
								/>
								<TextField
									id={ `nxt-ct-gf-rel-max-posts-${ instanceId }-${ field.key }` }
									label={ __( 'Maximum Posts', 'nexter-extension' ) }
									type="number"
									min={ 0 }
									value={ field.relationship_max_posts !== undefined && field.relationship_max_posts !== '' ? String( field.relationship_max_posts ) : '' }
									onChange={ ( v ) => updateField( index, 'relationship_max_posts', v === '' ? '' : ( parseInt( v, 10 ) || 0 ) ) }
									placeholder={ __( 'No limit', 'nexter-extension' ) }
								/>
							</>
						) }
					</div>
				) }
				{ activeTab === FIELD_TAB_PRESENTATION && (
					<div className="nxt_cf_stack">
						<TextField
							id={ `nxt-ct-gf-instructions-${ instanceId }-${ field.key }` }
							label={ __( 'Instructions', 'nexter-extension' ) }
							value={ field.instructions || '' }
							onChange={ ( v ) => updateField( index, 'instructions', v ) }
							placeholder={ __( 'Guidance printed under the field for whoever fills it in.', 'nexter-extension' ) }
							help={ __( 'Guidance printed under the field for whoever fills it in.', 'nexter-extension' ) }
							multiline={ 3 }
						/>
						{ ( field.type || 'text' ) === 'color' && (
							<>
								<FormToggleRow
									id={ `nxt-ct-gf-color-show-palette-${ instanceId }-${ field.key }` }
									label={ __( 'Show Custom Palette', 'nexter-extension' ) }
									checked={ !! field.color_show_custom_palette }
									onChange={ ( v ) => updateField( index, 'color_show_custom_palette', v ) }
									layout= 'card'
								/>
								{ !! field.color_show_custom_palette && (
									<>
										<Field label={ __( 'Custom Palette Source', 'nexter-extension' ) }><Container direction="column" gap="sm">{ [ [ 'custom', __( 'Specify custom colors', 'nexter-extension' ) ], [ 'theme_json', __( 'Pull the palette from theme.json', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-color-palette-src-${ instanceId }-${ field.key }` } value={ val } checked={ ( field.color_palette_source || 'custom' ) === val } onChange={ () => updateField( index, 'color_palette_source', val ) } label={ lbl } /> ) ) }</Container></Field>
										{ ( field.color_palette_source || 'custom' ) === 'custom' && (
											<TextField
												id={ `nxt-ct-gf-color-custom-palette-${ instanceId }-${ field.key }` }
												label={ __( 'Custom Palette', 'nexter-extension' ) }
												value={ field.color_custom_palette || '' }
												onChange={ ( v ) => updateField( index, 'color_custom_palette', v ) }
												help={ __( 'Use a custom color palette by entering comma-separated hex or rgba values.', 'nexter-extension' ) }
											/>
										) }
									</>
								) }
								<FormToggleRow
									id={ `nxt-ct-gf-color-show-wheel-${ instanceId }-${ field.key }` }
									label={ __( 'Show Color Wheel', 'nexter-extension' ) }
									checked={ field.color_show_color_wheel !== false }
									onChange={ ( v ) => updateField( index, 'color_show_color_wheel', v ) }
									layout= 'card'
								/>
							</>
						) }
						{ ( field.type || 'text' ) === 'relationship' && (
							<Field label={ __( 'Elements', 'nexter-extension' ) }><FormToggleRow
									id={ `nxt-ct-gf-rel-featured-${ instanceId }-${ field.key }` }
									label={ __( 'Featured Image', 'nexter-extension' ) }
									checked={ !! field.relationship_show_featured_image }
									onChange={ ( v ) => updateField( index, 'relationship_show_featured_image', v ) }
									help={ __( 'Details to show against each result', 'nexter-extension' ) }
									layout= 'card'
								/></Field>
						) }
						
						{ ( field.type || 'text' ) === 'image' && (
						<SelectField label={ __( 'Preview Size', 'nexter-extension' ) } value={ field.preview_size || 'medium' } onChange={ ( v ) => updateField( index, 'preview_size', v ) } options={ ( ( config.imageSizes || [] ).length ? config.imageSizes : [ { value: 'thumbnail', label: __( 'Thumbnail', 'nexter-extension' ) }, { value: 'medium', label: __( 'Medium', 'nexter-extension' ) }, { value: 'large', label: __( 'Large', 'nexter-extension' ) }, { value: 'full', label: __( 'Full', 'nexter-extension' ) } ] ).map( ( size ) => ( { value: size.value, label: size.label } ) ) } />
						) }
						{ ( field.type || 'text' ) === 'wysiwyg' && (
							<>
								<SelectField label={ __( 'Tabs', 'nexter-extension' ) } value={ field.tabs || 'visual_text' } onChange={ ( v ) => updateField( index, 'tabs', v ) } options={ [ { value: 'visual_text', label: __( 'Visual & Text', 'nexter-extension' ) }, { value: 'visual', label: __( 'Visual Only', 'nexter-extension' ) }, { value: 'text', label: __( 'Text Only', 'nexter-extension' ) } ] } />
								<SelectField label={ __( 'Toolbar', 'nexter-extension' ) } value={ field.toolbar || 'full' } onChange={ ( v ) => updateField( index, 'toolbar', v ) } options={ [ { value: 'full', label: __( 'Full', 'nexter-extension' ) }, { value: 'basic', label: __( 'Basic', 'nexter-extension' ) } ] } />
								<FormToggleRow
									id={ `nxt-ct-gf-wysiwyg-media-${ instanceId }-${ field.key }` }
									label={ __( 'Show media buttons', 'nexter-extension' ) }
									checked={ field.show_media_upload !== false }
									onChange={ ( v ) => updateField( index, 'show_media_upload', v ) }
									help={ __( 'Display the Add Media button above the editor', 'nexter-extension' ) }
									layout= 'card'
								/>
								<FormToggleRow
									id={ `nxt-ct-gf-wysiwyg-delay-${ instanceId }-${ field.key }` }
									label={ __( 'Delay Initialization', 'nexter-extension' ) }
									checked={ !! field.delay_init }
									onChange={ ( v ) => updateField( index, 'delay_init', v ) }
									help={ __( 'TinyMCE will not be initialized until the field is clicked', 'nexter-extension' ) }
									layout= 'card'
								/>
							</>
						) }
						{ ( ( field.type || 'text' ) === 'checkbox' || ( field.type || 'text' ) === 'radio' ) && (
							<>
								<Field label={ __( 'Layout', 'nexter-extension' ) }><Container align="center" wrap="wrap" gap="md">{ [ [ 'vertical', __( 'Vertical', 'nexter-extension' ) ], [ 'horizontal', __( 'Horizontal', 'nexter-extension' ) ] ].map( ( [ val, lbl ] ) => ( <Radio key={ val } name={ `nxt-ct-gf-checkbox-layout-${ field.key }` } value={ val } checked={ ( field.layout || 'vertical' ) === val } onChange={ () => updateField( index, 'layout', val ) } label={ lbl } /> ) ) }</Container></Field>
								{ ( field.type || 'text' ) !== 'radio' && (
								<FormToggleRow
									id={ `nxt-ct-gf-checkbox-toggle-all-${ instanceId }-${ field.key }` }
									label={ __( 'Add Toggle All', 'nexter-extension' ) }
									checked={ !! field.add_toggle_all }
									onChange={ ( v ) => updateField( index, 'add_toggle_all', v ) }
									help={ __( 'Adds a select-all checkbox above the list', 'nexter-extension' ) }
									layout= 'card'
								/>
								) }
							</>
						) }
						{ ( field.type || 'text' ) === 'true_false' && (
							<>
							
								<FormToggleRow
									id={ `nxt-ct-gf-true-false-stylized-${ instanceId }-${ field.key }` }
									label={ __( 'Stylized UI', 'nexter-extension' ) }
									checked={ !! field.stylized_ui }
									onChange={ ( v ) => updateField( index, 'stylized_ui', v ) }
									help={ __( 'Use a stylized toggle instead of a simple checkbox', 'nexter-extension' ) }
									layout= 'card'
								/>
								{ field.stylized_ui && (
									<>
										<TextField
											id={ `nxt-ct-gf-true-false-on-text-${ instanceId }-${ field.key }` }
											label={ __( 'On Text', 'nexter-extension' ) }
											value={ field.on_text || '' }
											onChange={ ( v ) => updateField( index, 'on_text', v ) }
											placeholder={ __( 'Yes', 'nexter-extension' ) }
											help={ __( 'Text shown when active', 'nexter-extension' ) }
										/>
										<TextField
											id={ `nxt-ct-gf-true-false-off-text-${ instanceId }-${ field.key }` }
											label={ __( 'Off Text', 'nexter-extension' ) }
											value={ field.off_text || '' }
											onChange={ ( v ) => updateField( index, 'off_text', v ) }
											placeholder={ __( 'No', 'nexter-extension' ) }
											help={ __( 'Wording for the off position', 'nexter-extension' ) }
										/>
									</>
								) }
							</>
						) }
						{ ( field.type || 'text' ) === 'select' && (
							<FormToggleRow
								id={ `nxt-ct-gf-stylized-ui-${ instanceId }-${ field.key }` }
								label={ __( 'Stylized UI', 'nexter-extension' ) }
								checked={ !! field.stylized_ui }
								onChange={ ( v ) => updateField( index, 'stylized_ui', v ) }
								help={ __( 'Use a stylized checkbox using select2', 'nexter-extension' ) }
								layout= 'card'
							/>
						) }
						{ ( field.type || 'text' ) === 'taxonomy' && ( field.taxonomy_appearance === 'multi_select' || field.taxonomy_appearance === 'select' ) && (
							<FormToggleRow
								id={ `nxt-ct-gf-tax-stylized-${ instanceId }-${ field.key }` }
								label={ __( 'Stylized UI', 'nexter-extension' ) }
								checked={ !! field.stylized_ui }
								onChange={ ( v ) => updateField( index, 'stylized_ui', v ) }
								help={ __( 'Use Select2 for the taxonomy select', 'nexter-extension' ) }
								layout= 'card'
							/>
						) }
						{ ( field.type || 'text' ) === 'textarea' && (
							<TextField
								id={ `nxt-ct-gf-rows-${ instanceId }-${ field.key }` }
								label={ __( 'Rows', 'nexter-extension' ) }
								type="number"
								min={ 1 }
								value={ String( field.rows != null ? field.rows : 8 ) }
								onChange={ ( v ) => updateField( index, 'rows', v === '' ? 8 : ( parseInt( v, 10 ) || 8 ) ) }
								placeholder="8"
								help={ __( 'Height of the box, counted in rows', 'nexter-extension' ) }
							/>
						) }
						{ ( ( field.type || 'text' ) === 'number' || ( field.type || 'text' ) === 'range' ) && (
							<>
								<TextField
									id={ `nxt-ct-gf-min-${ instanceId }-${ field.key }` }
									label={ __( 'Minimum Value', 'nexter-extension' ) }
									type="number"
									value={ field.min !== undefined && field.min !== '' ? String( field.min ) : '' }
									onChange={ ( v ) => updateField( index, 'min', v ) }
									placeholder={ __( 'Min', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-max-${ instanceId }-${ field.key }` }
									label={ __( 'Maximum Value', 'nexter-extension' ) }
									type="number"
									value={ field.max !== undefined && field.max !== '' ? String( field.max ) : '' }
									onChange={ ( v ) => updateField( index, 'max', v ) }
									placeholder={ __( 'Max', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-step-${ instanceId }-${ field.key }` }
									label={ __( 'Step Size', 'nexter-extension' ) }
									type="number"
									value={ field.step !== undefined && field.step !== '' ? String( field.step ) : '' }
									onChange={ ( v ) => updateField( index, 'step', v ) }
									placeholder={ __( 'Step', 'nexter-extension' ) }
								/>
							</>
						) }
						{ ( field.type || 'text' ) !== 'image' && ( field.type || 'text' ) !== 'file' && ( field.type || 'text' ) !== 'link' && ( field.type || 'text' ) !== 'post_object' && ( field.type || 'text' ) !== 'page_link' && ( field.type || 'text' ) !== 'relationship' && ( field.type || 'text' ) !== 'taxonomy' && ( field.type || 'text' ) !== 'user' && ( field.type || 'text' ) !== 'date' && ( field.type || 'text' ) !== 'datetime' && ( field.type || 'text' ) !== 'time' && ( field.type || 'text' ) !== 'color' && (
						<TextField
							id={ `nxt-ct-gf-placeholder-${ instanceId }-${ field.key }` }
							label={ __( 'Placeholder Text', 'nexter-extension' ) }
							value={ field.placeholder || '' }
							onChange={ ( v ) => updateField( index, 'placeholder', v ) }
							placeholder={ __( 'Hint text inside the empty field', 'nexter-extension' ) }
							help={ __( 'Hint text inside the empty field.', 'nexter-extension' ) }
						/>
						) }
						{ ( field.type || 'text' ) !== 'textarea' && ( field.type || 'text' ) !== 'checkbox' && ( field.type || 'text' ) !== 'radio' && ( field.type || 'text' ) !== 'wysiwyg' && ( field.type || 'text' ) !== 'image' && ( field.type || 'text' ) !== 'file' && ( field.type || 'text' ) !== 'link' && ( field.type || 'text' ) !== 'post_object' && ( field.type || 'text' ) !== 'page_link' && ( field.type || 'text' ) !== 'relationship' && ( field.type || 'text' ) !== 'taxonomy' && ( field.type || 'text' ) !== 'user' && ( field.type || 'text' ) !== 'date' && ( field.type || 'text' ) !== 'datetime' && ( field.type || 'text' ) !== 'time' && ( field.type || 'text' ) !== 'color' && (
							<>
								<TextField
									id={ `nxt-ct-gf-prepend-${ instanceId }-${ field.key }` }
									label={ __( 'Prepend', 'nexter-extension' ) }
									value={ field.prepend || '' }
									onChange={ ( v ) => updateField( index, 'prepend', v ) }
									placeholder={ __( 'Fixed text at the start of the field', 'nexter-extension' ) }
									help={ __( 'Fixed text at the start of the field.', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-append-${ instanceId }-${ field.key }` }
									label={ __( 'Append', 'nexter-extension' ) }
									value={ field.append || '' }
									onChange={ ( v ) => updateField( index, 'append', v ) }
									placeholder={ __( 'Appears after the input', 'nexter-extension' ) }
									help={ __( 'Appears after the input.', 'nexter-extension' ) }
								/>
							</>
						) }
						<Field label={ __( 'Wrapper Attributes', 'nexter-extension' ) }><div className="nxt_cf_row">
								<TextField
									id={ `nxt-ct-gf-wrapper-width-${ instanceId }-${ field.key }` }
									label=""
									value={ field.wrapper_width || '' }
									onChange={ ( v ) => updateField( index, 'wrapper_width', v ) }
									placeholder={ __( 'Width %', 'nexter-extension' ) }
									type="number"
								/>
								<TextField
									id={ `nxt-ct-gf-wrapper-class-${ instanceId }-${ field.key }` }
									label=""
									value={ field.wrapper_class || '' }
									onChange={ ( v ) => updateField( index, 'wrapper_class', v ) }
									placeholder={ __( 'Wrapper class', 'nexter-extension' ) }
								/>
								<TextField
									id={ `nxt-ct-gf-wrapper-id-${ instanceId }-${ field.key }` }
									label=""
									value={ field.wrapper_id || '' }
									onChange={ ( v ) => updateField( index, 'wrapper_id', v ) }
									placeholder={ __( 'Wrapper id', 'nexter-extension' ) }
								/>
							</div></Field>
					</div>
				) }
				{ activeTab === FIELD_TAB_CONDITIONAL && (
					<div className="nxt_cf_stack">
						<FormToggleRow
							id={ `nxt-ct-gf-cond-enabled-${ instanceId }-${ field.key }` }
							label={ __( 'Conditional Logic', 'nexter-extension' ) }
							checked={ !! field.conditional_logic_enabled }
							onChange={ ( v ) => updateField( index, 'conditional_logic_enabled', v ) }
							layout= 'card'
						/>
						{ field.conditional_logic_enabled && (
							<FieldConditionalBuilder
									fields={ siblingFields }
									currentFieldKey={ fieldIdent( field ) }
									conditional={ field.conditional_logic }
									onChange={ ( next ) => updateField( index, 'conditional_logic', next ) } />
						) }
					</div>
				) }
			</Container>
		</Modal>
	);
}

/**
 * Reusable fields builder (table + per-field settings).
 * Can be used for top-level fields or nested repeater sub-fields.
 */
function FieldsBuilderSection( {
	fields,
	onChangeFields,
	title,
	dense = false,
} ) {
	const [ expandedFieldId, setExpandedFieldId ] = useState( null );
	const [ fieldSettingsTab, setFieldSettingsTab ] = useState( FIELD_TAB_GENERAL );
	const [ pickerOpen, setPickerOpen ] = useState( false );

	// Unique id per instance for drag & drop context
	const instanceIdRef = useRef( null );
	if ( ! instanceIdRef.current ) {
		instanceIdRef.current = Math.random().toString( 36 ).slice( 2, 11 );
	}
	const instanceId = instanceIdRef.current;

	const safeFields = useMemo( () => ( Array.isArray( fields ) ? fields : EMPTY_FIELDS ), [ fields ] );

	// Which field the settings modal is showing. Resolved from expandedFieldId rather than held
	// separately, so deleting or reordering a field cannot leave the modal pointing at a stale index.
	const openFieldIndex = useMemo(
		() => safeFields.findIndex( ( f, i ) => fieldRowId( f, i ) === expandedFieldId ),
		[ safeFields, expandedFieldId ]
	);
	const openField = openFieldIndex >= 0 ? safeFields[ openFieldIndex ] : null;

	// Add Field opens the type picker. Nothing is created until a type is chosen, so cancelling
	// the picker leaves no blank field behind — which the old flow did.
	const addField = useCallback( () => {
		setPickerOpen( true );
	}, [] );

	const createFieldOfType = useCallback( ( type ) => {
		const key = generateFieldKey();
		const newField = {
			key,
			label: '',
			name: key,
			type: type || 'text',
			required: false,
			instructions: '',
			default_value: '',
			placeholder: '',
			prepend: '',
			append: '',
			wrapper_width: '',
			wrapper_class: '',
			wrapper_id: '',
			// #2: mark as new so the Label→Name auto-fill runs only for freshly-added fields.
			_isNew: true,
		};
		onChangeFields( [ ...safeFields, newField ] );
		setPickerOpen( false );
		setExpandedFieldId( key );
		setFieldSettingsTab( FIELD_TAB_GENERAL );
	}, [ safeFields, onChangeFields ] );

	const closeField = useCallback( () => {
		setExpandedFieldId( null );
	}, [] );

	const closeAndAddField = useCallback( () => {
		setExpandedFieldId( null );
		addField();
	}, [ addField ] );

	const removeField = useCallback( ( index ) => {
		const next = safeFields.filter( ( _, i ) => i !== index );
		onChangeFields( next );
		if ( expandedFieldId === fieldRowId( safeFields[ index ], index ) ) {
			setExpandedFieldId( null );
		}
	}, [ safeFields, onChangeFields, expandedFieldId ] );

	const duplicateField = useCallback( ( index ) => {
		const source = safeFields[ index ];
		if ( ! source ) return;
		const newKey = generateFieldKey();
		const copy = {
			...source,
			key: newKey,
			label: ( source.label || __( '(no label)', 'nexter-extension' ) ) + ' (copy)',
			name: ( source.name || source.key || 'field' ).replace( /_copy\d*$/, '' ) + '_copy',
		};
		copy.name = slugFromLabel( copy.label ) || copy.name;
		const next = [ ...safeFields ];
		next.splice( index + 1, 0, copy );
		onChangeFields( next );
		setExpandedFieldId( newKey );
		setFieldSettingsTab( FIELD_TAB_GENERAL );
	}, [ safeFields, onChangeFields ] );

	const onDragEnd = useCallback( ( result ) => {
		if ( ! result.destination || result.destination.index === result.source.index ) {
			return;
		}
		const next = [ ...safeFields ];
		const [ removed ] = next.splice( result.source.index, 1 );
		next.splice( result.destination.index, 0, removed );
		onChangeFields( next );
	}, [ safeFields, onChangeFields ] );

	const updateField = useCallback( ( index, key, value ) => {
		const next = [ ...safeFields ];
		const cur = next[ index ];
		let extra = {};
		if ( key === 'type' && value === 'post_object' ) {
			extra = {
				post_object_post_types: Array.isArray( cur.post_object_post_types ) && cur.post_object_post_types.length ? cur.post_object_post_types : [ 'post' ],
				post_object_post_status: Array.isArray( cur.post_object_post_status ) && cur.post_object_post_status.length ? cur.post_object_post_status : [ 'publish' ],
				post_object_taxonomy_terms: Array.isArray( cur.post_object_taxonomy_terms ) ? cur.post_object_taxonomy_terms : [],
				post_object_return_format: cur.post_object_return_format || 'object',
			};
		} else if ( key === 'type' && value === 'page_link' ) {
			extra = {
				page_link_post_types: Array.isArray( cur.page_link_post_types ) ? cur.page_link_post_types : [],
				page_link_post_status: Array.isArray( cur.page_link_post_status ) ? cur.page_link_post_status : [],
				page_link_taxonomy_terms: Array.isArray( cur.page_link_taxonomy_terms ) ? cur.page_link_taxonomy_terms : [],
				page_link_allow_archives: cur.page_link_allow_archives !== false,
			};
		} else if ( key === 'type' && value === 'relationship' ) {
			extra = {
				relationship_post_types: Array.isArray( cur.relationship_post_types ) ? cur.relationship_post_types : [],
				relationship_post_status: Array.isArray( cur.relationship_post_status ) ? cur.relationship_post_status : [],
				relationship_taxonomy_terms: Array.isArray( cur.relationship_taxonomy_terms ) ? cur.relationship_taxonomy_terms : [],
				relationship_return_format: cur.relationship_return_format || 'object',
				relationship_ui_search: cur.relationship_ui_search !== false,
				relationship_ui_post_type: cur.relationship_ui_post_type !== false,
				relationship_ui_taxonomy: cur.relationship_ui_taxonomy !== false,
				relationship_min_posts: cur.relationship_min_posts !== undefined && cur.relationship_min_posts !== '' ? cur.relationship_min_posts : '',
				relationship_max_posts: cur.relationship_max_posts !== undefined && cur.relationship_max_posts !== '' ? cur.relationship_max_posts : '',
				relationship_show_featured_image: !! cur.relationship_show_featured_image,
			};
		} else if ( key === 'type' && value === 'taxonomy' ) {
			const tlist = config.taxonomiesList || [];
			const firstTax = tlist[ 0 ] && tlist[ 0 ].value ? tlist[ 0 ].value : 'category';
			extra = {
				taxonomy_name: cur.taxonomy_name || firstTax,
				taxonomy_save_terms: !! cur.taxonomy_save_terms,
				taxonomy_load_terms: !! cur.taxonomy_load_terms,
				taxonomy_return_format: cur.taxonomy_return_format || 'id',
				taxonomy_appearance: cur.taxonomy_appearance || 'checkbox',
			};
		} else if ( key === 'type' && value === 'user' ) {
			extra = {
				user_role_filter: Array.isArray( cur.user_role_filter ) ? cur.user_role_filter : [],
				user_return_format: cur.user_return_format || 'array',
			};
		} else if ( key === 'type' && value === 'date' ) {
			extra = {
				date_display_format: cur.date_display_format || 'd/m/Y',
				date_custom_display_format: cur.date_custom_display_format || 'd/m/Y',
				date_return_format: cur.date_return_format || 'd/m/Y',
				date_week_starts: cur.date_week_starts !== undefined && cur.date_week_starts !== '' ? String( cur.date_week_starts ) : '1',
				date_default_today: !! cur.date_default_today,
			};
		} else if ( key === 'type' && value === 'datetime' ) {
			extra = {
				datetime_display_format: cur.datetime_display_format || 'd/m/Y g:i a',
				datetime_custom_display_format: cur.datetime_custom_display_format || 'd/m/Y g:i a',
				datetime_return_format: cur.datetime_return_format || 'd/m/Y g:i a',
				datetime_week_starts: cur.datetime_week_starts !== undefined && cur.datetime_week_starts !== '' ? String( cur.datetime_week_starts ) : '1',
				datetime_default_today: !! cur.datetime_default_today,
			};
		} else if ( key === 'type' && value === 'time' ) {
			extra = {
				time_display_format: cur.time_display_format || 'g:i a',
				time_custom_display_format: cur.time_custom_display_format || 'g:i a',
				time_return_format: cur.time_return_format || 'g:i a',
				time_custom_return_format: cur.time_custom_return_format || 'g:i a',
				time_default_now: !! cur.time_default_now,
			};
		} else if ( key === 'type' && value === 'color' ) {
			extra = {
				color_enable_transparency: false,
				color_return_format: 'hex',
				color_show_custom_palette: false,
				color_palette_source: 'custom',
				color_custom_palette: '',
				color_show_color_wheel: true,
			};
		} else if ( key === 'color_enable_transparency' ) {
			const nextTransp = !! value;
			let newRf = cur.color_return_format || ( nextTransp ? 'rgba_string' : 'hex' );
			if ( nextTransp && newRf === 'hex' ) {
				newRf = 'rgba_string';
			}
			if ( ! nextTransp && newRf === 'rgba_string' ) {
				newRf = 'hex';
			}
			extra = { color_return_format: newRf };
		}
		next[ index ] = { ...cur, ...extra, [ key ]: value };
		if ( key === 'label' && next[ index ]._isNew ) {
			// #2: auto-fill Name from Label only for a new field. Never rewrite an existing field's
			// storage Name (that would orphan its saved values — now also blocked server-side).
			next[ index ].name = slugFromLabel( value ) || next[ index ].name;
		} else if ( key === 'name' ) {
			// User set the Name explicitly → stop deriving it from the Label.
			next[ index ]._isNew = false;
		}
		onChangeFields( next );
	}, [ safeFields, onChangeFields ] );

	const headingLabel = title || __( 'Fields', 'nexter-extension' );

	return (
		<div className="nxt_cf_section">
			<div className="nxt_cf_w100">
				<Container justify='between' align="center" gap="sm" className="nxt_cf_sechead">
					<span className="nxt_cf_heading">{ headingLabel }</span>
					<Button
						variant={ dense ? 'secondary' : 'primary' }
						size={ dense ? 'sm' : 'md' }
						onClick={ addField }
						aria-label={ __( 'Add field', 'nexter-extension' ) }
					>
						<IconPlus />
						{ __( 'Add Field', 'nexter-extension' ) }
					</Button>
				</Container>
				<div className="nxt_cf_table_scroll"><table className="nx-table nxt_cf_fields_table">
					<thead>
						<tr>
							<th><span className="screen-reader-text">{ __( 'Reorder', 'nexter-extension' ) }</span></th>
							<th>#</th>
							<th><span className="screen-reader-text">{ __( 'Actions', 'nexter-extension' ) }</span></th>
							<th>{ __( 'Label', 'nexter-extension' ) }</th>
							<th>{ __( 'Name', 'nexter-extension' ) }</th>
							<th>{ __( 'Type', 'nexter-extension' ) }</th>
						</tr>
					</thead>
					<DragDropContext onDragEnd={ onDragEnd }>
						<Droppable droppableId={ `nxt-gf-field-rows-${ instanceId }` }>
							{ ( droppableProvided ) => (
								<tbody
									ref={ droppableProvided.innerRef }
									{ ...droppableProvided.droppableProps }
								>
									{ safeFields.map( ( field, index ) => {
										const rowId = fieldRowId( field, index );
										const isExpanded = expandedFieldId === rowId;
										return (
											<Draggable
												key={ rowId }
												draggableId={ rowId }
												index={ index }
											>
												{ ( draggableProvided ) => (
													<React.Fragment>
														<tr
															ref={ draggableProvided.innerRef }
															{ ...draggableProvided.draggableProps }
															className={ `nxt-ct-gf-field-row-tr ${ isExpanded ? 'nxt-ct-gf-row-expanded' : '' }` }
															onClick={ () => { setExpandedFieldId( isExpanded ? null : rowId ); setFieldSettingsTab( FIELD_TAB_GENERAL ); } }
														>
															<td
																className="nxt-ct-gf-field-drag"
																{ ...draggableProvided.dragHandleProps }
																onClick={ ( e ) => e.stopPropagation() }
																title={ __( 'Drag to reorder', 'nexter-extension' ) }
																aria-label={ sprintf( /* translators: %s: label of the row being dragged */ __( 'Drag to reorder %s', 'nexter-extension' ), field.label || field.name || String( index + 1 ) ) }
															>
																<IconDrag />
															</td>
															<td >{ index + 1 }</td>
															<td >
																<Button
																	size='sm'
																	variant='ghost'
																	className="nxt_cf_iconbtn"
																	aria-expanded={ isExpanded }
																	aria-controls={ `nxt-ct-gf-field-${ instanceId }-${ field.key }` }
																	aria-label={ isExpanded ? __( 'Collapse field', 'nexter-extension' ) : __( 'Expand field', 'nexter-extension' ) }
																	onClick={ ( e ) => { e.stopPropagation(); setExpandedFieldId( isExpanded ? null : rowId ); setFieldSettingsTab( FIELD_TAB_GENERAL ); } }
																>
																	<IconChevron up={ isExpanded } />
																</Button>
															</td>
															<td>
																<div className="nxt_cf_stack nxt_cf_stack--xs">
																	<span className="nxt_cf_label">{ field.label || __( '(no label)', 'nexter-extension' ) }{ field.required ? <span className="nxt-ct-required" aria-label={ __( 'Required', 'nexter-extension' ) }>*</span> : null }</span>
																	<div className="nxt_cf_inline" onClick={ ( e ) => e.stopPropagation() }>
																		<Button className="nxt_cf_link" variant="underline" size="sm" onClick={ ( e ) => { e.stopPropagation(); setExpandedFieldId( rowId ); setFieldSettingsTab( FIELD_TAB_GENERAL ); } }>{ __( 'Edit', 'nexter-extension' ) }</Button>
																		<Separator orientation='vertical' />
																		<Button className="nxt_cf_link" variant="underline" size="sm" onClick={ ( e ) => { e.stopPropagation(); duplicateField( index ); } }>{ __( 'Duplicate', 'nexter-extension' ) }</Button>
																		<Separator orientation='vertical' />
																		<DeleteFieldConfirmButton
																			label={ __( 'Delete', 'nexter-extension' ) }
																			btnClassName="nxt_cf_link"
																			onConfirm={ () => removeField( index ) }
																		/>
																	</div>
																</div>
															</td>
															<td>{ field.name || '—' }</td>
															<td>
																<span className="nxt_cf_typechip">{ getTypeInitial( field.type ) }</span>
																{ fieldTypeLabel( field.type ) }
															</td>
														</tr>
													</React.Fragment>
												) }
											</Draggable>
										);
									} ) }
									{ droppableProvided.placeholder }
								</tbody>
							) }
						</Droppable>
					</DragDropContext>
				</table></div>
			</div>

			<FieldTypePickerModal
				open={ pickerOpen }
				onClose={ () => setPickerOpen( false ) }
				onPick={ createFieldOfType }
			/>

			<FieldSettingsModal
				open={ !! openField }
				field={ openField }
				index={ openFieldIndex }
				instanceId={ instanceId }
				updateField={ updateField }
				fieldSettingsTab={ fieldSettingsTab }
				setFieldSettingsTab={ setFieldSettingsTab }
				siblingFields={ safeFields }
				onChangeSiblings={ onChangeFields }
				closeField={ closeField }
				closeAndAddField={ closeAndAddField }
			/>
		</div>
	);
}

export default function GroupFieldsForm( { form, update, settingsTab, setSettingsTab, errors } ) {
	const [ locationChoices, setLocationChoices ] = useState( {} );
	const [ loadingParam, setLoadingParam ] = useState( null );

	const fields = useMemo( () => ( Array.isArray( form.fields ) ? form.fields : EMPTY_FIELDS ), [ form.fields ] );

	const locationChoicesRef = useRef( locationChoices );
	useEffect( () => {
		locationChoicesRef.current = locationChoices;
	}, [ locationChoices ] );

	// Wrapper around the imported fetchLocationChoices API: guards already-loaded params and tracks the
	// loading state.
	const loadLocationChoices = useCallback(
		( param ) => {
			if ( ! param ) return;
			if ( locationChoicesRef.current[ param ] || param === 'post_type' ) {
				return;
			}
			setLoadingParam( param );
			fetchLocationChoices( param )
				.then( ( data ) => {
					if ( data && Array.isArray( data.items ) ) {
						const items = data.items;
						const groups = Array.isArray( data.groups ) ? data.groups : null;
						setLocationChoices( ( prev ) => ( {
							...prev,
							[ param ]: { items, groups },
						} ) );
					}
				} )
				.catch( () => {} )
				.finally( () => {
					setLoadingParam( null );
				} );
		},
		[]
	);

	// Location rules — memoized so rule callbacks do not churn when unrelated state updates.
	const locationRules = useMemo( () => {
		if ( ! Array.isArray( form.location_rules ) ) {
			return null;
		}
		return form.location_rules;
	}, [ form.location_rules ] );
	const ruleGroups = useMemo( () => {
		if ( locationRules === null ) {
			return [ [] ];
		}
		return Array.isArray( locationRules[ 0 ] ) ? locationRules : [ locationRules ];
	}, [ locationRules ] );

	// Total rules across all groups. With only one rule there's nothing to remove
	// down to (removeRule re-seeds a default), so the × is hidden in that case.
	const totalRuleCount = useMemo(
		() => ruleGroups.reduce( ( n, g ) => n + ( Array.isArray( g ) ? g.length : 0 ), 0 ),
		[ ruleGroups ]
	);

	const addRuleGroup = useCallback( () => {
		const newGroup = [ { param: 'post_type', operator: '==', value: 'post' } ];
		update( 'location_rules', [ ...ruleGroups, newGroup ] );
	}, [ ruleGroups, update ] );

	const updateRule = useCallback( ( groupIndex, ruleIndex, key, value ) => {
		const next = ruleGroups.map( ( g, gi ) => ( gi === groupIndex ? [ ...g ] : g ) );
		const group = next[ groupIndex ];
		if ( ! group[ ruleIndex ] ) return;
		group[ ruleIndex ] = { ...group[ ruleIndex ], [ key ]: value };
		update( 'location_rules', next );
	}, [ ruleGroups, update ] );

	// "And" adds a new default condition. Skip it if that exact condition already
	// exists in the group, so two identical { post_type, ==, post } rows can't be created.
	const addRule = useCallback( ( groupIndex ) => {
		const group = ruleGroups[ groupIndex ] || [];
		if ( groupHasDefaultRule( group ) ) {
			return;
		}
		const next = ruleGroups.map( ( g, gi ) => ( gi === groupIndex ? [ ...g, { param: 'post_type', operator: '==', value: 'post' } ] : g ) );
		update( 'location_rules', next );
	}, [ ruleGroups, update ] );

	// Removing a rule: if it is the only rule in its group, drop the whole group.
	// Otherwise drop just that rule. Always keep at least one group with one rule.
	const removeRule = useCallback( ( groupIndex, ruleIndex ) => {
		const group = ruleGroups[ groupIndex ] || [];
		let next;
		if ( group.length <= 1 ) {
			next = ruleGroups.filter( ( _, gi ) => gi !== groupIndex );
		} else {
			next = ruleGroups.map( ( g, gi ) => ( gi === groupIndex ? g.filter( ( _, ri ) => ri !== ruleIndex ) : g ) );
		}
		update( 'location_rules', next.length ? next : [ [ { param: 'post_type', operator: '==', value: 'post' } ] ] );
	}, [ ruleGroups, update ] );

	const postTypesList = useMemo(
		() => ( config.postTypesList || [] ).map( ( p ) => [ p.value, p.label ] ),
		[]
	);

	// Dropdown has no onFocus; prefetch choices for any non-post_type params already in the rules.
	useEffect( () => {
		ruleGroups.forEach( ( group ) => {
			group.forEach( ( rule ) => {
				if ( rule.param && rule.param !== 'post_type' ) {
					loadLocationChoices( rule.param );
				}
			} );
		} );
	}, [ ruleGroups, loadLocationChoices ] );

	return (
		<Container direction="column" gap="20" className="nxt_cf_w100">
			{/* Field Group Title & Description */}
			<Container direction="column" className="nxt_cf_card">
				<TextField
					id="nxt-ct-gf-title"
					label={ __( 'Field Group Title', 'nexter-extension' ) }
					value={ form.title || '' }
					onChange={ ( v ) => update( 'title', v ) }
					placeholder={ __( 'Field Group Title', 'nexter-extension' ) }
					error={ errors.title }
				/>
			</Container>

			<FieldsBuilderSection
				fields={ fields }
				onChangeFields={ ( next ) => update( 'fields', next ) }
			/>

			{/* LOCATION RULES */}
			<Container direction="column" className="nxt_cf_section">
				<Container justify="between" align="center" gap="sm" className="nxt_cf_sechead">
					<Container align="center" gap="xs">
						<span className="nxt_cf_heading">{ __( 'Location Rules', 'nexter-extension' ) }</span>
						<Tooltip content={ __( 'Show this field group only on screens that match these rules.', 'nexter-extension' ) } />
					</Container>
					<Button variant="primary" size="md" onClick={ addRuleGroup }>
						<IconPlus />{ __( 'Add Rule Group', 'nexter-extension' ) }
					</Button>
				</Container>
				<Container direction="column" gap="md" className="nxt_cf_pad">
					{ ruleGroups.map( ( group, groupIndex ) => (
						<React.Fragment key={ groupIndex }>
							{ groupIndex > 0 && (
								<Separator label={ __( 'OR', 'nexter-extension' ) } />
							) }
							<Container direction="column" gap="sm">
								{ group.map( ( rule, ruleIndex ) => (
									<Container key={ ruleIndex } className="nxt-ct-rule-row" align="center" gap="sm" wrap="wrap">
										<Dropdown
											className="nxt_cf_grow"
											value={ rule.param || 'post_type' }
											onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'param', val ) }
											options={ LOCATION_PARAM_DROPDOWN_OPTIONS }
											aria-label={ __( 'Rule parameter', 'nexter-extension' ) }
											size='sm'
										/>
										<Dropdown
											className="nxt_cf_grow"
											value={ rule.operator || '==' }
											onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'operator', val ) }
											options={ OPERATORS.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
											aria-label={ __( 'Rule operator', 'nexter-extension' ) }
											size='sm'
										/>
										{ rule.param === 'post_type' && (
											<Dropdown
												className="nxt_cf_grow"
												value={ rule.value || 'post' }
												onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'value', val ) }
												options={ postTypesList.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
												aria-label={ __( 'Rule value', 'nexter-extension' ) }
												size='sm'
											/>
										) }
										{ rule.param !== 'post_type' && (
											<Dropdown
												className="nxt_cf_grow"
												value={ rule.value || '' }
												onChange={ ( val ) => updateRule( groupIndex, ruleIndex, 'value', val ) }
												options={ [ { value: '', label: loadingParam === rule.param ? __( 'Loading…', 'nexter-extension' ) : __( 'Select', 'nexter-extension' ) }, ...buildLocationValueOptions( locationChoices[ rule.param ] ) ] }
												aria-label={ __( 'Rule value', 'nexter-extension' ) }
												size='sm'
											/>
										) }
										<Button variant="outline" size="md" onClick={ () => addRule( groupIndex ) } disabled={ groupHasDefaultRule( group ) } title={ groupHasDefaultRule( group ) ? __( 'This condition already exists', 'nexter-extension' ) : undefined }>
											{ __( 'And', 'nexter-extension' ) }
										</Button>
										{ totalRuleCount > 1 && (
											<Button variant="ghost" size="md" className="nx-error nxt_cf_iconbtn" onClick={ () => removeRule( groupIndex, ruleIndex ) } aria-label={ __( 'Remove rule', 'nexter-extension' ) }>
												<IconClose />
											</Button>
										) }
									</Container>
								) ) }
							</Container>
						</React.Fragment>
					) ) }
				</Container>
			</Container>

			{/* GROUP SETTINGS */}
			<Container direction="column" gap="20" className="nxt_cf_card">
				<span className="nxt_cf_heading">{ __( 'Group Settings', 'nexter-extension' ) }</span>
				<Container direction="column" gap="20" className='nxt_cf_half'>
					<Field label={ __( 'Style', 'nexter-extension' ) } tooltip={ __( 'This section allows choosing how the field group will be displayed in the WordPress interface.', 'nexter-extension' ) }>
						<Segmented
							value={ form.style || 'default' }
							onChange={ ( val ) => update( 'style', val ) }
							options={ STYLE_OPTIONS.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
						/>
					</Field>
					<Field label={ __( 'Position', 'nexter-extension' ) } tooltip={ __( 'This section determines where the field group will appear on an editing screen. "High" position not supported in the Block Editor', 'nexter-extension' ) }>
						<Segmented
							value={ form.position || 'normal' }
							onChange={ ( val ) => update( 'position', val ) }
							options={ POSITION_OPTIONS.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
						/>
					</Field>
					<Field label={ __( 'Label Placement', 'nexter-extension' ) } tooltip={ __( 'This section controls the alignment of field labels relative to their input fields.', 'nexter-extension' ) }>
						<Segmented
							value={ form.label_placement || 'top' }
							onChange={ ( val ) => update( 'label_placement', val ) }
							options={ LABEL_PLACEMENT_OPTIONS.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
						/>
					</Field>
					<Field label={ __( 'Instruction Placement', 'nexter-extension' ) } tooltip={ __( 'This section dictates where field instructions or help text will be displayed.', 'nexter-extension' ) }>
						<Segmented
							value={ form.instruction_placement || 'label' }
							onChange={ ( val ) => update( 'instruction_placement', val ) }
							options={ INSTRUCTION_PLACEMENT_OPTIONS.map( ( [ val, lbl ] ) => ( { value: val, label: lbl } ) ) }
						/>
					</Field>
					<TextField
						id="nxt-ct-gf-order-no"
						label={ __( 'Order No.', 'nexter-extension' ) }
						type="number"
						min={ 0 }
						value={ String( form.order_no != null ? form.order_no : 0 ) }
						onChange={ ( v ) => update( 'order_no', v === '' ? 0 : ( parseInt( v, 10 ) || 0 ) ) }
						tooltip={ __( 'This section allows setting a numerical order for the field group, influencing its display priority.', 'nexter-extension' ) }
					/>
					<TextField
						id="nxt-ct-gf-description"
						label={ __( 'Description', 'nexter-extension' ) }
						value={ form.description || '' }
						onChange={ ( v ) => update( 'description', v ) }
						placeholder={ __( 'Describe this field group.', 'nexter-extension' ) }
						multiline={ 3 }
					/>
				</Container>
			</Container>
		</Container>
	);
}
