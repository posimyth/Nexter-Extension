/**
 * Schema data helpers - reading and writing schema rows and their fields.
 *
 * Copied from content-seo/src/sections/Schema.jsx, whose helpers the post
 * editor's schema panel still imports. Pure logic, no UI: the dashboard's
 * Schema screen (pages/schema.jsx) draws its own design-system form over it.
 * Keep the two in step when the schema format changes.
 */
import { __ } from '@wordpress/i18n';

export const SCHEMA_MENTION_PATTERN = '[\\w.%\\-]*';


/**
 * Flatten grouped select options into a flat Dropdown options array,
 * inserting a non-selectable header per group and a divider between groups.
 *
 * @param {Array<{label?:string, options?:Array<{value:string,label:string}>}>} groups
 * @returns {Array<Object>}
 */
export function optionGroupsToDropdownOptions( groups ) {
	const out = [];
	( groups || [] ).forEach( ( group ) => {
		const opts = Array.isArray( group?.options ) ? group.options : [];
		if ( ! opts.length ) return;
		if ( out.length ) out.push( { divider: true } );
		if ( group.label ) out.push( { header: group.label } );
		opts.forEach( ( o ) => out.push( o ) );
	} );
	return out;
}

/** Types that are added under Page specific schema; all others go to Site wide. */
export const PAGE_SPECIFIC_SCHEMA_TYPES = new Set( [
	'Article',
	'BreadcrumbList',
	'ClaimReview',
	'Course',
	'Event',
	'FAQPage',
	'HowTo',
	'LocalBusiness',
	'Product',
	'Recipe',
	'SoftwareApplication',
	'VideoObject',
] );

/**
 * @param {string} type
 * @returns {'site_wide'|'page_specific'}
 */
export function bucketForSchemaType( type ) {
	return PAGE_SPECIFIC_SCHEMA_TYPES.has( type ) ? 'page_specific' : 'site_wide';
}

/**
 * Read selected values from a native or Select2-enhanced multi-select.
 *
 * @param {Element|null|undefined} root
 * @param {string} selector
 * @returns {string[]}
 */
export function readMultiFromForm( root, selector ) {
	if ( ! root ) return [];
	const el = root.querySelector( selector );
	if ( ! el ) return [];
	const jq = typeof window !== 'undefined' ? window.jQuery : null;
	if ( jq && jq.fn && jq.fn.select2 && jq( el ).hasClass( 'select2-hidden-accessible' ) ) {
		const v = jq( el ).val();
		if ( Array.isArray( v ) ) return v.map( String );
		return v ? [ String( v ) ] : [];
	}
	return Array.from( el.selectedOptions ).map( ( o ) => o.value );
}

/**
 * Merge main condition rules with particular post/taxonomy ids (drops UI-only `particular-post`).
 *
 * @param {Element|null|undefined} root
 * @param {string} mainSelector
 * @param {string} specificSelector
 * @returns {string[]}
 */
export function mergeSchemaRuleLists( root, mainSelector, specificSelector ) {
	const main = readMultiFromForm( root, mainSelector ).filter( ( v ) => v !== 'particular-post' );
	const spec = readMultiFromForm( root, specificSelector );
	return [ ...main, ...spec ];
}

export function buildSchemaVariableOptions( variables ) {
	return Object.entries( variables || {} ).map( ( [ key, label ] ) => ( {
		label: `${ label } (${ key })`,
		value: `{${ key }}`,
	} ) );
}

export function sortedVariableKeys( variables ) {
	return Object.keys( variables || {} ).sort( ( a, b ) => b.length - a.length );
}

export function schemaStringToEditor( str, variables ) {
	if ( ! str || typeof str !== 'string' ) return '';
	const keys = sortedVariableKeys( variables );
	let out = str;
	for ( const k of keys ) {
		const esc = k.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
		out = out.replace( new RegExp( esc, 'g' ), `{${ k }}` );
	}
	return out;
}

export function schemaStringToApi( str ) {
	if ( ! str || typeof str !== 'string' ) return '';
	return str.replace( /\{(%[^%]+%)\}/g, '$1' );
}

export function newSchemaId() {
	if ( typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ) {
		return crypto.randomUUID();
	}
	return `s_${ Date.now() }_${ Math.random().toString( 36 ).slice( 2, 10 ) }`;
}

export function getSchemaFieldValue( fields, def ) {
	const f = fields || {};
	if ( def.subkey ) {
		const block = f[ def.key ];
		if ( block && typeof block === 'object' && ! Array.isArray( block ) ) {
			const v = block[ def.subkey ];
			return v !== undefined && v !== null ? String( v ) : '';
		}
		return '';
	}
	const v = f[ def.key ];
	return typeof v === 'string' || typeof v === 'number' ? String( v ) : '';
}

export function setSchemaFieldPlain( fields, def, str ) {
	const next = { ...fields };
	const apiVal = str === undefined || str === null ? '' : String( str );
	if ( def.subkey ) {
		const prevBlock = next[ def.key ];
		const block = { ...( prevBlock && typeof prevBlock === 'object' && ! Array.isArray( prevBlock ) ? prevBlock : {} ) };
		block[ def.subkey ] = apiVal;
		next[ def.key ] = block;
	} else {
		next[ def.key ] = apiVal;
	}
	return next;
}

export function setSchemaFieldValue( fields, def, editorStr ) {
	return setSchemaFieldPlain( fields, def, schemaStringToApi( editorStr ) );
}

export function getSchemaPersonList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( item ) => {
			if ( item && typeof item === 'object' && ! Array.isArray( item ) ) {
				return {
					'@type': item[ '@type' ] || 'Person',
					name: typeof item.name === 'string' ? item.name : '',
				};
			}
			return { '@type': 'Person', name: '' };
		} );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [
			{
				'@type': v[ '@type' ] || 'Person',
				name: typeof v.name === 'string' ? v.name : '',
			},
		];
	}
	return [];
}

export function setSchemaPersonList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( p ) => ( {
		'@type': 'Person',
		name: typeof p?.name === 'string' ? p.name : '',
	} ) );
	return next;
}

export function getSchemaHasPartList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( item ) => {
		if ( item && typeof item === 'object' && ! Array.isArray( item ) ) {
			const free = item.isAccessibleForFree;
			const freeStr =
				free === false || free === 'false' || ( typeof free === 'string' && free.toLowerCase() === 'false' )
					? 'false'
					: 'true';
			return {
				'@type': 'WebPageElement',
				isAccessibleForFree: freeStr,
				cssSelector: typeof item.cssSelector === 'string' ? item.cssSelector : '',
			};
		}
		return { '@type': 'WebPageElement', isAccessibleForFree: 'true', cssSelector: '' };
	} );
}

export function setSchemaHasPartList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( p ) => ( {
		'@type': 'WebPageElement',
		isAccessibleForFree:
			p?.isAccessibleForFree === 'false' || p?.isAccessibleForFree === false ? 'false' : 'true',
		cssSelector: typeof p?.cssSelector === 'string' ? p.cssSelector : '',
	} ) );
	return next;
}

export function getSchemaStringList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( x ) => ( typeof x === 'string' || typeof x === 'number' ? String( x ) : '' ) );
	}
	if ( typeof v === 'string' ) {
		return [ v ];
	}
	return [];
}

export function setSchemaStringList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( s ) => String( s ?? '' ) );
	return next;
}

export function getSchemaBreadcrumbItems( fields, fieldKey = 'itemListElement' ) {
	const v = fields?.[ fieldKey ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			let itemVal = '';
			if ( typeof row.item === 'string' ) {
				itemVal = row.item;
			} else if ( row.item && typeof row.item === 'object' && row.item[ '@id' ] ) {
				itemVal = String( row.item[ '@id' ] );
			}
			return {
				name: typeof row.name === 'string' ? row.name : '',
				item: itemVal,
			};
		}
		return { name: '', item: '' };
	} );
}

export function setSchemaBreadcrumbItems( fields, list, fieldKey = 'itemListElement' ) {
	const next = { ...fields };
	next[ fieldKey ] = ( list || [] ).map( ( row, i ) => ( {
		'@type': 'ListItem',
		position: i + 1,
		name: typeof row?.name === 'string' ? row.name : '',
		item: typeof row?.item === 'string' ? row.item : '',
	} ) );
	return next;
}

export function getSchemaKeyValueList( fields, fieldKey ) {
	const v = fields?.[ fieldKey ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => ( {
		key: row && typeof row.key === 'string' ? row.key : '',
		value: row && typeof row.value === 'string' ? row.value : '',
	} ) );
}

export function setSchemaKeyValueList( fields, fieldKey, list ) {
	const next = { ...fields };
	next[ fieldKey ] = ( list || [] ).map( ( r ) => ( {
		key: typeof r?.key === 'string' ? r.key : '',
		value: typeof r?.value === 'string' ? r.value : '',
	} ) );
	return next;
}

export function getSchemaCourseInstanceList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			return {
				courseMode: typeof row.courseMode === 'string' && row.courseMode ? row.courseMode : 'online',
				startDate: typeof row.startDate === 'string' ? row.startDate : '',
				endDate: typeof row.endDate === 'string' ? row.endDate : '',
				location: typeof row.location === 'string' ? row.location : '',
				instructor: typeof row.instructor === 'string' ? row.instructor : '',
			};
		}
		return { courseMode: 'online', startDate: '', endDate: '', location: '', instructor: '' };
	} );
}

export function setSchemaCourseInstanceList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		courseMode: typeof r?.courseMode === 'string' && r.courseMode ? r.courseMode : 'online',
		startDate: typeof r?.startDate === 'string' ? schemaStringToApi( r.startDate ) : '',
		endDate: typeof r?.endDate === 'string' ? schemaStringToApi( r.endDate ) : '',
		location: typeof r?.location === 'string' ? schemaStringToApi( r.location ) : '',
		instructor: typeof r?.instructor === 'string' ? schemaStringToApi( r.instructor ) : '',
	} ) );
	return next;
}

export function getSchemaCourseOfferList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			return {
				price: typeof row.price === 'string' ? row.price : '',
				priceCurrency: typeof row.priceCurrency === 'string' ? row.priceCurrency : '',
				category: typeof row.category === 'string' && row.category ? row.category : 'Paid',
			};
		}
		return { price: '', priceCurrency: '', category: 'Paid' };
	} );
}

export function setSchemaCourseOfferList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		price: typeof r?.price === 'string' ? schemaStringToApi( r.price ) : '',
		priceCurrency: typeof r?.priceCurrency === 'string' ? schemaStringToApi( r.priceCurrency ) : '',
		category: typeof r?.category === 'string' && r.category ? r.category : 'Paid',
	} ) );
	return next;
}

export function getSchemaCoursePartList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			return {
				name: typeof row.name === 'string' ? row.name : '',
				url: typeof row.url === 'string' ? row.url : '',
				description: typeof row.description === 'string' ? row.description : '',
			};
		}
		return { name: '', url: '', description: '' };
	} );
}

export function setSchemaCoursePartList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		url: typeof r?.url === 'string' ? schemaStringToApi( r.url ) : '',
		description: typeof r?.description === 'string' ? schemaStringToApi( r.description ) : '',
	} ) );
	return next;
}

export function getSchemaEventLocationList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			return {
				name: typeof row.name === 'string' ? row.name : '',
				streetAddress: typeof row.streetAddress === 'string' ? row.streetAddress : '',
				addressLocality: typeof row.addressLocality === 'string' ? row.addressLocality : '',
				addressRegion: typeof row.addressRegion === 'string' ? row.addressRegion : '',
				postalCode: typeof row.postalCode === 'string' ? row.postalCode : '',
				addressCountry: typeof row.addressCountry === 'string' ? row.addressCountry : '',
			};
		}
		return {
			name: '',
			streetAddress: '',
			addressLocality: '',
			addressRegion: '',
			postalCode: '',
			addressCountry: '',
		};
	} );
}

export function setSchemaEventLocationList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		streetAddress: typeof r?.streetAddress === 'string' ? schemaStringToApi( r.streetAddress ) : '',
		addressLocality: typeof r?.addressLocality === 'string' ? schemaStringToApi( r.addressLocality ) : '',
		addressRegion: typeof r?.addressRegion === 'string' ? schemaStringToApi( r.addressRegion ) : '',
		postalCode: typeof r?.postalCode === 'string' ? schemaStringToApi( r.postalCode ) : '',
		addressCountry: typeof r?.addressCountry === 'string' ? schemaStringToApi( r.addressCountry ) : '',
	} ) );
	return next;
}

export function getSchemaEventPerformerList( fields, key ) {
	const v = fields?.[ key ];
	if ( ! Array.isArray( v ) ) {
		return [];
	}
	return v.map( ( row ) => {
		if ( row && typeof row === 'object' && ! Array.isArray( row ) ) {
			return { name: typeof row.name === 'string' ? row.name : '' };
		}
		return { name: '' };
	} );
}

export function setSchemaEventPerformerList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
	} ) );
	return next;
}

export function normalizeFaqMainEntityRowFromApi( row ) {
	const empty = { name: '', url: '', image: '', answerText: '' };
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return empty;
	}
	let answerText = '';
	if ( typeof row.answerText === 'string' ) {
		answerText = row.answerText;
	} else if ( row.acceptedAnswer && typeof row.acceptedAnswer === 'object' && typeof row.acceptedAnswer.text === 'string' ) {
		answerText = row.acceptedAnswer.text;
	}
	return {
		name: typeof row.name === 'string' ? row.name : '',
		url: typeof row.url === 'string' ? row.url : '',
		image: typeof row.image === 'string' ? row.image : '',
		answerText,
	};
}

export function getSchemaFaqMainEntityList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeFaqMainEntityRowFromApi( row ) );
	}
	if ( v && typeof v === 'object' ) {
		return [ normalizeFaqMainEntityRowFromApi( v ) ];
	}
	return [];
}

export function setSchemaFaqMainEntityList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		url: typeof r?.url === 'string' ? schemaStringToApi( r.url ) : '',
		image: typeof r?.image === 'string' ? schemaStringToApi( r.image ) : '',
		answerText: typeof r?.answerText === 'string' ? schemaStringToApi( r.answerText ) : '',
	} ) );
	return next;
}

export function normalizeHowToStepRow( row ) {
	const empty = { name: '', text: '', image: '', video: '', url: '' };
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return empty;
	}
	return {
		name: typeof row.name === 'string' ? row.name : '',
		text: typeof row.text === 'string' ? row.text : '',
		image: typeof row.image === 'string' ? row.image : '',
		video: typeof row.video === 'string' ? row.video : '',
		url: typeof row.url === 'string' ? row.url : '',
	};
}

export function getSchemaHowToStepList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeHowToStepRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [ normalizeHowToStepRow( v ) ];
	}
	return [];
}

export function setSchemaHowToStepList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		text: typeof r?.text === 'string' ? schemaStringToApi( r.text ) : '',
		image: typeof r?.image === 'string' ? schemaStringToApi( r.image ) : '',
		video: typeof r?.video === 'string' ? schemaStringToApi( r.video ) : '',
		url: typeof r?.url === 'string' ? schemaStringToApi( r.url ) : '',
	} ) );
	return next;
}

export function getSchemaHowToNamedItemList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( item ) => ( {
			name: item && typeof item === 'object' && ! Array.isArray( item ) && typeof item.name === 'string' ? item.name : '',
		} ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [ { name: typeof v.name === 'string' ? v.name : '' } ];
	}
	return [];
}

export function setSchemaHowToNamedItemList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
	} ) );
	return next;
}

export function normalizeLbOpeningHoursRow( row ) {
	const empty = { dayOfWeek: [], opens: '', closes: '' };
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return empty;
	}
	let dow = row.dayOfWeek;
	if ( typeof dow === 'string' ) {
		dow = dow ? [ dow ] : [];
	} else if ( ! Array.isArray( dow ) ) {
		dow = [];
	}
	return {
		dayOfWeek: dow.map( ( d ) => String( d ) ),
		opens: typeof row.opens === 'string' ? row.opens : '',
		closes: typeof row.closes === 'string' ? row.closes : '',
	};
}

export function getSchemaLocalBusinessOpeningHoursList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeLbOpeningHoursRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) && ( v.opens || v.closes || v.dayOfWeek ) ) {
		return [ normalizeLbOpeningHoursRow( v ) ];
	}
	return [];
}

export function setSchemaLocalBusinessOpeningHoursList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		dayOfWeek: Array.isArray( r?.dayOfWeek ) ? r.dayOfWeek.map( String ) : [],
		opens: typeof r?.opens === 'string' ? schemaStringToApi( r.opens ) : '',
		closes: typeof r?.closes === 'string' ? schemaStringToApi( r.closes ) : '',
	} ) );
	return next;
}

export function normalizeLbBrandRow( row ) {
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return { name: '', logo: '', url: '' };
	}
	return {
		name: typeof row.name === 'string' ? row.name : '',
		logo: typeof row.logo === 'string' ? row.logo : '',
		url: typeof row.url === 'string' ? row.url : '',
	};
}

export function getSchemaLocalBusinessBrandList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeLbBrandRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		const b = normalizeLbBrandRow( v );
		if ( b.name || b.logo || b.url ) {
			return [ b ];
		}
	}
	return [];
}

export function setSchemaLocalBusinessBrandList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		logo: typeof r?.logo === 'string' ? schemaStringToApi( r.logo ) : '',
		url: typeof r?.url === 'string' ? schemaStringToApi( r.url ) : '',
	} ) );
	return next;
}

export function normalizeLbContactRow( row ) {
	const empty = {
		contactType: '',
		email: '',
		telephone: '',
		faxNumber: '',
		contactOption: '',
		areaServed: '',
		productSupported: '',
	};
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return empty;
	}
	return {
		contactType: typeof row.contactType === 'string' ? row.contactType : '',
		email: typeof row.email === 'string' ? row.email : '',
		telephone: typeof row.telephone === 'string' ? row.telephone : '',
		faxNumber: typeof row.faxNumber === 'string' ? row.faxNumber : '',
		contactOption: typeof row.contactOption === 'string' ? row.contactOption : '',
		areaServed: typeof row.areaServed === 'string' ? row.areaServed : '',
		productSupported: typeof row.productSupported === 'string' ? row.productSupported : '',
	};
}

export function getSchemaLocalBusinessContactPointList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeLbContactRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [ normalizeLbContactRow( v ) ];
	}
	return [];
}

export function setSchemaLocalBusinessContactPointList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		contactType: typeof r?.contactType === 'string' ? schemaStringToApi( r.contactType ) : '',
		email: typeof r?.email === 'string' ? schemaStringToApi( r.email ) : '',
		telephone: typeof r?.telephone === 'string' ? schemaStringToApi( r.telephone ) : '',
		faxNumber: typeof r?.faxNumber === 'string' ? schemaStringToApi( r.faxNumber ) : '',
		contactOption: typeof r?.contactOption === 'string' ? r.contactOption : '',
		areaServed: typeof r?.areaServed === 'string' ? schemaStringToApi( r.areaServed ) : '',
		productSupported: typeof r?.productSupported === 'string' ? schemaStringToApi( r.productSupported ) : '',
	} ) );
	return next;
}

export function normalizeLbEmployeeRow( row ) {
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return { name: '', jobTitle: '', email: '', telephone: '' };
	}
	return {
		name: typeof row.name === 'string' ? row.name : '',
		jobTitle: typeof row.jobTitle === 'string' ? row.jobTitle : '',
		email: typeof row.email === 'string' ? row.email : '',
		telephone: typeof row.telephone === 'string' ? row.telephone : '',
	};
}

export function getSchemaLocalBusinessEmployeeList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeLbEmployeeRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [ normalizeLbEmployeeRow( v ) ];
	}
	return [];
}

export function setSchemaLocalBusinessEmployeeList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		jobTitle: typeof r?.jobTitle === 'string' ? schemaStringToApi( r.jobTitle ) : '',
		email: typeof r?.email === 'string' ? schemaStringToApi( r.email ) : '',
		telephone: typeof r?.telephone === 'string' ? schemaStringToApi( r.telephone ) : '',
	} ) );
	return next;
}

export function normalizeLbPlaceRow( row ) {
	const empty = {
		placeType: 'Place',
		name: '',
		streetAddress: '',
		addressLocality: '',
		addressRegion: '',
		postalCode: '',
		addressCountry: '',
		url: '',
	};
	if ( ! row || typeof row !== 'object' || Array.isArray( row ) ) {
		return empty;
	}
	const placeType =
		row.placeType === 'VirtualLocation' || row[ '@type' ] === 'VirtualLocation' ? 'VirtualLocation' : 'Place';
	return {
		placeType,
		name: typeof row.name === 'string' ? row.name : '',
		streetAddress: typeof row.streetAddress === 'string' ? row.streetAddress : '',
		addressLocality: typeof row.addressLocality === 'string' ? row.addressLocality : '',
		addressRegion: typeof row.addressRegion === 'string' ? row.addressRegion : '',
		postalCode: typeof row.postalCode === 'string' ? row.postalCode : '',
		addressCountry: typeof row.addressCountry === 'string' ? row.addressCountry : '',
		url: typeof row.url === 'string' ? row.url : '',
	};
}

export function getSchemaLocalBusinessPlaceList( fields, key ) {
	const v = fields?.[ key ];
	if ( Array.isArray( v ) ) {
		return v.map( ( row ) => normalizeLbPlaceRow( row ) );
	}
	if ( v && typeof v === 'object' && ! Array.isArray( v ) ) {
		return [ normalizeLbPlaceRow( v ) ];
	}
	return [];
}

export function setSchemaLocalBusinessPlaceList( fields, key, list ) {
	const next = { ...fields };
	next[ key ] = ( list || [] ).map( ( r ) => ( {
		placeType: r?.placeType === 'VirtualLocation' ? 'VirtualLocation' : 'Place',
		name: typeof r?.name === 'string' ? schemaStringToApi( r.name ) : '',
		streetAddress: typeof r?.streetAddress === 'string' ? schemaStringToApi( r.streetAddress ) : '',
		addressLocality: typeof r?.addressLocality === 'string' ? schemaStringToApi( r.addressLocality ) : '',
		addressRegion: typeof r?.addressRegion === 'string' ? schemaStringToApi( r.addressRegion ) : '',
		postalCode: typeof r?.postalCode === 'string' ? schemaStringToApi( r.postalCode ) : '',
		addressCountry: typeof r?.addressCountry === 'string' ? schemaStringToApi( r.addressCountry ) : '',
		url: typeof r?.url === 'string' ? schemaStringToApi( r.url ) : '',
	} ) );
	return next;
}

export function getFieldDefsForItem( type, definitions, item ) {
	const base = definitions[ type ];
	if ( base && base.length ) {
		return base;
	}
	const keys = Object.keys( item.fields || {} );
	return keys.map( ( key ) => ( { key, label: key, input: 'text', default: '' } ) );
}

/**
 * Default `fields` map for a new schema row (shared with post-level schema UI).
 *
 * @param {string} addType
 * @param {Object} fieldDefinitions
 * @returns {Object}
 */
export function buildInitialFieldsForSchemaType( addType, fieldDefinitions ) {
	const defs = fieldDefinitions[ addType ] || [];
	const fields = {};
	defs.forEach( ( def ) => {
		if ( def.input === 'person_list' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [ { '@type': 'Person', name: '' } ];
			return;
		}
		if ( def.input === 'string_list' ) {
			fields[ def.key ] = Array.isArray( def.default ) ? [ ...def.default ] : [];
			return;
		}
		if ( def.input === 'has_part_list' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if ( def.input === 'breadcrumb_items' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if ( def.input === 'key_value_list' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if (
			def.input === 'course_instance_list' ||
			def.input === 'course_offer_list' ||
			def.input === 'course_part_list'
		) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if ( def.input === 'event_location_list' || def.input === 'event_performer_list' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if ( def.input === 'faq_main_entity_list' ) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if (
			def.input === 'how_to_step_list' ||
			def.input === 'how_to_supply_list' ||
			def.input === 'how_to_tool_list'
		) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		if (
			def.input === 'local_business_opening_hours_list' ||
			def.input === 'local_business_brand_list' ||
			def.input === 'local_business_contact_point_list' ||
			def.input === 'local_business_place_list' ||
			def.input === 'local_business_founding_place_list' ||
			def.input === 'local_business_employee_list'
		) {
			fields[ def.key ] = Array.isArray( def.default )
				? JSON.parse( JSON.stringify( def.default ) )
				: [];
			return;
		}
		const d = def.default !== undefined ? def.default : '';
		if ( def.subkey ) {
			if ( ! fields[ def.key ] || typeof fields[ def.key ] !== 'object' ) {
				fields[ def.key ] = {};
			}
			fields[ def.key ][ def.subkey ] = d;
		} else {
			fields[ def.key ] = d;
		}
	} );
	return fields;
}

export function flattenRuleOptions( schemaRules ) {
	const rows = [];
	Object.entries( schemaRules || {} ).forEach( ( [ groupId, group ] ) => {
		const vals = group.value || {};
		Object.entries( vals ).forEach( ( [ ruleId, label ] ) => {
			rows.push( {
				groupId,
				ruleId,
				groupLabel: group.label || groupId,
				label,
			} );
		} );
	} );
	return rows;
}

export function formatConditionSummary( row, ruleRowsFlat ) {
	const inc = row.show_on?.rules || [];
	const exc = row.not_show_on?.rules || [];
	if ( inc.length === 0 && exc.length === 0 ) {
		return __( 'None', 'nexter-extension' );
	}
	const labelMap = new Map( ruleRowsFlat.map( ( r ) => [ r.ruleId, r.label ] ) );
	const fmt = ( ids ) => ids.map( ( id ) => labelMap.get( id ) || id ).join( ', ' );
	const parts = [];
	if ( inc.length ) {
		parts.push( fmt( inc ) );
	}
	if ( exc.length ) {
		parts.push(
			`${ __( 'Exclude:', 'nexter-extension' ) } ${ fmt( exc ) }`
		);
	}
	const s = parts.join( ' · ' );
	return s.length > 120 ? `${ s.slice( 0, 117 ) }…` : s;
}

