/**
 * Migration step 3 — options, then an explicit confirmation.
 *
 * @package Nexter_Extension
 * @since 4.8.1
 */

import React, { memo } from 'react';
import { Checkbox, Alert } from 'nxt-dashboard/components/nx-controls';
import { Container } from '../ui/fields';
import { FormToggleRow } from '../ui/fields';

import { __ } from '@wordpress/i18n';

/**
 * Above this many value writes the run is worth describing as long-running, so the operator knows to leave
 * the tab open.
 */
export const LONG_IMPORT_VALUE_COUNT = 2000;

function RunOptions( {
	plan,
	importValues,
	onImportValuesChange,
	disableSource,
	onDisableSourceChange,
	confirmed,
	onConfirmedChange,
	busy,
} ) {
	const valueCount = plan ? plan.value_count || 0 : 0;
	const isLong = importValues && valueCount > LONG_IMPORT_VALUE_COUNT;

	return (
		<Container direction="column" gap="md" className="nxt_cf_w100">
			<Container direction="column" gap="sm" className="nxt_cf_card">
				<FormToggleRow
					label={ __( 'Copy field values as well as definitions', 'nexter-extension' ) }
					help={ __(
						'Turn this off to bring across only the post types, taxonomies and field groups, leaving existing content untouched.',
						'nexter-extension'
					) }
					checked={ !! importValues }
					onChange={ onImportValuesChange }
				/>
				<FormToggleRow
					label={ __( 'Deactivate the source plugin’s definitions afterwards', 'nexter-extension' ) }
					help={ __(
						'Stops both plugins rendering the same fields twice. Nothing is deleted, and it is skipped automatically if any item fails.',
						'nexter-extension'
					) }
					checked={ !! disableSource }
					onChange={ onDisableSourceChange }
				/>
			</Container>

			{ isLong && (
				<Alert variant="info">
					{ __(
						'This is a large migration, so it will take a while. Values are copied in batches — keep this tab open, and if you do close it the migration can be resumed from where it stopped.',
						'nexter-extension'
					) }
				</Alert>
			) }

			<Alert variant="info">
				{ __(
					'Value backups are written as the import runs, so it can be rolled back afterwards from the result screen.',
					'nexter-extension'
				) }
			</Alert>

			<Container align="start" gap="sm" className="nxt_cf_card">
				<Checkbox
					checked={ !! confirmed }
					onChange={ onConfirmedChange }
					disabled={ busy }
					label={ <span className="screen-reader-text">{ __( 'Confirm the migration plan', 'nexter-extension' ) }</span> }
				/>
				<span className="nxt_cf_text">
					{ __(
						'I have reviewed the plan and want to run this migration.',
						'nexter-extension'
					) }
				</span>
			</Container>
		</Container>
	);
}

export default memo( RunOptions );
