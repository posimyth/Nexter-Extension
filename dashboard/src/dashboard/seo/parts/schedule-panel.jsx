/**
 * Auto-scan schedule, in the side panel.
 *
 * Was a modal over the dashboard. It opens beside the page now, like every
 * other settings form, so the score it is scheduling stays visible.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import NxSidePanel from '../../../components/nx-side-panel';
import NxButton from '../../../components/nx-button';
import NxSelect from '../../../components/nx-select';
import { NxField } from '../../../components/nx-form';
import NxSwitch from '../../../components/nx-switch';
import { NxPanelGroup, NxPanelRow, NxChoiceList } from '../../../components/nx-panel';
import { Alert } from '../../../components/nx-controls';
import { saveAuditSchedule } from '../seo-api';
import { formatLocal } from './audit-utils';

const DAYS = [
	{ value: 'sun', label: __( 'Sunday', 'nexter-extension' ) },
	{ value: 'mon', label: __( 'Monday', 'nexter-extension' ) },
	{ value: 'tue', label: __( 'Tuesday', 'nexter-extension' ) },
	{ value: 'wed', label: __( 'Wednesday', 'nexter-extension' ) },
	{ value: 'thu', label: __( 'Thursday', 'nexter-extension' ) },
	{ value: 'fri', label: __( 'Friday', 'nexter-extension' ) },
	{ value: 'sat', label: __( 'Saturday', 'nexter-extension' ) },
];

const FREQUENCIES = [
	{ value: 'off', label: __( 'Off', 'nexter-extension' ) },
	{ value: 'daily', label: __( 'Every day', 'nexter-extension' ) },
	{ value: 'weekly', label: __( 'Every week', 'nexter-extension' ) },
	{ value: 'monthly', label: __( 'Every month', 'nexter-extension' ) },
];

const SchedulePanel = ( { open, initial, nextRunAt, onClose, onSaved } ) => {
	const [ frequency, setFrequency ] = useState( 'off' );
	const [ time, setTime ] = useState( '17:00' );
	const [ day, setDay ] = useState( 'sun' );
	const [ monthDay, setMonthDay ] = useState( 1 );
	const [ emailOn, setEmailOn ] = useState( false );
	const [ emailTo, setEmailTo ] = useState( '' );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ emailError, setEmailError ] = useState( null );

	useEffect( () => {
		if ( ! open ) return;
		setFrequency( initial?.frequency || 'off' );
		setTime( initial?.time || '17:00' );
		setDay( initial?.day || 'sun' );
		setMonthDay( initial?.month_day || 1 );
		setEmailOn( !! initial?.email_enabled );
		setEmailTo( initial?.email_to || '' );
		setError( null );
		setEmailError( null );
	}, [ open, initial ] );

	const monthDays = useMemo( () => [
		...Array.from( { length: 28 }, ( _, i ) => ( { value: i + 1, label: String( i + 1 ) } ) ),
		{ value: 'last', label: __( 'Last day of the month', 'nexter-extension' ) },
	], [] );

	const hint = 'off' === frequency
		? __( 'Audits only run when you start one.', 'nexter-extension' )
		: ( nextRunAt
			? sprintf( /* translators: %s: date and time of the next scan */ __( 'Next scan: %s, in your site’s timezone.', 'nexter-extension' ), formatLocal( nextRunAt ) )
			: __( 'Uses your site’s timezone.', 'nexter-extension' ) );

	const save = () => {
		const email = emailTo.trim();
		if ( emailOn && email && ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( email ) ) {
			setEmailError( __( 'Enter a valid email address.', 'nexter-extension' ) );
			return;
		}
		setSaving( true );
		setError( null );
		saveAuditSchedule( { frequency, time, day, month_day: monthDay, email_enabled: emailOn, email_to: email } )
			.then( ( res ) => {
				onSaved?.( res );
				onClose?.();
			} )
			.catch( ( e ) => setError( e.message || String( e ) ) )
			.finally( () => setSaving( false ) );
	};

	return (
		<NxSidePanel
			open={ open }
			title={ __( 'Schedule audits', 'nexter-extension' ) }
			byline={ __( 'Run the SEO audit automatically and get the report by email.', 'nexter-extension' ) }
			onClose={ onClose }
			footer={
				<>
					<NxButton size="sm" onClick={ onClose } disabled={ saving }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton size="sm" variant="primary" onClick={ save } loading={ saving }>{ __( 'Save schedule', 'nexter-extension' ) }</NxButton>
				</>
			}
		>
			<div className="nxt_panel_stack">
				<NxPanelGroup title={ __( 'How often', 'nexter-extension' ) }>
					<NxChoiceList
						name="nxt-seo-freq"
						ariaLabel={ __( 'How often', 'nexter-extension' ) }
						value={ frequency }
						onChange={ setFrequency }
						options={ FREQUENCIES }
					/>
				</NxPanelGroup>
				<p className="nx-hint nxt_panel_note">{ hint }</p>

				{ 'off' !== frequency &&
					<NxPanelGroup title={ __( 'When', 'nexter-extension' ) }>
						{ 'weekly' === frequency &&
							<NxField label={ __( 'Day', 'nexter-extension' ) }>
								<NxSelect options={ DAYS } value={ day } onChange={ setDay } ariaLabel={ __( 'Day of the week', 'nexter-extension' ) } />
							</NxField>
						}
						{ 'monthly' === frequency &&
							<NxField label={ __( 'Day of the month', 'nexter-extension' ) }>
								<NxSelect options={ monthDays } value={ monthDay } onChange={ setMonthDay } ariaLabel={ __( 'Day of the month', 'nexter-extension' ) } />
							</NxField>
						}
						<NxField label={ __( 'Time', 'nexter-extension' ) } htmlFor="nxt-seo-sched-time">
							<input id="nxt-seo-sched-time" type="time" className="nx-input" value={ time } onChange={ ( e ) => setTime( e.target.value ) } />
						</NxField>
					</NxPanelGroup>
				}

				<NxPanelGroup title={ __( 'Report', 'nexter-extension' ) }>
					<NxPanelRow
						label={ __( 'Email me the report', 'nexter-extension' ) }
						description={ __( 'Sent after each scan.', 'nexter-extension' ) }
						stacked
						control={
							<NxSwitch
								checked={ emailOn }
								onChange={ ( v ) => {
									setEmailOn( v );
									if ( ! v ) setEmailError( null );
								} }
								label={ __( 'Email me the report', 'nexter-extension' ) }
							/>
						}
					>
						{ emailOn &&
							<NxField label={ __( 'Send to', 'nexter-extension' ) } htmlFor="nxt-seo-sched-email" hint={ emailError ? undefined : __( 'Leave empty to use the site admin email.', 'nexter-extension' ) }>
								<input
									id="nxt-seo-sched-email"
									type="email"
									className={ `nx-input${ emailError ? ' nx-input--error' : '' }` }
									value={ emailTo }
									placeholder="name@example.com"
									autoComplete="email"
									onChange={ ( e ) => {
										setEmailTo( e.target.value );
										if ( emailError ) setEmailError( null );
									} }
								/>
								{ emailError && <span className="nx-error">{ emailError }</span> }
							</NxField>
						}
					</NxPanelRow>
				</NxPanelGroup>

				{ error && <Alert variant="danger">{ error }</Alert> }
			</div>
		</NxSidePanel>
	);
};

export default SchedulePanel;
