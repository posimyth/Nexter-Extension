/**
 * Migration step 2 — the dry run.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { memo } from 'react';
import { Alert, Spinner, Checkbox } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';

import { __ } from '@wordpress/i18n';

function Stat( { value, label } ) {
	return (
		<Container direction="column" gap="0" className="nxt_cf_card" style={ { minWidth: '132px' } }>
			<span className="nxt_cf_heading">{ value }</span>
			<span className="nx-muted">{ label }</span>
		</Container>
	);
}

function KeyList( { items, emptyLabel } ) {
	if ( ! items || ! items.length ) {
		return <span className="nx-muted">{ emptyLabel }</span>;
	}
	return (
		<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
			{ items.map( ( item, i ) => (
				<li key={ `${ item.key }-${ i }` } className="nxt_cf_text">
					<strong>{ item.label || item.title || item.key }</strong>
					{ item.key ? ` (${ item.key })` : '' }
					{ /* The server's own reason — a core-key clash is not the same as "already exists". */ }
					{ item.conflict && <span className="nx-muted">{ ` — ${ item.conflict }` }</span> }
				</li>
			) ) }
		</ul>
	);
}

function ScanPlan( { plan, loading, error, keyMap = {}, onToggleKey } ) {
	if ( loading ) {
		return (
			<Container align="center" gap="sm" className="nxt_cf_pad nxt_cf_pad--lg">
				<Spinner />
				<span className="nxt_cf_label nx-muted">
					{ __( 'Reading the source plugin…', 'nexter-extension' ) }
				</span>
			</Container>
		);
	}

	if ( error ) {
		return <Alert variant="error">{ error }</Alert>;
	}

	if ( ! plan ) {
		return null;
	}

	const postTypes = plan.post_types || [];
	const taxonomies = plan.taxonomies || [];
	const groups = plan.groups || [];
	const blocked = plan.blocked || [];
	const warnings = plan.warnings || [];

	// Every field the adapters refused, flattened across groups so the total is honest rather than
	// buried one group at a time.
	const skipped = [];
	groups.forEach( ( g ) => {
		( g.skipped || [] ).forEach( ( s ) => skipped.push( { ...s, group: g.title || g.key } ) );
	} );

	const conflicts = [
		...postTypes.map( ( i ) => ( { ...i, kind: 'cpt' } ) ),
		...taxonomies.map( ( i ) => ( { ...i, kind: 'taxonomy' } ) ),
	].filter( ( i ) => i.conflict );

	return (
		<Container direction="column" gap="md" className="nxt_cf_w100">
			<Alert variant="info">
				{ __( 'Nothing has been written yet. This is what a migration would do.', 'nexter-extension' ) }
			</Alert>

			<Container gap="sm" wrap="wrap">
				<Stat value={ postTypes.length } label={ __( 'Post types', 'nexter-extension' ) } />
				<Stat value={ taxonomies.length } label={ __( 'Taxonomies', 'nexter-extension' ) } />
				<Stat value={ groups.length } label={ __( 'Field groups', 'nexter-extension' ) } />
				<Stat value={ plan.value_count || 0 } label={ __( 'Values to copy', 'nexter-extension' ) } />
			</Container>

			<Container direction="column" gap="sm" className="nxt_cf_card">
				<span className="nxt_cf_label">{ __( 'Post types', 'nexter-extension' ) }</span>
				<KeyList items={ postTypes } emptyLabel={ __( 'None to create.', 'nexter-extension' ) } />
				<span className="nxt_cf_label">{ __( 'Taxonomies', 'nexter-extension' ) }</span>
				<KeyList items={ taxonomies } emptyLabel={ __( 'None to create.', 'nexter-extension' ) } />
			</Container>

			<Container direction="column" gap="sm" className="nxt_cf_card">
				<span className="nxt_cf_label">{ __( 'Field groups', 'nexter-extension' ) }</span>
				{ groups.length ? (
					<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
						{ groups.map( ( g, i ) => (
							<li key={ `${ g.key }-${ i }` } className="nxt_cf_text">
								<strong>{ g.title || g.key }</strong>
								{ ' — ' }
								{ `${ g.field_count } ${ __( 'fields', 'nexter-extension' ) }, ${ g.object_count } ${ __( 'objects', 'nexter-extension' ) }` }
							</li>
						) ) }
					</ul>
				) : (
					<span className="nx-muted">{ __( 'None to create.', 'nexter-extension' ) }</span>
				) }
			</Container>

			{ conflicts.length > 0 && (
				<Alert variant="warning">
					<Container direction="column" gap="sm">
						<span className="nxt_cf_label">
							{ __( 'Keys that need attention', 'nexter-extension' ) }
						</span>
						<span className="nxt_cf_text">
							{ __(
								'These definitions cannot be created under their current key. Where an alternative is offered, ticking it renames the definition and every field group that points at it.',
								'nexter-extension'
							) }
						</span>
						<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
							{ conflicts.map( ( item, i ) => (
								<li key={ `${ item.kind }-${ item.key }-${ i }` } className="nxt_cf_text">
									<strong>{ item.label || item.key }</strong>
									{ item.key ? ` (${ item.key })` : '' }
									<span className="nx-muted">{ ` — ${ item.conflict }` }</span>
									{ item.suggested_key && (
										<Container align="center" gap="sm" className="nxt_cf_mt4">
											<Checkbox
												checked={ ( keyMap[ item.kind ] || {} )[ item.key ] === item.suggested_key }
												onChange={ ( c ) => onToggleKey && onToggleKey( item.kind, item.key, c ? item.suggested_key : '' ) }
												label={ <span className="screen-reader-text">{ `${ __( 'Rename to', 'nexter-extension' ) } ${ item.suggested_key }` }</span> }
											/>
											<span className="nxt_cf_text">
												{ `${ __( 'Import it as', 'nexter-extension' ) } ` }
												<code>{ item.suggested_key }</code>
												{ ` ${ __( 'instead', 'nexter-extension' ) }` }
											</span>
										</Container>
									) }
								</li>
							) ) }
						</ul>
					</Container>
				</Alert>
			) }

			{ blocked.length > 0 && (
				<Alert variant="warning">
					<Container direction="column" gap="sm">
						<span className="nxt_cf_label">{ __( 'Groups that cannot be imported', 'nexter-extension' ) }</span>
						<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
							{ blocked.map( ( b, i ) => (
								<li key={ `${ b.key }-${ i }` } className="nxt_cf_text">
									<strong>{ b.title || b.key }</strong>
									{ b.reason ? ` — ${ b.reason }` : '' }
								</li>
							) ) }
						</ul>
					</Container>
				</Alert>
			) }

			{ skipped.length > 0 && (
				<Container direction="column" gap="sm" className="nxt_cf_card">
					<span className="nxt_cf_label">
						{ `${ __( 'Fields that will not come across', 'nexter-extension' ) } (${ skipped.length })` }
					</span>
					<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
						{ skipped.map( ( s, i ) => (
							<li key={ `${ s.field }-${ i }` } className="nxt_cf_text">
								<strong>{ s.field || s.name }</strong>
								{ s.type ? ` (${ s.type })` : '' }
								{ s.group ? ` — ${ s.group }` : '' }
								{ s.reason ? `: ${ s.reason }` : '' }
							</li>
						) ) }
					</ul>
				</Container>
			) }

			{ warnings.length > 0 && (
				<Alert variant="warning">
					<Container direction="column" gap="sm">
						<span className="nxt_cf_label">{ __( 'Warnings', 'nexter-extension' ) }</span>
						<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
							{ warnings.map( ( w, i ) => (
								<li key={ i } className="nxt_cf_text">{ w }</li>
							) ) }
						</ul>
					</Container>
				</Alert>
			) }
		</Container>
	);
}

export default memo( ScanPlan );
