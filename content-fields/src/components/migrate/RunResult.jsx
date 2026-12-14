/**
 * Migration step 4 — what actually happened, and how to undo it.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { memo } from 'react';
import { Button, Alert, Spinner } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';

import { __ } from '@wordpress/i18n';

// A failed run can produce one error per value; showing every one turns the screen into a wall.
const MAX_ERRORS_SHOWN = 20;

function Stat( { value, label, muted } ) {
	return (
		<Container direction="column" gap="0" className="nxt_cf_card" style={ { minWidth: '124px' } }>
			<span className={ `nxt_cf_heading${ muted ? ' nx-muted' : '' }` }>{ value }</span>
			<span className="nx-muted">{ label }</span>
		</Container>
	);
}

function RunResult( { report, busy, onRollback, onCleanup, onDone } ) {
	// Step 4 always has a report, so this is the defensive case. Returning null rendered an empty card instead of
	// an obvious state, which is how a blank step went unnoticed.
	if ( ! report ) {
		return (
			<Container align="center" gap="sm" className="nxt_cf_pad nxt_cf_pad--lg">
				<Spinner />
				<span className="nxt_cf_label nx-muted">
					{ __( 'Finishing up…', 'nexter-extension' ) }
				</span>
			</Container>
		);
	}

	const values = report.values || {};
	const errors = report.errors || [];
	const warnings = report.warnings || [];
	const skipped = report.skipped || [];
	const renamed = report.renamed || [];
	const kindLabel = {
		cpt: __( 'Post type', 'nexter-extension' ),
		taxonomy: __( 'Taxonomy', 'nexter-extension' ),
		group_fields: __( 'Field group', 'nexter-extension' ),
	};
	const created =
		( report.post_types?.created || 0 ) +
		( report.taxonomies?.created || 0 ) +
		( report.groups?.created || 0 );
	const failed =
		( report.post_types?.failed || 0 ) +
		( report.taxonomies?.failed || 0 ) +
		( report.groups?.failed || 0 ) +
		( values.failed || 0 );

	return (
		<Container direction="column" gap="md" className="nxt_cf_w100">
			<Alert variant={ failed || errors.length ? 'warning' : 'success' }>
				{ failed || errors.length
					? __( 'The migration finished, but some items did not come across.', 'nexter-extension' )
					: __( 'The migration finished cleanly.', 'nexter-extension' ) }
			</Alert>

			<Container gap="sm" wrap="wrap">
				<Stat value={ report.post_types?.created || 0 } label={ __( 'Post types', 'nexter-extension' ) } />
				<Stat value={ report.taxonomies?.created || 0 } label={ __( 'Taxonomies', 'nexter-extension' ) } />
				<Stat value={ report.groups?.created || 0 } label={ __( 'Field groups', 'nexter-extension' ) } />
				<Stat value={ values.written || 0 } label={ __( 'Values written', 'nexter-extension' ) } />
			</Container>

			<Container gap="sm" wrap="wrap">
				<Stat muted value={ values.unchanged || 0 } label={ __( 'Already up to date', 'nexter-extension' ) } />
				<Stat muted value={ values.skipped || 0 } label={ __( 'Fields with no source value', 'nexter-extension' ) } />
				<Stat muted value={ values.failed || 0 } label={ __( 'Values refused', 'nexter-extension' ) } />
				<Stat muted value={ report.disabled || 0 } label={ __( 'Source items disabled', 'nexter-extension' ) } />
			</Container>

			{ renamed.length > 0 && (
				<Alert variant="info">
					<Container direction="column" gap="sm">
						<span className="nxt_cf_label">{ __( 'Renamed to avoid a key clash', 'nexter-extension' ) }</span>
						<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
							{ renamed.map( ( r, i ) => (
								<li key={ `${ r.from }-${ i }` } className="nxt_cf_text">
									{ `${ kindLabel[ r.kind ] || r.kind }: ` }
									<code>{ r.from }</code>
									{ ' → ' }
									<code>{ r.to }</code>
								</li>
							) ) }
						</ul>
					</Container>
				</Alert>
			) }

			{ skipped.length > 0 && (
				<Alert variant="warning">
					<Container direction="column" gap="sm">
						<span className="nxt_cf_label">
							{ `${ __( 'Not created', 'nexter-extension' ) } (${ skipped.length })` }
						</span>
						<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
							{ skipped.map( ( sk, i ) => (
								<li key={ `${ sk.key }-${ i }` } className="nxt_cf_text">
									{ `${ kindLabel[ sk.kind ] || sk.kind }: ` }
									<strong>{ sk.label || sk.key }</strong>
									{ sk.key ? ` (${ sk.key })` : '' }
									{ sk.reason ? ` — ${ sk.reason }` : '' }
									{ sk.suggested_key && (
										<span className="nx-muted">
											{ ` ${ __( 'Re-scan and tick the suggested key to import it as', 'nexter-extension' ) } ` }
											<code>{ sk.suggested_key }</code>
											{ '.' }
										</span>
									) }
								</li>
							) ) }
						</ul>
					</Container>
				</Alert>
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

			{ errors.length > 0 && (
				<Container direction="column" gap="sm" className="nxt_cf_card">
					<span className="nxt_cf_label">
						{ `${ __( 'Errors', 'nexter-extension' ) } (${ errors.length })` }
					</span>
					<ul className="nxt_cf_m0" style={ { paddingInlineStart: '18px' } }>
						{ errors.slice( 0, MAX_ERRORS_SHOWN ).map( ( e, i ) => (
							<li key={ i } className="nxt_cf_text">{ e }</li>
						) ) }
					</ul>
					{ errors.length > MAX_ERRORS_SHOWN && (
						<span className="nx-muted">
							{ `${ errors.length - MAX_ERRORS_SHOWN } ${ __( 'more not shown.', 'nexter-extension' ) }` }
						</span>
					) }
				</Container>
			) }

			<Container justify="between" align="center" gap="sm" wrap="wrap">
				<Container gap="sm" wrap="wrap">
					<Button variant="secondary" onClick={ onRollback } disabled={ busy } loading={ busy === 'rollback' }>
						{ __( 'Undo this migration', 'nexter-extension' ) }
					</Button>
					<Button variant="ghost" onClick={ onCleanup } disabled={ busy } loading={ busy === 'cleanup' }>
						{ __( 'Delete value backups', 'nexter-extension' ) }
					</Button>
				</Container>
				<Button variant="primary" onClick={ onDone } disabled={ !! busy }>
					{ created ? __( 'View imported items', 'nexter-extension' ) : __( 'Done', 'nexter-extension' ) }
				</Button>
			</Container>

			<span className="nx-muted">
				{ __(
					'Deleting the backups frees the rows they occupy, but undo stops working once they are gone.',
					'nexter-extension'
				) }
			</span>
		</Container>
	);
}

export default memo( RunResult );
