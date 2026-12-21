/**
 * Content SEO – LLMs.txt generator settings.
 *
 * Mirrors every option consumed by class-seo-llms.php:
 *   • enable_llms_txt            – master on/off toggle
 *   • llms_txt_include_homepage  – include homepage section (default on)
 *   • llms_txt_pages             – admin-picked pages (array of post IDs)
 *   • llms_txt_posts_count       – per-post-type recent limit (default 20)
 *   • llms_txt_post_types        – slug => bool map of selected post types
 *   • llms_txt_taxonomies        – slug => bool map of selected taxonomies
 *   • llms_txt_terms_limit       – per-taxonomy terms limit (default 20)
 *   • llms_txt_respect_noindex   – skip noindex posts/terms (default on)
 *   • llms_txt_cache_ttl         – transient TTL in hours (0 = no cache)
 *   • llms_txt_freshness_months  – post-date window in months (0 = no filter)
 *
 * @package Nexter_Extension
 * @since 4.7.1
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Typography, Toggle, Checkbox, Tooltip, Search, NumberInput, NxpAccordion, Alert } from 'nexter-ui-component';

/* Decode HTML entities in a string (WP REST title.rendered contains &amp;, &#038;, etc.). */
function decodeEntities( str ) {
	if ( ! str || typeof document === 'undefined' ) return str || '';
	const el = document.createElement( 'textarea' );
	el.innerHTML = str;
	return el.value;
}

/* Fetch published pages via WP REST */
function fetchPublishedPages() {
	const config = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	const base = ( config.restUrl || '' ).replace( /\/nexter\/v1\/?$/, '' );
	const url = `${ base }/wp/v2/pages?per_page=100&status=publish&_fields=id,title&orderby=title&order=asc`;
	const headers = {};
	if ( config.restNonce ) {
		headers[ 'X-WP-Nonce' ] = config.restNonce;
	}
	return fetch( url, { method: 'GET', credentials: 'same-origin', headers } )
		.then( ( r ) => ( r.ok ? r.json() : [] ) )
		.catch( () => [] );
}

/* A bordered toggle card: title (+ tooltip) and optional help on the left, Toggle on the right. */
function ToggleCard( { label, help, tooltip, checked, disabled = false, onChange } ) {
	return (
		<Container className="nxp-section-cover" justify="between" align="center" gap="md">
			<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
				<Container gap="xs" align="center">
					<Typography variant="body" className="nxp-weight-medium nxp-m-0">{ label }</Typography>
					<Tooltip content={ tooltip } position="top" />
				</Container>
				{ help && <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ help }</Typography> }
			</Container>
			<Toggle checked={ checked } disabled={ disabled } onChange={ onChange } aria-label={ typeof label === 'string' ? label : undefined } />
		</Container>
	);
}

/* Slug-map checkbox cards (post types / taxonomies). */
function SlugMapCheckboxGroup( { items, value, onChange, disabled, emptyMessage } ) {
	const map = ( value && typeof value === 'object' ) ? value : {};
	const toggle = ( slug, checked ) => onChange( { ...map, [ slug ]: checked } );

	if ( ! items || items.length === 0 ) {
		return <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ emptyMessage || __( 'None available.', 'nexter-extension' ) }</Typography>;
	}

	return (
		<Container wrap="wrap" gap="md" align="stretch" role="group">
			{ items.map( ( item ) => (
				<Container
					key={ item.slug }
					className="nxp-border nxp-rounded-md nxp-p-12"
					justify="between"
					align="center"
					gap="sm"
					style={ { flex: '1 1 240px' } }
				>
					<Checkbox
						label={ item.label }
						checked={ !! map[ item.slug ] }
						disabled={ disabled }
						onChange={ ( next ) => toggle( item.slug, next ) }
					/>
					<Tooltip content={ item.description || '' } position="top" />
				</Container>
			) ) }
		</Container>
	);
}

/* Important-pages picker: Search box + filterable checkbox grid (non-matches hidden). */
function PagesMultiSelect( { pages, selectedIds, onChange } ) {
	const [ search, setSearch ] = useState( '' );
	const ids = Array.isArray( selectedIds ) ? selectedIds : [];

	const q = search.trim().toLowerCase();
	const filtered = q
		? pages.filter( ( p ) => decodeEntities( p.title?.rendered || '' ).toLowerCase().includes( q ) )
		: pages;

	const toggle = ( id ) =>
		onChange( ids.includes( id ) ? ids.filter( ( i ) => i !== id ) : [ ...ids, id ] );

	if ( pages.length === 0 ) {
		return <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ __( 'No published pages found.', 'nexter-extension' ) }</Typography>;
	}

	return (
		<Container direction="column" gap="md">
			<Search
				value={ search }
				onChange={ setSearch }
				placeholder={ __( 'Search Pages…', 'nexter-extension' ) }
			/>
			<Container
				className="nxp-border nxp-rounded-md nxp-p-12"
				wrap="wrap"
				gap="md"
				align="stretch"
				role="group"
				aria-label={ __( 'Page selection', 'nexter-extension' ) }
			>
				{ filtered.length === 0 ? (
					<Typography variant="sm" className="nxp-text-muted nxp-m-0">{ __( 'No pages match your search.', 'nexter-extension' ) }</Typography>
				) : (
					<Container containerType="grid" cols='4' gap="20" className="nxp-flex-auto">

					{filtered.map( ( page ) => {
						const checked = ids.includes( page.id );
						return (
							<div
								key={ page.id }
								className={ `nxp-rounded-sm nxp-p-12 nxp-border ${ checked ? 'nxp-text-primary' : '' }` }
							>
								<Checkbox
									label={ decodeEntities( page.title?.rendered ) || __( '(no title)', 'nexter-extension' ) }
									checked={ checked }
									onChange={ () => toggle( page.id ) }
								/>
							</div>
						);
					} )
					}
					</Container>
				) }
			</Container>
			{ ids.length > 0 && (
				<Typography variant="sm" className="nxp-text-primary nxp-m-0">
					{ ids.length === 1
						? __( '1 Page Selected', 'nexter-extension' )
						: ids.length + __( ' Pages Selected', 'nexter-extension' ) }
				</Typography>
			) }
		</Container>
	);
}

/* ------------------------------------------------------------------ */
/*  Main section                                                       */
/* ------------------------------------------------------------------ */
export default function LLMs( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ pages, setPages ] = useState( [] );
	const [ pagesLoading, setPagesLoading ] = useState( false );

	const siteConfig = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	const postTypeItems = Array.isArray( siteConfig.postTypes ) ? siteConfig.postTypes : [];
	const taxonomyItems = Array.isArray( siteConfig.taxonomies ) ? siteConfig.taxonomies : [];
	const siteUrl = ( siteConfig.siteUrl || siteConfig.homeUrl || '' ).replace( /\/$/, '' );
	const llmsUrl = siteUrl ? `${ siteUrl }/llms.txt` : '/llms.txt';

	useEffect( () => {
		getSettings()
			.then( setSettings )
			.catch( ( err ) => setError( err.message ) )
			.finally( () => setLoading( false ) );

		setPagesLoading( true );
		fetchPublishedPages()
			.then( ( data ) => setPages( Array.isArray( data ) ? data : [] ) )
			.finally( () => setPagesLoading( false ) );
	}, [] );

	const update = ( key, value ) =>
		setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );

	const save = () => {
		setSaving( true );
		setError( null );
		updateSettings( settings )
			.then( () => setSaving( false ) )
			.catch( ( err ) => {
				setError( err.message );
				setSaving( false );
			} );
	};

	const enabled = !! settings.enable_llms_txt;
	const respectNoindex = settings.llms_txt_respect_noindex !== false;
	const cacheTtl = Number.isFinite( settings.llms_txt_cache_ttl ) ? settings.llms_txt_cache_ttl : 24;
	const freshnessMonths = Number.isFinite( settings.llms_txt_freshness_months ) ? settings.llms_txt_freshness_months : 0;

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	const numberCards = [
		{ key: 'llms_txt_posts_count', label: __( 'Posts Per Type Limit', 'nexter-extension' ), value: settings.llms_txt_posts_count ?? 20, min: 1, max: 100, help: __( 'How many items to list per post type, newest first.', 'nexter-extension' ) },
		{ key: 'llms_txt_terms_limit', label: __( 'Terms Per Taxonomy Limit', 'nexter-extension' ), value: settings.llms_txt_terms_limit ?? 20, min: 1, max: 100, help: __( 'How many terms to list per taxonomy, most used first.', 'nexter-extension' ) },
		{ key: 'llms_txt_cache_ttl', label: __( 'Cache Duration (hours)', 'nexter-extension' ), value: cacheTtl, min: 0, max: 168, help: __( 'How long the generated file is reused before it is rebuilt. 0 rebuilds it on every request.', 'nexter-extension' ) },
		{
			key: 'llms_txt_freshness_months',
			label: __( 'Freshness Window (months)', 'nexter-extension' ),
			value: freshnessMonths,
			min: 0,
			max: 120,
			help: freshnessMonths > 0
				? __( 'Only content published or updated in this many months is listed — older items are left out. Set 0 to list everything.', 'nexter-extension' )
				: __( 'Set 0 to list everything. A higher number lists only content published or updated in that many months.', 'nexter-extension' ),
		},
	];

	const accordionItems = [
		{
			id: 'post-types',
			title: __( 'Included Post Types', 'nexter-extension' ),
			content: (
				<SlugMapCheckboxGroup
					items={ postTypeItems }
					value={ settings.llms_txt_post_types }
					onChange={ ( next ) => update( 'llms_txt_post_types', next ) }
					disabled={ ! enabled }
					emptyMessage={ __( 'No public post types available.', 'nexter-extension' ) }
				/>
			),
		},
		{
			id: 'taxonomies',
			title: __( 'Included Taxonomies', 'nexter-extension' ),
			content: (
				<SlugMapCheckboxGroup
					items={ taxonomyItems }
					value={ settings.llms_txt_taxonomies }
					onChange={ ( next ) => update( 'llms_txt_taxonomies', next ) }
					disabled={ ! enabled }
					emptyMessage={ __( 'No public taxonomies available.', 'nexter-extension' ) }
				/>
			),
		},
		{
			id: 'important-pages',
			title: __( 'Important Pages', 'nexter-extension' ),
			content: pagesLoading ? (
				<Typography variant="sm" className="nxp-text-muted nxp-m-0">{ __( 'Loading pages…', 'nexter-extension' ) }</Typography>
			) : (
				<PagesMultiSelect
					pages={ pages }
					selectedIds={ Array.isArray( settings.llms_txt_pages ) ? settings.llms_txt_pages : [] }
					onChange={ ( ids ) => update( 'llms_txt_pages', ids ) }
				/>
			),
		},
	];

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( 'LLMs.txt', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{/* { subTabItems && (
				<Container className="nxp-section-cover nxp-p-10" align="center" wrap="wrap" gap="xs">
					{ subTabItems.map( ( item ) => (
						<Button
							key={ item.id }
							type="button"
							variant={ activeItemId === item.id ? 'primary' : 'secondary' }
							onClick={ () => onSubTabClick?.( item ) }
							className="nxp-px-12 nxp-py-10 nxp-weight-regular"
							style={ { minWidth: '50px' } }
						>
							{ item.label }
						</Button>
					) ) }
				</Container>
			) } */}

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container direction="column" gap="20" className="" role="tabpanel">
				{ /* Master toggle card */ }
				<Container className="nxp-section-cover" justify="between" align="center" gap="md">
					<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
						<span
							className={ `nxp-rounded-sm nxp-px-8 nxp-py-4 nxp-weight-medium ${ enabled ? 'nxp-text-success' : 'nxp-text-muted' }` }
							style={ { alignSelf: 'flex-start', background: enabled ? '#ecfdf5' : '#f3f4f6' } }
						>
							{ enabled ? __( 'Active', 'nexter-extension' ) : __( 'Inactive', 'nexter-extension' ) }
						</span>
						<Typography variant="body" className="nxp-weight-medium nxp-m-0">
							{ __( 'Enable LLMs.txt generation', 'nexter-extension' ) }
						</Typography>
						<Typography variant="sm" className="nxp-text-muted nxp-m-0">
							{ __( 'Enable LLMs.txt Generation above to activate this URL.', 'nexter-extension' ) }{ ' ' }
							<a href={ llmsUrl } target="_blank" rel="noreferrer noopener" className="nxp-text-primary">
								{ __( '/LLMs.txt', 'nexter-extension' ) }
							</a>
						</Typography>
					</Container>
					<Toggle checked={ enabled } onChange={ ( next ) => update( 'enable_llms_txt', next ) } aria-label={ __( 'Enable LLMs.txt Generation', 'nexter-extension' ) } />
				</Container>

				<Container containerType="grid" cols='2' gap="20" role="tabpanel">
					<ToggleCard
						label={ __( 'Include Homepage', 'nexter-extension' ) }
						tooltip={ __( 'Add a "Homepage" section at the top of your llms.txt linking to your site home. Recommended.', 'nexter-extension' ) }
						checked={ settings.llms_txt_include_homepage !== false }
						disabled={ ! enabled }
						onChange={ ( next ) => update( 'llms_txt_include_homepage', next ) }
					/>

					<ToggleCard
						label={ __( 'Respect Noindex', 'nexter-extension' ) }
						tooltip={ __( 'Skip posts and terms marked noindex (per-item meta, global post-type, or taxonomy setting). Recommended.', 'nexter-extension' ) }
						checked={ respectNoindex }
						disabled={ ! enabled }
						onChange={ ( next ) => update( 'llms_txt_respect_noindex', next ) }
					/>
				</Container>

				<Container containerType="grid" cols='2' wrap="wrap" gap="20" align="stretch">
					{ numberCards.map( ( card ) => (
						<Container
							key={ card.key }
							className="nxp-section-cover"
							direction="column"
							gap="xs"
							style={ { flex: '1 1 240px' } }
						>
							<NumberInput
								label={ card.label }
								value={ card.value }
								min={ card.min }
								max={ card.max }
								step={ 1 }
								disabled={ ! enabled }
								onChange={ ( n ) => update( card.key, n ) }
							/>
							{ card.help && (
								<Typography variant="sm" className="nxp-text-muted nxp-m-0">{ card.help }</Typography>
							) }
						</Container>
					) ) }
				</Container>
			</Container>

			
			<NxpAccordion className="nxp-w-full" items={ accordionItems } defaultActive="post-types" />
		</Container>
	);
}
