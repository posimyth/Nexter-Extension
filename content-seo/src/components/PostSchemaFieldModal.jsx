/**
 * Post editor – schema field editor (same field set as Content SEO → Schema).
 *
 * @package Nexter_Extension
 */

import React, { useMemo } from 'react';
import { __, sprintf } from '../utils/i18n';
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
} from './ui/Field';
import SeoTitleInput from './SeoTitleInput';
import { Container, Typography, Field, Input, Dropdown, Button } from 'nexter-ui-component';
import {
	SCHEMA_MENTION_PATTERN,
	buildSchemaVariableOptions,
	schemaStringToEditor,
	schemaStringToApi,
	getFieldDefsForItem,
	getSchemaFieldValue,
	setSchemaFieldPlain,
	setSchemaFieldValue,
	getSchemaStringList,
	setSchemaStringList,
	getSchemaPersonList,
	setSchemaPersonList,
	getSchemaHasPartList,
	setSchemaHasPartList,
	getSchemaBreadcrumbItems,
	setSchemaBreadcrumbItems,
	getSchemaKeyValueList,
	setSchemaKeyValueList,
	getSchemaCourseInstanceList,
	setSchemaCourseInstanceList,
	getSchemaCourseOfferList,
	setSchemaCourseOfferList,
	getSchemaCoursePartList,
	setSchemaCoursePartList,
	getSchemaEventLocationList,
	setSchemaEventLocationList,
	getSchemaEventPerformerList,
	setSchemaEventPerformerList,
	getSchemaFaqMainEntityList,
	setSchemaFaqMainEntityList,
	getSchemaHowToStepList,
	setSchemaHowToStepList,
	getSchemaHowToNamedItemList,
	setSchemaHowToNamedItemList,
	getSchemaLocalBusinessOpeningHoursList,
	setSchemaLocalBusinessOpeningHoursList,
	getSchemaLocalBusinessBrandList,
	setSchemaLocalBusinessBrandList,
	getSchemaLocalBusinessContactPointList,
	setSchemaLocalBusinessContactPointList,
	getSchemaLocalBusinessEmployeeList,
	setSchemaLocalBusinessEmployeeList,
	getSchemaLocalBusinessPlaceList,
	setSchemaLocalBusinessPlaceList,
} from '../sections/Schema';

/** Flatten grouped select options into a flat Dropdown options array (header + divider per group). */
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

const IconTrash = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
		<polyline points="3 6 5 6 21 6" strokeLinecap="round" strokeLinejoin="round" />
		<path strokeLinecap="round" strokeLinejoin="round" d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
		<line x1="10" y1="11" x2="10" y2="17" strokeLinecap="round" />
		<line x1="14" y1="11" x2="14" y2="17" strokeLinecap="round" />
	</svg>
);

/**
 * @param {Object} props
 * @param {Object} props.draft
 * @param {(fn: (d: Object) => Object) => void} props.patchDraft
 * @param {Object} props.variables
 * @param {Object} props.fieldDefinitions
 */
export default function PostSchemaFieldModalBody( { draft, patchDraft, variables, fieldDefinitions } ) {
	const variableOptions = useMemo( () => buildSchemaVariableOptions( variables ), [ variables ] );
	const draftDefs = useMemo(
		() => getFieldDefsForItem( draft.type, fieldDefinitions, draft ),
		[ draft, fieldDefinitions ]
	);

	return (
		<Container direction="column" gap="md" className='nxp-scroll-area' style={{maxHeight:"45vh", paddingRight: '10px'}}>
			<Field
				label={ __( 'Schema Title', 'nexter-extension' ) }
				tooltip={ __( 'Shown in the list only; not output as JSON-LD.', 'nexter-extension' ) }
				tooltipPosition="right"
				htmlFor="schema_title"
			>
				<Input
					id="schema_title"
					name="schema_title"
					value={ draft.title || '' }
					onChange={ ( e ) => patchDraft( ( d ) => ( { ...d, title: e.target.value } ) ) }
				/>
			</Field>
			{ draftDefs.map( ( def ) => {
				const key = `${ def.key }${ def.subkey ? `_${ def.subkey }` : '' }`;
				const help = __( 'Type @ to view variable suggestions', 'nexter-extension' );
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
							tooltipPosition="right"
						>
							<Dropdown
								value={ selectVal }
								options={ optionGroupsToDropdownOptions( optionGroups ) }
								onChange={ ( val ) =>
									patchDraft( ( d ) => ( {
										...d,
										fields: setSchemaFieldPlain( d.fields, def, val ),
									} ) )
								}
							/>
						</Field>
					);
				}
				if ( def.input === 'string_list' ) {
					const rows = getSchemaStringList( draft.fields, def.key );
					const syncRows = ( nextRows ) => {
						patchDraft( ( d ) => ( {
							...d,
							fields: setSchemaStringList( d.fields, def.key, nextRows ),
						} ) );
					};
					return (
						<Field key={ key } label={ def.label } tooltip={ def.tooltip } tooltipPosition="right" hint={ help }>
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
									<Button variant="secondary" size="sm" onClick={ () => syncRows( [ ...rows, '' ] ) }>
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
						patchDraft( ( d ) => ( {
							...d,
							fields: setSchemaPersonList( d.fields, def.key, nextPeople ),
						} ) );
					};
					return (
						<Field key={ key } label={ def.label } tooltip={ def.tooltip } tooltipPosition="right" hint={ help }>
							<Container direction="column" gap="md">
								{ people.map( ( person, i ) => (
									<Container key={ `${ def.key }-${ i }` } direction="column" gap="xs">
										<Typography variant="xs" className="nxp-text-muted nxp-m-0">
											{ sprintf( /* translators: %d: person number */ __( 'Person %d', 'nexter-extension' ), i + 1 ) }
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
															j === i ? { ...p, name: schemaStringToApi( v ) } : p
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
												onClick={ () => syncPeople( people.filter( ( _, j ) => j !== i ) ) }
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
										onClick={ () => syncPeople( [ ...people, { '@type': 'Person', name: '' } ] ) }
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
						patchDraft( ( d ) => ( {
							...d,
							fields: setSchemaHasPartList( d.fields, def.key, nextParts ),
						} ) );
					};
					return (
						<Field key={ key } label={ def.label } tooltip={ def.tooltip } tooltipPosition="right" hint={ help }>
							<Container direction="column" gap="md">
								{ parts.map( ( part, i ) => (
									<Container key={ `${ def.key }-${ i }` } direction="column" gap="xs">
										<Typography variant="xs" className="nxp-text-muted nxp-m-0">
											{ sprintf( /* translators: %d: part number */ __( 'Part %d', 'nexter-extension' ), i + 1 ) }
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
												onClick={ () => syncParts( parts.filter( ( _, j ) => j !== i ) ) }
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
							tooltipPosition="right"
							help={ help }
							rows={ bcRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaBreadcrumbItems(
										d.fields,
										( nextRows || [] ).map( ( r ) => ( {
											name: schemaStringToApi( r.name ),
											item: schemaStringToApi( r.item ),
										} ) ),
										def.key
									),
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
							tooltipPosition="right"
							help={ help }
							rows={ faqRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaFaqMainEntityList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ stepRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaHowToStepList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ supRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							rowLegendFn={ ( i ) => sprintf( /* translators: %d: supply number */ __( 'Supply %d', 'nexter-extension' ), i + 1 ) }
							removeRowLabel={ __( 'Remove supply', 'nexter-extension' ) }
							addButtonLabel={ __( '+ Add supply', 'nexter-extension' ) }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaHowToNamedItemList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ toolRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							rowLegendFn={ ( i ) => sprintf( /* translators: %d: tool number */ __( 'Tool %d', 'nexter-extension' ), i + 1 ) }
							removeRowLabel={ __( 'Remove tool', 'nexter-extension' ) }
							addButtonLabel={ __( '+ Add tool', 'nexter-extension' ) }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaHowToNamedItemList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ lbOhRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaLocalBusinessOpeningHoursList(
										d.fields,
										def.key,
										( nextRows || [] ).map( ( r ) => ( {
											dayOfWeek: Array.isArray( r.dayOfWeek ) ? r.dayOfWeek.map( String ) : [],
											opens: r.opens || '',
											closes: r.closes || '',
										} ) )
									),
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
							tooltipPosition="right"
							help={ help }
							rows={ lbBrandRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaLocalBusinessBrandList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ lbCpRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaLocalBusinessContactPointList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ lbEmpRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaLocalBusinessEmployeeList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ lbPlRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaLocalBusinessPlaceList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ elRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaEventLocationList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ epRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaEventPerformerList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ ciRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaCourseInstanceList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ coRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaCourseOfferList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ cpRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaCoursePartList( d.fields, def.key, nextRows || [] ),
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
							tooltipPosition="right"
							help={ help }
							rows={ kvRows }
							variableOptions={ variableOptions }
							mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
							onChange={ ( nextRows ) => {
								patchDraft( ( d ) => ( {
									...d,
									fields: setSchemaKeyValueList(
										d.fields,
										def.key,
										( nextRows || [] ).map( ( r ) => ( {
											key: typeof r.key === 'string' ? r.key : '',
											value: schemaStringToApi( r.value ),
										} ) )
									),
								} ) );
							} }
						/>
					);
				}
				const raw = getSchemaFieldValue( draft.fields, def );
				const editorVal = schemaStringToEditor( raw, variables );
				if ( def.input === 'text' ) {
					return (
						<Field key={ key } label={ def.label } tooltip={ def.tooltip } tooltipPosition="right" hint={ help } htmlFor={ key }>
							<Input
								id={ key }
								name={ key }
								value={ raw }
								onChange={ ( e ) =>
									patchDraft( ( d ) => ( {
										...d,
										fields: setSchemaFieldPlain( d.fields, def, e.target.value ),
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
						tooltipPosition="right"
						help={ help }
						options={ variableOptions }
						mentionQueryPattern={ SCHEMA_MENTION_PATTERN }
						value={ editorVal }
						onChange={ ( v ) =>
							patchDraft( ( d ) => ( {
								...d,
								fields: setSchemaFieldValue( d.fields, def, v ),
							} ) )
						}
					/>
				);
			} ) }
		</Container>
	);
}
