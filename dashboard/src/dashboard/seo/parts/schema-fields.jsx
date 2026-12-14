/**
 * The fields of one schema type, drawn from its definition.
 *
 * The old screen had a hand-built component for each of nineteen repeating
 * field types - FAQ questions, HowTo steps, opening hours, course instances -
 * which all did the same thing: a list of rows, each a handful of sub-fields,
 * with Add and Remove. Here that is one repeater, configured per type below,
 * so they look and behave the same and a new type is a config entry.
 *
 * Values that may hold variables are edited as templates (TemplateInput) and
 * converted to and from the stored form with schemaStringToEditor / ToApi,
 * exactly as before.
 */
import React from 'react';
import { __, sprintf } from '@wordpress/i18n';
import NxButton from '../../../components/nx-button';
import NxSelect from '../../../components/nx-select';
import { NxIcon } from '../../../components/nx-ui-icons';
import { NxField, NxCheck } from '../../../components/nx-form';
import TemplateInput from './template-input';
import * as M from './schema-model';

/* ---- Options used by a few repeaters ------------------------------------ */

const COURSE_MODES = [
	{ value: 'online', label: __( 'Online', 'nexter-extension' ) },
	{ value: 'onsite', label: __( 'Onsite', 'nexter-extension' ) },
	{ value: 'blended', label: __( 'Blended', 'nexter-extension' ) },
	{ value: 'synchronous', label: __( 'Synchronous', 'nexter-extension' ) },
	{ value: 'asynchronous', label: __( 'Asynchronous', 'nexter-extension' ) },
	{ value: 'full-time', label: __( 'Full-time', 'nexter-extension' ) },
	{ value: 'part-time', label: __( 'Part-time', 'nexter-extension' ) },
];

const OFFER_CATEGORIES = [
	{ value: 'Free', label: __( 'Free', 'nexter-extension' ) },
	{ value: 'Partially Free', label: __( 'Partially free', 'nexter-extension' ) },
	{ value: 'Subscription', label: __( 'Subscription', 'nexter-extension' ) },
	{ value: 'Paid', label: __( 'Paid', 'nexter-extension' ) },
];

const DAYS = [
	{ value: 'https://schema.org/Monday', label: __( 'Mon', 'nexter-extension' ) },
	{ value: 'https://schema.org/Tuesday', label: __( 'Tue', 'nexter-extension' ) },
	{ value: 'https://schema.org/Wednesday', label: __( 'Wed', 'nexter-extension' ) },
	{ value: 'https://schema.org/Thursday', label: __( 'Thu', 'nexter-extension' ) },
	{ value: 'https://schema.org/Friday', label: __( 'Fri', 'nexter-extension' ) },
	{ value: 'https://schema.org/Saturday', label: __( 'Sat', 'nexter-extension' ) },
	{ value: 'https://schema.org/Sunday', label: __( 'Sun', 'nexter-extension' ) },
];

const CONTACT_OPTIONS = [
	{ value: '', label: __( 'None', 'nexter-extension' ) },
	{ value: 'https://schema.org/TollFree', label: __( 'Toll-free', 'nexter-extension' ) },
	{ value: 'https://schema.org/HearingImpairedSupported', label: __( 'Hearing-impaired support', 'nexter-extension' ) },
];

const PLACE_TYPES = [
	{ value: 'Place', label: __( 'Physical location', 'nexter-extension' ) },
	{ value: 'VirtualLocation', label: __( 'Virtual location', 'nexter-extension' ) },
];

const YES_NO = [
	{ value: 'true', label: __( 'Yes', 'nexter-extension' ) },
	{ value: 'false', label: __( 'No', 'nexter-extension' ) },
];

/* ---- Repeater definitions ------------------------------------------------- */

const t = ( key, label, extra = {} ) => ( { key, label, type: 'tpl', ...extra } );
const sel = ( key, label, options, fallback ) => ( { key, label, type: 'select', options, fallback } );

const ADDRESS = [
	t( 'streetAddress', __( 'Street address', 'nexter-extension' ) ),
	t( 'addressLocality', __( 'City', 'nexter-extension' ) ),
	t( 'addressRegion', __( 'State or region', 'nexter-extension' ) ),
	t( 'postalCode', __( 'Postal code', 'nexter-extension' ) ),
	t( 'addressCountry', __( 'Country', 'nexter-extension' ) ),
];

/*
 * get/set wrap the model's helpers so they all take ( fields, key[, list] ) -
 * the breadcrumb setter is the one that orders its arguments differently.
 */
const REPEATERS = {
	breadcrumb_items: {
		get: ( f, k ) => M.getSchemaBreadcrumbItems( f, k ),
		set: ( f, k, l ) => M.setSchemaBreadcrumbItems( f, l, k ),
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ), t( 'item', __( 'URL', 'nexter-extension' ) ) ],
		empty: () => ( { name: '', item: '' } ),
		item: __( 'Crumb', 'nexter-extension' ),
		add: __( 'Add crumb', 'nexter-extension' ),
		inline: true,
	},
	faq_main_entity_list: {
		get: M.getSchemaFaqMainEntityList,
		set: M.setSchemaFaqMainEntityList,
		fields: [
			t( 'name', __( 'Question', 'nexter-extension' ) ),
			t( 'answerText', __( 'Answer', 'nexter-extension' ), { multiline: true } ),
			t( 'url', __( 'URL', 'nexter-extension' ) ),
			t( 'image', __( 'Image', 'nexter-extension' ) ),
		],
		empty: () => ( { name: '', url: '', image: '', answerText: '' } ),
		item: __( 'Question', 'nexter-extension' ),
		add: __( 'Add question', 'nexter-extension' ),
	},
	how_to_step_list: {
		get: M.getSchemaHowToStepList,
		set: M.setSchemaHowToStepList,
		fields: [
			t( 'name', __( 'Step name', 'nexter-extension' ) ),
			t( 'text', __( 'Instructions', 'nexter-extension' ), { multiline: true } ),
			t( 'image', __( 'Image', 'nexter-extension' ) ),
			t( 'video', __( 'Video', 'nexter-extension' ) ),
			t( 'url', __( 'URL', 'nexter-extension' ) ),
		],
		empty: () => ( { name: '', text: '', image: '', video: '', url: '' } ),
		item: __( 'Step', 'nexter-extension' ),
		add: __( 'Add step', 'nexter-extension' ),
	},
	how_to_supply_list: {
		get: M.getSchemaHowToNamedItemList,
		set: M.setSchemaHowToNamedItemList,
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ) ],
		empty: () => ( { name: '' } ),
		item: __( 'Supply', 'nexter-extension' ),
		add: __( 'Add supply', 'nexter-extension' ),
		inline: true,
	},
	how_to_tool_list: {
		get: M.getSchemaHowToNamedItemList,
		set: M.setSchemaHowToNamedItemList,
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ) ],
		empty: () => ( { name: '' } ),
		item: __( 'Tool', 'nexter-extension' ),
		add: __( 'Add tool', 'nexter-extension' ),
		inline: true,
	},
	local_business_opening_hours_list: {
		get: M.getSchemaLocalBusinessOpeningHoursList,
		set: M.setSchemaLocalBusinessOpeningHoursList,
		fields: [
			{ key: 'dayOfWeek', label: __( 'Days', 'nexter-extension' ), type: 'days' },
			t( 'opens', __( 'Opens', 'nexter-extension' ), { placeholder: '09:00' } ),
			t( 'closes', __( 'Closes', 'nexter-extension' ), { placeholder: '17:00' } ),
		],
		empty: () => ( { dayOfWeek: [], opens: '', closes: '' } ),
		item: __( 'Hours', 'nexter-extension' ),
		add: __( 'Add hours', 'nexter-extension' ),
	},
	local_business_brand_list: {
		get: M.getSchemaLocalBusinessBrandList,
		set: M.setSchemaLocalBusinessBrandList,
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ), t( 'logo', __( 'Logo', 'nexter-extension' ) ), t( 'url', __( 'URL', 'nexter-extension' ) ) ],
		empty: () => ( { name: '', logo: '', url: '' } ),
		item: __( 'Brand', 'nexter-extension' ),
		add: __( 'Add brand', 'nexter-extension' ),
	},
	local_business_contact_point_list: {
		get: M.getSchemaLocalBusinessContactPointList,
		set: M.setSchemaLocalBusinessContactPointList,
		fields: [
			t( 'contactType', __( 'Contact type', 'nexter-extension' ), { placeholder: __( 'e.g. customer service', 'nexter-extension' ) } ),
			t( 'email', __( 'Email', 'nexter-extension' ) ),
			t( 'telephone', __( 'Telephone', 'nexter-extension' ) ),
			t( 'faxNumber', __( 'Fax', 'nexter-extension' ) ),
			sel( 'contactOption', __( 'Contact option', 'nexter-extension' ), CONTACT_OPTIONS, '' ),
			t( 'areaServed', __( 'Area served', 'nexter-extension' ) ),
			t( 'productSupported', __( 'Product supported', 'nexter-extension' ) ),
		],
		empty: () => ( { contactType: '', email: '', telephone: '', faxNumber: '', contactOption: '', areaServed: '', productSupported: '' } ),
		item: __( 'Contact', 'nexter-extension' ),
		add: __( 'Add contact', 'nexter-extension' ),
	},
	local_business_employee_list: {
		get: M.getSchemaLocalBusinessEmployeeList,
		set: M.setSchemaLocalBusinessEmployeeList,
		fields: [
			t( 'name', __( 'Name', 'nexter-extension' ) ),
			t( 'jobTitle', __( 'Job title', 'nexter-extension' ) ),
			t( 'email', __( 'Email', 'nexter-extension' ) ),
			t( 'telephone', __( 'Telephone', 'nexter-extension' ) ),
		],
		empty: () => ( { name: '', jobTitle: '', email: '', telephone: '' } ),
		item: __( 'Employee', 'nexter-extension' ),
		add: __( 'Add employee', 'nexter-extension' ),
	},
	local_business_place_list: {
		get: M.getSchemaLocalBusinessPlaceList,
		set: M.setSchemaLocalBusinessPlaceList,
		fields: [ sel( 'placeType', __( 'Type', 'nexter-extension' ), PLACE_TYPES, 'Place' ), t( 'name', __( 'Name', 'nexter-extension' ) ), ...ADDRESS, t( 'url', __( 'URL', 'nexter-extension' ) ) ],
		empty: () => ( { placeType: 'Place', name: '', streetAddress: '', addressLocality: '', addressRegion: '', postalCode: '', addressCountry: '', url: '' } ),
		item: __( 'Place', 'nexter-extension' ),
		add: __( 'Add place', 'nexter-extension' ),
	},
	event_location_list: {
		get: M.getSchemaEventLocationList,
		set: M.setSchemaEventLocationList,
		fields: [ t( 'name', __( 'Venue name', 'nexter-extension' ) ), ...ADDRESS ],
		empty: () => ( { name: '', streetAddress: '', addressLocality: '', addressRegion: '', postalCode: '', addressCountry: '' } ),
		item: __( 'Location', 'nexter-extension' ),
		add: __( 'Add location', 'nexter-extension' ),
	},
	event_performer_list: {
		get: M.getSchemaEventPerformerList,
		set: M.setSchemaEventPerformerList,
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ) ],
		empty: () => ( { name: '' } ),
		item: __( 'Performer', 'nexter-extension' ),
		add: __( 'Add performer', 'nexter-extension' ),
		inline: true,
	},
	course_instance_list: {
		get: M.getSchemaCourseInstanceList,
		set: M.setSchemaCourseInstanceList,
		fields: [
			sel( 'courseMode', __( 'Course mode', 'nexter-extension' ), COURSE_MODES, 'online' ),
			t( 'startDate', __( 'Start date', 'nexter-extension' ), { placeholder: __( 'YYYY-MM-DD or a variable', 'nexter-extension' ) } ),
			t( 'endDate', __( 'End date', 'nexter-extension' ), { placeholder: __( 'YYYY-MM-DD or a variable', 'nexter-extension' ) } ),
			t( 'location', __( 'Location', 'nexter-extension' ) ),
			t( 'instructor', __( 'Instructor', 'nexter-extension' ) ),
		],
		empty: () => ( { courseMode: 'online', startDate: '', endDate: '', location: '', instructor: '' } ),
		item: __( 'Instance', 'nexter-extension' ),
		add: __( 'Add instance', 'nexter-extension' ),
	},
	course_offer_list: {
		get: M.getSchemaCourseOfferList,
		set: M.setSchemaCourseOfferList,
		fields: [
			t( 'price', __( 'Price', 'nexter-extension' ) ),
			t( 'priceCurrency', __( 'Currency', 'nexter-extension' ), { placeholder: 'USD' } ),
			sel( 'category', __( 'Category', 'nexter-extension' ), OFFER_CATEGORIES, 'Paid' ),
		],
		empty: () => ( { price: '', priceCurrency: '', category: 'Paid' } ),
		item: __( 'Offer', 'nexter-extension' ),
		add: __( 'Add offer', 'nexter-extension' ),
	},
	course_part_list: {
		get: M.getSchemaCoursePartList,
		set: M.setSchemaCoursePartList,
		fields: [ t( 'name', __( 'Course name', 'nexter-extension' ) ), t( 'url', __( 'Course URL', 'nexter-extension' ) ), t( 'description', __( 'Description', 'nexter-extension' ), { multiline: true } ) ],
		empty: () => ( { name: '', url: '', description: '' } ),
		item: __( 'Course', 'nexter-extension' ),
		add: __( 'Add course', 'nexter-extension' ),
	},
	key_value_list: {
		get: M.getSchemaKeyValueList,
		set: M.setSchemaKeyValueList,
		fields: [ { key: 'key', label: __( 'Field name', 'nexter-extension' ), type: 'text', placeholder: __( 'Custom field name', 'nexter-extension' ) }, t( 'value', __( 'Value', 'nexter-extension' ) ) ],
		empty: () => ( { key: '', value: '' } ),
		item: __( 'Field', 'nexter-extension' ),
		add: __( 'Add field', 'nexter-extension' ),
		inline: true,
	},
	person_list: {
		get: M.getSchemaPersonList,
		set: M.setSchemaPersonList,
		fields: [ t( 'name', __( 'Name', 'nexter-extension' ) ) ],
		empty: () => ( { '@type': 'Person', name: '' } ),
		item: __( 'Person', 'nexter-extension' ),
		add: __( 'Add person', 'nexter-extension' ),
		inline: true,
	},
	has_part_list: {
		get: M.getSchemaHasPartList,
		set: M.setSchemaHasPartList,
		fields: [ sel( 'isAccessibleForFree', __( 'Free to read?', 'nexter-extension' ), YES_NO, 'true' ), t( 'cssSelector', __( 'CSS selector', 'nexter-extension' ) ) ],
		empty: () => ( { '@type': 'WebPageElement', isAccessibleForFree: 'true', cssSelector: '' } ),
		item: __( 'Part', 'nexter-extension' ),
		add: __( 'Add part', 'nexter-extension' ),
	},
};
REPEATERS.local_business_founding_place_list = REPEATERS.local_business_place_list;

/* ---- The repeater ------------------------------------------------------- */

const Repeater = ( { cfg, rows, onChange, variables, variableOptions, idBase } ) => {
	const toEditor = ( row ) => {
		const out = { ...row };
		cfg.fields.forEach( ( f ) => {
			if ( 'tpl' === f.type ) out[ f.key ] = M.schemaStringToEditor( 'string' === typeof row?.[ f.key ] ? row[ f.key ] : '', variables );
		} );
		return out;
	};
	const toApi = ( row ) => {
		const out = { ...row };
		cfg.fields.forEach( ( f ) => {
			if ( 'tpl' === f.type ) out[ f.key ] = M.schemaStringToApi( row[ f.key ] || '' );
		} );
		return out;
	};

	const list = ( rows || [] ).map( toEditor );
	const commit = ( next ) => onChange( next.map( toApi ) );
	const setCell = ( i, key, val ) => commit( list.map( ( r, j ) => ( j === i ? { ...r, [ key ]: val } : r ) ) );
	const remove = ( i ) => commit( list.filter( ( _, j ) => j !== i ) );

	const control = ( f, row, i ) => {
		const id = `${ idBase }-${ i }-${ f.key }`;
		if ( 'select' === f.type ) {
			return <NxSelect options={ f.options } value={ row[ f.key ] ?? f.fallback } onChange={ ( v ) => setCell( i, f.key, v ) } ariaLabel={ f.label } />;
		}
		if ( 'days' === f.type ) {
			const days = Array.isArray( row.dayOfWeek ) ? row.dayOfWeek : [];
			return (
				<div className="nxt_schema_days" role="group" aria-label={ f.label }>
					{ DAYS.map( ( d ) => (
						<NxCheck
							key={ d.value }
							small
							label={ d.label }
							checked={ days.includes( d.value ) }
							onChange={ ( on ) => setCell( i, 'dayOfWeek', on ? [ ...days, d.value ] : days.filter( ( x ) => x !== d.value ) ) }
						/>
					) ) }
				</div>
			);
		}
		if ( 'text' === f.type ) {
			return <input id={ id } className="nx-input" value={ row[ f.key ] || '' } placeholder={ f.placeholder } onChange={ ( e ) => setCell( i, f.key, e.target.value ) } />;
		}
		return (
			<TemplateInput
				id={ id }
				ariaLabel={ f.label }
				value={ row[ f.key ] || '' }
				onChange={ ( v ) => setCell( i, f.key, v ) }
				options={ variableOptions }
				mentionPattern={ M.SCHEMA_MENTION_PATTERN }
				placeholder={ f.placeholder || __( 'Type text, or @ for a variable', 'nexter-extension' ) }
				multiline={ !! f.multiline }
			/>
		);
	};

	const nameOf = ( i ) => sprintf( /* translators: 1: item kind, e.g. Step; 2: its number */ __( '%1$s %2$d', 'nexter-extension' ), cfg.item, i + 1 );

	return (
		<div className="nxt_repeater">
			{ list.map( ( row, i ) => ( cfg.inline
				? (
					<div className="nxt_repeater__row" key={ i }>
						{ cfg.fields.map( ( f ) => (
							<div className="nxt_repeater__cell" key={ f.key }>{ control( f, row, i ) }</div>
						) ) }
						<button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={ sprintf( /* translators: %s: name of the item to remove */ __( 'Remove %s', 'nexter-extension' ), nameOf( i ) ) } onClick={ () => remove( i ) }>
							<NxIcon.trash size={ 16 } />
						</button>
					</div>
				)
				: (
					<div className="nx-card nxt_repeater__item" key={ i }>
						<div className="nx-card__header nxt_repeater__head">
							<span className="nxt_repeater__name">{ nameOf( i ) }</span>
							<button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={ sprintf( /* translators: %s: name of the item to remove */ __( 'Remove %s', 'nexter-extension' ), nameOf( i ) ) } onClick={ () => remove( i ) }>
								<NxIcon.trash size={ 16 } />
							</button>
						</div>
						<div className="nx-card__body nxt_repeater__body">
							{ cfg.fields.map( ( f ) => (
								<NxField key={ f.key } label={ f.label } htmlFor={ `${ idBase }-${ i }-${ f.key }` }>{ control( f, row, i ) }</NxField>
							) ) }
						</div>
					</div>
				)
			) ) }
			<NxButton size="sm" icon={ <NxIcon.plus size={ 16 } /> } onClick={ () => commit( [ ...list, cfg.empty() ] ) }>
				{ cfg.add }
			</NxButton>
		</div>
	);
};

/* A list of plain strings (sameAs links and the like). */
const StringList = ( { rows, onChange, variables, variableOptions, idBase } ) => {
	const list = ( rows || [] ).map( ( s ) => M.schemaStringToEditor( s, variables ) );
	const commit = ( next ) => onChange( next.map( ( s ) => M.schemaStringToApi( s ) ) );
	return (
		<div className="nxt_repeater">
			{ list.map( ( val, i ) => (
				<div className="nxt_repeater__row" key={ i }>
					<div className="nxt_repeater__cell">
						<TemplateInput
							id={ `${ idBase }-${ i }` }
							ariaLabel={ sprintf( /* translators: %d: item number */ __( 'Item %d', 'nexter-extension' ), i + 1 ) }
							value={ val }
							onChange={ ( v ) => commit( list.map( ( x, j ) => ( j === i ? v : x ) ) ) }
							options={ variableOptions }
							mentionPattern={ M.SCHEMA_MENTION_PATTERN }
						/>
					</div>
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={ __( 'Remove', 'nexter-extension' ) } onClick={ () => commit( list.filter( ( _, j ) => j !== i ) ) }>
						<NxIcon.trash size={ 16 } />
					</button>
				</div>
			) ) }
			<NxButton size="sm" icon={ <NxIcon.plus size={ 16 } /> } onClick={ () => commit( [ ...list, '' ] ) }>
				{ __( 'Add item', 'nexter-extension' ) }
			</NxButton>
		</div>
	);
};

/* ---- One field from the definition -------------------------------------- */

export const SchemaField = ( { def, fields, onFields, variables, variableOptions } ) => {
	const key = `${ def.key }${ def.subkey ? `_${ def.subkey }` : '' }`;
	const idBase = `nxt-schema-${ key }`;
	/* How to insert a variable is said once, at the top of the form. */
	const hint = undefined;

	if ( REPEATERS[ def.input ] ) {
		const cfg = REPEATERS[ def.input ];
		return (
			<NxField label={ def.label } tooltip={ def.tooltip } hint={ hint }>
				<Repeater
					cfg={ cfg }
					rows={ cfg.get( fields, def.key ) }
					onChange={ ( next ) => onFields( cfg.set( fields, def.key, next ) ) }
					variables={ variables }
					variableOptions={ variableOptions }
					idBase={ idBase }
				/>
			</NxField>
		);
	}

	if ( 'string_list' === def.input ) {
		return (
			<NxField label={ def.label } tooltip={ def.tooltip } hint={ hint }>
				<StringList
					rows={ M.getSchemaStringList( fields, def.key ) }
					onChange={ ( next ) => onFields( M.setSchemaStringList( fields, def.key, next ) ) }
					variables={ variables }
					variableOptions={ variableOptions }
					idBase={ idBase }
				/>
			</NxField>
		);
	}

	if ( 'select_group' === def.input ) {
		const groups = Object.entries( def.options && 'object' === typeof def.options ? def.options : {} );
		const options = [];
		groups.forEach( ( [ gid, g ] ) => {
			Object.entries( g?.options || {} ).forEach( ( [ value, label ] ) => {
				options.push( { value: String( value ), label: `${ label } · ${ g?.label || gid }` } );
			} );
		} );
		const raw = M.getSchemaFieldValue( fields, def );
		const fallback = def.default !== undefined && null !== def.default && '' !== String( def.default ) ? String( def.default ) : 'Organization';
		return (
			<NxField label={ def.label } tooltip={ def.tooltip }>
				<NxSelect options={ options } value={ raw && String( raw ).trim() ? String( raw ).trim() : fallback } onChange={ ( v ) => onFields( M.setSchemaFieldPlain( fields, def, v ) ) } ariaLabel={ def.label } />
			</NxField>
		);
	}

	const raw = M.getSchemaFieldValue( fields, def );

	if ( 'text' === def.input ) {
		return (
			<NxField label={ def.label } tooltip={ def.tooltip } htmlFor={ idBase }>
				<input id={ idBase } className="nx-input" value={ raw } onChange={ ( e ) => onFields( M.setSchemaFieldPlain( fields, def, e.target.value ) ) } />
			</NxField>
		);
	}

	return (
		<NxField label={ def.label } tooltip={ def.tooltip } hint={ hint } htmlFor={ idBase }>
			<TemplateInput
				id={ idBase }
				ariaLabel={ def.label }
				value={ M.schemaStringToEditor( raw, variables ) }
				onChange={ ( v ) => onFields( M.setSchemaFieldValue( fields, def, v ) ) }
				options={ variableOptions }
				mentionPattern={ M.SCHEMA_MENTION_PATTERN }
				multiline={ 'description' === def.key }
			/>
		</NxField>
	);
};

export default SchemaField;
