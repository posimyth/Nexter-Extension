/**
 * Content SEO – reusable field components.
 * 
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import SeoTitleInput from '../SeoTitleInput';
import { __, sprintf } from '../../utils/i18n';
import { Tooltip, Container, Typography, Field as NxpField, Button, MultiSelect, Dropdown, Input } from 'nexter-ui-component';

function TrashIcon() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.33" d="m13 3.667-.413 6.683c-.106 1.708-.159 2.562-.586 3.176-.212.303-.484.56-.8.752-.64.389-1.495.389-3.206.389-1.713 0-2.57 0-3.209-.39a2.7 2.7 0 0 1-.8-.753c-.428-.615-.48-1.47-.583-3.18L3 3.667M2 3.666h12m-3.296 0-.455-.939c-.303-.623-.454-.935-.715-1.13a1.3 1.3 0 0 0-.183-.114c-.288-.15-.635-.15-1.328-.15-.71 0-1.066 0-1.36.156a1.3 1.3 0 0 0-.185.12c-.264.202-.41.525-.706 1.172l-.403.885M6.333 11V7M9.667 11V7"/></svg>
	);
}

/**
 * Repeater: schema.org ListItem-style rows (name + URL) for BreadcrumbList itemListElement.
 */
export function BreadcrumbItemsRepeaterField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
	namePlaceholder,
	urlPlaceholder,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="sm" role="group" aria-label={ label || undefined }>
				{ list.length > 0 && (
					<Container gap="xs" align="center">
						<Typography variant="md" className="nxp-weight-medium nxp-m-0" style={ { flex: 1, minWidth: 0 } }>
							{ __( 'Name', 'nexter-extension' ) }
						</Typography>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0" style={ { flex: 1, minWidth: 0 } }>
							{ __( 'URL', 'nexter-extension' ) }
						</Typography>
						<span style={ { width: 32, flexShrink: 0 } } aria-hidden="true" />
					</Container>
				) }
				{ list.map( ( row, i ) => (
					<Container key={ `bc-${ i }` } gap="xs" align="center">
						<div style={ { flex: 1, minWidth: 0 } }>
							<SeoTitleInput
								value={ row?.name || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], name: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
								placeholder={ namePlaceholder || __( 'Name', 'nexter-extension' ) }
							/>
						</div>
						<div style={ { flex: 1, minWidth: 0 } }>
							<SeoTitleInput
								value={ row?.item || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], item: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
								placeholder={ urlPlaceholder || __( 'Enter URL or use @ for variables', 'nexter-extension' ) }
							/>
						</div>
						<Button
							variant="ghost"
							size="sm"
							icon
							aria-label={ __( 'Remove', 'nexter-extension' ) }
							onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
						>
							<TrashIcon />
						</Button>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, { name: '', item: '' } ] ) }
					>
						{ addButtonLabel || __( '+ Add New', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

const COURSE_INSTANCE_MODES = [
	{ value: 'online', label: __( 'Online', 'nexter-extension' ) },
	{ value: 'onsite', label: __( 'Onsite', 'nexter-extension' ) },
	{ value: 'blended', label: __( 'Blended', 'nexter-extension' ) },
	{ value: 'synchronous', label: __( 'Synchronous', 'nexter-extension' ) },
	{ value: 'asynchronous', label: __( 'Asynchronous', 'nexter-extension' ) },
	{ value: 'full-time', label: __( 'Full-Time', 'nexter-extension' ) },
	{ value: 'part-time', label: __( 'Part-Time', 'nexter-extension' ) },
];

const COURSE_OFFER_CATEGORIES = [
	{ value: 'Free', label: __( 'Free', 'nexter-extension' ) },
	{ value: 'Partially Free', label: __( 'Partially Free', 'nexter-extension' ) },
	{ value: 'Subscription', label: __( 'Subscription', 'nexter-extension' ) },
	{ value: 'Paid', label: __( 'Paid', 'nexter-extension' ) },
];

/**
 * Repeater: CourseInstance rows.
 */
export function CourseInstanceListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		courseMode: 'online',
		startDate: '',
		endDate: '',
		location: '',
		instructor: '',
	} );

	const textFields = [
		{ key: 'startDate', label: __( 'Start Date', 'nexter-extension' ), placeholder: __( 'ISO 8601 or variable', 'nexter-extension' ) },
		{ key: 'endDate', label: __( 'End Date', 'nexter-extension' ), placeholder: __( 'ISO 8601 or variable', 'nexter-extension' ) },
		{ key: 'location', label: __( 'Location', 'nexter-extension' ) },
		{ key: 'instructor', label: __( 'Instructor', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `ci-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: instance number */ __( 'Instance %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Course Mode', 'nexter-extension' ) }</Typography>
							<Dropdown
								value={ row?.courseMode || 'online' }
								options={ COURSE_INSTANCE_MODES }
								onChange={ ( val ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], courseMode: val };
									sync( next );
								} }
							/>
						</Container>
						{ textFields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
									placeholder={ field.placeholder }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Instance', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Instance', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Course Offer rows.
 */
export function CourseOfferListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { price: '', priceCurrency: '', category: 'Paid' } );

	const textFields = [
		{ key: 'price', label: __( 'Price', 'nexter-extension' ) },
		{ key: 'priceCurrency', label: __( 'Currency', 'nexter-extension' ), placeholder: 'USD' },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `co-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: offer number */ __( 'Offer %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ textFields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
									placeholder={ field.placeholder }
								/>
							</Container>
						) ) }
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Price Category', 'nexter-extension' ) }</Typography>
							<Dropdown
								value={ row?.category || 'Paid' }
								options={ COURSE_OFFER_CATEGORIES }
								onChange={ ( val ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], category: val };
									sync( next );
								} }
							/>
						</Container>
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Offer', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Offer', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: nested Course parts (program children).
 */
export function CoursePartListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { name: '', url: '', description: '' } );

	const fields = [
		{ key: 'name', label: __( 'Course Name', 'nexter-extension' ) },
		{ key: 'url', label: __( 'Course URL', 'nexter-extension' ) },
		{ key: 'description', label: __( 'Description', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `cp-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ /* translators: %d: part number */ sprintf( __( 'Part %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Part', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Part', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Event locations as Place + flat postal address fields.
 */
export function EventLocationListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		name: '',
		streetAddress: '',
		addressLocality: '',
		addressRegion: '',
		postalCode: '',
		addressCountry: '',
	} );

	const fields = [
		{ key: 'name', label: __( 'Venue Name', 'nexter-extension' ) },
		{ key: 'streetAddress', label: __( 'Street Address', 'nexter-extension' ) },
		{ key: 'addressLocality', label: __( 'City', 'nexter-extension' ) },
		{ key: 'addressRegion', label: __( 'State / Region', 'nexter-extension' ) },
		{ key: 'postalCode', label: __( 'Postal Code', 'nexter-extension' ) },
		{ key: 'addressCountry', label: __( 'Country', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `evloc-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: location number */ __( 'Location %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Location', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Location', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Event performers (Person name rows).
 */
export function EventPerformerListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { name: '' } );

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `evpf-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: performer number */ __( 'Performer %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Name', 'nexter-extension' ) }</Typography>
							<SeoTitleInput
								value={ row?.name || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], name: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
							/>
						</Container>
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Performer', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Performer', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: FAQPage mainEntity — Question name, optional URL/image, answer text.
 */
export function FaqMainEntityListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		name: '',
		url: '',
		image: '',
		answerText: '',
	} );

	const fields = [
		{ key: 'name', label: __( 'Question', 'nexter-extension' ) },
		{ key: 'url', label: __( 'URL', 'nexter-extension' ) },
		{ key: 'image', label: __( 'Image', 'nexter-extension' ) },
		{ key: 'answerText', label: __( 'Answer', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `faq-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: question number */ __( 'Question %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Question', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Question', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: HowTo steps (HowToStep: name, text, image, video, url).
 */
export function HowToStepListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		name: '',
		text: '',
		image: '',
		video: '',
		url: '',
	} );

	const fields = [
		{ key: 'name', label: __( 'Step Name', 'nexter-extension' ) },
		{ key: 'text', label: __( 'Instructions', 'nexter-extension' ) },
		{ key: 'image', label: __( 'Image', 'nexter-extension' ) },
		{ key: 'video', label: __( 'Video', 'nexter-extension' ) },
		{ key: 'url', label: __( 'URL', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `hts-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: step number */ __( 'Step %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Step', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Step', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: HowToSupply / HowToTool rows (name only).
 */
export function HowToNameOnlyListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
	removeRowLabel,
	rowLegendFn,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { name: '' } );
	const legend = typeof rowLegendFn === 'function'
		? rowLegendFn
		: ( i ) => sprintf( /* translators: %d: item number */ __( 'Item %d', 'nexter-extension' ), i + 1 );

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `htn-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">{ legend( i ) }</Typography>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Name', 'nexter-extension' ) }</Typography>
							<SeoTitleInput
								value={ row?.name || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], name: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
							/>
						</Container>
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ removeRowLabel || __( 'Remove', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

const LB_SCHEMA_DAY_OPTIONS = [
	{ value: 'https://schema.org/Monday', label: __( 'Monday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Tuesday', label: __( 'Tuesday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Wednesday', label: __( 'Wednesday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Thursday', label: __( 'Thursday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Friday', label: __( 'Friday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Saturday', label: __( 'Saturday', 'nexter-extension' ) },
	{ value: 'https://schema.org/Sunday', label: __( 'Sunday', 'nexter-extension' ) },
];

/**
 * Repeater: LocalBusiness openingHoursSpecification rows.
 */
export function LocalBusinessOpeningHoursListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { dayOfWeek: [], opens: '', closes: '' } );

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `lbh-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: hours row number */ __( 'Hours %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Days', 'nexter-extension' ) }</Typography>
							<MultiSelect
								searchable={ false }
								options={ LB_SCHEMA_DAY_OPTIONS }
								value={ Array.isArray( row?.dayOfWeek ) ? row.dayOfWeek : [] }
								placeholder={ __( 'Select days', 'nexter-extension' ) }
								onChange={ ( opts ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], dayOfWeek: opts };
									sync( next );
								} }
							/>
						</Container>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Opens', 'nexter-extension' ) }</Typography>
							<SeoTitleInput
								value={ row?.opens || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], opens: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
								placeholder="09:00:00"
							/>
						</Container>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Closes', 'nexter-extension' ) }</Typography>
							<SeoTitleInput
								value={ row?.closes || '' }
								onChange={ ( v ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], closes: v };
									sync( next );
								} }
								options={ variableOptions }
								mentionQueryPattern={ mentionQueryPattern }
								placeholder="17:00:00"
							/>
						</Container>
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove hours', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Opening Hours', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Brand rows for LocalBusiness.
 */
export function LocalBusinessBrandListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { name: '', logo: '', url: '' } );

	const fields = [
		{ key: 'name', label: __( 'Name', 'nexter-extension' ) },
		{ key: 'logo', label: __( 'Logo', 'nexter-extension' ) },
		{ key: 'url', label: __( 'URL', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `lbb-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: brand number */ __( 'Brand %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Brand', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Brand', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

const LB_CONTACT_OPTIONS = [
	{ value: '', label: __( '—', 'nexter-extension' ) },
	{ value: 'https://schema.org/TollFree', label: __( 'Toll-Free', 'nexter-extension' ) },
	{ value: 'https://schema.org/HearingImpairedSupported', label: __( 'Hearing-Impaired Support', 'nexter-extension' ) },
];

/**
 * Repeater: ContactPoint rows for LocalBusiness.
 */
export function LocalBusinessContactPointListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		contactType: '',
		email: '',
		telephone: '',
		faxNumber: '',
		contactOption: '',
		areaServed: '',
		productSupported: '',
	} );

	const setField = ( i, key, v ) => {
		const next = [ ...list ];
		next[ i ] = { ...next[ i ], [ key ]: v };
		sync( next );
	};

	const textField = ( row, i, key, fieldLabel ) => (
		<Container direction="column" gap="xs">
			<Typography variant="md" className="nxp-m-0">{ fieldLabel }</Typography>
			<SeoTitleInput
				value={ row?.[ key ] || '' }
				onChange={ ( v ) => setField( i, key, v ) }
				options={ variableOptions }
				mentionQueryPattern={ mentionQueryPattern }
			/>
		</Container>
	);

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `lbc-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: contact number */ __( 'Contact %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ textField( row, i, 'contactType', __( 'Contact Type', 'nexter-extension' ) ) }
						{ textField( row, i, 'email', __( 'Email', 'nexter-extension' ) ) }
						{ textField( row, i, 'telephone', __( 'Telephone', 'nexter-extension' ) ) }
						{ textField( row, i, 'faxNumber', __( 'Fax', 'nexter-extension' ) ) }
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Contact Option', 'nexter-extension' ) }</Typography>
							<Dropdown
								value={ row?.contactOption || '' }
								options={ LB_CONTACT_OPTIONS }
								onChange={ ( val ) => setField( i, 'contactOption', val ) }
							/>
						</Container>
						{ textField( row, i, 'areaServed', __( 'Area Served', 'nexter-extension' ) ) }
						{ textField( row, i, 'productSupported', __( 'Product Supported', 'nexter-extension' ) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Contact', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Contact Point', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Employee (Person) rows for LocalBusiness.
 */
export function LocalBusinessEmployeeListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( { name: '', jobTitle: '', email: '', telephone: '' } );

	const fields = [
		{ key: 'name', label: __( 'Name', 'nexter-extension' ) },
		{ key: 'jobTitle', label: __( 'Job Title', 'nexter-extension' ) },
		{ key: 'email', label: __( 'Email', 'nexter-extension' ) },
		{ key: 'telephone', label: __( 'Telephone', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `lbe-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: employee number */ __( 'Employee %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						{ fields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Employee', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Employee', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: Place / VirtualLocation rows (location, hasPOS, founding location).
 */
export function LocalBusinessPlaceListField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	addButtonLabel,
} ) {
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );
	const emptyRow = () => ( {
		placeType: 'Place',
		name: '',
		streetAddress: '',
		addressLocality: '',
		addressRegion: '',
		postalCode: '',
		addressCountry: '',
		url: '',
	} );

	const placeTypeOptions = [
		{ value: 'Place', label: __( 'Physical Location', 'nexter-extension' ) },
		{ value: 'VirtualLocation', label: __( 'Virtual Location', 'nexter-extension' ) },
	];

	const textFields = [
		{ key: 'name', label: __( 'Name', 'nexter-extension' ) },
		{ key: 'streetAddress', label: __( 'Street Address', 'nexter-extension' ) },
		{ key: 'addressLocality', label: __( 'City', 'nexter-extension' ) },
		{ key: 'addressRegion', label: __( 'State / Region', 'nexter-extension' ) },
		{ key: 'postalCode', label: __( 'Postal Code', 'nexter-extension' ) },
		{ key: 'addressCountry', label: __( 'Country', 'nexter-extension' ) },
		{ key: 'url', label: __( 'URL', 'nexter-extension' ) },
	];

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="md" role="group" aria-label={ label || undefined }>
				{ list.map( ( row, i ) => (
					<Container
						key={ `lbp-${ i }` }
						direction="column"
						gap="sm"
						className="nxp-border nxp-rounded-md nxp-p-12"
					>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0">
							{ sprintf( /* translators: %d: place number */ __( 'Place %d', 'nexter-extension' ), i + 1 ) }
						</Typography>
						<Container direction="column" gap="xs">
							<Typography variant="md" className="nxp-m-0">{ __( 'Type', 'nexter-extension' ) }</Typography>
							<Dropdown
								value={ row?.placeType === 'VirtualLocation' ? 'VirtualLocation' : 'Place' }
								options={ placeTypeOptions }
								onChange={ ( val ) => {
									const next = [ ...list ];
									next[ i ] = { ...next[ i ], placeType: val };
									sync( next );
								} }
							/>
						</Container>
						{ textFields.map( ( field ) => (
							<Container key={ field.key } direction="column" gap="xs">
								<Typography variant="md" className="nxp-m-0">{ field.label }</Typography>
								<SeoTitleInput
									value={ row?.[ field.key ] || '' }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], [ field.key ]: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
								/>
							</Container>
						) ) }
						<div>
							<Button
								variant="ghost"
								size="sm"
								className="nxp-text-error"
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								{ __( 'Remove Place', 'nexter-extension' ) }
							</Button>
						</div>
					</Container>
				) ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, emptyRow() ] ) }
					>
						{ addButtonLabel || __( '+ Add Place', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Repeater: arbitrary key / value pairs (e.g. extra JSON-LD properties).
 */
export function KeyValueRepeaterField( {
	id,
	name,
	label,
	tooltip,
	tooltipPosition,
	help,
	rows = [],
	onChange,
	variableOptions = [],
	mentionQueryPattern,
	keyPlaceholder,
	valuePlaceholder,
	addButtonLabel,
} ) {
	const inputId = id || name || 'kv-repeater';
	const list = Array.isArray( rows ) ? rows : [];
	const sync = ( next ) => onChange?.( next );

	return (
		<NxpField
			label={ label }
			tooltip={ tooltip }
			tooltipPosition={ tooltipPosition }
			hint={ help }
		>
			<Container direction="column" gap="sm" role="group" aria-label={ label || undefined }>
				{ list.length > 0 && (
					<Container gap="xs" align="center">
						<Typography variant="md" className="nxp-weight-medium nxp-m-0" style={ { flex: 1, minWidth: 0 } }>
							{ __( 'Key', 'nexter-extension' ) }
						</Typography>
						<Typography variant="md" className="nxp-weight-medium nxp-m-0" style={ { flex: 1, minWidth: 0 } }>
							{ __( 'Value', 'nexter-extension' ) }
						</Typography>
						<span style={ { width: 32, flexShrink: 0 } } aria-hidden="true" />
					</Container>
				) }
				{ list.map( ( row, i ) => {
					const keyStr = row?.key != null ? String( row.key ) : '';
					const valStr = row?.value != null ? String( row.value ) : '';
					const valueNonEmpty = valStr.trim() !== '';
					const keyEmpty = keyStr.trim() === '';
					const showKeyError = valueNonEmpty && keyEmpty;
					return (
						<Container key={ `kv-${ i }` } gap="xs" align="start">
							<div style={ { flex: 1, minWidth: 0 } }>
								<Input
									placeholder={ keyPlaceholder || __( 'Custom Field Name', 'nexter-extension' ) }
									value={ keyStr }
									invalid={ showKeyError }
									onChange={ ( e ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], key: e.target.value };
										sync( next );
									} }
									aria-describedby={ showKeyError ? `${ inputId }-err-${ i }` : undefined }
								/>
								{ showKeyError && (
									<Typography
										id={ `${ inputId }-err-${ i }` }
										variant="xs"
										className="nxp-text-error nxp-m-0"
									>
										{ __( 'Key Cannot Be Empty', 'nexter-extension' ) }
									</Typography>
								) }
							</div>
							<div style={ { flex: 1, minWidth: 0 } }>
								<SeoTitleInput
									value={ valStr }
									onChange={ ( v ) => {
										const next = [ ...list ];
										next[ i ] = { ...next[ i ], value: v };
										sync( next );
									} }
									options={ variableOptions }
									mentionQueryPattern={ mentionQueryPattern }
									placeholder={ valuePlaceholder || __( 'Enter value or use @ for variables', 'nexter-extension' ) }
								/>
							</div>
							<Button
								variant="ghost"
								size="sm"
								icon
								aria-label={ __( 'Remove', 'nexter-extension' ) }
								onClick={ () => sync( list.filter( ( _, j ) => j !== i ) ) }
							>
								<TrashIcon />
							</Button>
						</Container>
					);
				} ) }
				<div>
					<Button
						variant="secondary"
						size="sm"
						onClick={ () => sync( [ ...list, { key: '', value: '' } ] ) }
					>
						{ addButtonLabel || __( '+ Add New', 'nexter-extension' ) }
					</Button>
				</div>
			</Container>
		</NxpField>
	);
}

/**
 * Renders trusted HTML (WP i18n, REST, or sanitized templates). Do not pass raw visitor input.
 *
 * @param {Object} props
 * @param {string} [props.html]
 * @param {string} [props.className]
 * @param {string} [props.tag='div'] DOM tag name
 */
export function HtmlContent( { html, className, tag: Tag = 'div', ...rest } ) {
	if ( html == null ) {
		return null;
	}
	return (
		<Tag
			className={ className }
			dangerouslySetInnerHTML={ { __html: String( html ) } }
			{ ...rest }
		/>
	);
}

export function NexterEditorField(props) {
	const {
		id,
		name,
		label,
		tooltip,
		tooltipPosition,
		help,
		value,
		onChange,
		options = [],
		maxLength,
		required = false,
		mentionQueryPattern,
		placeholder,
		resolveTemplate,
	} = props;

	const inputId = id || name;
	const tooltipText = typeof tooltip === 'string' ? tooltip : null;

	return (
		<Container direction="column" gap="sm" className="nxp-w-full">
			<Container gap="xs" align="center">
				{ label && (
					<label className="nxp-title-label" htmlFor={ inputId }>
						{ label }
						{ required && <span className="nxp-text-error">{ ' ' }*</span> }
					</label>
				) }
				{ tooltipText && (
					<Tooltip content={ tooltipText } position={ tooltipPosition || 'top' } />
				) }
			</Container>

			<SeoTitleInput
				value={ value || '' }
				onChange={ onChange }
				options={ options }
				maxLength={ maxLength }
				mentionQueryPattern={ mentionQueryPattern }
				placeholder={ placeholder }
				resolveTemplate={ resolveTemplate }
			/>

			{ help && (
				<p className='nxp-field__hint nxp-m-0'>{ help }</p>
			) }
		</Container>
	);
}

