/**
 * SEO - Technical - Advanced.
 *
 * Switches that change how search engines treat every page, grouped by what
 * they affect - search results, structured data, URLs - rather than one grid
 * of unrelated checkboxes. Store URL options appear only with WooCommerce.
 */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow, NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows } from '../../../components/nx-feedback';
import NxSwitch from '../../../components/nx-switch';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import useSeoSettings from '../parts/use-seo-settings';

const GROUPS = [
	{
		title: __( 'Search results', 'nexter-extension' ),
		rows: [
			{ key: 'no_snippet', label: __( 'Hide text previews', 'nexter-extension' ), description: __( 'Asks search engines not to show a description or video preview under your links.', 'nexter-extension' ) },
			{ key: 'no_image_index', label: __( 'Keep images out of image search', 'nexter-extension' ), description: __( 'Asks search engines not to index the images on your pages.', 'nexter-extension' ) },
		],
	},
	{
		title: __( 'Structured data', 'nexter-extension' ),
		rows: [
			{ key: 'disable_website_schema', label: __( 'Remove the automatic WebSite schema', 'nexter-extension' ), description: __( 'Only if another plugin or your theme already adds it.', 'nexter-extension' ) },
			{ key: 'pagination_signals', label: __( 'Mark up paginated lists', 'nexter-extension' ), description: __( 'Adds previous and next links to paged archives and the blog page.', 'nexter-extension' ) },
		],
	},
	{
		title: __( 'URLs', 'nexter-extension' ),
		rows: [
			{ key: 'strip_category_base', label: __( 'Remove /category/ from links', 'nexter-extension' ), description: __( 'Shortens /category/news/ to /news/. A page with the same slug keeps its address.', 'nexter-extension' ) },
		],
	},
	{
		title: __( 'Comments', 'nexter-extension' ),
		rows: [
			{ key: 'nofollow_comments', label: __( 'Nofollow comment links', 'nexter-extension' ), description: __( 'Adds rel="nofollow ugc" to links in comments and comment author names.', 'nexter-extension' ) },
		],
	},
];

const Advanced = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const woo = settings.woo_bases && settings.woo_bases.active ? settings.woo_bases : null;
	const seg = ( v, fallback ) => ( v ? `/${ v }/` : fallback );

	const row = ( r ) => (
		<NxSettingRow
			key={ r.key }
			label={ r.label }
			description={ r.description }
			control={ <NxSwitch checked={ !! settings[ r.key ] } onChange={ ( v ) => update( r.key, v ) } label={ r.label } /> }
		/>
	);

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			{ loading
				? <NxSkeletonRows rows={ 5 } />
				: (
					<>
						{ GROUPS.map( ( g ) => <NxSettingsGroup key={ g.title } title={ g.title }>{ g.rows.map( row ) }</NxSettingsGroup> ) }
						{ woo &&
							<NxSettingsGroup title={ __( 'Store URLs', 'nexter-extension' ) } description={ __( 'Old links are redirected to the shorter ones, so nothing breaks.', 'nexter-extension' ) }>
								{ [
									/* translators: %s: product base, e.g. /product/ */
									{ key: 'strip_woo_product_base', label: sprintf( __( 'Remove %s from product links', 'nexter-extension' ), seg( woo.product, '/product/' ) ), description: __( 'Pages and posts keep their address when a product shares their slug.', 'nexter-extension' ) },
									/* translators: %s: product category base */
									{ key: 'strip_woo_category_base', label: sprintf( __( 'Remove %s from category links', 'nexter-extension' ), seg( woo.product_cat, '/product-category/' ) ), description: __( 'Shortens product category links.', 'nexter-extension' ) },
									/* translators: %s: product tag base */
									{ key: 'strip_woo_tag_base', label: sprintf( __( 'Remove %s from tag links', 'nexter-extension' ), seg( woo.product_tag, '/product-tag/' ) ), description: __( 'Shortens product tag links.', 'nexter-extension' ) },
								].map( row ) }
							</NxSettingsGroup>
						}
					</>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default Advanced;
