/**
 * CPT form fields (advanced Custom Post Type configuration).
 */

import React, { memo, useState } from 'react';
import Modal from 'nxt-dashboard/components/nx-modal-panel';
import { config } from '../api';
import { Container, Button, Toggle, Dropdown, Field, Input, Tooltip, MultiSelect, TextField, FormToggleRow, CheckboxCardField, ChevronIcon, MenuIconField } from './ui/fields';
import { sanitizeLabelText, labelToKey, generateCptLabels, reservedKeyMessage, guessSingular } from '../utils/labels';
import { permalinkPreview } from '../utils/permalink';

import { __ } from '@wordpress/i18n';

/** WordPress post type support feature keys (slug) and labels. Default-on: title, editor, thumbnail, custom_fields. */
const SUPPORTS_OPTIONS = [
	[ 'title', __( 'Title', 'nexter-extension' ) ],
	[ 'editor', __( 'Editor', 'nexter-extension' ) ],
	[ 'author', __( 'Author', 'nexter-extension' ) ],
	[ 'thumbnail', __( 'Featured Image', 'nexter-extension' ) ],
	[ 'excerpt', __( 'Excerpt', 'nexter-extension' ) ],
	[ 'trackbacks', __( 'Trackbacks', 'nexter-extension' ) ],
	[ 'custom_fields', __( 'Custom Fields', 'nexter-extension' ) ],
	[ 'comments', __( 'Comments', 'nexter-extension' ) ],
	[ 'revisions', __( 'Revisions', 'nexter-extension' ) ],
	[ 'page_attributes', __( 'Page Attributes', 'nexter-extension' ) ],
	[ 'post_formats', __( 'Post Formats', 'nexter-extension' ) ],
];
const SUPPORTS_STANDARD_KEYS = SUPPORTS_OPTIONS.map( ( [ key ] ) => key );

/** Short tooltip copy for each support feature (General tab grid). */
const SUPPORTS_HELP = {
	title: __( 'Adds the title field to the editor.', 'nexter-extension' ),
	editor: __( 'Adds the main content / block editor.', 'nexter-extension' ),
	author: __( 'Allows changing the post author.', 'nexter-extension' ),
	thumbnail: __( 'Enables the featured image meta box.', 'nexter-extension' ),
	excerpt: __( 'Adds the excerpt field.', 'nexter-extension' ),
	trackbacks: __( 'Allows trackbacks and pingbacks.', 'nexter-extension' ),
	custom_fields: __( 'Enables the custom fields meta box.', 'nexter-extension' ),
	comments: __( 'Allows comments on this post type.', 'nexter-extension' ),
	revisions: __( 'Stores a revision history for each post.', 'nexter-extension' ),
	page_attributes: __( 'Adds menu order and (for hierarchical types) parent selection.', 'nexter-extension' ),
	post_formats: __( 'Adds post format support.', 'nexter-extension' ),
};

/** Label fields for CPT Labels tab: key, label, placeholder (string or (form)=>string), help text. */
const LABELS_FIELDS = [
	{ key: 'menu_name', label: __( 'Menu Name', 'nexter-extension' ), placeholder: ( f ) => ( f.plural_name || 'Posts' ), help: __( 'Wording for the sidebar menu entry.', 'nexter-extension' ) },
	{ key: 'name_admin_bar', label: __( 'Name Admin Bar', 'nexter-extension' ), placeholder: ( f ) => ( f.singular_name || 'Post' ), help: __( 'Name in the admin bar when editing.', 'nexter-extension' ) },
	{ key: 'add_new', label: __( 'Add New', 'nexter-extension' ), placeholder: __( 'Add New', 'nexter-extension' ), help: __( 'Label for the Add New button.', 'nexter-extension' ) },
	{ key: 'add_new_item', label: __( 'Add New Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Add New ' + ( f.singular_name || 'Post' ) ), help: __( 'Title for the Add New post screen.', 'nexter-extension' ) },
	{ key: 'new_item', label: __( 'New Item', 'nexter-extension' ), placeholder: ( f ) => ( 'New ' + ( f.singular_name || 'Post' ) ), help: __( 'Label for the New Item button.', 'nexter-extension' ) },
	{ key: 'edit_item', label: __( 'Edit Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Edit ' + ( f.singular_name || 'Post' ) ), help: __( 'Heading above the editor while one item is open.', 'nexter-extension' ) },
	{ key: 'update_item', label: __( 'Update Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Update ' + ( f.singular_name || 'Post' ) ), help: __( 'Label for the Update button.', 'nexter-extension' ) },
	{ key: 'view_item', label: __( 'View Item', 'nexter-extension' ), placeholder: ( f ) => ( 'View ' + ( f.singular_name || 'Post' ) ), help: __( 'Admin-bar link that opens the item on the site.', 'nexter-extension' ) },
	{ key: 'view_items', label: __( 'View Items', 'nexter-extension' ), placeholder: ( f ) => ( 'View ' + ( f.plural_name || 'Posts' ) ), help: __( 'Label for viewing post type archives.', 'nexter-extension' ) },
	{ key: 'search_items', label: __( 'Search Items', 'nexter-extension' ), placeholder: ( f ) => ( 'Search ' + ( f.plural_name || 'Posts' ) ), help: __( 'Label for the search button in the list table.', 'nexter-extension' ) },
	{ key: 'not_found', label: __( 'Not Found', 'nexter-extension' ), placeholder: ( f ) => ( 'No ' + ( f.plural_name || 'posts' ).toLowerCase() + ' found.' ), help: __( 'Shown when no items are found in the list.', 'nexter-extension' ) },
	{ key: 'not_found_in_trash', label: __( 'Not Found in Trash', 'nexter-extension' ), placeholder: ( f ) => ( 'No ' + ( f.plural_name || 'posts' ).toLowerCase() + ' found in Trash.' ), help: __( 'Shown when no items are in the trash.', 'nexter-extension' ) },
	{ key: 'parent_item', label: __( 'Parent Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Parent ' + ( f.singular_name || 'Post' ) ), help: __( 'Label for hierarchical post types.', 'nexter-extension' ) },
	{ key: 'all_items', label: __( 'All Items', 'nexter-extension' ), placeholder: ( f ) => ( 'All ' + ( f.plural_name || 'Posts' ) ), help: __( 'Submenu entry that lists every item.', 'nexter-extension' ) },
	{ key: 'archives', label: __( 'Archives', 'nexter-extension' ), placeholder: ( f ) => ( ( f.singular_name || 'Post' ) + ' Archives' ), help: __( 'Label for the archives in the menu.', 'nexter-extension' ) },
	{ key: 'attributes', label: __( 'Attributes', 'nexter-extension' ), placeholder: ( f ) => ( ( f.singular_name || 'Post' ) + ' Attributes' ), help: __( 'Label for the attributes meta box.', 'nexter-extension' ) },
	{ key: 'insert_into_item', label: __( 'Insert Into Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Insert into ' + ( f.singular_name || 'post' ).toLowerCase() ), help: __( 'Label for the media modal.', 'nexter-extension' ) },
	{ key: 'uploaded_to_this_item', label: __( 'Uploaded To This Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Uploaded to this ' + ( f.singular_name || 'post' ).toLowerCase() ), help: __( 'Label for the media modal filter.', 'nexter-extension' ) },
	{ key: 'featured_image', label: __( 'Featured Image', 'nexter-extension' ), placeholder: __( 'Featured Image', 'nexter-extension' ), help: __( 'Label for the Featured Image meta box.', 'nexter-extension' ) },
	{ key: 'set_featured_image', label: __( 'Set Featured Image', 'nexter-extension' ), placeholder: __( 'Set featured image', 'nexter-extension' ), help: __( 'Label for the Set Featured Image button.', 'nexter-extension' ) },
	{ key: 'remove_featured_image', label: __( 'Remove Featured Image', 'nexter-extension' ), placeholder: __( 'Remove featured image', 'nexter-extension' ), help: __( 'Label for the Remove Featured Image button.', 'nexter-extension' ) },
	{ key: 'use_featured_image', label: __( 'Use Featured Image', 'nexter-extension' ), placeholder: __( 'Use as featured image', 'nexter-extension' ), help: __( 'Label for the Use as Featured Image button.', 'nexter-extension' ) },
	{ key: 'items_list', label: __( 'Items List', 'nexter-extension' ), placeholder: ( f ) => ( ( f.plural_name || 'Posts' ) + ' list' ), help: __( 'Label for the table hidden heading.', 'nexter-extension' ) },
	{ key: 'items_list_navigation', label: __( 'Items List Navigation', 'nexter-extension' ), placeholder: ( f ) => ( ( f.plural_name || 'Posts' ) + ' list navigation' ), help: __( 'Label for the table pagination.', 'nexter-extension' ) },
	{ key: 'filter_items_list', label: __( 'Filter Items List', 'nexter-extension' ), placeholder: ( f ) => ( 'Filter ' + ( f.plural_name || 'posts' ).toLowerCase() + ' list' ), help: __( 'Label for the table filter dropdown.', 'nexter-extension' ) },
];
const LABELS_FIELD_MAP = LABELS_FIELDS.reduce( ( acc, field ) => {
	acc[ field.key ] = field;
	return acc;
}, {} );
const LABELS_TAB_GROUPS = [
	{
		id: 'naming_identity',
		label: __( 'Naming & Identity', 'nexter-extension' ),
		keys: [ 'menu_name', 'name_admin_bar', 'all_items' ],
	},
	{
		id: 'item_actions',
		label: __( 'Item Actions', 'nexter-extension' ),
		keys: [ 'add_new', 'add_new_item', 'new_item', 'edit_item', 'update_item', 'view_item', 'insert_into_item' ],
	},
	{
		id: 'search_navigation',
		label: __( 'Search & Navigation', 'nexter-extension' ),
		keys: [ 'items_list_navigation', 'filter_items_list', 'view_items', 'items_list', 'search_items' ],
	},
	{
		id: 'not_found_hierarchy',
		label: __( 'Not Found & Hierarchy', 'nexter-extension' ),
		keys: [ 'not_found', 'not_found_in_trash', 'parent_item' ],
	},
	{
		id: 'media_taxonomy',
		label: __( 'Media & Taxonomy', 'nexter-extension' ),
		keys: [ 'archives', 'attributes', 'uploaded_to_this_item', 'featured_image', 'set_featured_image', 'remove_featured_image', 'use_featured_image' ],
	},
];
const VISIBILITY_OPTIONS = [
	{
		key: 'show_ui',
		label: __( 'Show UI', 'nexter-extension' ),
		help: __( 'Enable the default admin screens for this post type.', 'nexter-extension' ),
		getChecked: ( form ) => form.show_ui !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'show_in_menu',
		label: __( 'Show in Admin Menu', 'nexter-extension' ),
		help: __( 'Display the post type in the WordPress admin menu.', 'nexter-extension' ),
		getChecked: ( form ) => form.show_in_menu !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'show_in_admin_bar',
		label: __( 'Show in Admin Bar', 'nexter-extension' ),
		help: __( 'Display quick access in the top admin bar.', 'nexter-extension' ),
		getChecked: ( form ) => form.show_in_admin_bar !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'show_in_nav_menus',
		label: __( 'Show in Navigation Menus', 'nexter-extension' ),
		help: __( 'Allow adding this post type to navigation menus.', 'nexter-extension' ),
		getChecked: ( form ) => form.show_in_nav_menus !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'exclude_from_search',
		label: __( 'Exclude from Search', 'nexter-extension' ),
		help: __( 'Exclude items from front-end search results.', 'nexter-extension' ),
		getChecked: ( form ) => !! form.exclude_from_search,
		setValue: ( checked ) => checked,
	},
	{
		key: 'publicly_queryable',
		label: __( 'Publicly Queryable', 'nexter-extension' ),
		help: __( 'Allow public URLs and queries for this post type.', 'nexter-extension' ),
		getChecked: ( form ) => form.publicly_queryable !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'has_archive',
		label: __( 'Has Archive', 'nexter-extension' ),
		help: __( 'Enable archive pages for this post type.', 'nexter-extension' ),
		getChecked: ( form ) => !! form.has_archive,
		setValue: ( checked ) => checked,
	},
	{
		key: 'can_export',
		label: __( 'Can Export', 'nexter-extension' ),
		help: __( 'Allow export via WordPress export tools.', 'nexter-extension' ),
		getChecked: ( form ) => form.can_export !== false,
		setValue: ( checked ) => checked,
	},
	{
		key: 'delete_with_user',
		label: __( 'Delete with User', 'nexter-extension' ),
		help: __( 'Delete posts when their author account is deleted.', 'nexter-extension' ),
		getChecked: ( form ) => !! form.delete_with_user,
		setValue: ( checked ) => checked,
	},
];
const CAPABILITY_OVERRIDE_KEYS = [
	'edit_post',
	'read_post',
	'delete_post',
	'edit_posts',
	'edit_others_posts',
	'publish_posts',
	'read_private_posts',
];

// A3: human-readable labels for the capability-override fields (the raw slugs read like a bug to a
// non-developer). The slug is still shown as a hint so power users know what maps where.
const CAPABILITY_LABELS = {
	edit_post: __( 'Edit a single item', 'nexter-extension' ),
	read_post: __( 'Read a single item', 'nexter-extension' ),
	delete_post: __( 'Delete a single item', 'nexter-extension' ),
	edit_posts: __( 'Edit items', 'nexter-extension' ),
	edit_others_posts: __( "Edit others' items", 'nexter-extension' ),
	publish_posts: __( 'Publish items', 'nexter-extension' ),
	read_private_posts: __( 'Read private items', 'nexter-extension' ),
};

const SETTINGS_TABS = [
	{ value: 'general', label: __( 'General', 'nexter-extension' ) },
	{ value: 'labels', label: __( 'Labels', 'nexter-extension' ) },
	{ value: 'visibility', label: __( 'Visibility', 'nexter-extension' ) },
	{ value: 'urls', label: __( 'URLs', 'nexter-extension' ) },
	{ value: 'permissions', label: __( 'Permissions', 'nexter-extension' ) },
	{ value: 'rest', label: __( 'REST API', 'nexter-extension' ) },
];
const RegenerateIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33" d="m10.11.667.4.745c.27.503.404.755.315.863s-.383.021-.97-.153A6.5 6.5 0 0 0 8 1.854C4.502 1.854 1.667 4.605 1.667 8c0 1.12.308 2.169.847 3.073m3.375 4.26-.399-.745c-.27-.504-.404-.756-.315-.864s.383-.02.97.154c.586.174 1.21.268 1.855.268 3.498 0 6.333-2.752 6.333-6.146a6 6 0 0 0-.847-3.073" /></svg>
);
const PlusIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33" d="M8 3.333v4.668m0 0v4.667M8 8h4.668M8 8.001H3.334" /></svg>
);
function getDefaultCapabilityValue( capKey, capabilityType ) {
	const target = capabilityType === 'page' ? 'page' : 'post';
	if ( capKey.endsWith( '_posts' ) ) {
		return capKey.replace( /_posts$/, `_${ target }s` );
	}
	return capKey.replace( /_post$/, `_${ target }` );
}

/**
 * Live sanitizer for the Post Type Key input.
 */
function sanitizeCptKeyInput( raw ) {
	return String( raw == null ? '' : raw )
		.toLowerCase()
		.replace( /[^a-z0-9_-]/g, '' )
		.slice( 0, 20 );
}

/** Sanitize support slug: lowercase, a-z, underscore, dash, max 20 (WordPress sanitize_key style). */
function sanitizeSupportKey( raw ) {
	if ( ! raw || typeof raw !== 'string' ) return '';
	let key = raw.toLowerCase().trim();
	key = key.replace( /\s+/g, '-' );
	key = key.replace( /[^a-z0-9_-]/g, '' );
	key = key.replace( /-+/g, '-' ).replace( /_+/g, '_' ).replace( /^-|-$/g, '' ).replace( /^_|_$/g, '' );
	return key.slice( 0, 20 );
}

function CptForm( { form, update, settingsTab, setSettingsTab, errors = {} } ) {
	const [ advancedSettingsCollapsed, setAdvancedSettingsCollapsed ] = useState( false );
	const [ showAddCustomSupport, setShowAddCustomSupport ] = useState( false );
	const [ addCustomSupportValue, setAddCustomSupportValue ] = useState( '' );
	const [ addCustomSupportError, setAddCustomSupportError ] = useState( '' );
	const [ activeLabelsGroup, setActiveLabelsGroup ] = useState( 'naming_identity' );
	const labelsAutoGeneratedRef = React.useRef( false );
	const singularTouchedRef = React.useRef( false );

	const handleSingularLabelBlur = () => {
		const currentKey = ( form.post_type_key || '' ).trim();
		if ( currentKey !== '' ) return;
		const singular = ( form.singular_label || '' ).trim();
		if ( ! singular ) return;
		const generated = labelToKey( singular, { max: 20, allowDigits: false } );
		if ( generated ) update( 'post_type_key', generated );
	};

	const maybeAutoGenerateLabelsOnce = () => {
		if ( labelsAutoGeneratedRef.current ) return;

		const existing = form.labels || {};
		const hasAnyLabel = Object.values( existing ).some( ( v ) => {
			if ( v == null ) return false;
			return String( v ).trim() !== '';
		} );

		const singular = sanitizeLabelText( form.singular_label || '' );
		const plural = sanitizeLabelText( form.label || '' );

		if ( singular.length < 2 || plural.length < 2 ) return;

		if ( hasAnyLabel ) {
			labelsAutoGeneratedRef.current = true;
			return;
		}

		const generated = generateCptLabels( singular, plural );
		if ( Object.keys( generated ).length === 0 ) return;

		update( 'labels', generated );
		labelsAutoGeneratedRef.current = true;
	};

	const handlePluralLabelBlur = () => {
		// Suggest a singular from the plural while the user has not typed one.
		if ( ! singularTouchedRef.current && ! ( form.singular_label || '' ).trim() ) {
			const guess = guessSingular( form.label );
			if ( guess ) {
				update( 'singular_label', guess );
				if ( ! ( form.post_type_key || '' ).trim() ) {
					const key = labelToKey( guess, { max: 20, allowDigits: false } );
					if ( key ) update( 'post_type_key', key );
				}
			}
		}
		maybeAutoGenerateLabelsOnce();
	};

	const handleSingularLabelBlurAndLabels = () => {
		handleSingularLabelBlur();
		maybeAutoGenerateLabelsOnce();
	};

	const handleRegenerateLabels = () => {
		const singular = form.singular_label || '';
		const plural = form.label || '';
		const generated = generateCptLabels( singular, plural );
		if ( Object.keys( generated ).length === 0 ) {
			return;
		}
		update( 'labels', generated );
	};

	const handleClearLabels = () => {
		update( 'labels', {} );
	};

	const closeAddCustomSupport = () => {
		setShowAddCustomSupport( false );
		setAddCustomSupportValue( '' );
		setAddCustomSupportError( '' );
	};

	const confirmAddCustomSupport = () => {
		const sanitized = sanitizeSupportKey( addCustomSupportValue );
		if ( ! sanitized ) {
			setAddCustomSupportError( __( 'Please enter a valid slug.', 'nexter-extension' ) );
			return;
		}
		if ( SUPPORTS_STANDARD_KEYS.includes( sanitized ) || form.supports?.[ sanitized ] ) {
			setAddCustomSupportError( __( 'This support is already available.', 'nexter-extension' ) );
			return;
		}
		update( 'supports', { ...form.supports, [ sanitized ]: true } );
		closeAddCustomSupport();
	};

	const advancedEnabled = form.advanced_settings_enabled !== false;

	return (
		<Container direction="column" gap="20" className="nxt_cf_w100">
			{ /* Top: form fields*/ }
			<Container direction='column' className="nxt_cf_card" gap="20">
				<Container containerType="grid" cols={ { lg: 2, md: 1, sm: 1 } } gap="20" >
					<TextField
						label={ __( 'Plural Label', 'nexter-extension' ) }
						tooltip={ __( 'The plural name shown in menus and lists, e.g. "Movies".', 'nexter-extension' ) }
						value={ form.label }
						onChange={ ( v ) => update( 'label', v ) }
						maxLength={ 50 }
						onBlur={ handlePluralLabelBlur }
						placeholder={ __( 'Movies', 'nexter-extension' ) }
						error={ errors.label }
						required
						id="nxt-ct-field-label"
					/>
					<TextField
						label={ __( 'Singular Label', 'nexter-extension' ) }
						tooltip={ __( 'The singular name for one item, e.g. "Movie".', 'nexter-extension' ) }
						value={ form.singular_label }
						onChange={ ( v ) => { singularTouchedRef.current = true; update( 'singular_label', v ); } }
						maxLength={ 50 }
						onBlur={ handleSingularLabelBlurAndLabels }
						placeholder={ __( 'Movie', 'nexter-extension' ) }
						error={ errors.singular_label }
						required
						id="nxt-ct-field-singular_label"
					/>
				</Container>
				<Container containerType="grid" cols={ { lg: 2, md: 1, sm: 1 } } gap="20">
					<TextField
						label={ __( 'Post Type Key', 'nexter-extension' ) }
						tooltip={ __( 'Identifier used in the database and in URLs. 20 characters maximum, lowercase only, no spaces.', 'nexter-extension' ) }
						value={ form.post_type_key }
						onChange={ ( v ) => update( 'post_type_key', sanitizeCptKeyInput( v ) ) }
						placeholder={ __( 'movie', 'nexter-extension' ) }
						error={ errors.post_type_key || reservedKeyMessage( 'cpt', form.post_type_key ) }
						required
						id="nxt-ct-field-post_type_key"
					/>
					<Field
						label={ __( 'Taxonomies', 'nexter-extension' ) }
						tooltip={ __( 'Taxonomies whose terms these items can be filed under.', 'nexter-extension' ) }
						htmlFor="nxt-ct-taxonomies-add"
						className="nxt_cf_w100"
					>
						<MultiSelect
							options={ config.taxonomiesList || [] }
							value={ Array.isArray( form.taxonomies ) ? form.taxonomies : [] }
							onChange={ ( v ) => update( 'taxonomies', v ) }
							id="nxt-ct-taxonomies-add"
							placeholder={ __( 'Select taxonomies…', 'nexter-extension' ) }
						/>
					</Field>
				</Container>
			</Container>
			
				{/* <Container direction="column" gap="sm" className="nxt_cf_card">
					<Container align="center" gap="sm">
						<span className="nxt_cf_heading">{ __( 'Preview', 'nexter-extension' ) }</span>
						<Tooltip content={ __( 'Live preview based on your current form values.', 'nexter-extension' ) } />
					</Container>
					<Container direction="column" gap="sm">
						<p className="nxt_cf_text nxt_cf_m0">
							<span className="nx-muted">{ __( 'Post Types', 'nexter-extension' ) } :</span>{ ' ' }
							<strong className="nxt_cf_crumb">{ ( form.label || '' ).trim() }</strong>
						</p>
						<p className="nxt_cf_label">{ __( 'Key Details', 'nexter-extension' ) } :</p>
						<p className="nxt_cf_text nxt_cf_m0">
							<span className="nx-muted">{ __( 'Key', 'nexter-extension' ) } :</span>{ ' ' }
							<strong>{ ( form.post_type_key || '' ).trim() }</strong>
						</p>
						<p className="nxt_cf_text nxt_cf_m0">
							<span className="nx-muted">{ __( 'Public', 'nexter-extension' ) } :</span>{ ' ' }
							<strong>{ form.public !== false ? __( 'Yes', 'nexter-extension' ) : __( 'No', 'nexter-extension' ) }</strong>
						</p>
						<p className="nxt_cf_text nxt_cf_m0">
							<span className="nx-muted">{ __( 'Hierarchical', 'nexter-extension' ) } :</span>{ ' ' }
							<strong>{ form.hierarchical ? __( 'Yes', 'nexter-extension' ) : __( 'No', 'nexter-extension' ) }</strong>
						</p>
						<p className="nxt_cf_label">{ __( 'Tips :', 'nexter-extension' ) }</p>
						<ul className="nxt_cf_text nxt_cf_m0">
							<li>{ __( 'Use plural labels for collections', 'nexter-extension' ) }</li>
							<li>{ __( 'Keep key lowercase', 'nexter-extension' ) }</li>
						</ul>
					</Container>
				</Container> */}

			{ /* Visibility & Structure */ }
			<Container direction='column' className="nxt_cf_section">
				<Container align="center" gap="sm" className="nxt_cf_sechead">
					<span className="nxt_cf_heading">{ __( 'Visibility & Structure', 'nexter-extension' ) }</span>
					<Tooltip content={ __( 'Publish this type: it gets URLs on the site and a dashboard menu.', 'nexter-extension' ) } />
				</Container>
				<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20" className='nxt_cf_pad'>
					<FormToggleRow
						label={ __( 'Public', 'nexter-extension' ) }
						help={ __( 'Publish this type: it gets URLs on the site and a dashboard menu.', 'nexter-extension' ) }
						checked={ !! form.public }
						onChange={ ( v ) => update( 'public', v ) }
						id="nxt-ct-toggle-public"
						layout="card"
					/>
					<FormToggleRow
						label={ __( 'Hierarchical', 'nexter-extension' ) }
						help={ __( 'Let items sit under a parent item, the way pages nest.', 'nexter-extension' ) }
						checked={ !! form.hierarchical }
						onChange={ ( v ) => update( 'hierarchical', v ) }
						id="nxt-ct-toggle-hierarchical"
						layout="card"
					/>
				</Container>
			</Container>

			{ /* Advanced settings */ }
			<Container direction="column" className="nxt_cf_section">
				<Container
					justify="between"
					align="center"
					wrap="wrap"
					gap="md"
					className={ advancedEnabled || advancedSettingsCollapsed ? 'nxt_cf_sechead' : 'nxt_cf_pad' }
				>
					<Container align="center" gap="sm">
						<span className="nxt_cf_heading">{ __( 'Advanced Settings', 'nexter-extension' ) }</span>
						<Tooltip
							content={ __(
								'Turn on to customize labels, visibility, URLs, permissions and REST API. Turn off to use WordPress defaults.',
								'nexter-extension'
							) }
						/>
					</Container>
					<Container align="center" gap="sm">
						<span className="nxt_cf_label">{ __( 'Enable', 'nexter-extension' ) }</span>
						<Toggle
							checked={ advancedEnabled }
							onChange={ ( v ) => update( 'advanced_settings_enabled', v ) }
							label={ __( 'Enable Advanced Settings', 'nexter-extension' ) }
						/>
						{ advancedEnabled && (
							<Button
								variant="ghost"
								onClick={ () => setAdvancedSettingsCollapsed( ( c ) => ! c ) }
								aria-expanded={ ! advancedSettingsCollapsed }
								aria-controls="nxt-ct-advanced-settings-content"
								aria-label={ advancedSettingsCollapsed ? __( 'Expand', 'nexter-extension' ) : __( 'Collapse', 'nexter-extension' ) }
								
							>
								<ChevronIcon open={ ! advancedSettingsCollapsed } />
							</Button>
						) }
					</Container>
				</Container>

				{ advancedEnabled && ! advancedSettingsCollapsed && (
					<Container id="nxt-ct-advanced-settings-content" direction="column" gap="20" className="nxt_cf_pad">
						<Container justify="between" align="center" wrap="wrap" gap="md">
							<Container role="tablist" align="center" gap="sm" wrap="wrap">
								{ SETTINGS_TABS.map( ( tab ) => {
									const isActive = settingsTab === tab.value;
									return (
										<Button
											key={ tab.value }
											variant={ isActive ? 'primary' : 'secondary' }
											size="sm"
											onClick={ () => setSettingsTab( tab.value ) }
											role="tab"
											aria-selected={ isActive }
										>
											{ tab.label }
										</Button>
									);
								} ) }
							</Container>
							{ settingsTab === 'labels' && (
								<Container align="center" gap="sm" wrap="wrap">
									<Button variant="primary" size="sm" onClick={ handleRegenerateLabels }>
										<RegenerateIcon />
										{ __( 'Regenerate', 'nexter-extension' ) }
									</Button>
									<Button variant="outline" size="sm" onClick={ handleClearLabels }>
										{ __( 'Clear', 'nexter-extension' ) }
									</Button>
								</Container>
							) }
						</Container>

						<div role="tabpanel">
							{ settingsTab === 'general' && (
								<Container direction="column" gap="lg">
									<Container direction="column" gap="sm">
										<Field label={__( 'Supports', 'nexter-extension' )} tooltip={__( 'Which editor panels this type offers.', 'nexter-extension' )} />
										<Container containerType="grid" cols={ { lg: 3, md: 2, sm: 1 } } gap="md">
											{ SUPPORTS_OPTIONS.map( ( [ key, label ] ) => (
												<CheckboxCardField
													key={ key }
													id={ `nxt-ct-support-${ key }` }
													label={ label }
													checked={ !! form.supports?.[ key ] }
													onChange={ ( checked ) =>
														update( 'supports', {
															...form.supports,
															[ key ]: checked,
														} )
													}
													help={ SUPPORTS_HELP[ key ] }
												/>
											) ) }
											{ ( Object.keys( form.supports || {} ).filter( ( k ) => ! SUPPORTS_STANDARD_KEYS.includes( k ) && ! /^[0-9]+$/.test( String( k ) ) ) ).map( ( key ) => (
												<CheckboxCardField
													key={ key }
													id={ `nxt-ct-support-custom-${ key }` }
													label={ key }
													checked={ !! form.supports?.[ key ] }
													onChange={ ( checked ) => {
														const next = { ...form.supports };
														if ( checked ) next[ key ] = true;
														else delete next[ key ];
														update( 'supports', next );
													} }
													help={ __( 'Custom support feature registered for this post type.', 'nexter-extension' ) }
												/>
											) ) }
											<Button variant="outline" onClick={ () => { setShowAddCustomSupport( true ); setAddCustomSupportValue( '' ); setAddCustomSupportError( '' ); } }>
												<PlusIcon />
												{ __( 'Add Custom', 'nexter-extension' ) }
											</Button>
										</Container>
									</Container>

									<TextField
										label={ __( 'Description', 'nexter-extension' ) }
										tooltip={ __( 'Internal note about what this type holds. Never shown to visitors.', 'nexter-extension' ) }
										value={ form.description || '' }
										onChange={ ( v ) => update( 'description', v ) }
										placeholder={ __( 'A short description of what this post type is for.', 'nexter-extension' ) }
										multiline={ 3 }
									/>
								</Container>
							) }

							{ settingsTab === 'labels' && (
								<Container gap="20" wrap="wrap" align="stretch" className="nxt_cf_split">
									<Container
										direction="column"
										gap="sm"
										role="tablist"
										aria-orientation="vertical"
										aria-label={ __( 'Labels groups', 'nexter-extension' ) }
										className="nxt_cf_split__nav"
										style={ { minWidth: '200px', maxWidth: '220px', paddingRight: '20px' } }
									>
										{ LABELS_TAB_GROUPS.map( ( tab ) => {
											const isActive = activeLabelsGroup === tab.id;
											return (
												<Button
													key={ tab.id }
													variant={ isActive ? 'primary' : 'secondary' }
													size="md"
													onClick={ () => setActiveLabelsGroup( tab.id ) }
													role="tab"
													aria-selected={ isActive }
													className="nxt_cf_navbtn"
												>
													{ tab.label }
												</Button>
											);
										} ) }
									</Container>
									<Container
										containerType="grid"
										cols={ { md: 2, sm: 1 } }
										gap="md"
										role="tabpanel"
										className="nxt_cf_split__main"
									>
										{ ( LABELS_TAB_GROUPS.find( ( tab ) => tab.id === activeLabelsGroup )?.keys || [] ).map( ( key ) => {
											const field = LABELS_FIELD_MAP[ key ];
											if ( ! field ) return null;
											return (
												<TextField
													key={ field.key }
													label={ field.label }
													value={ form.labels?.[ field.key ] || '' }
													onChange={ ( v ) =>
														update( 'labels', {
															...form.labels,
															[ field.key ]: v,
														} )
													}
													placeholder={ typeof field.placeholder === 'function' ? field.placeholder( form ) : field.placeholder }
													help={ field.help }
													id={ `nxt-ct-field-labels-${ field.key }` }
												/>
											);
										} ) }
									</Container>
								</Container>
							) }

							{ settingsTab === 'visibility' && (
								<Container direction="column" gap="20">
									{ /* Boolean visibility options as toggle cards (show_in_menu handled in its own section below). */ }
									<Container containerType="grid" cols={ { lg: 3, md: 2, sm: 1 } } gap="md">
										{ VISIBILITY_OPTIONS.filter( ( o ) => o.key !== 'show_in_menu' ).map( ( option ) => (
											<FormToggleRow
												key={ option.key }
												label={ option.label }
												help={ option.help }
												checked={ option.getChecked( form ) }
												onChange={ ( checked ) => update( option.key, option.setValue( checked ) ) }
												layout="card"
											/>
										) ) }
									</Container>

									{ /* Show in Admin Menu — gates the menu fields below. */ }
									<Container direction="column" className="nxt_cf_section">
										<Container justify="between" align="center" gap="md" className="nxt_cf_sechead">
											<Container align="center" gap="sm">
												<span className="nxt_cf_label">{ __( 'Show in Admin Menu', 'nexter-extension' ) }</span>
												<Tooltip content={ __( 'Display the post type in the WordPress admin menu. Turn off to hide it (menu position / icon then do not apply).', 'nexter-extension' ) } position="top" />
											</Container>
											<Toggle
												checked={ form.show_in_menu !== false }
												onChange={ ( v ) => update( 'show_in_menu', v ) }
												label={ __( 'Show in Admin Menu', 'nexter-extension' ) }
											/>
										</Container>
										<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="md" className="nxt_cf_pad">
											<TextField
												label={ __( 'Menu Position', 'nexter-extension' ) }
												value={ form.menu_position || '' }
												onChange={ ( v ) => update( 'menu_position', v ) }
												placeholder="5"
												type="number"
												id="nxt-ct-field-menu_position"
												disabled={ form.show_in_menu === false }
											/>
											<MenuIconField
												label={ __( 'Menu Icon', 'nexter-extension' ) }
												value={ form.menu_icon || '' }
												onChange={ ( v ) => update( 'menu_icon', v ) }
												id="nxt-ct-field-menu_icon"
												disabled={ form.show_in_menu === false }
											/>
										</Container>
									</Container>
								</Container>
							) }

							{ settingsTab === 'urls' && (
								<Container direction="column" gap="20">
									{ /* Rewrite — master toggle gates the slug + checkbox options. */ }
									<Container direction="column" className="nxt_cf_section">
										<Container justify="between" align="center" gap="md" className="nxt_cf_sechead">
											<Container align="center" gap="sm">
												<span className="nxt_cf_label">{ __( 'Rewrite URLs', 'nexter-extension' ) }</span>
												<Tooltip content={ __( 'Enable pretty permalinks for this post type.', 'nexter-extension' ) } position="top" />
											</Container>
											<Toggle checked={ form.rewrite_enabled !== false } onChange={ ( v ) => update( 'rewrite_enabled', v ) } label={ __( 'Rewrite URLs', 'nexter-extension' ) } />
										</Container>
										<Container direction="column" gap="md" className="nxt_cf_pad">
											<TextField
												label={ __( 'Rewrite Slug', 'nexter-extension' ) }
												tooltip={ __( 'Customize the permalink base. Defaults to the post type key.', 'nexter-extension' ) }
												value={ form.rewrite_slug || '' }
												onChange={ ( v ) => update( 'rewrite_slug', v ) }
												placeholder={ form.post_type_key || 'product' }
												help={ permalinkPreview( {
													slug: form.rewrite_slug,
													fallback: form.post_type_key,
													rewrite: form.rewrite_enabled !== false,
													withFront: !! form.rewrite_with_front,
													queryVar: 'post_type',
												} ) }
												id="nxt-ct-field-rewrite_slug"
												disabled={ form.rewrite_enabled === false }
											/>
											<Container containerType="grid" cols={ { lg: 3, md: 2, sm: 1 } } gap="md">
												<CheckboxCardField
													label={ __( 'With Front', 'nexter-extension' ) }
													help={ __( 'Prepend the site permalink front base.', 'nexter-extension' ) }
													checked={ !! form.rewrite_with_front }
													onChange={ ( c ) => update( 'rewrite_with_front', c ) }
													disabled={ form.rewrite_enabled === false }
												/>
												<CheckboxCardField
													label={ __( 'Rewrite Pages', 'nexter-extension' ) }
													help={ __( 'Enable paginated URLs for archives.', 'nexter-extension' ) }
													checked={ form.rewrite_pages !== false }
													onChange={ ( c ) => update( 'rewrite_pages', c ) }
													disabled={ form.rewrite_enabled === false }
												/>
												<CheckboxCardField
													label={ __( 'Rewrite Feeds', 'nexter-extension' ) }
													help={ __( 'Enable feed URLs for this post type.', 'nexter-extension' ) }
													checked={ form.rewrite_feeds !== false }
													onChange={ ( c ) => update( 'rewrite_feeds', c ) }
													disabled={ form.rewrite_enabled === false }
												/>
											</Container>
										</Container>
									</Container>

									{ /* Archive + Publicly Queryable side-by-side. */ }
									<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
										<Container direction="column" className="nxt_cf_card" gap="md">
											<Container justify="between" align="center" gap="md">
												<Container align="center" gap="sm">
													<span className="nxt_cf_label">{ __( 'Archive', 'nexter-extension' ) }</span>
													<Tooltip content={ __( 'Enable archive pages for this post type.', 'nexter-extension' ) } position="top" />
												</Container>
												<Toggle checked={ !! form.has_archive } onChange={ ( v ) => update( 'has_archive', v ) } label={ __( 'Archive', 'nexter-extension' ) } />
											</Container>
											<TextField
												label={ __( 'Archive Slug', 'nexter-extension' ) }
												value={ form.archive_slug || '' }
												onChange={ ( v ) => update( 'archive_slug', v ) }
												placeholder={ form.post_type_key || 'products' }
												id="nxt-ct-field-archive_slug"
												disabled={ ! form.has_archive }
											/>
										</Container>
										<Container direction="column" className="nxt_cf_card" gap="md">
											<Container justify="between" align="center" gap="md">
												<Container align="center" gap="sm">
													<span className="nxt_cf_label">{ __( 'Publicly Queryable', 'nexter-extension' ) }</span>
													<Tooltip content={ __( 'Allow public URLs and queries for this post type.', 'nexter-extension' ) } position="top"/>
												</Container>
												<Toggle checked={ form.publicly_queryable !== false } onChange={ ( v ) => update( 'publicly_queryable', v ) } label={ __( 'Publicly Queryable', 'nexter-extension' ) } />
											</Container>
											<Field label={ __( 'Query Variable Support', 'nexter-extension' ) } tooltip={ __( 'Control the query variable for this post type.', 'nexter-extension' ) }>
												<Dropdown
													options={ [
														{ value: 'default', label: __( 'Default Query Variable', 'nexter-extension' ) },
														{ value: 'none', label: __( 'Turn query variables off', 'nexter-extension' ) },
													] }
													value={ form.query_var !== false ? 'default' : 'none' }
													onChange={ ( v ) => update( 'query_var', v === 'default' ) }
													disabled={ ! form.publicly_queryable }
												/>
											</Field>
											{ form.query_var !== false && (
												<TextField
													label={ __( 'Custom Query Var Name', 'nexter-extension' ) }
													value={ form.query_var_string || '' }
													onChange={ ( v ) => update( 'query_var_string', v ) }
													placeholder={ form.post_type_key || 'product' }
													tooltip={ __( 'Optional. If set, overrides the default query var name.', 'nexter-extension' ) }
													id="nxt-ct-field-query_var_string"
													disabled={ ! form.publicly_queryable }
												/>
											) }
										</Container>
									</Container>
								</Container>
							) }

							{ settingsTab === 'permissions' && (
								<Container direction="column" gap="20">
									<Field label={ __( 'Capability Type', 'nexter-extension' ) } htmlFor="nxt-ct-field-capability_type">
										<Dropdown
											options={ [
												{ value: 'post', label: __( 'Posts', 'nexter-extension' ) },
												{ value: 'page', label: __( 'Pages', 'nexter-extension' ) },
											] }
											value={ form.capability_type === 'page' ? 'page' : 'post' }
											onChange={ ( v ) => update( 'capability_type', v ) }
										/>
									</Field>
									<Container direction='column' gap='lg' className='nxt_cf_card'>
										<Container justify="between" align="center" gap="md">
											<Container align="center" gap="sm">
												<span className="nxt_cf_label">{ __( 'Map Meta Cap', 'nexter-extension' ) }</span>
												<Tooltip content={ __( 'Optional: override individual capabilities. Leave blank to use defaults for the capability type.', 'nexter-extension' ) } position="top" />
											</Container>
											<Toggle
												checked={ form.map_meta_cap !== false }
												onChange={ ( v ) => update( 'map_meta_cap', v ) }
												id="nxt-ct-toggle-map_meta_cap"
												label={ __( 'Map Meta Cap', 'nexter-extension' ) }
											/>
										</Container>
										<Container containerType='grid' cols={ { md: 2, sm: 1 } } gap='20'>
											{ CAPABILITY_OVERRIDE_KEYS.map( ( key ) => (
												<TextField
													key={ key }
													label={ CAPABILITY_LABELS[ key ] || key }
													tooltip={ key }
													value={ form.capabilities?.[ key ] || getDefaultCapabilityValue( key, form.capability_type ) }
													onChange={ ( v ) =>
														update( 'capabilities', {
															...form.capabilities,
															[ key ]: v,
														} )
													}
													id={ `nxt-ct-field-cap-${ key }` }
													disabled={ form.map_meta_cap === false }
												/>
											) ) }
										</Container>
									</Container>
								</Container>
							) }

							{ settingsTab === 'rest' && (
								<Container direction='column' gap='lg' className='nxt_cf_card'>
									<Container justify="between" align="center" gap="md">
										<Container align="center" gap="sm">
											<span className="nxt_cf_label">{ __( 'Show in REST API', 'nexter-extension' ) }</span>
											<Tooltip content={ __( 'Enable Gutenberg and REST API for this post type. Defaults to the Public setting — a private post type stays out of the REST API unless you turn this on.', 'nexter-extension' ) } position="top" />
										</Container>
										<Toggle
											checked={ form.show_in_rest == null ? form.public !== false : form.show_in_rest !== false }
											onChange={ ( v ) => update( 'show_in_rest', v ) }
											id="nxt-ct-toggle-show_in_rest"
											label={ __( 'Show in REST API', 'nexter-extension' ) }
										/>
									</Container>
									{ ( form.show_in_rest == null ? form.public !== false : form.show_in_rest !== false ) && (
										<Container containerType='grid' cols={ { md: 2, sm: 1 } } gap='20'>
											<TextField
												label={ __( 'REST Base', 'nexter-extension' ) }
												value={ form.rest_base || '' }
												onChange={ ( v ) => update( 'rest_base', v ) }
												placeholder={ form.post_type_key || 'product' }
												id="nxt-ct-field-rest_base"
											/>
											<TextField
												label={ __( 'REST Controller Class', 'nexter-extension' ) }
												value={ form.rest_controller_class || '' }
												onChange={ ( v ) => update( 'rest_controller_class', v ) }
												placeholder="WP_REST_Posts_Controller"
												id="nxt-ct-field-rest_controller_class"
											/>
										</Container>
									) }
								</Container>
							) }
						</div>
					</Container>
				) }
			</Container>

			{ /* Add custom support modal */ }
			<Modal
				open={ showAddCustomSupport }
				onClose={ closeAddCustomSupport }
				title={ __( 'Add Custom Support', 'nexter-extension' ) }
				byline={ __( 'Enter a feature slug: lowercase letters, underscores and dashes only, max 20 characters.', 'nexter-extension' ) }
				footer={
					<Button variant="primary" onClick={ confirmAddCustomSupport }>
						{ __( 'Add', 'nexter-extension' ) }
					</Button>
				}
			>
				<Field label={ __( 'Custom Support', 'nexter-extension' )} error={ addCustomSupportError }>
					<Input
						type="text"
						value={ addCustomSupportValue }
						onChange={ ( e ) => { setAddCustomSupportValue( sanitizeCptKeyInput( e.target.value ) ); setAddCustomSupportError( '' ); } }
						placeholder={ __( 'e.g. my_feature', 'nexter-extension' ) }
						onKeyDown={ ( e ) => { if ( e.key === 'Enter' ) { e.preventDefault(); confirmAddCustomSupport(); } } }
						className={ addCustomSupportError ? 'nx-input--error' : undefined }
						aria-invalid={ addCustomSupportError ? true : undefined }
					/>
				</Field>
			</Modal>
		</Container>
	);
}

export default memo( CptForm );
