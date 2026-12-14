/**
 * Live progress for a batched migration.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { memo } from 'react';
import { Button, Alert, Spinner } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';

import { __ } from '@wordpress/i18n';

function RunProgress( { job, stopping, onStop } ) {
	// No job yet means the start request is still in flight — and that request is not a formality: it scans
	// the source and writes every post type, taxonomy and field group before it returns, which takes seconds.
	if ( ! job ) {
		return (
			<Container direction="column" gap="md" className="nxt_cf_w100">
				<Container align="center" gap="sm">
					<Spinner />
					<span className="nxt_cf_label">
						{ __( 'Preparing the migration…', 'nexter-extension' ) }
					</span>
				</Container>

				<div
					className="nxt_cf_bar nxt-mig-indeterminate"
					role="progressbar"
					aria-label={ __( 'Migration progress', 'nexter-extension' ) }
				>
					<div className="nxt-mig-indeterminate__bar nxt_cf_bar__fill" />
				</div>

				<Alert variant="info">
					{ __(
						'Creating the post types, taxonomies and field groups. Copying values starts once they exist — keep this page open.',
						'nexter-extension'
					) }
				</Alert>
			</Container>
		);
	}

	const total = Number( job.total ) || 0;
	const done = Number( job.processed ) || 0;
	// A job with no objects still has definitions to report, so treat "no work" as complete rather
	// than dividing by zero and rendering NaN%.
	const pct = total > 0 ? Math.min( 100, Math.round( ( done / total ) * 100 ) ) : 100;
	const values = job.values || {};

	return (
		<Container direction="column" gap="md" className="nxt_cf_w100">
			<Container direction="column" gap="sm">
				<Container justify="between" align="center" gap="md" wrap="wrap">
					<span className="nxt_cf_label">
						{ __( 'Copying values…', 'nexter-extension' ) }
					</span>
					<span className="nx-muted" style={ { fontVariantNumeric: 'tabular-nums' } }>
						{ `${ done } / ${ total } ${ __( 'objects', 'nexter-extension' ) } · ${ pct }%` }
					</span>
				</Container>

				<div
					className="nxt_cf_bar"
					role="progressbar"
					aria-valuenow={ pct }
					aria-valuemin={ 0 }
					aria-valuemax={ 100 }
					aria-label={ __( 'Migration progress', 'nexter-extension' ) }
				>
					<div className="nxt_cf_bar__fill" style={ { width: `${ pct }%` } } />
				</div>
			</Container>

			<Container gap="md" wrap="wrap">
				<span className="nx-muted">
					{ `${ __( 'Written', 'nexter-extension' ) }: ${ values.written || 0 }` }
				</span>
				<span className="nx-muted">
					{ `${ __( 'Already up to date', 'nexter-extension' ) }: ${ values.unchanged || 0 }` }
				</span>
				<span className="nx-muted">
					{ `${ __( 'Fields with no source value', 'nexter-extension' ) }: ${ values.skipped || 0 }` }
				</span>
				<span className="nx-muted">
					{ `${ __( 'Refused', 'nexter-extension' ) }: ${ values.failed || 0 }` }
				</span>
			</Container>

			<Alert variant="info">
				{ __(
					'Values are copied in small batches, so this page can stay open on a large site without timing out. Leaving the page will pause the migration, not lose it.',
					'nexter-extension'
				) }
			</Alert>

			<Container justify="end">
				<Button variant="secondary" onClick={ onStop } disabled={ stopping } loading={ stopping }>
					{ __( 'Stop', 'nexter-extension' ) }
				</Button>
			</Container>
		</Container>
	);
}

export default memo( RunProgress );
