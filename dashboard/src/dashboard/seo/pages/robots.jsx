/**
 * SEO - Technical - Robots Instructions.
 *
 * Which content search engines may index, follow and cache. It is a grid - a
 * row per content type, a column per instruction - so it stays a table: one
 * glance shows every type that is hidden from search. Post types, taxonomies
 * and archives are tabs over the same table.
 */
import React, { useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxSaveBar } from '../../../components/nx-settings';
import { NxSkeletonRows, NxEmpty } from '../../../components/nx-feedback';
import { NxTableCard, NxTable } from '../../../components/nx-data-table';
import { NxCheck, NxInfo } from '../../../components/nx-form';
import { Alert } from '../../../components/nx-controls';
import { SeoPage } from '../seo-context';
import { seoConfig } from '../seo-state';
import useSeoSettings from '../parts/use-seo-settings';

const DIRECTIVES = [
	{ key: 'noindex', label: __( 'No index', 'nexter-extension' ), tip: __( 'Keep these out of search results.', 'nexter-extension' ) },
	{ key: 'nofollow', label: __( 'No follow', 'nexter-extension' ), tip: __( 'Tell search engines not to follow the links on these pages.', 'nexter-extension' ) },
	{ key: 'noarchive', label: __( 'No archive', 'nexter-extension' ), tip: __( 'Stop search engines showing a cached copy.', 'nexter-extension' ) },
];

const Robots = () => {
	const { settings, update, loading, error, dirty, saving, save, discard } = useSeoSettings();
	const [ tab, setTab ] = useState( 'post_types' );
	const cfg = seoConfig() || {};
	const lists = { post_types: cfg.postTypes || [], taxonomies: cfg.taxonomies || [], archives: cfg.archives || [] };

	const get = ( d, slug ) => !! ( settings[ `${ d }_${ tab }` ] || {} )[ slug ];
	const set = ( d, slug, v ) => update( `${ d }_${ tab }`, { ...( settings[ `${ d }_${ tab }` ] || {} ), [ slug ]: v } );
	const hidden = ( suffix ) => ( lists[ suffix ] || [] ).filter( ( it ) => !! ( settings[ `noindex_${ suffix }` ] || {} )[ it.slug ] ).length;

	const columns = [
		{ key: 'label', label: __( 'Content', 'nexter-extension' ), render: ( it ) => <strong className="nxt_table__strong">{ it.label }</strong> },
		...DIRECTIVES.map( ( d ) => ( {
			key: d.key,
			align: 'center',
			width: '140px',
			label: <span className="nxt_th_tip">{ d.label }<NxInfo content={ d.tip } position="bottom" /></span>,
			render: ( it ) => (
				<NxCheck
					small
					checked={ get( d.key, it.slug ) }
					onChange={ ( v ) => set( d.key, it.slug, v ) }
					label={ <span className="screen-reader-text">{ sprintf( /* translators: 1: instruction, 2: content type */ __( '%1$s: %2$s', 'nexter-extension' ), d.label, it.label ) }</span> }
				/>
			),
		} ) ),
	];

	return (
		<SeoPage narrow>
			{ error && <Alert variant="danger">{ error }</Alert> }

			<p className="nxt_settings__desc">{ __( 'Applies to every item of a type unless a post sets its own robots options.', 'nexter-extension' ) }</p>

			{ loading
				? <NxSkeletonRows rows={ 4 } />
				: (
					<NxTableCard
						tabs={ [
							{ value: 'post_types', label: __( 'Post types', 'nexter-extension' ), count: lists.post_types.length },
							{ value: 'taxonomies', label: __( 'Taxonomies', 'nexter-extension' ), count: lists.taxonomies.length },
							{ value: 'archives', label: __( 'Archives', 'nexter-extension' ), count: lists.archives.length },
						] }
						tab={ tab }
						onTab={ setTab }
						footer={ hidden( tab ) > 0
							? <p className="nxt_tablecard__count">{ sprintf( /* translators: %d: number of content types hidden from search */ __( '%d hidden from search results', 'nexter-extension' ), hidden( tab ) ) }</p>
							: null }
					>
						<NxTable
							columns={ columns }
							rows={ lists[ tab ] }
							rowKey="slug"
							empty={ <NxEmpty compact title={ __( 'Nothing of this kind on your site', 'nexter-extension' ) } /> }
						/>
					</NxTableCard>
				)
			}

			<NxSaveBar dirty={ dirty } saving={ saving } onSave={ save } onDiscard={ discard } disabled={ loading } />
		</SeoPage>
	);
};

export default Robots;
