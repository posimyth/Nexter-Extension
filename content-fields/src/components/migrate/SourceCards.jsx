/**
 * Migration step 1 — pick the plugin to migrate from.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { memo } from 'react';
import { Button, Spinner, Alert } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';

import { __ } from '@wordpress/i18n';

const BLURB = {
	// One card covers ACF and Secure Custom Fields — SCF is the wordpress.org fork and stores its
	// data identically, so the label reports whichever is active.
	acf: __( 'Post types, taxonomies, field groups and their stored values.', 'nexter-extension' ),
	metabox: __( 'Post types, taxonomies, field groups and their stored values.', 'nexter-extension' ),
	pods: __( 'Pods using meta storage. Table-storage Pods are reported, not imported.', 'nexter-extension' ),
	jetengine: __( 'Field groups and values only. Post types, taxonomies, Relations and Options Pages stay in JetEngine.', 'nexter-extension' ),
};

function SourceCards( { sources, loading, error, selected, onSelect } ) {
	if ( loading ) {
		return (
			<Container align="center" gap="sm" className="nxt_cf_pad nxt_cf_pad--lg">
				<Spinner />
				<span className="nxt_cf_label nx-muted">
					{ __( 'Looking for field plugins…', 'nexter-extension' ) }
				</span>
			</Container>
		);
	}

	if ( error ) {
		return <Alert variant="error">{ error }</Alert>;
	}

	if ( ! sources || ! sources.length ) {
		return (
			<Alert variant="info">
				{ __(
					'No ACF, Meta Box or Pods data was found on this site, so there is nothing to migrate.',
					'nexter-extension'
				) }
			</Alert>
		);
	}

	return (
		<Container direction="column" gap="sm" className="nxt_cf_w100">
			{ sources.map( ( source ) => {
				const isSelected = selected === source.slug;
				return (
					<div
						key={ source.slug }
						className={ `nxt_cf_card${ isSelected ? ' is-selected' : '' }` }
					>
						<Container justify="between" align="center" gap="md" wrap="wrap">
							<Container direction="column" gap="0">
								<span className="nxt_cf_label">{ source.label }</span>
								<span className="nx-muted">
									{ BLURB[ source.slug ] || __( 'Definitions and stored values.', 'nexter-extension' ) }
								</span>
							</Container>
							<Button
								variant={ isSelected ? 'primary' : 'secondary' }
								onClick={ () => onSelect( source.slug ) }
								aria-pressed={ isSelected }
							>
								{ isSelected
									? __( 'Selected', 'nexter-extension' )
									: __( 'Select', 'nexter-extension' ) }
							</Button>
						</Container>
					</div>
				);
			} ) }
		</Container>
	);
}

export default memo( SourceCards );
