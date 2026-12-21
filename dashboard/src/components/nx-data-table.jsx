/**
 * Data table - the shape every list screen takes.
 *
 * Follows the pattern Squarespace, Shopify and Linear settle on for admin
 * lists: one card holding everything about the list. Status tabs with counts
 * sit across the top, then a toolbar with search on the left and actions on
 * the right; selecting rows swaps that toolbar for a bulk bar ("3 selected ·
 * Delete · Clear"), so bulk actions appear exactly when they mean something
 * and never sit disabled. The footer says what is on screen ("1-20 of 143")
 * beside the pager.
 *
 * Built from .nx-card, .nx-tabs, .nx-input, .nx-check, .nx-table and
 * .nx-pagination; only the arrangement lives in style/global.scss.
 *
 *   <NxTableCard
 *     tabs={ [ { value: 'all', label: 'All', count: 12 } ] } tab={ tab } onTab={ setTab }
 *     search={ q } onSearch={ setQ }
 *     actions={ <NxButton>Export</NxButton> }
 *     selectedCount={ sel.length } bulkActions={ <NxButton variant="danger">Delete</NxButton> }
 *     onClearSelection={ () => setSel( [] ) }
 *     footer={ <NxTableFooter … /> }
 *   >
 *     <NxTable columns={ cols } rows={ rows } … />
 *   </NxTableCard>
 */
import React, { useMemo } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxCheck, NxTabs } from './nx-form';
import { NxIcon } from './nx-ui-icons';
import NxButton from './nx-button';
import { NxEmpty } from './nx-feedback';
import { Spinner } from './nx-controls';

/** Search field with the design system's leading icon. */
export const NxSearch = ( { value, onChange, placeholder, className = '', ariaLabel } ) => (
	<div className={ `nx-inputwrap nxt_search ${ className }`.trim() }>
		<span className="nx-inputwrap__icon"><NxIcon.search size={ 16 } /></span>
		<input
			type="search"
			className="nx-input nx-input--sm"
			value={ value }
			placeholder={ placeholder || __( 'Search…', 'nexter-extension' ) }
			aria-label={ ariaLabel || placeholder || __( 'Search', 'nexter-extension' ) }
			onChange={ ( e ) => onChange && onChange( e.target.value, e ) }
		/>
	</div>
);

export const NxTableCard = ( {
	tabs,
	tab,
	onTab,
	search,
	onSearch,
	searchPlaceholder,
	filters,
	actions,
	selectedCount = 0,
	bulkActions,
	onClearSelection,
	footer,
	children,
	className = '',
} ) => {
	const hasToolbar = onSearch || filters || actions;
	const bulk = selectedCount > 0 && bulkActions;

	return (
		<div className={ `nx-card nxt_tablecard ${ className }`.trim() }>
			{ tabs && tabs.length > 0 &&
				<div className="nxt_tablecard__tabs">
					<NxTabs options={ tabs } value={ tab } onChange={ onTab } ariaLabel={ __( 'Filter', 'nexter-extension' ) } />
				</div>
			}

			{ bulk ? (
				<div className="nxt_tablecard__toolbar nxt_tablecard__toolbar--bulk" role="toolbar" aria-label={ __( 'Bulk actions', 'nexter-extension' ) }>
					<span className="nxt_tablecard__selected">
						{ sprintf(
							/* translators: %d: number of selected items */
							__( '%d selected', 'nexter-extension' ),
							selectedCount
						) }
					</span>
					<div className="nxt_tablecard__actions">
						{ bulkActions }
						{ onClearSelection &&
							<NxButton variant="plain" size="sm" onClick={ onClearSelection }>
								{ __( 'Clear selection', 'nexter-extension' ) }
							</NxButton>
						}
					</div>
				</div>
			) : hasToolbar && (
				<div className="nxt_tablecard__toolbar">
					<div className="nxt_tablecard__filters">
						{ onSearch && <NxSearch value={ search } onChange={ onSearch } placeholder={ searchPlaceholder } /> }
						{ filters }
					</div>
					{ actions && <div className="nxt_tablecard__actions">{ actions }</div> }
				</div>
			) }

			<div className="nxt_tablecard__body">{ children }</div>

			{ footer && <div className="nxt_tablecard__foot">{ footer }</div> }
		</div>
	);
};

/**
 * The table itself.
 *
 * columns: [ { key, label, width, align, render( row ), className } ]
 * Selection is controlled: pass `selected` (array of keys) and `onSelect`.
 */
export const NxTable = ( {
	columns = [],
	rows = [],
	rowKey = 'id',
	selectable = false,
	selected = [],
	onSelect,
	loading = false,
	empty,
	rowClassName,
	caption,
} ) => {
	const keyOf = ( row ) => ( 'function' === typeof rowKey ? rowKey( row ) : row[ rowKey ] );
	const allKeys = useMemo( () => rows.map( keyOf ), [ rows ] ); // eslint-disable-line react-hooks/exhaustive-deps
	const allOn = allKeys.length > 0 && allKeys.every( ( k ) => selected.includes( k ) );
	const someOn = ! allOn && allKeys.some( ( k ) => selected.includes( k ) );

	const toggleAll = ( on ) => onSelect && onSelect( on ? allKeys : [] );
	const toggleOne = ( k, on ) => onSelect && onSelect( on ? [ ...selected, k ] : selected.filter( ( x ) => x !== k ) );

	if ( loading ) {
		return (
			<div className="nxt_tablecard__state" aria-busy="true">
				<Spinner size="lg" />
			</div>
		);
	}

	if ( ! rows.length ) {
		return <div className="nxt_tablecard__state">{ empty || <NxEmpty compact title={ __( 'Nothing to show yet', 'nexter-extension' ) } /> }</div>;
	}

	return (
		<div className="nxt_table_scroll">
			<table className="nx-table nxt_table">
				{ caption && <caption className="screen-reader-text">{ caption }</caption> }
				<thead>
					<tr>
						{ selectable &&
							<th className="nxt_table__check" scope="col">
								<span className="nxt_table__check-wrap" ref={ ( el ) => {
									const input = el && el.querySelector( 'input' );
									if ( input ) input.indeterminate = someOn;
								} }>
									<NxCheck checked={ allOn } onChange={ toggleAll } small />
								</span>
								<span className="screen-reader-text">{ __( 'Select all', 'nexter-extension' ) }</span>
							</th>
						}
						{ columns.map( ( c ) => (
							<th
								key={ c.key }
								scope="col"
								style={ c.width ? { width: c.width } : undefined }
								className={ `${ c.align ? `is-${ c.align }` : '' } ${ c.className || '' }`.trim() || undefined }
							>
								{ c.label }
							</th>
						) ) }
					</tr>
				</thead>
				<tbody>
					{ rows.map( ( row, i ) => {
						const k = keyOf( row );
						const on = selected.includes( k );
						return (
							<tr key={ k ?? i } className={ ( on ? 'is-selected ' : '' ) + ( rowClassName ? rowClassName( row ) || '' : '' ) }>
								{ selectable &&
									<td className="nxt_table__check">
										<NxCheck checked={ on } onChange={ ( v ) => toggleOne( k, v ) } small />
									</td>
								}
								{ columns.map( ( c ) => (
									<td key={ c.key } className={ `${ c.align ? `is-${ c.align }` : '' } ${ c.className || '' }`.trim() || undefined }>
										{ c.render ? c.render( row, i ) : row[ c.key ] }
									</td>
								) ) }
							</tr>
						);
					} ) }
				</tbody>
			</table>
		</div>
	);
};

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
const pageList = ( page, pages ) => {
	if ( pages <= 7 ) return Array.from( { length: pages }, ( _, i ) => i + 1 );
	const out = [ 1 ];
	const lo = Math.max( 2, page - 1 );
	const hi = Math.min( pages - 1, page + 1 );
	if ( lo > 2 ) out.push( 'gap-l' );
	for ( let p = lo; p <= hi; p++ ) out.push( p );
	if ( hi < pages - 1 ) out.push( 'gap-r' );
	out.push( pages );
	return out;
};

export const NxPagination = ( { page = 1, pages = 1, onChange } ) => {
	if ( pages <= 1 ) return null;
	return (
		<nav className="nx-pagination" aria-label={ __( 'Pagination', 'nexter-extension' ) }>
			<button type="button" className="nx-pagination__item" disabled={ page <= 1 } onClick={ () => onChange( page - 1 ) } aria-label={ __( 'Previous page', 'nexter-extension' ) }>
				<NxIcon.chevLeft size={ 16 } />
			</button>
			{ pageList( page, pages ).map( ( p ) => ( 'string' === typeof p
				? <span key={ p } className="nx-pagination__gap">…</span>
				: (
					<button
						key={ p }
						type="button"
						className="nx-pagination__item"
						aria-current={ p === page ? 'page' : undefined }
						onClick={ () => p !== page && onChange( p ) }
					>
						{ p }
					</button>
				)
			) ) }
			<button type="button" className="nx-pagination__item" disabled={ page >= pages } onClick={ () => onChange( page + 1 ) } aria-label={ __( 'Next page', 'nexter-extension' ) }>
				<NxIcon.chevRight size={ 16 } />
			</button>
		</nav>
	);
};

/** "Showing 21-40 of 143" beside the pager. */
export const NxTableFooter = ( { page = 1, perPage = 20, total = 0, onPage } ) => {
	const pages = Math.max( 1, Math.ceil( total / perPage ) );
	const from = total ? ( page - 1 ) * perPage + 1 : 0;
	const to = Math.min( total, page * perPage );
	return (
		<>
			<p className="nxt_tablecard__count">
				{ sprintf(
					/* translators: 1: first row shown, 2: last row shown, 3: total rows */
					__( 'Showing %1$d–%2$d of %3$d', 'nexter-extension' ),
					from,
					to,
					total
				) }
			</p>
			<NxPagination page={ page } pages={ pages } onChange={ onPage } />
		</>
	);
};

export default NxTableCard;
