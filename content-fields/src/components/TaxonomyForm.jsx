/**
 * Taxonomy form fields for Custom Taxonomies.
 */

import React, { memo, useState } from 'react';
import { config } from '../api';
import { Container, Button, Toggle, Field, Tooltip, MultiSelect, TextField, FormToggleRow, ChevronIcon } from './ui/fields';
import { sanitizeLabelText, labelToKey, generateTaxonomyLabels, reservedKeyMessage, guessSingular } from '../utils/labels';
import { permalinkPreview } from '../utils/permalink';

import { __ } from '@wordpress/i18n';

/**
 * Live sanitizer for the Taxonomy Key input.
 */
function sanitizeTaxKeyInput( raw ) {
	return String( raw == null ? '' : raw )
		.toLowerCase()
		.replace( /[^a-z0-9_-]/g, '' )
		.slice( 0, 32 );
}

/** Taxonomy label fields: key, label, placeholder (string or (form)=>string), help. */
const TAX_LABELS_FIELDS = [
	{ key: 'all_items', label: __( 'All Items', 'nexter-extension' ), placeholder: ( f ) => ( 'All ' + ( f.label || 'Items' ) ), help: __( 'In the taxonomy submenu in the admin.', 'nexter-extension' ) },
	{ key: 'parent_item', label: __( 'Parent Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Parent ' + ( f.singular_label || 'Item' ) ), help: __( 'Label for hierarchical taxonomies.', 'nexter-extension' ) },
	{ key: 'parent_item_colon', label: __( 'Parent Item (colon)', 'nexter-extension' ), placeholder: ( f ) => ( 'Parent ' + ( f.singular_label || 'Item' ) + ':' ), help: __( 'Label with colon for parent.', 'nexter-extension' ) },
	{ key: 'new_item_name', label: __( 'New Item Name', 'nexter-extension' ), placeholder: ( f ) => ( 'New ' + ( f.singular_label || 'Item' ) + ' Name' ), help: __( 'Label for the New Item name field.', 'nexter-extension' ) },
	{ key: 'add_new_item', label: __( 'Add New Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Add New ' + ( f.singular_label || 'Item' ) ), help: __( 'Label for Add New button.', 'nexter-extension' ) },
	{ key: 'edit_item', label: __( 'Edit Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Edit ' + ( f.singular_label || 'Item' ) ), help: __( 'Label when editing an item.', 'nexter-extension' ) },
	{ key: 'update_item', label: __( 'Update Item', 'nexter-extension' ), placeholder: ( f ) => ( 'Update ' + ( f.singular_label || 'Item' ) ), help: __( 'Label for Update button.', 'nexter-extension' ) },
	{ key: 'view_item', label: __( 'View Item', 'nexter-extension' ), placeholder: ( f ) => ( 'View ' + ( f.singular_label || 'Item' ) ), help: __( 'Label to view a single item.', 'nexter-extension' ) },
	{ key: 'separate_items_with_commas', label: __( 'Separate Items with commas', 'nexter-extension' ), placeholder: __( 'Separate items with commas', 'nexter-extension' ), help: __( 'Label for the separate-by-comma helper.', 'nexter-extension' ) },
	{ key: 'add_or_remove_items', label: __( 'Add or Remove Items', 'nexter-extension' ), placeholder: __( 'Add or remove items', 'nexter-extension' ), help: __( 'Label for add/remove in meta box.', 'nexter-extension' ) },
	{ key: 'choose_from_most_used', label: __( 'Choose From Most Used', 'nexter-extension' ), placeholder: __( 'Choose from the most used items', 'nexter-extension' ), help: __( 'Label for the most used list.', 'nexter-extension' ) },
	{ key: 'popular_items', label: __( 'Popular Items', 'nexter-extension' ), placeholder: __( 'Popular Items', 'nexter-extension' ), help: __( 'Label for popular items.', 'nexter-extension' ) },
	{ key: 'search_items', label: __( 'Search Items', 'nexter-extension' ), placeholder: ( f ) => ( 'Search ' + ( f.label || 'Items' ) ), help: __( 'Label for the search field.', 'nexter-extension' ) },
	{ key: 'not_found', label: __( 'Not Found', 'nexter-extension' ), placeholder: ( f ) => ( 'No ' + ( f.label || 'items' ).toLowerCase() + ' found.' ), help: __( 'Shown when no items are found.', 'nexter-extension' ) },
	{ key: 'no_terms', label: __( 'No items', 'nexter-extension' ), placeholder: ( f ) => ( 'No ' + ( f.label || 'items' ).toLowerCase() ), help: __( 'Label when there are no terms.', 'nexter-extension' ) },
	{ key: 'items_list', label: __( 'Items list', 'nexter-extension' ), placeholder: ( f ) => ( ( f.label || 'Items' ) + ' list' ), help: __( 'Label for the table hidden heading.', 'nexter-extension' ) },
	{ key: 'items_list_navigation', label: __( 'Items list navigation', 'nexter-extension' ), placeholder: ( f ) => ( ( f.label || 'Items' ) + ' list navigation' ), help: __( 'Label for the table pagination.', 'nexter-extension' ) },
];

const TAX_SETTINGS_TABS = [
	{ value: 'general', label: __( 'General', 'nexter-extension' ) },
	{ value: 'labels', label: __( 'Labels', 'nexter-extension' ) },
	{ value: 'visibility', label: __( 'Visibility', 'nexter-extension' ) },
	{ value: 'query', label: __( 'Query', 'nexter-extension' ) },
	{ value: 'permalinks', label: __( 'Permalinks', 'nexter-extension' ) },
	{ value: 'capabilities', label: __( 'Capabilities', 'nexter-extension' ) },
	{ value: 'rest', label: __( 'REST API', 'nexter-extension' ) },
];

const TAX_VISIBILITY_OPTIONS = [
	{ key: 'public', label: __( 'Public', 'nexter-extension' ), help: __( 'Visible on the frontend and in the admin.', 'nexter-extension' ), getChecked: ( f ) => f.public !== false },
	{ key: 'show_ui', label: __( 'Show UI', 'nexter-extension' ), help: __( 'Show the taxonomy in the admin UI.', 'nexter-extension' ), getChecked: ( f ) => f.show_ui !== false },
	{ key: 'show_admin_column', label: __( 'Show Admin Column', 'nexter-extension' ), help: __( 'Show a column in the post type list table.', 'nexter-extension' ), getChecked: ( f ) => f.show_admin_column !== false },
	{ key: 'show_tag_cloud', label: __( 'Show Tag Cloud', 'nexter-extension' ), help: __( 'Show in the Tag Cloud widget.', 'nexter-extension' ), getChecked: ( f ) => f.show_tag_cloud !== false },
	{ key: 'show_in_nav_menus', label: __( 'Show in Navigation Menus', 'nexter-extension' ), help: __( 'Allow this taxonomy in Appearance → Menus.', 'nexter-extension' ), getChecked: ( f ) => f.show_in_nav_menus !== false },
];

function TaxonomyForm( { form, update, settingsTab, setSettingsTab, errors = {} } ) {
	const [ advancedSettingsCollapsed, setAdvancedSettingsCollapsed ] = useState( false );
	const labelsAutoGeneratedRef = React.useRef( false );
	const singularTouchedRef = React.useRef( false );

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

		const generated = generateTaxonomyLabels( singular, plural );
		if ( Object.keys( generated ).length === 0 ) return;

		update( 'labels', generated );
		labelsAutoGeneratedRef.current = true;
	};

	const handleSingularBlur = () => {
		const currentKey = ( form.taxonomy_key || '' ).trim();
		if ( currentKey !== '' ) return;
		const singular = ( form.singular_label || '' ).trim();
		if ( ! singular ) return;
		const generated = labelToKey( singular, { max: 32, allowDigits: true } );
		if ( generated ) update( 'taxonomy_key', generated );
	};

	const handlePluralBlur = () => {
		// Suggest a singular from the plural while the user has not typed one.
		if ( ! singularTouchedRef.current && ! ( form.singular_label || '' ).trim() ) {
			const guess = guessSingular( form.label );
			if ( guess ) {
				update( 'singular_label', guess );
				if ( ! ( form.taxonomy_key || '' ).trim() ) {
					const key = labelToKey( guess, { max: 32, allowDigits: true } );
					if ( key ) update( 'taxonomy_key', key );
				}
			}
		}
		maybeAutoGenerateLabelsOnce();
	};

	const handleSingularBlurAndLabels = () => {
		handleSingularBlur();
		maybeAutoGenerateLabelsOnce();
	};

	const advancedEnabled = form.advanced_settings_enabled !== false;

	return (
		<Container direction="column" gap="20" className="nxt_cf_w100">
			{ /* Identity */ }
			<Container direction="column" className="nxt_cf_card" gap="20">
				<Container containerType="grid" cols={ { lg: 2, md: 1, sm: 1 } } gap="20">
					<TextField
						label={ __( 'Name (Plural)', 'nexter-extension' ) }
						tooltip={ __( 'Plural name for the taxonomy.', 'nexter-extension' ) }
						value={ form.label }
						onChange={ ( v ) => update( 'label', v ) }
						maxLength={ 50 }
						onBlur={ handlePluralBlur }
						placeholder={ __( 'Genres', 'nexter-extension' ) }
						error={ errors.label }
						required
						id="nxt-ct-tax-field-label"
					/>
					<TextField
						label={ __( 'Name (Singular)', 'nexter-extension' ) }
						tooltip={ __( 'Singular name for the taxonomy.', 'nexter-extension' ) }
						value={ form.singular_label }
						onChange={ ( v ) => { singularTouchedRef.current = true; update( 'singular_label', v ); } }
						maxLength={ 50 }
						onBlur={ handleSingularBlurAndLabels }
						placeholder={ __( 'Genre', 'nexter-extension' ) }
						error={ errors.singular_label }
						id="nxt-ct-tax-field-singular_label"
					/>
				</Container>
				<Container containerType="grid" cols={ { lg: 2, md: 1, sm: 1 } } gap="20">
					<TextField
						label={ __( 'Taxonomy Key', 'nexter-extension' ) }
						tooltip={ __( 'Lowercase letters, underscores and dashes only. Max 32 characters.', 'nexter-extension' ) }
						value={ form.taxonomy_key }
						onChange={ ( v ) => update( 'taxonomy_key', sanitizeTaxKeyInput( v ) ) }
						placeholder={ __( 'genre', 'nexter-extension' ) }
						error={ errors.taxonomy_key || reservedKeyMessage( 'taxonomy', form.taxonomy_key ) }
						required
						id="nxt-ct-tax-field-taxonomy_key"
					/>
					<Field
						label={ __( 'Post Type(s)', 'nexter-extension' ) }
						tooltip={ __( 'Post types this taxonomy is linked to. Select one or more.', 'nexter-extension' ) }
						htmlFor="nxt-ct-tax-object_type"
						hint={ __( 'Post types this taxonomy is linked to (e.g. post, page, or custom post type).', 'nexter-extension' ) }
						className="nxt_cf_w100"
					>
						<MultiSelect
							options={ config.postTypesList || [] }
							value={ Array.isArray( form.object_type ) ? form.object_type : [] }
							onChange={ ( v ) => update( 'object_type', v ) }
							id="nxt-ct-tax-object_type"
							placeholder={ __( 'Select post types…', 'nexter-extension' ) }
						/>
					</Field>
				</Container>
			</Container>

			{ /* Structure */ }
			<Container direction="column" className="nxt_cf_section">
				<Container align="center" gap="sm" className="nxt_cf_sechead">
					<span className="nxt_cf_heading">{ __( 'Structure', 'nexter-extension' ) }</span>
					<Tooltip content={ __( 'How this taxonomy behaves and where it appears.', 'nexter-extension' ) } position="top"/>
				</Container>
				<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20" className="nxt_cf_pad">
					<FormToggleRow
						label={ __( 'Public', 'nexter-extension' ) }
						help={ __( 'Publish this taxonomy: it gets URLs on the site and a dashboard entry.', 'nexter-extension' ) }
						checked={ form.public !== false }
						onChange={ ( v ) => update( 'public', v ) }
						layout="card"
					/>
					<FormToggleRow
						label={ __( 'Hierarchical', 'nexter-extension' ) }
						help={ __( 'Like categories: parent/child. Non-hierarchical is like tags.', 'nexter-extension' ) }
						checked={ !! form.hierarchical }
						onChange={ ( v ) => update( 'hierarchical', v ) }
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
					className={ advancedEnabled ? 'nxt_cf_sechead' : 'nxt_cf_pad' }
				>
					<Container align="center" gap="sm">
						<span className="nxt_cf_heading">{ __( 'Advanced Settings', 'nexter-extension' ) }</span>
						<Tooltip content={ __( 'Configure labels, visibility, query, permalinks, capabilities and REST API. Turn off to use WordPress defaults.', 'nexter-extension' ) } position="top" />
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
								aria-controls="nxt-ct-tax-advanced-settings-content"
								aria-label={ advancedSettingsCollapsed ? __( 'Expand', 'nexter-extension' ) : __( 'Collapse', 'nexter-extension' ) }
								
							>
								<ChevronIcon open={ ! advancedSettingsCollapsed } />
							</Button>
						) }
					</Container>
				</Container>

				{ ! advancedEnabled && (
					<Container className="nxt_cf_pad">
						<span className="nx-muted">
							{ __( 'WordPress defaults apply: the taxonomy is not exposed in the REST API, shows no admin column, uses the taxonomy key as its permalink slug, maps no custom capabilities and creates no default term. Turn Advanced Settings on to configure these.', 'nexter-extension' ) }
						</span>
					</Container>
				) }

				{ advancedEnabled && ! advancedSettingsCollapsed && (
					<Container id="nxt-ct-tax-advanced-settings-content" direction="column" gap="20" className="nxt_cf_pad">
						<Container role="tablist" align="center" gap="sm" wrap="wrap">
							{ TAX_SETTINGS_TABS.map( ( tab ) => {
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

						<div role="tabpanel">
							{ settingsTab === 'general' && (
								<Container direction="column" gap="20">
									<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
										<FormToggleRow
											label={ __( 'Sort Terms', 'nexter-extension' ) }
											help={ __( "Remember the order terms are assigned in, instead of ordering them by name. Off by default, matching WordPress — turning it on stores an extra sort position for every term you assign.", 'nexter-extension' ) }
											checked={ !! form.sort }
											onChange={ ( v ) => update( 'sort', v ) }
											layout="card"
										/>
										<FormToggleRow
											label={ __( 'Default Term', 'nexter-extension' ) }
											help={ __( 'Adds one permanent term that cannot be removed. New items are not filed under it automatically.', 'nexter-extension' ) }
											checked={ !! form.default_term_enabled }
											onChange={ ( v ) => update( 'default_term_enabled', v ) }
											layout="card"
										/>
									</Container>
									{ form.default_term_enabled && (
										<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
											<TextField
												label={ __( 'Term Name', 'nexter-extension' ) }
												value={ ( form.default_term && form.default_term.name ) || '' }
												onChange={ ( v ) => update( 'default_term', { ...( form.default_term || {} ), name: v } ) }
												help={ __( 'Wording for that permanent term.', 'nexter-extension' ) }
												id="nxt-ct-tax-field-default_term_name"
												required
											/>
											<TextField
												label={ __( 'Term Slug', 'nexter-extension' ) }
												value={ ( form.default_term && form.default_term.slug ) || '' }
												onChange={ ( v ) => update( 'default_term', { ...( form.default_term || {} ), slug: v } ) }
												help={ __( 'No spaces. Join words with an underscore or a dash.', 'nexter-extension' ) }
												id="nxt-ct-tax-field-default_term_slug"
											/>
											<TextField
												label={ __( 'Term Description', 'nexter-extension' ) }
												value={ ( form.default_term && form.default_term.description ) || '' }
												onChange={ ( v ) => update( 'default_term', { ...( form.default_term || {} ), description: v } ) }
												help={ __( 'Internal note about this term. Never shown to visitors.', 'nexter-extension' ) }
												id="nxt-ct-tax-field-default_term_description"
											/>
										</Container>
									) }
									<TextField
										label={ __( 'Description', 'nexter-extension' ) }
										value={ form.description || '' }
										onChange={ ( v ) => update( 'description', v ) }
										help={ __( 'Internal note about what this taxonomy groups. Never shown to visitors.', 'nexter-extension' ) }
										multiline={ 3 }
										id="nxt-ct-tax-field-description"
									/>
								</Container>
							) }

							{ settingsTab === 'labels' && (
								<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
									{ TAX_LABELS_FIELDS.map( ( { key, label: labelText, placeholder, help } ) => (
										<TextField
											key={ key }
											label={ labelText }
											value={ form.labels?.[ key ] || '' }
											onChange={ ( v ) => update( 'labels', { ...form.labels, [ key ]: v } ) }
											placeholder={ typeof placeholder === 'function' ? placeholder( form ) : placeholder }
											help={ help }
											id={ `nxt-ct-tax-labels-${ key }` }
										/>
									) ) }
								</Container>
							) }

							{ settingsTab === 'visibility' && (
								<Container containerType="grid" cols={ { lg: 3, md: 2, sm: 1 } } gap="20">
									{ TAX_VISIBILITY_OPTIONS.map( ( option ) => (
										<FormToggleRow
											key={ option.key }
											label={ option.label }
											help={ option.help }
											checked={ option.getChecked( form ) }
											onChange={ ( v ) => update( option.key, v ) }
											layout="card"
										/>
									) ) }
								</Container>
							) }

							{ settingsTab === 'query' && (
								<Container direction="column" gap="20">
									<FormToggleRow
										label={ __( 'Query', 'nexter-extension' ) }
										help={ __( 'Enable query var for this taxonomy (e.g. ?genre=action).', 'nexter-extension' ) }
										checked={ form.query_var !== false }
										onChange={ ( v ) => update( 'query_var', v ) }
										layout="card"
									/>
									<TextField
										label={ __( 'Custom Query', 'nexter-extension' ) }
										value={ form.query_var_string || '' }
										onChange={ ( v ) => update( 'query_var_string', v ) }
										placeholder={ form.taxonomy_key || 'genre' }
										help={ __( 'Custom query var name. Leave blank to use taxonomy key.', 'nexter-extension' ) }
										id="nxt-ct-tax-field-query_var_string"
										disabled={ form.query_var === false }
									/>
								</Container>
							) }

							{ settingsTab === 'permalinks' && (
								<Container direction="column" gap="20">
									<FormToggleRow
										label={ __( 'Permalink Rewrite', 'nexter-extension' ) }
										help={ __( 'Use pretty permalinks for this taxonomy.', 'nexter-extension' ) }
										checked={ form.rewrite !== false }
										onChange={ ( v ) => update( 'rewrite', v ) }
										layout="card"
									/>
									<TextField
										label={ __( 'URL Slug', 'nexter-extension' ) }
										value={ form.rewrite_slug || '' }
										onChange={ ( v ) => update( 'rewrite_slug', v ) }
										placeholder={ form.taxonomy_key || 'genre' }
										help={ `${ __( 'URL slug for archive. Leave blank to use taxonomy key.', 'nexter-extension' ) } ${ permalinkPreview( {
											slug: form.rewrite_slug,
											fallback: form.taxonomy_key,
											rewrite: form.rewrite !== false,
											// register_taxonomy() is always given with_front => false here.
											withFront: false,
											queryVar: 'taxonomy',
										} ) }` }
										id="nxt-ct-tax-field-rewrite_slug"
										disabled={ form.rewrite === false }
									/>
									<FormToggleRow
										label={ __( 'Hierarchical URL Slug', 'nexter-extension' ) }
										help={ __( 'Use hierarchical URLs (e.g. /parent/child/).', 'nexter-extension' ) }
										checked={ !! form.rewrite_hierarchical }
										onChange={ ( v ) => update( 'rewrite_hierarchical', v ) }
										layout="card"
									/>
								</Container>
							) }

							{ settingsTab === 'capabilities' && (
								<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
									<TextField
										label={ __( 'Edit Terms', 'nexter-extension' ) }
										value={ form.capabilities?.edit_terms || '' }
										onChange={ ( v ) => update( 'capabilities', { ...form.capabilities, edit_terms: v } ) }
										placeholder="edit_terms"
										help={ __( 'Capability to edit terms. Leave blank for default.', 'nexter-extension' ) }
										id="nxt-ct-tax-cap-edit_terms"
									/>
									<TextField
										label={ __( 'Delete Terms', 'nexter-extension' ) }
										value={ form.capabilities?.delete_terms || '' }
										onChange={ ( v ) => update( 'capabilities', { ...form.capabilities, delete_terms: v } ) }
										placeholder="delete_terms"
										help={ __( 'Capability to delete terms.', 'nexter-extension' ) }
										id="nxt-ct-tax-cap-delete_terms"
									/>
									<TextField
										label={ __( 'Manage Terms', 'nexter-extension' ) }
										value={ form.capabilities?.manage_terms || '' }
										onChange={ ( v ) => update( 'capabilities', { ...form.capabilities, manage_terms: v } ) }
										placeholder="manage_terms"
										help={ __( 'Capability to manage terms.', 'nexter-extension' ) }
										id="nxt-ct-tax-cap-manage_terms"
									/>
									<TextField
										label={ __( 'Assign Terms', 'nexter-extension' ) }
										value={ form.capabilities?.assign_terms || '' }
										onChange={ ( v ) => update( 'capabilities', { ...form.capabilities, assign_terms: v } ) }
										placeholder="assign_terms"
										help={ __( 'Capability to assign terms to posts.', 'nexter-extension' ) }
										id="nxt-ct-tax-cap-assign_terms"
									/>
								</Container>
							) }

							{ settingsTab === 'rest' && (
								<Container direction="column" gap="20">
									<FormToggleRow
										label={ __( 'Show in Rest', 'nexter-extension' ) }
										help={ __( 'Expose this taxonomy in the REST API. Defaults to the Public setting — a private taxonomy stays out of the REST API unless you turn this on.', 'nexter-extension' ) }
										checked={ form.show_in_rest == null ? form.public !== false : form.show_in_rest !== false }
										onChange={ ( v ) => update( 'show_in_rest', v ) }
										layout="card"
									/>
									{ ( form.show_in_rest == null ? form.public !== false : form.show_in_rest !== false ) && (
										<Container containerType="grid" cols={ { md: 2, sm: 1 } } gap="20">
											<TextField
												label={ __( 'Rest Base', 'nexter-extension' ) }
												value={ form.rest_base || '' }
												onChange={ ( v ) => update( 'rest_base', v ) }
												placeholder={ form.taxonomy_key || 'genre' }
												help={ __( 'REST API base path. Leave blank to use taxonomy key.', 'nexter-extension' ) }
												id="nxt-ct-tax-field-rest_base"
											/>
											<TextField
												label={ __( 'Rest Controller Class', 'nexter-extension' ) }
												value={ form.rest_controller_class || '' }
												onChange={ ( v ) => update( 'rest_controller_class', v ) }
												placeholder="WP_REST_Terms_Controller"
												help={ __( 'Custom REST controller class. Leave blank for default.', 'nexter-extension' ) }
												id="nxt-ct-tax-field-rest_controller_class"
											/>
										</Container>
									) }
								</Container>
							) }
						</div>
					</Container>
				) }
			</Container>
		</Container>
	);
}

export default memo( TaxonomyForm );
