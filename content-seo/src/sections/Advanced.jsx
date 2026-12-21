/**
 * Content SEO – Advanced SEO options.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect } from 'react';
import { __ } from '../utils/i18n';
import { getSettings, updateSettings } from '../api/settingsApi';
import { Button, Spinner, Container, Checkbox, Alert, Tooltip } from 'nexter-ui-component';

const FIELDS = [
	{ key: 'no_image_index', label: __( 'No Image Index', 'nexter-extension' ), tooltip: __( "Add a noimageindex directive so search engines don't index images on the page.", 'nexter-extension' ) },
	{ key: 'no_snippet', label: __( 'No Snippet', 'nexter-extension' ), tooltip: __( "Add a nosnippet directive so search engines don't show a text or video preview in results.", 'nexter-extension' ) },
	{ key: 'disable_website_schema', label: __( 'Disable Website Schema', 'nexter-extension' ), tooltip: __( 'Suppress the automatic WebSite structured-data node Nexter adds to every page.', 'nexter-extension' ) },
	{ key: 'pagination_signals', label: __( 'Pagination Signals', 'nexter-extension' ), tooltip: __( 'Add rel="prev"/"next" links on paginated archives and the blog index.', 'nexter-extension' ) },
	{ key: 'strip_category_base', label: __( 'Strip /category/ Base', 'nexter-extension' ), tooltip: __( "Shortens category links from /category/news/ to /news/. A category whose slug matches an existing page's slug keeps going to the page.", 'nexter-extension' ) },
];

/* WooCommerce base removal — only offered when WooCommerce is providing the permalinks. */
function wooFields( bases ) {
	const seg = ( value, fallback ) => ( value ? '/' + value + '/' : fallback );
	return [
		{
			key: 'strip_woo_product_base',
			/* translators: %s: the store's product base, e.g. /product/ */
			label: sprintfOne( __( 'Strip %s Base (Products)', 'nexter-extension' ), seg( bases.product, '/product/' ) ),
			tooltip: __( 'Shortens product links to /product-name/. Old product URLs are redirected. Pages and posts keep their own URLs when a product shares their slug.', 'nexter-extension' ),
		},
		{
			key: 'strip_woo_category_base',
			/* translators: %s: the store's product category base, e.g. /product-category/ */
			label: sprintfOne( __( 'Strip %s Base (Product Categories)', 'nexter-extension' ), seg( bases.product_cat, '/product-category/' ) ),
			tooltip: __( 'Shortens product category links to /category-slug/. Old URLs are redirected.', 'nexter-extension' ),
		},
		{
			key: 'strip_woo_tag_base',
			/* translators: %s: the store's product tag base, e.g. /product-tag/ */
			label: sprintfOne( __( 'Strip %s Base (Product Tags)', 'nexter-extension' ), seg( bases.product_tag, '/product-tag/' ) ),
			tooltip: __( 'Shortens product tag links to /tag-slug/. Old URLs are redirected.', 'nexter-extension' ),
		},
	];
}

function sprintfOne( template, value ) {
	return String( template ).replace( '%s', value );
}

/** A bordered checkbox card with a tooltip info icon on the right — matches the Sitemaps tab. */
function AdvancedCheckbox( { label, tooltip, checked, onChange } ) {
	return (
		<Container className="nxp-border nxp-rounded-md nxp-p-12" justify="between" align="center" gap="sm">
			<Checkbox label={ label } checked={ !! checked } onChange={ onChange } />
			{ tooltip && <Tooltip content={ tooltip } position="left" /> }
		</Container>
	);
}

export default function Advanced( { headingLabel } ) {
	const [ settings, setSettings ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );

	useEffect( () => {
		getSettings().then( setSettings ).catch( ( err ) => setError( err.message ) ).finally( () => setLoading( false ) );
	}, [] );

	const wooActive = !! ( settings.woo_bases && settings.woo_bases.active );
	const update = ( key, value ) => setSettings( ( prev ) => ( { ...prev, [ key ]: value } ) );
	const save = () => { setSaving( true ); updateSettings( settings ).then( () => { setError( null ); setSaving( false ); } ).catch( ( err ) => { setError( err.message ); setSaving( false ); } ); };

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( 'Advanced SEO', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ save } loading={ saving } disabled={ saving }>
					{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
				</Button>
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
					<div className="nxp-subheading">{ __( 'Crawling Optimization', 'nexter-extension' ) }</div>
				</Container>
				<Container containerType="grid" cols={ { md: 3, sm: 2 } } wrap="wrap" gap="md" align="stretch" className="nxp-p-16">
					{ FIELDS.map( ( { key, label, tooltip } ) => (
						<AdvancedCheckbox
							key={ key }
							label={ label }
							tooltip={ tooltip }
							checked={ settings[ key ] }
							onChange={ ( next ) => update( key, next ) }
						/>
					) ) }
				</Container>
			</Container>

			{ wooActive && (
				<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
					<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
						<div className="nxp-subheading">{ __( 'WooCommerce URLs', 'nexter-extension' ) }</div>
					</Container>
					<Container containerType="grid" cols={ { md: 3, sm: 2 } } wrap="wrap" gap="md" align="stretch" className="nxp-p-16">
						{ wooFields( settings.woo_bases || {} ).map( ( { key, label, tooltip } ) => (
							<AdvancedCheckbox
								key={ key }
								label={ label }
								tooltip={ tooltip }
								checked={ settings[ key ] }
								onChange={ ( next ) => update( key, next ) }
							/>
						) ) }
					</Container>
				</Container>
			) }
		</Container>
	);
}
