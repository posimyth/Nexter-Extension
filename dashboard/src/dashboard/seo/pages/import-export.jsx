/**
 * SEO - Tools - Import / Export.
 *
 * Moves Nexter SEO settings between sites as one JSON file. Export first,
 * because it is the safe half; import reads the file as soon as it is picked,
 * says what is in it, and asks before it replaces anything.
 */
import React, { useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow } from '../../../components/nx-settings';
import { NxConfirm } from '../../../components/nx-feedback';
import NxUpload from '../../../components/nx-upload';
import NxSwitch from '../../../components/nx-switch';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import { downloadText } from '../parts/audit-utils';
import { exportSeoBundle, importSeoBundle } from '../seo-api';

const GROUPS = [
	{ key: 'global', label: __( 'SEO settings', 'nexter-extension' ), description: __( 'Titles and descriptions, social, sitemaps, robots, redirects options and the rest of this dashboard.', 'nexter-extension' ) },
	{ key: 'schema', label: __( 'Schema', 'nexter-extension' ), description: __( 'Every schema you created, with its conditions.', 'nexter-extension' ) },
	{ key: 'required_resources', label: __( 'Verification codes', 'nexter-extension' ), description: __( 'Search engine verification tags. Secret API keys are never included - enter them again on the new site.', 'nexter-extension' ) },
];

/* Reads a picked file into a bundle, or says what is wrong with it. */
const readBundle = ( file ) => new Promise( ( resolve ) => {
	if ( ! /\.json$/i.test( file.name || '' ) ) {
		resolve( { error: __( 'That is not a .json file. Choose a file made by Export.', 'nexter-extension' ) } );
		return;
	}
	const reader = new FileReader();
	reader.onload = () => {
		try {
			const data = JSON.parse( String( reader.result || '' ) );
			if ( ! data || 'object' !== typeof data || Array.isArray( data ) ) throw new Error( 'shape' );
			if ( data.source && 'nexter-content-seo' !== data.source ) {
				resolve( { error: __( 'This file was made by a different plugin. Use “Migrate From Plugins” for that.', 'nexter-extension' ) } );
				return;
			}
			/* A group that is present but empty still replaces - an empty schema
			   list removes every schema - so presence is what counts. */
			const groups = GROUPS.filter( ( g ) => data[ g.key ] && 'object' === typeof data[ g.key ] );
			if ( ! groups.length ) {
				resolve( { error: __( 'This file has no Nexter SEO settings in it.', 'nexter-extension' ) } );
				return;
			}
			resolve( { bundle: data, groups } );
		} catch ( e ) {
			resolve( { error: __( 'This file could not be read. It may be damaged or not an export file.', 'nexter-extension' ) } );
		}
	};
	reader.onerror = () => resolve( { error: __( 'This file could not be read.', 'nexter-extension' ) } );
	reader.readAsText( file, 'UTF-8' );
} );

const ImportExport = () => {
	const { toast } = useSeo();
	const [ include, setInclude ] = useState( { global: true, schema: true, required_resources: true } );
	const [ exporting, setExporting ] = useState( false );
	const [ file, setFile ] = useState( null );
	const [ parsed, setParsed ] = useState( null ); // { bundle, groups } | { error }
	const [ confirm, setConfirm ] = useState( false );
	const [ importing, setImporting ] = useState( false );
	const [ applyCodes, setApplyCodes ] = useState( false );

	const anyOn = GROUPS.some( ( g ) => include[ g.key ] );

	const runExport = () => {
		setExporting( true );
		exportSeoBundle( include )
			.then( ( bundle ) => {
				downloadText( JSON.stringify( bundle, null, 2 ), `nexter-seo-settings-${ new Date().toISOString().slice( 0, 10 ) }.json`, 'application/json' );
				toast( { tone: 'success', title: __( 'Export file downloaded', 'nexter-extension' ) } );
			} )
			.catch( ( e ) => toast( { tone: 'error', title: __( 'Could not export', 'nexter-extension' ), body: e?.message } ) )
			.finally( () => setExporting( false ) );
	};

	const onFile = ( f ) => {
		setFile( f );
		setParsed( null );
		setApplyCodes( false );
		if ( f ) readBundle( f ).then( setParsed );
	};

	const runImport = () => {
		setImporting( true );
		const bundle = hasCodes ? { ...parsed.bundle, apply_credentials: applyCodes } : parsed.bundle;
		importSeoBundle( bundle )
			.then( ( res ) => {
				let body = __( 'Every SEO screen now uses the imported values.', 'nexter-extension' );
				if ( hasCodes ) {
					body = applyCodes
						? ( res?.credentials_note || body )
						: __( 'Your verification codes were kept as they were.', 'nexter-extension' );
				}
				toast( { tone: 'success', title: __( 'Settings imported', 'nexter-extension' ), body } );
				setFile( null );
				setParsed( null );
			} )
			.catch( ( e ) => toast( { tone: 'error', title: __( 'Could not import', 'nexter-extension' ), body: e?.message } ) )
			.finally( () => {
				setImporting( false );
				setConfirm( false );
			} );
	};

	const exportedAt = parsed?.bundle?.exported_at ? new Date( parsed.bundle.exported_at ) : null;
	const ready = !! parsed?.bundle;
	const hasCodes = ready && parsed.groups.some( ( g ) => 'required_resources' === g.key );
	const replacing = ready ? parsed.groups.filter( ( g ) => 'required_resources' !== g.key || applyCodes ) : [];

	return (
		<SeoPage narrow>
			<NxSettingsGroup
				title={ __( 'Export', 'nexter-extension' ) }
				description={ __( 'Download your SEO setup as a file, to back it up or copy it to another site.', 'nexter-extension' ) }
				footer={
					<NxButton variant="primary" icon={ exporting ? null : <NxIcon.download size={ 18 } /> } loading={ exporting } disabled={ ! anyOn } onClick={ runExport }>
						{ __( 'Download export file', 'nexter-extension' ) }
					</NxButton>
				}
			>
				{ GROUPS.map( ( g ) => (
					<NxSettingRow
						key={ g.key }
						label={ g.label }
						description={ g.description }
						control={ <NxSwitch checked={ !! include[ g.key ] } onChange={ ( v ) => setInclude( ( p ) => ( { ...p, [ g.key ]: v } ) ) } label={ g.label } /> }
					/>
				) ) }
			</NxSettingsGroup>

			<NxSettingsGroup
				title={ __( 'Import', 'nexter-extension' ) }
				description={ __( 'Bring in a file made by Export on this or another site. What it contains replaces your current settings.', 'nexter-extension' ) }
				footer={
					<NxButton variant="primary" icon={ <NxIcon.upload size={ 18 } /> } disabled={ ! ready || importing } onClick={ () => setConfirm( true ) }>
						{ __( 'Import settings', 'nexter-extension' ) }
					</NxButton>
				}
			>
				<div className="nxt_setting">
					<NxUpload
						id="nxt-seo-import-file"
						accept=".json,application/json"
						hint={ __( 'A .json file from Export', 'nexter-extension' ) }
						label={ __( 'Settings file to import', 'nexter-extension' ) }
						file={ file }
						invalid={ !! parsed?.error }
						disabled={ importing }
						onFile={ onFile }
					/>
					{ parsed?.error && <Alert variant="danger">{ parsed.error }</Alert> }
					{ ready &&
						<Alert variant="info">
							<strong>{ exportedAt && ! Number.isNaN( exportedAt.getTime() )
								? /* translators: %s: date */ sprintf( __( 'Export from %s.', 'nexter-extension' ), exportedAt.toLocaleDateString( undefined, { dateStyle: 'medium' } ) )
								: __( 'Ready to import.', 'nexter-extension' ) }</strong>{ ' ' }
							{ /* translators: %s: list of setting groups */ sprintf( __( 'Contains: %s.', 'nexter-extension' ), parsed.groups.map( ( g ) => g.label ).join( ', ' ) ) }
						</Alert>
					}
				</div>
				{ hasCodes &&
					<NxSettingRow
						label={ __( 'Apply verification codes too', 'nexter-extension' ) }
						description={ __( 'Off by default, so a file from somewhere else cannot hand your site’s search engine verification to another account. Turn on only for your own export.', 'nexter-extension' ) }
						control={ <NxSwitch checked={ applyCodes } disabled={ importing } onChange={ setApplyCodes } label={ __( 'Apply verification codes too', 'nexter-extension' ) } /> }
					/>
				}
			</NxSettingsGroup>

			<NxConfirm
				open={ confirm }
				tone="warning"
				title={ __( 'Replace your SEO settings?', 'nexter-extension' ) }
				body={ ready
					? sprintf( /* translators: %s: list of setting groups */ __( 'This replaces your current %s with the ones in the file. Download an export first if you may want them back.', 'nexter-extension' ), replacing.map( ( g ) => g.label ).join( ', ' ) )
					: '' }
				confirmLabel={ __( 'Import and replace', 'nexter-extension' ) }
				busy={ importing }
				onConfirm={ runImport }
				onCancel={ () => setConfirm( false ) }
			/>
		</SeoPage>
	);
};

export default ImportExport;
