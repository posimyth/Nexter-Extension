/**
 * SEO - Technical - LLMs.txt.
 *
 * A plain-text map of the site for AI assistants (ChatGPT, Claude,
 * Perplexity), served at /llms.txt. One switch makes it exist; the rest says
 * what goes in it and how often it is rebuilt.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import { NxCheckCard } from '../../../components/nx-form';
import { NxSearch } from '../../../components/nx-data-table';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert, Spinner } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import { seoConfig } from '../seo-state';
import useSeoSettings from '../parts/use-seo-settings';

const decode = ( str ) => {
	const el = document.createElement( 'textarea' );
	el.innerHTML = str || '';
	return el.value;
};

/* Published pages over the core REST API. The SEO REST base may carry a
   ?rest_route= query (plain permalinks), so the route and its query are
   joined accordingly. */
const fetchPages = () => {
	const cfg = seoConfig() || {};
	const base = ( cfg.restUrl || '' ).replace( /\/nexter\/v1\/?$/, '' );
	const route = `${ base }/wp/v2/pages`;
	const url = `${ route }${ route.includes( '?' ) ? '&' : '?' }per_page=100&status=publish&_fields=id,title&orderby=title&order=asc`;
	return fetch( url, { credentials: 'same-origin', headers: cfg.restNonce ? { 'X-WP-Nonce': cfg.restNonce } : {} } )
		.then( ( r ) => ( r.ok ? r.json() : [] ) )
		.catch( () => [] );
};

const NumberField = ( { id, value, min, max, unit, disabled, onChange } ) => (
	<div className="nx-inputgroup nxt_num">
		<input
			id={ id }
			type="number"
			className="nx-input"
			value={ value }
			min={ min }
			max={ max }
			step={ 1 }
			disabled={ disabled }
			onChange={ ( e ) => {
				const n = parseInt( e.target.value, 10 );
				onChange( Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : min );
			} }
		/>
		{ unit && <span className="nx-inputgroup__addon">{ unit }</span> }
	</div>
);

const Llms = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const [ pages, setPages ] = useState( null );
	const [ pageQuery, setPageQuery ] = useState( '' );

	useEffect( () => {
		fetchPages().then( ( d ) => setPages( Array.isArray( d ) ? d : [] ) );
	}, [] );

	const cfg = seoConfig() || {};
	const postTypes = cfg.postTypes || [];
	const taxonomies = cfg.taxonomies || [];
	const on = !! settings.enable_llms_txt;
	const siteUrl = ( settings.preview_data?.[ '%site_url%' ] || '' ).replace( /\/$/, '' );
	const fileUrl = `${ siteUrl }/llms.txt`;

	const selectedPages = Array.isArray( settings.llms_txt_pages ) ? settings.llms_txt_pages : [];
	const visiblePages = useMemo( () => {
		const q = pageQuery.trim().toLowerCase();
		return ( pages || [] ).filter( ( p ) => ! q || decode( p.title?.rendered ).toLowerCase().includes( q ) );
	}, [ pages, pageQuery ] );

	const slugGrid = ( items, key ) => {
		const map = settings[ key ] && 'object' === typeof settings[ key ] ? settings[ key ] : {};
		return (
			<div className="nxt_check_grid">
				{ items.map( ( it ) => (
					<NxCheckCard key={ it.slug } label={ it.label } checked={ !! map[ it.slug ] } disabled={ ! on } onChange={ ( v ) => update( key, { ...map, [ it.slug ]: v } ) } />
				) ) }
			</div>
		);
	};

	const num = ( key, fallback ) => ( Number.isFinite( settings[ key ] ) ? settings[ key ] : fallback );

	const actions = on && siteUrl
		? <NxButton href={ fileUrl } target="_blank" iconEnd={ <NxIcon.external size={ 16 } /> }>{ __( 'View llms.txt', 'nexter-extension' ) }</NxButton>
		: null;

	return (
		<SeoPage narrow actions={ actions }>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 4 } />
				: (
					<>
						<NxSettingsGroup>
							<NxSettingRow
								label={ __( 'Publish llms.txt', 'nexter-extension' ) }
								description={ __( 'A plain-text guide to your site that AI assistants read to understand and cite it.', 'nexter-extension' ) }
								badge={ <span className={ `nx-badge nx-badge--sm${ on ? ' nx-badge--success' : '' }` }>{ on ? __( 'Live', 'nexter-extension' ) : __( 'Off', 'nexter-extension' ) }</span> }
								control={ <NxSwitch checked={ on } onChange={ ( v ) => update( 'enable_llms_txt', v ) } label={ __( 'Publish llms.txt', 'nexter-extension' ) } /> }
							/>
						</NxSettingsGroup>

						{ ! on && <Alert variant="info">{ __( 'Turn on llms.txt to choose what it lists.', 'nexter-extension' ) }</Alert> }

						<NxSettingsGroup title={ __( 'What it lists', 'nexter-extension' ) }>
							<NxSettingRow
								label={ __( 'Home page', 'nexter-extension' ) }
								description={ __( 'Opens the file with a link to your home page. Recommended.', 'nexter-extension' ) }
								disabled={ ! on }
								control={ <NxSwitch checked={ false !== settings.llms_txt_include_homepage } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_include_homepage', v ) } label={ __( 'Home page', 'nexter-extension' ) } /> }
							/>
							<NxSettingRow
								label={ __( 'Leave out hidden content', 'nexter-extension' ) }
								description={ __( 'Skips anything set to no index, so AI tools see what search engines see. Recommended.', 'nexter-extension' ) }
								disabled={ ! on }
								control={ <NxSwitch checked={ false !== settings.llms_txt_respect_noindex } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_respect_noindex', v ) } label={ __( 'Leave out hidden content', 'nexter-extension' ) } /> }
							/>
							{ postTypes.length > 0 &&
								<NxSettingRow label={ __( 'Content types', 'nexter-extension' ) } description={ __( 'Recent items of each ticked type are listed.', 'nexter-extension' ) } disabled={ ! on } stacked>
									{ slugGrid( postTypes, 'llms_txt_post_types' ) }
								</NxSettingRow>
							}
							{ taxonomies.length > 0 &&
								<NxSettingRow label={ __( 'Taxonomies', 'nexter-extension' ) } description={ __( 'The most used terms of each ticked taxonomy are listed.', 'nexter-extension' ) } disabled={ ! on } stacked>
									{ slugGrid( taxonomies, 'llms_txt_taxonomies' ) }
								</NxSettingRow>
							}
							<NxSettingRow
								label={ __( 'Key pages', 'nexter-extension' ) }
								description={ __( 'Pages always listed first - about, pricing, contact.', 'nexter-extension' ) }
								badge={ selectedPages.length > 0 && <span className="nx-badge nx-badge--sm nx-badge--primary">{ sprintf( /* translators: %d: number of selected items */ _n( '%d selected', '%d selected', selectedPages.length, 'nexter-extension' ), selectedPages.length ) }</span> }
								disabled={ ! on }
								stacked
							>
								{ null === pages
									? <div className="nxt_tablecard__state"><Spinner /></div>
									: (
										<>
											{ pages.length > 8 && <NxSearch value={ pageQuery } onChange={ setPageQuery } placeholder={ __( 'Search pages', 'nexter-extension' ) } /> }
											{ visiblePages.length
												? (
													<div className="nxt_check_grid">
														{ visiblePages.map( ( p ) => (
															<NxCheckCard
																key={ p.id }
																label={ decode( p.title?.rendered ) || __( '(no title)', 'nexter-extension' ) }
																checked={ selectedPages.includes( p.id ) }
																disabled={ ! on }
																onChange={ ( v ) => update( 'llms_txt_pages', v ? [ ...selectedPages, p.id ] : selectedPages.filter( ( id ) => id !== p.id ) ) }
															/>
														) ) }
													</div>
												)
												: <p className="nx-caption">{ pages.length ? __( 'No page matches that.', 'nexter-extension' ) : __( 'You have no published pages.', 'nexter-extension' ) }</p>
											}
										</>
									)
								}
							</NxSettingRow>
						</NxSettingsGroup>

						<NxSettingsGroup title={ __( 'Size and freshness', 'nexter-extension' ) }>
							<NxSettingRow label={ __( 'Items per content type', 'nexter-extension' ) } description={ __( 'Newest first, 1 to 100.', 'nexter-extension' ) } htmlFor="nxt-llms-posts" disabled={ ! on }
								control={ <NumberField id="nxt-llms-posts" value={ num( 'llms_txt_posts_count', 20 ) } min={ 1 } max={ 100 } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_posts_count', v ) } /> } />
							<NxSettingRow label={ __( 'Terms per taxonomy', 'nexter-extension' ) } description={ __( 'Most used first, 1 to 100.', 'nexter-extension' ) } htmlFor="nxt-llms-terms" disabled={ ! on }
								control={ <NumberField id="nxt-llms-terms" value={ num( 'llms_txt_terms_limit', 20 ) } min={ 1 } max={ 100 } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_terms_limit', v ) } /> } />
							<NxSettingRow label={ __( 'Rebuild every', 'nexter-extension' ) } description={ __( 'How long the file is reused before it is rebuilt. 0 rebuilds it on every visit.', 'nexter-extension' ) } htmlFor="nxt-llms-ttl" disabled={ ! on }
								control={ <NumberField id="nxt-llms-ttl" value={ num( 'llms_txt_cache_ttl', 24 ) } min={ 0 } max={ 168 } unit={ __( 'hours', 'nexter-extension' ) } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_cache_ttl', v ) } /> } />
							<NxSettingRow label={ __( 'Only content from the last', 'nexter-extension' ) } description={ __( 'Leaves out anything older. 0 lists everything.', 'nexter-extension' ) } htmlFor="nxt-llms-fresh" disabled={ ! on }
								control={ <NumberField id="nxt-llms-fresh" value={ num( 'llms_txt_freshness_months', 0 ) } min={ 0 } max={ 120 } unit={ __( 'months', 'nexter-extension' ) } disabled={ ! on } onChange={ ( v ) => update( 'llms_txt_freshness_months', v ) } /> } />
						</NxSettingsGroup>
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default Llms;
