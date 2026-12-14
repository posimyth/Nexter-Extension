/**
 * Status toggle (active / inactive).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import { Toggle } from 'nxt-dashboard/components/nx-controls';

export default function StatusToggle( { checked, onChange, disabled, ariaLabel } ) {
	return (
		<Toggle
			checked={ !! checked }
			onChange={ onChange }
			disabled={ disabled }
			label={ ariaLabel }
		/>
	);
}
