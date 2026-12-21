/**
 * Post editor – per-post schema list (same types/fields as Content SEO → Schema).
 *
 * @package Nexter_Extension
 */

import React, { useCallback, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { __ } from '../utils/i18n';
import { setSeoData } from '../store/seoStore';
import PostSchemaFieldModalBody from './PostSchemaFieldModal';
import { PAGE_SPECIFIC_SCHEMA_TYPES, newSchemaId, buildInitialFieldsForSchemaType } from '../sections/Schema';
import { Button, Container, Typography, Field, Dropdown, Modal, Alert, Segmented, ConfirmButton } from 'nexter-ui-component';

// Visually-hidden text so icon-only buttons still expose an accessible name to screen readers.
const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

function deepClone( x ) {
	try {
		return JSON.parse( JSON.stringify( x ) );
	} catch {
		return x;
	}
}

/**
 * Build the cache key for custom schema rows on the current edit surface so
 * toggling between "Use global defaults" and "Customize for this post" does
 * not discard unsaved rows the user just added.
 *
 * @param {Object} cfg    nxtContentSeoConfig
 * @param {number} postId Redux post id (0 for term surface).
 * @returns {string}
 */
function buildSchemaCacheKey( cfg, postId ) {
	if ( cfg && cfg.context === 'term' && cfg.termId && cfg.taxonomy ) {
		return `term:${ cfg.taxonomy }:${ cfg.termId }`;
	}
	return `post:${ postId || 0 }`;
}

function readSchemaCache( key ) {
	if ( typeof window === 'undefined' ) return null;
	const bag = window.__nxtSeoCustomSchemaCache;
	if ( ! bag || typeof bag !== 'object' ) return null;
	const cached = bag[ key ];
	return Array.isArray( cached ) ? cached : null;
}

function writeSchemaCache( key, rows ) {
	if ( typeof window === 'undefined' ) return;
	if ( ! window.__nxtSeoCustomSchemaCache || typeof window.__nxtSeoCustomSchemaCache !== 'object' ) {
		window.__nxtSeoCustomSchemaCache = {};
	}
	window.__nxtSeoCustomSchemaCache[ key ] = Array.isArray( rows ) ? deepClone( rows ) : [];
}

/** Flatten grouped schema options into a flat Dropdown options array (header + divider per group). */
function optionGroupsToDropdownOptions( groups ) {
	const out = [];
	( groups || [] ).forEach( ( group ) => {
		const opts = Array.isArray( group?.options ) ? group.options : [];
		if ( ! opts.length ) return;
		if ( out.length ) out.push( { divider: true } );
		if ( group.label ) out.push( { header: group.label } );
		opts.forEach( ( o ) => out.push( o ) );
	} );
	return out;
}

const IconEditPost = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="m10.95 3.07.66-.66a1.4 1.4 0 0 1 1.98 1.98l-.66.66m-1.98-1.98L6.51 7.51a2.64 2.64 0 0 0-.694 1.226l-.483 1.93 1.93-.482A2.64 2.64 0 0 0 8.49 9.49l4.44-4.44m-1.98-1.98 1.98 1.98" /><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="M12.667 9c0 2.191 0 3.287-.606 4.025q-.166.202-.37.37C10.955 14 9.859 14 7.668 14h-.334c-2.514 0-3.77 0-4.552-.781S2 11.18 2 8.666v-.333c0-2.192 0-3.287.605-4.025q.167-.203.37-.37c.738-.605 1.833-.605 4.025-.605" /></svg>
);

const IconTrashPost = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.33" d="m13 3.667-.413 6.683c-.106 1.708-.159 2.562-.586 3.176-.212.303-.484.56-.8.752-.64.389-1.495.389-3.206.389-1.713 0-2.57 0-3.209-.39a2.7 2.7 0 0 1-.8-.753c-.428-.615-.48-1.47-.583-3.18L3 3.667M2 3.666h12m-3.296 0-.455-.939c-.303-.623-.454-.935-.715-1.13a1.3 1.3 0 0 0-.183-.114c-.288-.15-.635-.15-1.328-.15-.71 0-1.066 0-1.36.156a1.3 1.3 0 0 0-.185.12c-.264.202-.41.525-.706 1.172l-.403.885M6.333 11V7M9.667 11V7" /></svg>
);

const IconPlusPost = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
		<line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
		<line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
	</svg>
);

const IconInfoPost = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
		<circle cx="12" cy="12" r="10" />
		<line x1="12" y1="11" x2="12" y2="17" strokeLinecap="round" />
		<circle cx="12" cy="7.5" r="0.9" fill="currentColor" stroke="none" />
	</svg>
);

export default function PostSchemaSection() {
	const dispatch = useDispatch();
	const postId = useSelector( ( s ) => s.seo.postId );
	const schemaPostCustom = useSelector( ( s ) => s.seo.schemaPostCustom );
	const schemaPostRows = useSelector( ( s ) => s.seo.schemaPostRows );
	const schemaInheritedRows = useSelector( ( s ) => s.seo.schemaInheritedRows );
	const types = useSelector( ( s ) => s.seo.schemaTypes );
	const variables = useSelector( ( s ) => s.seo.schemaVariables );
	const fieldDefinitions = useSelector( ( s ) => s.seo.schemaFieldDefinitions );

	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	const isTermSchema = cfg.context === 'term' && cfg.termId && cfg.taxonomy;
	const termIdNum = cfg.termId ? parseInt( cfg.termId, 10 ) : 0;
	const canMutateSchema = isTermSchema ? ( termIdNum > 0 && !! cfg.taxonomy ) : postId > 0;

	const [ addOpen, setAddOpen ] = useState( false );
	const [ addType, setAddType ] = useState( '' );
	const [ addError, setAddError ] = useState( '' );
	const [ editDraft, setEditDraft ] = useState( null );

	const schemaCacheKey = useMemo(
		() => buildSchemaCacheKey( cfg, postId ),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ cfg.context, cfg.termId, cfg.taxonomy, postId ]
	);

	const syncSchema = useCallback(
		( partial ) => {
			dispatch( setSeoData( partial ) );
		},
		[ dispatch ]
	);

	const pushRows = useCallback(
		( nextRows, forceCustom = true ) => {
			syncSchema( {
				schemaPostRows: nextRows,
				schemaPostCustom: forceCustom ? true : schemaPostCustom,
			} );
			if ( forceCustom ) {
				writeSchemaCache( schemaCacheKey, nextRows );
			}
		},
		[ syncSchema, schemaPostCustom, schemaCacheKey ]
	);

	const addSchemaOptionGroups = useMemo( () => {
		const list = Object.entries( types || {} ).map( ( [ value, label ] ) => ( { value, label } ) );
		const byLabel = ( a, b ) => String( a.label ).localeCompare( String( b.label ) );
		return [
			{
				label: __( 'Page Specific Schema', 'nexter-extension' ),
				options: list.filter( ( o ) => PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ).sort( byLabel ),
			},
			{
				label: __( 'Site Wide Schema', 'nexter-extension' ),
				options: list.filter( ( o ) => ! PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ).sort( byLabel ),
			},
		];
	}, [ types ] );

	const openAddModal = () => {
		setAddType( '' );
		setAddError( '' );
		setAddOpen( true );
	};

	const confirmAdd = () => {
		if ( ! addType ) {
			setAddError( __( 'Please select a schema type.', 'nexter-extension' ) );
			return;
		}
		setAddError( '' );
		const row = {
			id: newSchemaId(),
			type: addType,
			title: addType,
			enabled: true,
			fields: buildInitialFieldsForSchemaType( addType, fieldDefinitions ),
			show_on: { rules: [] },
			not_show_on: { rules: [] },
		};
		pushRows( [ ...( Array.isArray( schemaPostRows ) ? schemaPostRows : [] ), row ], true );
		setAddType( '' );
		setAddOpen( false );
		setEditDraft( deepClone( row ) );
	};

	const closeAddModal = () => {
		setAddOpen( false );
		setAddType( '' );
		setAddError( '' );
	};

	const removeRow = ( rowId ) => {
		const next = ( Array.isArray( schemaPostRows ) ? schemaPostRows : [] ).filter( ( r ) => r.id !== rowId );
		pushRows( next, true );
		if ( editDraft?.id === rowId ) {
			setEditDraft( null );
		}
	};

	const openEditModal = ( row ) => {
		setEditDraft( deepClone( row ) );
	};

	const useGlobalDefaults = () => {
		if ( schemaPostCustom && Array.isArray( schemaPostRows ) ) {
			writeSchemaCache( schemaCacheKey, schemaPostRows );
		}
		syncSchema( {
			schemaPostCustom: false,
			schemaPostRows: deepClone( schemaInheritedRows ),
		} );
		setEditDraft( null );
	};

	const customizeForPost = () => {
		const cached = readSchemaCache( schemaCacheKey );
		const nextRows = cached
			? deepClone( cached )
			: deepClone( Array.isArray( schemaPostRows ) ? schemaPostRows : schemaInheritedRows );
		syncSchema( {
			schemaPostCustom: true,
			schemaPostRows: nextRows,
		} );
		writeSchemaCache( schemaCacheKey, nextRows );
	};

	const patchEditDraft = useCallback( ( fn ) => {
		setEditDraft( ( d ) => ( d ? fn( d ) : d ) );
	}, [] );

	const applyEdit = () => {
		if ( ! editDraft ) return;
		const next = ( Array.isArray( schemaPostRows ) ? schemaPostRows : [] ).map( ( r ) =>
			r.id === editDraft.id ? editDraft : r
		);
		pushRows( next, true );
		setEditDraft( null );
	};

	const rows = Array.isArray( schemaPostRows ) ? schemaPostRows : [];

	const hintText = isTermSchema
		? ( schemaPostCustom
			? __( 'Custom JSON-LD for this term archive is stored in term meta and outputs on the taxonomy archive URL.', 'nexter-extension' )
			: __( 'Default schema types are shown below (WebSite, WebPage, Organization, SearchAction). Enable customization to save overrides for this term only.', 'nexter-extension' ) )
		: ( schemaPostCustom
			? __( 'Custom schema for this post is stored in post meta and overrides global page-specific rules.', 'nexter-extension' )
			: __( 'Using schema from Content SEO settings for this post. Turn on customization to save overrides.', 'nexter-extension' ) );

	return (
		<Container direction="column" gap="md">
			<Container gap="sm" align="start" className="nxp-bg-muted nxp-rounded-md nxp-p-12">
				<span className="nxp-text-faint nxp-pt-4" style={ { display: 'inline-flex', flexShrink: 0 } } aria-hidden="true">
					<IconInfoPost />
				</span>
				<p className="nxp-body">{ hintText }</p>
			</Container>

			<Segmented
				options={ [
					{ value: 'global', label: __( 'Use global defaults', 'nexter-extension' ) },
					{ value: 'custom', label: isTermSchema ? __( 'Customize for this term', 'nexter-extension' ) : __( 'Customize for this post', 'nexter-extension' ) },
				] }
				value={ schemaPostCustom ? 'custom' : 'global' }
				onChange={ ( v ) => ( v === 'custom' ? customizeForPost() : useGlobalDefaults() ) }
			/>

			{ ! schemaPostCustom && (
				<p className="nxp-body nxp-text-center">
					{ __( 'All schema use global settings', 'nexter-extension' ) }
				</p>
			) }

			{ schemaPostCustom && rows.length === 0 && (
				<Container direction="column" gap="md" align="center" className="nxp-text-center nxp-p-16">
					<p className="nxp-body nxp-text-center">
						{ __( 'No schema entries yet.', 'nexter-extension' ) }
					</p>
					<Button variant="primary" onClick={ openAddModal } disabled={ ! canMutateSchema }>
						<IconPlusPost />
						{ __( 'Add Schema', 'nexter-extension' ) }
					</Button>
				</Container>
			) }

			{ schemaPostCustom && rows.length > 0 && (
				<Container direction="column" gap="md">
					{ rows.map( ( row ) => {
						const typeLabel = types?.[ row.type ] || row.type;
						return (
							<Container
								key={ row.id }
								className="nxp-border nxp-rounded-md nxp-p-12 nxp-py-8"
								justify="between"
								align="center"
								gap="sm"
							>
								<div className="nxp-title-label">{ typeLabel }</div>
								<Container gap="xs" align="center">
									<Button
										variant="ghost"
										size="sm"
										icon
										onClick={ () => openEditModal( row ) }
										aria-label={ __( 'Edit schema', 'nexter-extension' ) }
										disabled={ ! canMutateSchema }
									>
										<IconEditPost />
									</Button>
									<ConfirmButton
										variant="link"
										size="sm"
										message={ __( 'Remove this schema?', 'nexter-extension' ) }
										confirmText={ __( 'Remove', 'nexter-extension' ) }
										cancelText={ __( 'Cancel', 'nexter-extension' ) }
										disabled={ ! canMutateSchema }
										onConfirm={ () => removeRow( row.id ) }
									>
										<IconTrashPost />
										<span style={ SR_ONLY }>{ __( 'Remove schema', 'nexter-extension' ) }</span>
									</ConfirmButton>
								</Container>
							</Container>
						);
					} ) }

					<div className='nxp-text-center'>
						<Button variant="primary" onClick={ openAddModal } disabled={ ! canMutateSchema }>
							<IconPlusPost />
							{ __( 'Add Schema', 'nexter-extension' ) }
						</Button>
					</div>
				</Container>
			) }

			<Modal
				open={ addOpen }
				onClose={ closeAddModal }
				title={ __( 'Add Schema', 'nexter-extension' ) }
				footer={
					<Container gap="sm" justify="end" className="nxp-w-full">
						<Button variant="secondary" onClick={ closeAddModal }>{ __( 'Cancel', 'nexter-extension' ) }</Button>
						<Button variant="primary" onClick={ confirmAdd }>{ __( 'Add Schema', 'nexter-extension' ) }</Button>
					</Container>
				}
				className='nxp-overflow-visible'
			>
				<Field label={ __( 'Choose Schema', 'nexter-extension' ) }>
					<Dropdown
						value={ addType }
						placeholder={ __( 'Select Schema Type', 'nexter-extension' ) }
						options={ optionGroupsToDropdownOptions( addSchemaOptionGroups ) }
						onChange={ ( val ) => {
							setAddType( val );
							if ( val ) setAddError( '' );
						} }
					/>
				</Field>
				{ addError && (
					<Alert variant="error" className="nxp-mt-2">{ addError }</Alert>
				) }
			</Modal>

			<Modal
				open={ !! editDraft }
				onClose={ () => setEditDraft( null ) }
				size="lg"
				title={ editDraft?.type }
				footer={
					<Container justify="end" className="nxp-w-full">
						<Button variant="primary" onClick={ applyEdit }>{ __( 'Save', 'nexter-extension' ) }</Button>
					</Container>
				}
			>
				{ editDraft && (
					<PostSchemaFieldModalBody
						draft={ editDraft }
						patchDraft={ patchEditDraft }
						variables={ variables }
						fieldDefinitions={ fieldDefinitions }
					/>
				) }
			</Modal>
		</Container>
	);
}
