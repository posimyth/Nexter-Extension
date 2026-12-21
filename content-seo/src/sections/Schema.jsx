/**
 * Content SEO – Schema: site-wide & page-specific lists, add/edit popups, variables.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { __, sprintf } from '../utils/i18n';
import { fetchSchemaConditionsMarkup, getSchema, saveSchema } from '../api/settingsApi';
import {
	NexterEditorField,
	BreadcrumbItemsRepeaterField,
	KeyValueRepeaterField,
	CourseInstanceListField,
	CourseOfferListField,
	CoursePartListField,
	EventLocationListField,
	EventPerformerListField,
	FaqMainEntityListField,
	HowToStepListField,
	HowToNameOnlyListField,
	LocalBusinessOpeningHoursListField,
	LocalBusinessBrandListField,
	LocalBusinessContactPointListField,
	LocalBusinessEmployeeListField,
	LocalBusinessPlaceListField,
} from '../components/ui/Field';
import SeoTitleInput from '../components/SeoTitleInput';
import { Button, Spinner, Alert, Container, Field, Input, Dropdown, Modal, Table, ConfirmButton, Typography, Toast } from 'nexter-ui-component';
export const SCHEMA_MENTION_PATTERN = '[\\w.%\\-]*';

// Visually-hidden text so icon-only buttons still expose an accessible name to screen readers.
const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

/**
 * Flatten grouped select options into a flat Dropdown options array,
 * inserting a non-selectable header per group and a divider between groups.
 *
 * @param {Array<{label?:string, options?:Array<{value:string,label:string}>}>} groups
 * @returns {Array<Object>}
 */
function optionGroupsToDropdownOptions( groups ) {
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

const nxtSeoCfg =
	typeof window !== 'undefined' && window.nxtContentSeoConfig ? window.nxtContentSeoConfig : {};
const isWooCommerceActive = !! nxtSeoCfg?.isWooCommerceActive;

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
function readMultiFromForm( root, selector ) {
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
function mergeSchemaRuleLists( root, mainSelector, specificSelector ) {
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

function sortedVariableKeys( variables ) {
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

function normalizeFaqMainEntityRowFromApi( row ) {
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

function normalizeHowToStepRow( row ) {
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

function normalizeLbOpeningHoursRow( row ) {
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

function normalizeLbBrandRow( row ) {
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

function normalizeLbContactRow( row ) {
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

function normalizeLbEmployeeRow( row ) {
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

function normalizeLbPlaceRow( row ) {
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

function flattenRuleOptions( schemaRules ) {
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

function formatConditionSummary( row, ruleRowsFlat ) {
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

function IconEdit() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="m10.95 3.07.66-.66a1.4 1.4 0 0 1 1.98 1.98l-.66.66m-1.98-1.98L6.51 7.51a2.64 2.64 0 0 0-.694 1.226l-.483 1.93 1.93-.482A2.64 2.64 0 0 0 8.49 9.49l4.44-4.44m-1.98-1.98 1.98 1.98"/><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="M12.667 9c0 2.191 0 3.287-.606 4.025q-.166.202-.37.37C10.955 14 9.859 14 7.668 14h-.334c-2.514 0-3.77 0-4.552-.781S2 11.18 2 8.666v-.333c0-2.192 0-3.287.605-4.025q.167-.203.37-.37c.738-.605 1.833-.605 4.025-.605"/></svg>
	);
}

function IconTrash() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.33" d="m13 3.667-.413 6.683c-.106 1.708-.159 2.562-.586 3.176-.212.303-.484.56-.8.752-.64.389-1.495.389-3.206.389-1.713 0-2.57 0-3.209-.39a2.7 2.7 0 0 1-.8-.753c-.428-.615-.48-1.47-.583-3.18L3 3.667M2 3.666h12m-3.296 0-.455-.939c-.303-.623-.454-.935-.715-1.13a1.3 1.3 0 0 0-.183-.114c-.288-.15-.635-.15-1.328-.15-.71 0-1.066 0-1.36.156a1.3 1.3 0 0 0-.185.12c-.264.202-.41.525-.706 1.172l-.403.885M6.333 11V7M9.667 11V7"/></svg>
	);
}

function IconPlus() {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
			<line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
			<line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
		</svg>
	);
}

function SchemaTable( { title, rows, types, ruleRowsFlat, onEdit, onEditConditions, onConfirmRemove } ) {
	const columns = [
		{ key: 'title', label: __( 'Schema Title', 'nexter-extension' ) },
		{ key: 'type', label: __( 'Schema Type', 'nexter-extension' ) },
		{ key: 'condition', label: __( 'Condition', 'nexter-extension' ) },
	];

	const tableRows = rows.map( ( row ) => ( {
		__data: row,
		title: <span className="nxp-weight-medium">{ row.title || row.type }</span>,
		type: types[ row.type ] || row.type,
		condition: (
			<Container gap="md" align="center" wrap="wrap">
				<Typography variant="sm" className="nxp-text-muted nxp-m-0">
					{ formatConditionSummary( row, ruleRowsFlat ) }
				</Typography>
				<Button variant="outline" size="sm" onClick={ () => onEditConditions( row ) }>
					{ __( 'Edit', 'nexter-extension' ) }
				</Button>
			</Container>
		),
	} ) );

	return (<>
		<Container align="center" gap="sm" className="nxp-border-b nxp-p-16">
			<h3 className="nxp-subheading">{ title }</h3>
		</Container>
		<Container className='nxp-p-16'>
			{ rows.length === 0 ? (
				<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
					{ __( 'No schema entries yet.', 'nexter-extension' ) }
				</Typography>
			) : (
				<Table
					columns={ columns }
					rows={ tableRows }
					actions={ ( row ) => (
						<>
							<Button
								variant="ghost"
								size="sm"
								icon
								onClick={ () => onEdit( row.__data ) }
								aria-label={ __( 'Edit', 'nexter-extension' ) }
							>
								<IconEdit />
							</Button>
							<ConfirmButton
								variant="link"
								size="sm"
								message={ __( 'Remove this schema?', 'nexter-extension' ) }
								confirmText={ __( 'Remove', 'nexter-extension' ) }
								cancelText={ __( 'Cancel', 'nexter-extension' ) }
								onConfirm={ () => onConfirmRemove( row.__data ) }
							>
								<IconTrash />
								<span style={ SR_ONLY }>{ __( 'Remove schema', 'nexter-extension' ) }</span>
							</ConfirmButton>
						</>
					) }
				/>
			) }
		</Container>
		</>
	);
}

export default function Schema( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ loading, setLoading ] = useState( true );
	const [ saving, setSaving ] = useState( false );
	const [ saveToast, setSaveToast ] = useState( null );
	const [ types, setTypes ] = useState( {} );
	const [ variables, setVariables ] = useState( {} );
	const [ schemaRules, setSchemaRules ] = useState( {} );
	const [ fieldDefinitions, setFieldDefinitions ] = useState( {} );
	const [ payload, setPayload ] = useState( { site_wide: [], page_specific: [] } );
	const [ lastSavedPayloadJson, setLastSavedPayloadJson ] = useState( '' );
	const payloadJson = useMemo( () => JSON.stringify( payload ), [ payload ] );
	const isDirty = useMemo( () => {
		if ( ! lastSavedPayloadJson ) return false;
		return payloadJson !== lastSavedPayloadJson;
	}, [ payloadJson, lastSavedPayloadJson ] );

	const [ addModalOpen, setAddModalOpen ] = useState( false );
	const [ addType, setAddType ] = useState( '' );
	const [ addError, setAddError ] = useState( '' );

	const [ editModal, setEditModal ] = useState( { open: false, bucket: '', draft: null } );

	const [ condModal, setCondModal ] = useState( {
		open: false,
		bucket: '',
		rowId: '',
		loading: false,
		error: '',
		html: '',
	} );
	const condMarkupRef = useRef( null );

	useEffect( () => {
		if ( ! condModal.open || condModal.loading || ! condModal.html ) {
			return undefined;
		}
		const root = condMarkupRef.current;
		const jq = typeof window !== 'undefined' ? window.jQuery : null;
		if ( ! root || ! jq || ! jq.fn || ! jq.fn.select2 ) {
			return undefined;
		}
		const ajaxUrl = typeof window.ajaxurl !== 'undefined' ? window.ajaxurl : nxtSeoCfg.ajaxUrl;
		if ( ! ajaxUrl ) {
			return undefined;
		}

		let detachMainListeners = () => {};

		const timer = window.setTimeout( () => {
			const $modal = jq( root ).closest( '.nxt-seo-schema-cond-popup' );
			const dropdownParent = $modal.length ? $modal : jq( document.body );

			const initMainRulesSelect2 = ( sel, placeholder ) => {
				const el = root.querySelector( sel );
				if ( ! el ) return;
				if ( jq( el ).hasClass( 'select2-hidden-accessible' ) ) {
					jq( el ).select2( 'destroy' );
				}
				jq( el ).select2( {
					dropdownCssClass: 'nxt-builder-select',
					placeholder,
					allowClear: true,
					width: '100%',
					dropdownParent,
					closeOnSelect: false,
				} );
			};

			initMainRulesSelect2(
				'#nxt-seo-schema-include-rules',
				__( 'Select locations where you want to show your template.', 'nexter-extension' )
			);
			initMainRulesSelect2(
				'#nxt-seo-schema-exclude-rules',
				__( 'Select locations where you want to hide your template.', 'nexter-extension' )
			);

			const initSpecific = ( sel ) => {
				const el = root.querySelector( sel );
				if ( ! el ) return;
				if ( jq( el ).hasClass( 'select2-hidden-accessible' ) ) {
					jq( el ).select2( 'destroy' );
				}
				jq( el ).select2( {
					dropdownCssClass: 'nxt-builder-select nxt-seo-schema-select2-dd',
					width: '100%',
					dropdownParent,
					ajax: {
						url: ajaxUrl,
						dataType: 'json',
						method: 'post',
						delay: 250,
						data( params ) {
							return {
								q: params.term || '',
								page: params.page || 1,
								action: 'nexter_get_particular_posts_query',
							};
						},
						processResults( data ) {
							return { results: Array.isArray( data ) ? data : [] };
						},
						cache: true,
					},
					minimumInputLength: 2,
				} );
			};

			initSpecific( '#nxt-seo-schema-include-specific' );
			initSpecific( '#nxt-seo-schema-exclude-specific' );

			const getMainRuleValues = ( mainEl ) => {
				if ( ! mainEl ) return [];
				if ( jq( mainEl ).hasClass( 'select2-hidden-accessible' ) ) {
					const v = jq( mainEl ).val();
					const arr = Array.isArray( v ) ? v.map( String ) : v ? [ String( v ) ] : [];
					return arr.filter( ( x ) => x !== '' );
				}
				return Array.from( mainEl.selectedOptions )
					.map( ( o ) => o.value )
					.filter( ( x ) => x !== '' );
			};

			const syncParticularVisibility = () => {
				[ 'include', 'exclude' ].forEach( ( bucket ) => {
					const mainSel = bucket === 'include' ? '#nxt-seo-schema-include-rules' : '#nxt-seo-schema-exclude-rules';
					const wrap = root.querySelector( `[data-nxt-seo-specific-bucket="${ bucket }"]` );
					const mainEl = root.querySelector( mainSel );
					if ( ! wrap || ! mainEl ) return;
					const vals = getMainRuleValues( mainEl );
					wrap.classList.toggle( 'active', vals.includes( 'particular-post' ) );
				} );
			};

			syncParticularVisibility();
			const mains = root.querySelectorAll( '#nxt-seo-schema-include-rules, #nxt-seo-schema-exclude-rules' );
			const mainRuleEvents = 'change select2:select select2:unselect select2:clear';
			mains.forEach( ( el ) => {
				jq( el ).on( mainRuleEvents, syncParticularVisibility );
			} );
			detachMainListeners = () => {
				mains.forEach( ( el ) => {
					jq( el ).off( mainRuleEvents, syncParticularVisibility );
				} );
			};
			window.requestAnimationFrame( () => syncParticularVisibility() );
		}, 0 );

		return () => {
			window.clearTimeout( timer );
			detachMainListeners();
			const r = condMarkupRef.current;
			if ( r && window.jQuery && window.jQuery.fn.select2 ) {
				const $$ = window.jQuery;
				r
					.querySelectorAll( '.nxt-seo-schema-cond-select, .nxt-seo-schema-specific-select' )
					.forEach( ( el ) => {
						if ( $$( el ).hasClass( 'select2-hidden-accessible' ) ) {
							$$( el ).select2( 'destroy' );
						}
					} );
			}
		};
	}, [ condModal.open, condModal.loading, condModal.html ] );

	const variableOptions = useMemo( () => buildSchemaVariableOptions( variables ), [ variables ] );
	const ruleRowsFlat = useMemo( () => flattenRuleOptions( schemaRules ), [ schemaRules ] );

	const addSchemaSelectGroups = useMemo( () => {
		const list = Object.entries( types )
			.map( ( [ value, label ] ) => ( { value, label } ) )
			.filter( ( o ) => isWooCommerceActive || o.value !== 'Product' );
		const byLabel = ( a, b ) => String( a.label ).localeCompare( String( b.label ) );
		return {
			pageSpecific: list.filter( ( o ) => PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ).sort( byLabel ),
			siteWide: list.filter( ( o ) => ! PAGE_SPECIFIC_SCHEMA_TYPES.has( o.value ) ).sort( byLabel ),
		};
	}, [ types ] );

	const addSchemaOptionGroups = useMemo(
		() => [
			{
				label: __( 'Page specific schema', 'nexter-extension' ),
				options: addSchemaSelectGroups.pageSpecific,
			},
			{
				label: __( 'Site wide schema', 'nexter-extension' ),
				options: addSchemaSelectGroups.siteWide,
			},
		],
		[ addSchemaSelectGroups ]
	);

	const load = useCallback( () => {
		setLoading( true );
		getSchema()
			.then( ( d ) => {
				setTypes( d.schema_types || {} );
				setVariables( d.schema_variables || {} );
				setSchemaRules( d.schema_rules || {} );
				setFieldDefinitions( d.schema_field_definitions || {} );
				const s = d.schema || {};
				const nextPayload = {
					site_wide: Array.isArray( s.site_wide ) ? s.site_wide : [],
					page_specific: Array.isArray( s.page_specific ) ? s.page_specific : [],
				};
				setLastSavedPayloadJson( JSON.stringify( nextPayload ) );
				setPayload( nextPayload );
			} )
			.finally( () => setLoading( false ) );
	}, [] );

	useEffect( () => {
		load();
	}, [ load ] );

	const persist = () => {
		if ( ! isDirty ) return;
		setSaving( true );
		saveSchema( payload )
			.then( () => {
				setLastSavedPayloadJson( payloadJson );
				setSaveToast( { type: 'success', title: __( 'Schema saved.', 'nexter-extension' ) } );
			} )
			.catch( ( e ) => setSaveToast( {
				type: 'error',
				title: __( 'Could not save schema.', 'nexter-extension' ),
				// Surface the server's validation message (e.g. an empty FAQPage 400) instead of
				// silently treating the failed save as a success.
				description: ( e && e.message ) ? e.message : __( 'Please check the schema settings and try again.', 'nexter-extension' ),
			} ) )
			.finally( () => setSaving( false ) );
	};

	// Auto-dismiss the save toast.
	useEffect( () => {
		// Auto-dismiss success toasts; keep error/validation toasts until the user acts, so the
		// message (e.g. an empty-FAQPage validation error) isn't missed.
		if ( ! saveToast || saveToast.type === 'error' ) return undefined;
		const t = window.setTimeout( () => setSaveToast( null ), 4500 );
		return () => window.clearTimeout( t );
	}, [ saveToast ] );

	// Warn if user navigates away with unsaved changes.
	useEffect( () => {
		if ( ! isDirty ) return undefined;

		const message = __( 'You have unsaved changes. Do you want to leave without saving?', 'nexter-extension' );

		const onBeforeUnload = ( e ) => {
			e.preventDefault();
			// Chrome requires returnValue to be set.
			e.returnValue = message;
			return message;
		};

		const onHashChange = () => {
			// Allow navigation only if user confirms.
			// eslint-disable-next-line no-alert
			const ok = window.confirm( message );
			if ( ! ok ) {
				// Best-effort rollback to previous hash.
				window.history.pushState( null, "", window.location.href );
			}
		};

		window.addEventListener( "beforeunload", onBeforeUnload );
		window.addEventListener( "hashchange", onHashChange );
		return () => {
			window.removeEventListener( "beforeunload", onBeforeUnload );
			window.removeEventListener( "hashchange", onHashChange );
		};
	}, [ isDirty ] );

	const openAddSchemaModal = () => {
		setAddType( '' );
		setAddModalOpen( true );
	};

	const closeAddSchemaModal = () => {
		setAddModalOpen( false );
		setAddType( '' );
		setAddError( '' );
	};

	const confirmAddSchema = () => {
		if ( ! addType ) {
			setAddError( __( 'Please select a schema type.', 'nexter-extension' ) );
			return;
		}
		setAddError( '' );
		if ( addType === 'Product' && ! isWooCommerceActive ) {
			return;
		}
		const bucket = bucketForSchemaType( addType );
		const fields = buildInitialFieldsForSchemaType( addType, fieldDefinitions );
		const showOn =
			bucket === 'site_wide'
				? { rules: [ 'basic-global' ] }
				: addType === 'Product'
					? { rules: [ 'product|all' ] }
					: { rules: [ 'basic-singulars' ] };
		const row = {
			id: newSchemaId(),
			type: addType,
			title: addType,
			enabled: true,
			fields,
			show_on: showOn,
			not_show_on: { rules: [] },
		};
		setPayload( ( prev ) => ( {
			...prev,
			[ bucket ]: [ ...prev[ bucket ], row ],
		} ) );
		// Immediately open edit modal for the newly created schema.
		openEdit( bucket, row );
		setAddType( '' );
		setAddModalOpen( false );
	};

	const openEdit = ( bucket, row ) => {
		setEditModal( { open: true, bucket, draft: JSON.parse( JSON.stringify( row ) ) } );
	};

	const closeCondModal = () => {
		setCondModal( { open: false, bucket: '', rowId: '', loading: false, error: '', html: '' } );
	};

	const openConditions = useCallback(
		( bucket, row ) => {
			const live = payload[ bucket ].find( ( r ) => r.id === row.id ) || row;
			const show_on = { rules: [ ...( live.show_on?.rules || [] ) ] };
			const not_show_on = { rules: [ ...( live.not_show_on?.rules || [] ) ] };
			setCondModal( {
				open: true,
				bucket,
				rowId: row.id,
				loading: true,
				error: '',
				html: '',
			} );
			fetchSchemaConditionsMarkup( { show_on, not_show_on } )
				.then( ( d ) => {
					setCondModal( ( m ) => ( {
						...m,
						loading: false,
						html: typeof d.html === 'string' ? d.html : '',
					} ) );
				} )
				.catch( ( e ) => {
					setCondModal( ( m ) => ( {
						...m,
						loading: false,
						error: e?.message || __( 'Could not load conditions.', 'nexter-extension' ),
					} ) );
				} );
		},
		[ payload ]
	);

	const applyConditionsFromModal = () => {
		const root = condMarkupRef.current;
		if ( ! root || ! condModal.rowId || ! condModal.bucket ) {
			closeCondModal();
			return;
		}
		const showRules = mergeSchemaRuleLists( root, '#nxt-seo-schema-include-rules', '#nxt-seo-schema-include-specific' );
		const notRules = mergeSchemaRuleLists( root, '#nxt-seo-schema-exclude-rules', '#nxt-seo-schema-exclude-specific' );
		setPayload( ( prev ) => ( {
			...prev,
			[ condModal.bucket ]: prev[ condModal.bucket ].map( ( r ) =>
				r.id === condModal.rowId
					? { ...r, show_on: { rules: showRules }, not_show_on: { rules: notRules } }
					: r
			),
		} ) );
		closeCondModal();
	};

	const applyEditAndClose = () => {
		if ( ! editModal.draft ) return;
		const { bucket, draft } = editModal;
		setPayload( ( prev ) => ( {
			...prev,
			[ bucket ]: prev[ bucket ].map( ( r ) => ( r.id === draft.id ? draft : r ) ),
		} ) );
		setEditModal( { open: false, bucket: '', draft: null } );
	};

	const cancelEdit = () => {
		setEditModal( { open: false, bucket: '', draft: null } );
	};

	const removeSchemaRow = ( bucket, rowId ) => {
		setPayload( ( prev ) => ( {
			...prev,
			[ bucket ]: prev[ bucket ].filter( ( r ) => r.id !== rowId ),
		} ) );
	};

	if ( loading ) {
		return <Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
	}

	const draft = editModal.draft;
	const draftDefs = draft ? getFieldDefsForItem( draft.type, fieldDefinitions, draft ) : [];

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			{ saveToast && typeof document !== 'undefined' && createPortal(
				<div aria-live="polite" style={ { position: 'fixed', bottom: 20, right: 20, zIndex: 99999, maxWidth: 380 } }>
					<Toast
						variant={ saveToast.type === 'error' ? 'error' : 'success' }
						title={ saveToast.title }
						description={ saveToast.description || undefined }
						onClose={ () => setSaveToast( null ) }
					/>
				</div>,
				document.body
			) }
			<Container
				className="nxp-section-cover nxp-sticky"
				justify="between"
				align="center"
				wrap="wrap"
				gap="md"
			>
				<h3 className="nxp-subheading">{ headingLabel || __( 'Schema', 'nexter-extension' ) }</h3>
				<Container gap="lg" align="center" wrap="wrap">
					<Button variant="secondary" className='nxp-text-primary nxp-border-brand' onClick={ openAddSchemaModal }>
						<IconPlus />
						<span>{ __( 'Add Schema', 'nexter-extension' ) }</span>
					</Button>
					<Button
						variant="primary"
						onClick={ persist }
						loading={ saving }
						disabled={ saving || ! isDirty }
					>
						{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
					</Button>
				</Container>
			</Container>

			{ subTabItems && (
				<Container className="nxp-section-cover nxp-p-10 nxp-sm-flex-wrap" align="center" wrap="wrap" gap="xs">
					{ subTabItems.map( ( item ) => (
						<Button
							key={ item.id }
							type="button"
							variant={ activeItemId === item.id ? 'primary' : 'secondary' }
							onClick={ () => onSubTabClick?.( item ) }
							className="nxp-px-12 nxp-py-10 nxp-weight-regular"
							style={ { minWidth: '50px' } }
						>
							{ item.label }
						</Button>
					) ) }
				</Container>
			) }

			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				<SchemaTable
					title={ __( 'Site Wide Schema', 'nexter-extension' ) }
					rows={ payload.site_wide }
					types={ types }
					ruleRowsFlat={ ruleRowsFlat }
					onEdit={ ( row ) => openEdit( 'site_wide', row ) }
					onEditConditions={ ( row ) => openConditions( 'site_wide', row ) }
					onConfirmRemove={ ( row ) => removeSchemaRow( 'site_wide', row.id ) }
				/>
			</Container>
			<Container direction="column" className="nxp-bg-default nxp-border nxp-rounded-md" role="tabpanel">
				<SchemaTable
					title={ __( 'Page Specific Schema', 'nexter-extension' ) }
					rows={ payload.page_specific }
					types={ types }
					ruleRowsFlat={ ruleRowsFlat }
					onEdit={ ( row ) => openEdit( 'page_specific', row ) }
					onEditConditions={ ( row ) => openConditions( 'page_specific', row ) }
					onConfirmRemove={ ( row ) => removeSchemaRow( 'page_specific', row.id ) }
				/>
			</Container>

				<Modal
					className='nxp-overflow-visible'
					open={ addModalOpen }
					onClose={ closeAddSchemaModal }
					title={ __( 'Add Schema', 'nexter-extension' ) }
					footer={
						<Container gap="sm" justify="end" className="nxp-w-full">
							<Button variant="secondary" onClick={ closeAddSchemaModal }>
								{ __( 'Cancel', 'nexter-extension' ) }
							</Button>
							<Button variant="primary" onClick={ confirmAddSchema }>
								{ __( 'Add Schema', 'nexter-extension' ) }
							</Button>
						</Container>
					}
				>
					<Field label={ __( 'Choose Schema', 'nexter-extension' ) }>
						<Dropdown
							value={ addType }
							placeholder={ __( 'Select Schema Type', 'nexter-extension' ) }
							options={ optionGroupsToDropdownOptions( addSchemaOptionGroups ) }
							onChange={ ( val ) => {
								setAddType( val );
								if ( val ) setAddError( '' );
							} }
						/>
					</Field>
					{ addError && (
						<Alert variant="error" className="nxp-mt-2">{ addError }</Alert>
					) }
				</Modal>

			<Modal
				open={ editModal.open && !! draft }
				onClose={ cancelEdit }
				size="lg"
				title={ draft?.type }
				footer={
					<Container justify="end" className="nxp-w-full">
						<Button variant="primary" onClick={ applyEditAndClose }>
							{ __( 'Save', 'nexter-extension' ) }
						</Button>
					</Container>
				}
			>
				{ draft && (
					<Container direction="column" gap="lg" className='nxp-scroll-area' style={{maxHeight: '45vh',
						paddingRight: '10px'}}>
						<Field
							label={ __( 'Schema Title', 'nexter-extension' ) }
							tooltip={ __( 'Give your schema a name so you can easily recognize it later. This is only for your reference and won’t be shown on your website.', 'nexter-extension' ) }
							htmlFor="schema_title"
							tooltipPosition='bottom'
						>
							<Input
								id="schema_title"
								name="schema_title"
								value={ draft.title || '' }
								onChange={ ( e ) =>
									setEditModal( ( em ) => ( {
										...em,
										draft: { ...em.draft, title: e.target.value },
									} ) )
								}
							/>
						</Field>
						{ draftDefs.map( ( def ) => {
								const key = `${ def.key }${ def.subkey ? `_${ def.subkey }` : '' }`;
								const help = ( def.input !== 'text' && def.input !== 'select_group' && def.key !== 'description' ) ? __( 'Type @ to view variable suggestions', 'nexter-extension' ) : '';
								if ( def.input === 'select_group' ) {
									const groupsRaw =
										def.options && typeof def.options === 'object' ? def.options : {};
									const groups = Object.entries( groupsRaw );
									const fallbackType =
										def.default !== undefined && def.default !== null && String( def.default ) !== ''
											? String( def.default )
											: 'Organization';
									const rawType = getSchemaFieldValue( draft.fields, def );
									const selectVal =
										rawType !== undefined &&
										rawType !== null &&
										String( rawType ).trim() !== ''
											? String( rawType ).trim()
											: fallbackType;
									const optionGroups = groups.map( ( [ gid, g ] ) => ( {
										label: g?.label || gid,
										options:
											g?.options && typeof g.options === 'object'
												? Object.entries( g.options ).map( ( [ optVal, optLabel ] ) => ( {
														value: String( optVal ),
														label: optLabel,
												  } ) )
												: [],
									} ) );
									return (
										<Field
											key={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
										>
											<Dropdown
												value={ selectVal }
												options={ optionGroupsToDropdownOptions( optionGroups ) }
												onChange={ ( val ) =>
													setEditModal( ( em ) => ( {
														...em,
														draft: {
															...em.draft,
															fields: setSchemaFieldPlain(
																em.draft.fields,
																def,
																val
															),
														},
													} ) )
												}
											/>
										</Field>
									);
								}
								if ( def.input === 'string_list' ) {
									const rows = getSchemaStringList( draft.fields, def.key );
									const syncRows = ( nextRows ) => {
										setEditModal( ( em ) => ( {
											...em,
											draft: {
												...em.draft,
												fields: setSchemaStringList( em.draft.fields, def.key, nextRows ),
											},
										} ) );
									};
									return (
										<Field
											key={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											hint={ help }
										>
											<Container direction="column" gap="sm">
												{ rows.map( ( row, i ) => (
													<Container key={ `${ def.key }-${ i }` } gap="xs" align="center">
														<div style={ { flex: 1, minWidth: 0 } }>
															<SeoTitleInput
																value={ schemaStringToEditor( row, variables ) }
																onChange={ ( v ) => {
																	const nextRows = [ ...rows ];
																	nextRows[ i ] = schemaStringToApi( v );
																	syncRows( nextRows );
																} }
																options={ variableOptions }
																mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
															/>
														</div>
														<Button
															variant="ghost"
															size="sm"
															icon
															aria-label={ __( 'Remove', 'nexter-extension' ) }
															onClick={ () => syncRows( rows.filter( ( _, j ) => j !== i ) ) }
														>
															<IconTrash />
														</Button>
													</Container>
												) ) }
												<div>
													<Button
														variant="secondary"
														size="sm"
														onClick={ () => syncRows( [ ...rows, '' ] ) }
													>
														{ __( '+ Add New', 'nexter-extension' ) }
													</Button>
												</div>
											</Container>
										</Field>
									);
								}
								if ( def.input === 'person_list' ) {
									const people = getSchemaPersonList( draft.fields, def.key );
									const syncPeople = ( nextPeople ) => {
										setEditModal( ( em ) => ( {
											...em,
											draft: {
												...em.draft,
												fields: setSchemaPersonList( em.draft.fields, def.key, nextPeople ),
											},
										} ) );
									};
									return (
										<Field
											key={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											hint={ help }
										>
											<Container direction="column" gap="md">
												{ people.map( ( person, i ) => (
													<Container key={ `${ def.key }-${ i }` } direction="column" gap="xs">
														<Typography variant="xs" className="nxp-text-muted nxp-m-0">
															{ /* translators: %d: person number */ sprintf( __( 'Person %d', 'nexter-extension' ), i + 1 ) }
														</Typography>
														<Container gap="xs" align="center">
															<div style={ { flex: 1, minWidth: 0 } }>
																<SeoTitleInput
																	value={ schemaStringToEditor(
																		typeof person.name === 'string' ? person.name : '',
																		variables
																	) }
																	onChange={ ( v ) => {
																		const nextPeople = people.map( ( p, j ) =>
																			j === i
																				? { ...p, name: schemaStringToApi( v ) }
																				: p
																		);
																		syncPeople( nextPeople );
																	} }
																	options={ variableOptions }
																	mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
																/>
															</div>
															<Button
																variant="ghost"
																size="sm"
																icon
																aria-label={ __( 'Remove', 'nexter-extension' ) }
																onClick={ () =>
																	syncPeople( people.filter( ( _, j ) => j !== i ) )
																}
															>
																<IconTrash />
															</Button>
														</Container>
													</Container>
												) ) }
												<div>
													<Button
														variant="secondary"
														size="sm"
														onClick={ () =>
															syncPeople( [ ...people, { '@type': 'Person', name: '' } ] )
														}
													>
														{ __( '+ Add New', 'nexter-extension' ) }
													</Button>
												</div>
											</Container>
										</Field>
									);
								}
								if ( def.input === 'has_part_list' ) {
									const parts = getSchemaHasPartList( draft.fields, def.key );
									const syncParts = ( nextParts ) => {
										setEditModal( ( em ) => ( {
											...em,
											draft: {
												...em.draft,
												fields: setSchemaHasPartList( em.draft.fields, def.key, nextParts ),
											},
										} ) );
									};
									return (
										<Field
											key={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											hint={ help }
										>
											<Container direction="column" gap="md">
												{ parts.map( ( part, i ) => (
													<Container key={ `${ def.key }-${ i }` } direction="column" gap="xs">
														<Typography variant="xs" className="nxp-text-muted nxp-m-0">
															{ /* translators: %d: part number */ sprintf( __( 'Part %d', 'nexter-extension' ), i + 1 ) }
														</Typography>
														<Field label={ __( 'Is accessible for free?', 'nexter-extension' ) }>
															<Dropdown
																value={ part.isAccessibleForFree === 'false' ? 'false' : 'true' }
																options={ [
																	{ value: 'true', label: __( 'Yes', 'nexter-extension' ) },
																	{ value: 'false', label: __( 'No', 'nexter-extension' ) },
																] }
																onChange={ ( v ) => {
																	syncParts(
																		parts.map( ( p, j ) =>
																			j === i ? { ...p, isAccessibleForFree: v } : p
																		)
																	);
																} }
															/>
														</Field>
														<Typography variant="xs" className="nxp-text-muted nxp-m-0">
															{ __( 'CSS selector', 'nexter-extension' ) }
														</Typography>
														<Container gap="xs" align="center">
															<div style={ { flex: 1, minWidth: 0 } }>
																<SeoTitleInput
																	value={ schemaStringToEditor(
																		typeof part.cssSelector === 'string' ? part.cssSelector : '',
																		variables
																	) }
																	onChange={ ( v ) => {
																		syncParts(
																			parts.map( ( p, j ) =>
																				j === i
																					? { ...p, cssSelector: schemaStringToApi( v ) }
																					: p
																			)
																		);
																	} }
																	options={ variableOptions }
																	mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
																/>
															</div>
															<Button
																variant="ghost"
																size="sm"
																icon
																aria-label={ __( 'Remove', 'nexter-extension' ) }
																onClick={ () =>
																	syncParts( parts.filter( ( _, j ) => j !== i ) )
																}
															>
																<IconTrash />
															</Button>
														</Container>
													</Container>
												) ) }
												<div>
													<Button
														variant="secondary"
														size="sm"
														onClick={ () =>
															syncParts( [
																...parts,
																{
																	'@type': 'WebPageElement',
																	isAccessibleForFree: 'true',
																	cssSelector: '',
																},
															] )
														}
													>
														{ __( '+ Add part', 'nexter-extension' ) }
													</Button>
												</div>
											</Container>
										</Field>
									);
								}
								if ( def.input === 'breadcrumb_items' ) {
									const bcRows = getSchemaBreadcrumbItems( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
										item: schemaStringToEditor( row.item, variables ),
									} ) );
									return (
										<BreadcrumbItemsRepeaterField
											key={ key }
											id={ `nxt-seo-bc-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ bcRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaBreadcrumbItems(
															em.draft.fields,
															( nextRows || [] ).map( ( r ) => ( {
																name: schemaStringToApi( r.name ),
																item: schemaStringToApi( r.item ),
															} ) ),
															def.key
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'faq_main_entity_list' ) {
									const faqRows = getSchemaFaqMainEntityList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
										url: schemaStringToEditor( row.url, variables ),
										image: schemaStringToEditor( row.image, variables ),
										answerText: schemaStringToEditor( row.answerText, variables ),
									} ) );
									return (
										<FaqMainEntityListField
											key={ key }
											id={ `nxt-seo-faq-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ faqRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaFaqMainEntityList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'how_to_step_list' ) {
									const stepRows = getSchemaHowToStepList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
										text: schemaStringToEditor( row.text, variables ),
										image: schemaStringToEditor( row.image, variables ),
										video: schemaStringToEditor( row.video, variables ),
										url: schemaStringToEditor( row.url, variables ),
									} ) );
									return (
										<HowToStepListField
											key={ key }
											id={ `nxt-seo-howto-step-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ stepRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaHowToStepList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'how_to_supply_list' ) {
									const supRows = getSchemaHowToNamedItemList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
									} ) );
									return (
										<HowToNameOnlyListField
											key={ key }
											id={ `nxt-seo-howto-supply-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ supRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											rowLegendFn={ ( i ) =>
												/* translators: %d: supply number */ sprintf( __( 'Supply %d', 'nexter-extension' ), i + 1 )
											}
											removeRowLabel={ __( 'Remove supply', 'nexter-extension' ) }
											addButtonLabel={ __( '+ Add supply', 'nexter-extension' ) }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaHowToNamedItemList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'how_to_tool_list' ) {
									const toolRows = getSchemaHowToNamedItemList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
									} ) );
									return (
										<HowToNameOnlyListField
											key={ key }
											id={ `nxt-seo-howto-tool-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ toolRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											rowLegendFn={ ( i ) =>
												/* translators: %d: tool number */ sprintf( __( 'Tool %d', 'nexter-extension' ), i + 1 )
											}
											removeRowLabel={ __( 'Remove tool', 'nexter-extension' ) }
											addButtonLabel={ __( '+ Add tool', 'nexter-extension' ) }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaHowToNamedItemList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'local_business_opening_hours_list' ) {
									const lbOhRows = getSchemaLocalBusinessOpeningHoursList( draft.fields, def.key ).map(
										( row ) => ( {
											dayOfWeek: Array.isArray( row.dayOfWeek ) ? [ ...row.dayOfWeek ] : [],
											opens: schemaStringToEditor( row.opens, variables ),
											closes: schemaStringToEditor( row.closes, variables ),
										} )
									);
									return (
										<LocalBusinessOpeningHoursListField
											key={ key }
											id={ `nxt-seo-lb-oh-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ lbOhRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaLocalBusinessOpeningHoursList(
															em.draft.fields,
															def.key,
															( nextRows || [] ).map( ( r ) => ( {
																dayOfWeek: Array.isArray( r.dayOfWeek )
																	? r.dayOfWeek.map( String )
																	: [],
																opens: r.opens || '',
																closes: r.closes || '',
															} ) )
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'local_business_brand_list' ) {
									const lbBrandRows = getSchemaLocalBusinessBrandList( draft.fields, def.key ).map(
										( row ) => ( {
											name: schemaStringToEditor( row.name, variables ),
											logo: schemaStringToEditor( row.logo, variables ),
											url: schemaStringToEditor( row.url, variables ),
										} )
									);
									return (
										<LocalBusinessBrandListField
											key={ key }
											id={ `nxt-seo-lb-brand-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ lbBrandRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaLocalBusinessBrandList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'local_business_contact_point_list' ) {
									const lbCpRows = getSchemaLocalBusinessContactPointList( draft.fields, def.key ).map(
										( row ) => ( {
											contactType: schemaStringToEditor( row.contactType, variables ),
											email: schemaStringToEditor( row.email, variables ),
											telephone: schemaStringToEditor( row.telephone, variables ),
											faxNumber: schemaStringToEditor( row.faxNumber, variables ),
											contactOption: row.contactOption || '',
											areaServed: schemaStringToEditor( row.areaServed, variables ),
											productSupported: schemaStringToEditor( row.productSupported, variables ),
										} )
									);
									return (
										<LocalBusinessContactPointListField
											key={ key }
											id={ `nxt-seo-lb-cp-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ lbCpRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaLocalBusinessContactPointList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'local_business_employee_list' ) {
									const lbEmpRows = getSchemaLocalBusinessEmployeeList( draft.fields, def.key ).map(
										( row ) => ( {
											name: schemaStringToEditor( row.name, variables ),
											jobTitle: schemaStringToEditor( row.jobTitle, variables ),
											email: schemaStringToEditor( row.email, variables ),
											telephone: schemaStringToEditor( row.telephone, variables ),
										} )
									);
									return (
										<LocalBusinessEmployeeListField
											key={ key }
											id={ `nxt-seo-lb-emp-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ lbEmpRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaLocalBusinessEmployeeList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if (
									def.input === 'local_business_place_list' ||
									def.input === 'local_business_founding_place_list'
								) {
									const lbPlRows = getSchemaLocalBusinessPlaceList( draft.fields, def.key ).map(
										( row ) => ( {
											placeType: row.placeType === 'VirtualLocation' ? 'VirtualLocation' : 'Place',
											name: schemaStringToEditor( row.name, variables ),
											streetAddress: schemaStringToEditor( row.streetAddress, variables ),
											addressLocality: schemaStringToEditor( row.addressLocality, variables ),
											addressRegion: schemaStringToEditor( row.addressRegion, variables ),
											postalCode: schemaStringToEditor( row.postalCode, variables ),
											addressCountry: schemaStringToEditor( row.addressCountry, variables ),
											url: schemaStringToEditor( row.url, variables ),
										} )
									);
									return (
										<LocalBusinessPlaceListField
											key={ key }
											id={ `nxt-seo-lb-pl-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											help={ help }
											rows={ lbPlRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaLocalBusinessPlaceList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'event_location_list' ) {
									const elRows = getSchemaEventLocationList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
										streetAddress: schemaStringToEditor( row.streetAddress, variables ),
										addressLocality: schemaStringToEditor( row.addressLocality, variables ),
										addressRegion: schemaStringToEditor( row.addressRegion, variables ),
										postalCode: schemaStringToEditor( row.postalCode, variables ),
										addressCountry: schemaStringToEditor( row.addressCountry, variables ),
									} ) );
									return (
										<EventLocationListField
											key={ key }
											id={ `nxt-seo-evloc-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ elRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaEventLocationList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'event_performer_list' ) {
									const epRows = getSchemaEventPerformerList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
									} ) );
									return (
										<EventPerformerListField
											key={ key }
											id={ `nxt-seo-evpf-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ epRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaEventPerformerList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'course_instance_list' ) {
									const ciRows = getSchemaCourseInstanceList( draft.fields, def.key ).map( ( row ) => ( {
										courseMode: row.courseMode,
										startDate: schemaStringToEditor( row.startDate, variables ),
										endDate: schemaStringToEditor( row.endDate, variables ),
										location: schemaStringToEditor( row.location, variables ),
										instructor: schemaStringToEditor( row.instructor, variables ),
									} ) );
									return (
										<CourseInstanceListField
											key={ key }
											id={ `nxt-seo-ci-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ ciRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaCourseInstanceList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'course_offer_list' ) {
									const coRows = getSchemaCourseOfferList( draft.fields, def.key ).map( ( row ) => ( {
										price: schemaStringToEditor( row.price, variables ),
										priceCurrency: schemaStringToEditor( row.priceCurrency, variables ),
										category: row.category,
									} ) );
									return (
										<CourseOfferListField
											key={ key }
											id={ `nxt-seo-co-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ coRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaCourseOfferList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'course_part_list' ) {
									const cpRows = getSchemaCoursePartList( draft.fields, def.key ).map( ( row ) => ( {
										name: schemaStringToEditor( row.name, variables ),
										url: schemaStringToEditor( row.url, variables ),
										description: schemaStringToEditor( row.description, variables ),
									} ) );
									return (
										<CoursePartListField
											key={ key }
											id={ `nxt-seo-cp-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ cpRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaCoursePartList(
															em.draft.fields,
															def.key,
															nextRows || []
														),
													},
												} ) );
											} }
										/>
									);
								}
								if ( def.input === 'key_value_list' ) {
									const kvRows = getSchemaKeyValueList( draft.fields, def.key ).map( ( row ) => ( {
										key: row.key,
										value: schemaStringToEditor( row.value, variables ),
									} ) );
									return (
										<KeyValueRepeaterField
											key={ key }
											id={ `nxt-seo-kv-${ key }` }
											name={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											help={ help }
											rows={ kvRows }
											variableOptions={ variableOptions }
											mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
											onChange={ ( nextRows ) => {
												setEditModal( ( em ) => ( {
													...em,
													draft: {
														...em.draft,
														fields: setSchemaKeyValueList(
															em.draft.fields,
															def.key,
															( nextRows || [] ).map( ( r ) => ( {
																key: typeof r.key === 'string' ? r.key : '',
																value: schemaStringToApi( r.value ),
															} ) )
														),
													},
												} ) );
											} }
										/>
									);
								}
								const raw = getSchemaFieldValue( draft.fields, def );
								const editorVal = schemaStringToEditor( raw, variables );
								if ( def.input === 'text' ) {
									return (
										<Field
											key={ key }
											label={ def.label }
											tooltip={ def.tooltip }
											tooltipPosition='right'
											hint={ help }
											htmlFor={ key }
										>
											<Input
												id={ key }
												name={ key }
												value={ raw }
												onChange={ ( e ) =>
													setEditModal( ( em ) => ( {
														...em,
														draft: {
															...em.draft,
															fields: setSchemaFieldPlain( em.draft.fields, def, e.target.value ),
														},
													} ) )
												}
											/>
										</Field>
									);
								}
								return (
									<NexterEditorField
										key={ key }
										name={ key }
										label={ def.label }
										tooltip={ def.tooltip }
										tooltipPosition='right'
										help={ help }
										options={ variableOptions }
										mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
										value={ editorVal }
										onChange={ ( v ) =>
											setEditModal( ( em ) => ( {
												...em,
												draft: {
													...em.draft,
													fields: setSchemaFieldValue( em.draft.fields, def, v ),
												},
											} ) )
										}
									/>
								);
						} ) }
					</Container>
				) }
			</Modal>

			<Modal
				open={ condModal.open }
				onClose={ closeCondModal }
				size="lg"
				className="nxt-seo-schema-cond-popup nxp-overflow-visible"
				title={ __( 'Set Display Conditions', 'nexter-extension' ) }
				byline={ __( 'Select where you want to load the schema.', 'nexter-extension' ) }
				footerClassName='nxp-w-full nxp-justify-end'
				footer={
					<Button
						variant="primary"
						disabled={ condModal.loading || !! condModal.error }
						onClick={ applyConditionsFromModal }
					>
						{ __( 'Save', 'nexter-extension' ) }
					</Button>
				}
			>
				{ condModal.loading && (
					<Typography variant="sm" className="nxp-text-muted">{ __( 'Loading…', 'nexter-extension' ) }</Typography>
				) }
				{ condModal.error && (
					<Alert variant="error">{ condModal.error }</Alert>
				) }
				<div
					ref={ condMarkupRef }
					dangerouslySetInnerHTML={ { __html: condModal.html || '' } }
				/>
			</Modal>
		</Container>
	);
}
