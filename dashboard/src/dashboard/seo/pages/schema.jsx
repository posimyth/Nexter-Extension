/**
 * SEO - On-Page - Schema.
 *
 * Structured data, in two lists: site-wide schema that goes on every page
 * (organization, website) and page-specific schema that goes on the pages its
 * conditions match (article, FAQ, product). Adding, editing a schema's fields
 * and setting where it shows all open in the side panel beside the lists, so
 * the list stays in view while one entry is worked on.
 *
 * Edits collect in the page and go to the server together from the save bar.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import NxButton from '../../../components/nx-button';
import NxSidePanel from '../../../components/nx-side-panel';
import { NxIcon } from '../../../components/nx-ui-icons';
import { NxSaveBar } from '../../../components/nx-settings';
import { NxEmpty, NxConfirm, NxSkeletonRows } from '../../../components/nx-feedback';
import { NxTableCard, NxTable, NxSearch } from '../../../components/nx-data-table';
import { NxField } from '../../../components/nx-form';
import { NxPanelGroup, NxChoiceList } from '../../../components/nx-panel';
import { Alert, Spinner } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { seoConfig } from '../seo-state';
import { getSchema, saveSchema, fetchSchemaConditionsMarkup } from '../seo-api';
import SchemaField from '../parts/schema-fields';
import {
	PAGE_SPECIFIC_SCHEMA_TYPES,
	bucketForSchemaType,
	buildSchemaVariableOptions,
	buildInitialFieldsForSchemaType,
	getFieldDefsForItem,
	newSchemaId,
	flattenRuleOptions,
	formatConditionSummary,
	mergeSchemaRuleLists,
} from '../parts/schema-model';

const BUCKETS = {
	site_wide: {
		title: __( 'Site-wide schema', 'nexter-extension' ),
		description: __( 'Added to every page - usually who runs the site and the website itself.', 'nexter-extension' ),
		empty: __( 'No site-wide schema yet', 'nexter-extension' ),
		emptyHint: __( 'Add Organization or Person so search engines know who is behind the site.', 'nexter-extension' ),
	},
	page_specific: {
		title: __( 'Page-specific schema', 'nexter-extension' ),
		description: __( 'Added to the pages that match its conditions - articles, FAQs, products, events.', 'nexter-extension' ),
		empty: __( 'No page-specific schema yet', 'nexter-extension' ),
		emptyHint: __( 'Add Article for posts, or FAQ and HowTo for the pages that answer questions.', 'nexter-extension' ),
	},
};

/* ---- Lists --------------------------------------------------------------- */

const SchemaList = ( { bucket, rows, types, ruleRows, onAdd, onEdit, onConditions, onRemove } ) => {
	const meta = BUCKETS[ bucket ];
	const columns = [
		{
			key: 'title',
			label: __( 'Schema', 'nexter-extension' ),
			render: ( row ) => (
				<span className="nxt_table__primary">
					<strong>{ row.title || row.type }</strong>
					<span className="nxt_table__sub">{ types[ row.type ] || row.type }</span>
				</span>
			),
		},
		{
			key: 'cond',
			label: __( 'Shows on', 'nexter-extension' ),
			render: ( row ) => (
				<span className="nxt_schema_cond">
					<span className="nxt_schema_cond__text">{ formatConditionSummary( row, ruleRows ) }</span>
					<NxButton size="xs" variant="ghost" onClick={ () => onConditions( row ) } data-nxt-panel-keep>
						{ __( 'Change', 'nexter-extension' ) }
					</NxButton>
				</span>
			),
		},
		{
			key: 'actions',
			label: <span className="screen-reader-text">{ __( 'Actions', 'nexter-extension' ) }</span>,
			align: 'right',
			width: '96px',
			render: ( row ) => (
				<span className="nxt_table__rowactions">
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ () => onEdit( row ) } data-nxt-panel-keep
						aria-label={ sprintf( /* translators: %s: item name */ __( 'Edit %s', 'nexter-extension' ), row.title || row.type ) }>
						<NxIcon.edit size={ 16 } />
					</button>
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ () => onRemove( row ) }
						aria-label={ sprintf( /* translators: %s: item name */ __( 'Delete %s', 'nexter-extension' ), row.title || row.type ) }>
						<NxIcon.trash size={ 16 } />
					</button>
				</span>
			),
		},
	];

	return (
		<section className="nxt_settings">
			<div className="nxt_settings__head">
				<div className="nxt_settings__heading">
					<h4 className="nxt_settings__title">{ meta.title }</h4>
					<p className="nxt_settings__desc">{ meta.description }</p>
				</div>
			</div>
			<NxTableCard>
				<NxTable
					columns={ columns }
					rows={ rows }
					caption={ meta.title }
					empty={
						<NxEmpty
							compact
							icon={ <NxIcon.code size={ 20 } /> }
							title={ meta.empty }
							description={ meta.emptyHint }
							actions={ <NxButton size="sm" icon={ <NxIcon.plus size={ 16 } /> } onClick={ onAdd } data-nxt-panel-keep>{ __( 'Add schema', 'nexter-extension' ) }</NxButton> }
						/>
					}
				/>
			</NxTableCard>
		</section>
	);
};

/* ---- Add panel ------------------------------------------------------------ */

const AddPanel = ( { open, types, onClose, onAdd } ) => {
	const [ query, setQuery ] = useState( '' );
	const [ choice, setChoice ] = useState( '' );
	const woo = !! seoConfig()?.isWooCommerceActive;

	useEffect( () => {
		if ( open ) {
			setQuery( '' );
			setChoice( '' );
		}
	}, [ open ] );

	const groups = useMemo( () => {
		const q = query.trim().toLowerCase();
		const list = Object.entries( types )
			.map( ( [ value, label ] ) => ( { value, label } ) )
			.filter( ( o ) => woo || 'Product' !== o.value )
			.filter( ( o ) => ! q || `${ o.label } ${ o.value }`.toLowerCase().includes( q ) )
			.sort( ( a, b ) => String( a.label ).localeCompare( String( b.label ) ) );
		return [
			{ id: 'page', label: __( 'Page-specific', 'nexter-extension' ), items: list.filter( ( o ) => PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ) },
			{ id: 'site', label: __( 'Site-wide', 'nexter-extension' ), items: list.filter( ( o ) => ! PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ) },
		].filter( ( g ) => g.items.length );
	}, [ types, query, woo ] );

	return (
		<NxSidePanel
			open={ open }
			title={ __( 'Add schema', 'nexter-extension' ) }
			byline={ __( 'Pick what this markup describes. You fill in its details next.', 'nexter-extension' ) }
			onClose={ onClose }
			footer={
				<>
					<NxButton size="sm" onClick={ onClose }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton size="sm" variant="primary" disabled={ ! choice } onClick={ () => onAdd( choice ) }>{ __( 'Continue', 'nexter-extension' ) }</NxButton>
				</>
			}
		>
			<div className="nxt_panel_stack">
				<NxSearch value={ query } onChange={ setQuery } placeholder={ __( 'Search schema types', 'nexter-extension' ) } className="nxt_search--block" />
				{ ! groups.length && <p className="nx-hint">{ __( 'No schema type matches that.', 'nexter-extension' ) }</p> }
				{ groups.map( ( g ) => (
					<NxPanelGroup key={ g.id } title={ g.label }>
						<NxChoiceList
							name="nxt-schema-type"
							ariaLabel={ g.label }
							value={ choice }
							onChange={ setChoice }
							options={ g.items }
						/>
					</NxPanelGroup>
				) ) }
			</div>
		</NxSidePanel>
	);
};

/* ---- Conditions panel ----------------------------------------------------
   The include/exclude pickers are server-rendered (the same markup the Theme
   Builder uses) and enhanced with select2, which searches posts over AJAX. The
   design system has no async multi-select yet, so this keeps that control. */

const useSelect2 = ( root, active, contentKey ) => {
	useEffect( () => {
		if ( ! active ) return undefined;
		const el = root.current;
		const jq = window.jQuery;
		if ( ! el || ! jq || ! jq.fn || ! jq.fn.select2 ) return undefined;
		const ajaxUrl = window.ajaxurl || seoConfig()?.ajaxUrl;
		let detach = () => {};

		/* dropdownParent is document.body, not the panel: .nxt_panel animates its slide-in with a
		   CSS transform, and a transformed ancestor becomes the containing block for an absolutely
		   positioned descendant. select2's own position math does not account for that, so a
		   dropdown parented to the panel opened off-screen (its offset calculated as if no
		   transform existed) instead of under the field that opened it. body has no transform, so
		   position math there is the coordinate system select2 actually expects. */
		const timer = setTimeout( () => {
			const main = ( sel, placeholder ) => {
				const s = el.querySelector( sel );
				if ( ! s ) return;
				if ( jq( s ).hasClass( 'select2-hidden-accessible' ) ) jq( s ).select2( 'destroy' );
				jq( s ).select2( { dropdownCssClass: 'nxt-builder-select', placeholder, allowClear: true, width: '100%', dropdownParent: jq( document.body ), closeOnSelect: false } );
			};
			main( '#nxt-seo-schema-include-rules', __( 'Where to add this schema', 'nexter-extension' ) );
			main( '#nxt-seo-schema-exclude-rules', __( 'Where to leave it out', 'nexter-extension' ) );

			const specific = ( sel ) => {
				const s = el.querySelector( sel );
				if ( ! s ) return;
				if ( jq( s ).hasClass( 'select2-hidden-accessible' ) ) jq( s ).select2( 'destroy' );
				jq( s ).select2( {
					dropdownCssClass: 'nxt-builder-select nxt-seo-schema-select2-dd',
					width: '100%',
					dropdownParent: jq( document.body ),
					minimumInputLength: 2,
					ajax: {
						url: ajaxUrl,
						dataType: 'json',
						method: 'post',
						delay: 250,
						cache: true,
						data: ( p ) => ( { q: p.term || '', page: p.page || 1, action: 'nexter_get_particular_posts_query' } ),
						processResults: ( data ) => ( { results: Array.isArray( data ) ? data : [] } ),
					},
				} );
			};
			specific( '#nxt-seo-schema-include-specific' );
			specific( '#nxt-seo-schema-exclude-specific' );

			/* "Particular posts" reveals the post picker under its list. */
			const sync = () => {
				[ 'include', 'exclude' ].forEach( ( b ) => {
					const wrap = el.querySelector( `[data-nxt-seo-specific-bucket="${ b }"]` );
					const m = el.querySelector( `#nxt-seo-schema-${ b }-rules` );
					if ( ! wrap || ! m ) return;
					const v = jq( m ).val();
					const vals = Array.isArray( v ) ? v : ( v ? [ v ] : [] );
					wrap.classList.toggle( 'active', vals.includes( 'particular-post' ) );
				} );
			};
			sync();
			const mains = el.querySelectorAll( '#nxt-seo-schema-include-rules, #nxt-seo-schema-exclude-rules' );
			const ev = 'change select2:select select2:unselect select2:clear';
			mains.forEach( ( m ) => jq( m ).on( ev, sync ) );
			detach = () => mains.forEach( ( m ) => jq( m ).off( ev, sync ) );
		}, 0 );

		return () => {
			clearTimeout( timer );
			detach();
			el.querySelectorAll( '.nxt-seo-schema-cond-select, .nxt-seo-schema-specific-select' ).forEach( ( s ) => {
				if ( jq( s ).hasClass( 'select2-hidden-accessible' ) ) jq( s ).select2( 'destroy' );
			} );
		};
	}, [ root, active, contentKey ] );
};

const ConditionsPanel = ( { state, onClose, onApply } ) => {
	const root = useRef( null );
	/* contentKey: each row's conditions are fetched separately and swapped in via
	   dangerouslySetInnerHTML, which React does not diff - without a key that
	   changes per row, this effect (and its select2 destroy/reinit) never
	   re-runs on a row switch, leaving the previous row's select2 dropdown
	   orphaned outside root (it is portalled to .nxt_panel to escape clipping)
	   while a new, uninitialised one sits underneath it. */
	useSelect2( root, state.open && ! state.loading && !! state.html, `${ state.bucket }|${ state.rowId }` );

	return (
		<NxSidePanel
			open={ state.open }
			title={ __( 'Where it shows', 'nexter-extension' ) }
			byline={ __( 'Choose the pages that get this schema, and any to leave out.', 'nexter-extension' ) }
			onClose={ onClose }
			footer={
				<>
					<NxButton size="sm" onClick={ onClose }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton size="sm" variant="primary" disabled={ state.loading || !! state.error } onClick={ () => onApply( root.current ) }>{ __( 'Apply', 'nexter-extension' ) }</NxButton>
				</>
			}
		>
			{ state.loading && <div className="nxt_tablecard__state"><Spinner size="lg" /></div> }
			{ state.error && <Alert variant="danger">{ state.error }</Alert> }
			<div ref={ root } className="nxt_schema_conds" dangerouslySetInnerHTML={ { __html: state.html || '' } } />
		</NxSidePanel>
	);
};

/* ---- Screen ------------------------------------------------------------------ */

const Schema = () => {
	const { toast } = useSeo();
	const [ loading, setLoading ] = useState( true );
	const [ loadError, setLoadError ] = useState( null );
	const [ saving, setSaving ] = useState( false );
	const [ types, setTypes ] = useState( {} );
	const [ variables, setVariables ] = useState( {} );
	const [ rules, setRules ] = useState( {} );
	const [ defs, setDefs ] = useState( {} );
	const [ payload, setPayload ] = useState( { site_wide: [], page_specific: [] } );
	const [ savedJson, setSavedJson ] = useState( '' );

	const [ panel, setPanel ] = useState( null ); // 'add' | 'edit' | 'cond'
	const [ draft, setDraft ] = useState( null ); // { bucket, row }
	const [ cond, setCond ] = useState( { open: false, bucket: '', rowId: '', loading: false, error: '', html: '' } );
	const [ removing, setRemoving ] = useState( null ); // { bucket, row }

	const dirty = useMemo( () => !! savedJson && JSON.stringify( payload ) !== savedJson, [ payload, savedJson ] );
	const variableOptions = useMemo( () => buildSchemaVariableOptions( variables ), [ variables ] );
	const ruleRows = useMemo( () => flattenRuleOptions( rules ), [ rules ] );

	const load = useCallback( () => {
		setLoading( true );
		setLoadError( null );
		getSchema()
			.then( ( d ) => {
				setTypes( d.schema_types || {} );
				setVariables( d.schema_variables || {} );
				setRules( d.schema_rules || {} );
				setDefs( d.schema_field_definitions || {} );
				const s = d.schema || {};
				const next = {
					site_wide: Array.isArray( s.site_wide ) ? s.site_wide : [],
					page_specific: Array.isArray( s.page_specific ) ? s.page_specific : [],
				};
				setSavedJson( JSON.stringify( next ) );
				setPayload( next );
			} )
			.catch( ( e ) => setLoadError( e.message || String( e ) ) )
			.finally( () => setLoading( false ) );
	}, [] );

	useEffect( () => {
		load();
	}, [ load ] );

	/* Leaving the page with unsaved schema asks first. */
	useEffect( () => {
		if ( ! dirty ) return undefined;
		const onUnload = ( e ) => {
			e.preventDefault();
			e.returnValue = '';
		};
		window.addEventListener( 'beforeunload', onUnload );
		return () => window.removeEventListener( 'beforeunload', onUnload );
	}, [ dirty ] );

	const save = () => {
		setSaving( true );
		const json = JSON.stringify( payload );
		saveSchema( payload )
			.then( () => {
				setSavedJson( json );
				toast( { tone: 'success', title: __( 'Schema saved', 'nexter-extension' ) } );
			} )
			.catch( ( e ) => toast( {
				tone: 'error',
				title: __( 'Could not save schema', 'nexter-extension' ),
				body: e?.message || __( 'Check the schema details and try again.', 'nexter-extension' ),
				duration: 0,
			} ) )
			.finally( () => setSaving( false ) );
	};

	const discard = () => setPayload( JSON.parse( savedJson ) );

	const openEdit = ( bucket, row, isNew = false ) => {
		setDraft( { bucket, row: JSON.parse( JSON.stringify( row ) ), isNew } );
		setPanel( 'edit' );
	};

	const addType = ( type ) => {
		const bucket = bucketForSchemaType( type );
		let showOn = { rules: [ 'basic-singulars' ] };
		if ( 'site_wide' === bucket ) showOn = { rules: [ 'basic-global' ] };
		else if ( 'Product' === type ) showOn = { rules: [ 'product|all' ] };
		const row = {
			id: newSchemaId(),
			type,
			title: types[ type ] || type,
			enabled: true,
			fields: buildInitialFieldsForSchemaType( type, defs ),
			show_on: showOn,
			not_show_on: { rules: [] },
		};
		setPayload( ( p ) => ( { ...p, [ bucket ]: [ ...p[ bucket ], row ] } ) );
		openEdit( bucket, row, true );
	};

	const applyEdit = () => {
		if ( ! draft ) return;
		setPayload( ( p ) => ( { ...p, [ draft.bucket ]: p[ draft.bucket ].map( ( r ) => ( r.id === draft.row.id ? draft.row : r ) ) } ) );
		setPanel( null );
	};

	const openConditions = ( bucket, row ) => {
		const live = payload[ bucket ].find( ( r ) => r.id === row.id ) || row;
		setPanel( 'cond' );
		setCond( { open: true, bucket, rowId: row.id, loading: true, error: '', html: '' } );
		fetchSchemaConditionsMarkup( { show_on: { rules: [ ...( live.show_on?.rules || [] ) ] }, not_show_on: { rules: [ ...( live.not_show_on?.rules || [] ) ] } } )
			.then( ( d ) => setCond( ( c ) => ( { ...c, loading: false, html: 'string' === typeof d.html ? d.html : '' } ) ) )
			.catch( ( e ) => setCond( ( c ) => ( { ...c, loading: false, error: e?.message || __( 'Could not load the conditions.', 'nexter-extension' ) } ) ) );
	};

	const closePanel = () => {
		setPanel( null );
		setCond( ( c ) => ( { ...c, open: false } ) );
	};

	/* Cancelling the details of a schema that was only just added takes it
	   back off the list - nobody meant to keep an empty one. */
	const cancelEdit = () => {
		if ( draft?.isNew ) {
			setPayload( ( p ) => ( { ...p, [ draft.bucket ]: p[ draft.bucket ].filter( ( r ) => r.id !== draft.row.id ) } ) );
		}
		closePanel();
	};

	const applyConditions = ( root ) => {
		if ( root && cond.rowId ) {
			const show = mergeSchemaRuleLists( root, '#nxt-seo-schema-include-rules', '#nxt-seo-schema-include-specific' );
			const not = mergeSchemaRuleLists( root, '#nxt-seo-schema-exclude-rules', '#nxt-seo-schema-exclude-specific' );
			setPayload( ( p ) => ( {
				...p,
				[ cond.bucket ]: p[ cond.bucket ].map( ( r ) => ( r.id === cond.rowId ? { ...r, show_on: { rules: show }, not_show_on: { rules: not } } : r ) ),
			} ) );
		}
		closePanel();
	};

	const confirmRemove = () => {
		if ( ! removing ) return;
		setPayload( ( p ) => ( { ...p, [ removing.bucket ]: p[ removing.bucket ].filter( ( r ) => r.id !== removing.row.id ) } ) );
		setRemoving( null );
	};

	const draftDefs = draft ? getFieldDefsForItem( draft.row.type, defs, draft.row ) : [];

	const actions = (
		<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => setPanel( 'add' ) } disabled={ loading } data-nxt-panel-keep>
			{ __( 'Add schema', 'nexter-extension' ) }
		</NxButton>
	);

	return (
		<SeoPage actions={ actions }>
			{ loadError && <Alert variant="danger">{ loadError }</Alert> }

			{ loading
				? <><NxSkeletonRows rows={ 2 } /><NxSkeletonRows rows={ 2 } /></>
				: [ 'site_wide', 'page_specific' ].map( ( b ) => (
					<SchemaList
						key={ b }
						bucket={ b }
						rows={ payload[ b ] }
						types={ types }
						ruleRows={ ruleRows }
						onAdd={ () => setPanel( 'add' ) }
						onEdit={ ( row ) => openEdit( b, row ) }
						onConditions={ ( row ) => openConditions( b, row ) }
						onRemove={ ( row ) => setRemoving( { bucket: b, row } ) }
					/>
				) )
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />

			<AddPanel open={ 'add' === panel } types={ types } onClose={ closePanel } onAdd={ addType } />

			<NxSidePanel
				open={ 'edit' === panel && !! draft }
				wide
				title={ draft ? ( types[ draft.row.type ] || draft.row.type ) : '' }
				byline={ draft && BUCKETS[ draft.bucket ] ? BUCKETS[ draft.bucket ].title : '' }
				onClose={ cancelEdit }
				footer={
					<>
						<NxButton size="sm" onClick={ cancelEdit }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
						<NxButton size="sm" variant="primary" onClick={ applyEdit }>{ draft?.isNew ? __( 'Add', 'nexter-extension' ) : __( 'Apply', 'nexter-extension' ) }</NxButton>
					</>
				}
			>
				{ draft &&
					<div className="nxt_panel_stack">
						<NxPanelGroup>
							<NxField
								label={ __( 'Name', 'nexter-extension' ) }
								htmlFor="nxt-schema-name"
								hint={ __( 'Only you see this - it labels the schema in the list.', 'nexter-extension' ) }
							>
								<input
									id="nxt-schema-name"
									className="nx-input"
									value={ draft.row.title || '' }
									onChange={ ( e ) => setDraft( ( d ) => ( { ...d, row: { ...d.row, title: e.target.value } } ) ) }
								/>
							</NxField>
						</NxPanelGroup>
						<NxPanelGroup title={ __( 'Properties', 'nexter-extension' ) }>
							<p className="nx-hint">{ __( 'In any field with a + button, type @ or press + to insert a variable such as the post title or site URL.', 'nexter-extension' ) }</p>
							{ draftDefs.map( ( def ) => (
								<SchemaField
									key={ `${ def.key }${ def.subkey || '' }` }
									def={ def }
									fields={ draft.row.fields || {} }
									onFields={ ( fields ) => setDraft( ( d ) => ( { ...d, row: { ...d.row, fields } } ) ) }
									variables={ variables }
									variableOptions={ variableOptions }
								/>
							) ) }
						</NxPanelGroup>
					</div>
				}
			</NxSidePanel>

			<ConditionsPanel state={ { ...cond, open: 'cond' === panel } } onClose={ closePanel } onApply={ applyConditions } />

			<NxConfirm
				open={ !! removing }
				tone="danger"
				title={ removing ? sprintf( /* translators: %s: item name */ __( 'Delete “%s”?', 'nexter-extension' ), removing.row.title || removing.row.type ) : '' }
				body={ __( 'It comes off the list now and off your pages when you save.', 'nexter-extension' ) }
				confirmLabel={ __( 'Delete', 'nexter-extension' ) }
				onConfirm={ confirmRemove }
				onCancel={ () => setRemoving( null ) }
			/>
		</SeoPage>
	);
};

export default Schema;
