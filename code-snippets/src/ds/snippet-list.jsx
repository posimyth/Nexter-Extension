/**
 * Code Snippets - the list.
 *
 * One table card in the dashboard's pattern: language tabs with counts,
 * search, a bulk bar that replaces the toolbar while rows are selected, and
 * paging. Import and settings open in the side panel; deleting asks first,
 * and says plainly that it is permanent (the endpoint force-deletes).
 * Every request is the one the old screen made, so nothing changes on the
 * server.
 */
/* global nxt_code_snippet_data, nxtext_ajax_object */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { csPath, csEmbedded } from './paths';
import { __, sprintf, _n } from '@wordpress/i18n';
import NxPage from 'nxt-dashboard/components/nx-page';
import NxButton from 'nxt-dashboard/components/nx-button';
import NxSwitch from 'nxt-dashboard/components/nx-switch';
import NxSidePanel from 'nxt-dashboard/components/nx-side-panel';
import { NxPanelGroup, NxPanelRow } from 'nxt-dashboard/components/nx-panel';
import NxUpload from 'nxt-dashboard/components/nx-upload';
import NxMenuButton from 'nxt-dashboard/components/nx-menu';
import { NxTableCard, NxTable, NxTableFooter } from 'nxt-dashboard/components/nx-data-table';
import { NxEmpty, NxConfirm } from 'nxt-dashboard/components/nx-feedback';
import { NxIcon } from 'nxt-dashboard/components/nx-ui-icons';
import { Alert } from 'nxt-dashboard/components/nx-controls';
import { NxTip } from 'nxt-dashboard/components/nx-form';
import { nxt_get_list_data } from '../apicall';
import Install_Ext from '../install-ext/install-ext';
import WdkPopup from '../reusable/wdk-popup';
import { LANGS, LangBadge, langOf } from './lang';
import { csToast } from './toast';
import { cloudHidden, isWDesignKitVersion2Plus, openCloudLibrary, openSaveToCloud } from './cloud';

const PER_PAGE = 20;
const NOTICE_KEY = 'nxt_snippet_notice_dismissed';

const post = ( params ) => fetch( nxt_code_snippet_data.ajax_url, {
	method: 'POST',
	headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
	body: new URLSearchParams( { nonce: nxt_code_snippet_data.nonce, ...params } ),
} ).then( ( r ) => r.json() );

const exportUrl = ( ids ) => {
	const q = ids.length > 1 ? ids.map( ( id ) => `post_id[]=${ encodeURIComponent( id ) }` ).join( '&' ) : `post_id=${ encodeURIComponent( ids[ 0 ] ) }`;
	return `${ nxt_code_snippet_data.ajax_url }?action=fetch_code_snippet_export&nonce=${ nxt_code_snippet_data.nonce }&${ q }`;
};

const isOn = ( s ) => 1 === Number( s ) || true === s;

/* Brand mark from white label, else the Nexter mark, linking home. */
const Brand = () => {
	const logo = nxt_code_snippet_data?.is_pro && nxt_code_snippet_data?.whiteLabel?.theme_logo;
	return (
		<a className="nxt_cs_brand" href={ nxt_code_snippet_data.dashboard_url } aria-label={ __( 'Back to the dashboard', 'nexter-extension' ) }>
			{ logo
				? <img src={ logo } alt="" />
				: <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" fill="currentColor" rx="5.833" /><path fill="#fff" d="M12.834 5.32h2.917v11.958a.875.875 0 0 1-.875.875h-2.042zM12.834 19.903h2.042c.483 0 .875.391.875.875v2.041h-2.917z" /></svg> }
		</a>
	);
};

/* Side panel: import a file exported from this or another site. */
const ImportPanel = ( { open, onClose, onDone } ) => {
	const [ file, setFile ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ skipped, setSkipped ] = useState( [] );

	/* The handler answers with a plain string for a bad file, or with
	   { message, imported, failed } once it has read the snippets. */
	const run = () => {
		setBusy( true );
		setError( '' );
		setSkipped( [] );
		const fd = new FormData();
		fd.append( 'action', 'fetch_code_snippet_import' );
		fd.append( 'nonce', nxt_code_snippet_data.nonce );
		fd.append( 'snippet_file', file );
		fetch( nxt_code_snippet_data.ajax_url, { method: 'POST', body: fd } )
			.then( ( r ) => r.json() )
			.then( ( d ) => {
				const data = d?.data;
				const failed = Array.isArray( data?.failed ) ? data.failed : [];
				if ( d?.success ) {
					csToast( { tone: 'success', title: __( 'Snippets imported', 'nexter-extension' ), body: data?.message || '' } );
					onDone();
					if ( failed.length ) {
						setSkipped( failed );
						setFile( null );
					} else {
						setFile( null );
						onClose();
					}
					return;
				}
				setError( ( 'string' === typeof data ? data : data?.message ) || __( 'The file could not be imported.', 'nexter-extension' ) );
				setSkipped( failed );
			} )
			.catch( () => setError( __( 'The file could not be uploaded. Check your connection and try again.', 'nexter-extension' ) ) )
			.finally( () => setBusy( false ) );
	};

	return (
		<NxSidePanel
			open={ open }
			onClose={ onClose }
			title={ __( 'Import snippets', 'nexter-extension' ) }
			byline={ __( 'Bring in snippets exported from this or another site.', 'nexter-extension' ) }
			footer={ (
				<>
					<NxButton onClick={ onClose }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton variant="primary" loading={ busy } disabled={ ! file } onClick={ run }>{ __( 'Import', 'nexter-extension' ) }</NxButton>
				</>
			) }
		>
			<div className="nxt_panel_stack">
				<NxPanelGroup title={ __( 'File', 'nexter-extension' ) } padded>
				<NxUpload
					id="nxt-cs-import"
					accept="application/json,.json"
					hint={ __( 'A .json file from Export, up to 10 MB', 'nexter-extension' ) }
					label={ __( 'Snippet file to import', 'nexter-extension' ) }
					file={ file }
					invalid={ !! error }
					disabled={ busy }
					onFile={ ( f ) => {
						setFile( f );
						setError( '' );
						setSkipped( [] );
					} }
				/>
				</NxPanelGroup>
				<p className="nx-hint nxt_panel_note">{ __( 'A snippet whose name already exists here is skipped, so nothing you have is overwritten.', 'nexter-extension' ) }</p>
				{ error && <Alert variant="danger">{ error }</Alert> }
				{ skipped.length > 0 &&
					<Alert variant="warning">
						<strong>{ /* translators: %d: count */ sprintf( _n( '%d snippet was skipped', '%d snippets were skipped', skipped.length, 'nexter-extension' ), skipped.length ) }</strong>
						<ul className="nxt_cs_list">{ skipped.map( ( f, i ) => <li key={ i }>{ String( f ) }</li> ) }</ul>
					</Alert>
				}
			</div>
		</NxSidePanel>
	);
};

/* Side panel: the module's one setting. */
const SettingsPanel = ( { open, onClose } ) => {
	const initial = !! nxt_code_snippet_data?.nxtExtra?.[ 'code-snippets' ]?.values?.adminbar;
	const [ adminbar, setAdminbar ] = useState( initial );
	const [ saved, setSaved ] = useState( initial );
	const [ busy, setBusy ] = useState( false );
	const showDocs = 'on' !== nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link;

	const save = () => {
		setBusy( true );
		const fd = new FormData();
		fd.append( 'action', 'nexter_ext_save_data' );
		fd.append( 'editoropt', JSON.stringify( { adminbar } ) );
		fd.append( 'extension_type', 'code-snippets' );
		fd.append( 'nexter_nonce', nxtext_ajax_object.ajax_nonce );
		fetch( nxt_code_snippet_data.ajax_url, { method: 'POST', body: fd } )
			.then( ( r ) => r.json() )
			.then( ( d ) => {
				if ( ! d?.success ) throw new Error();
				setSaved( adminbar );
				const extra = nxt_code_snippet_data.nxtExtra || ( nxt_code_snippet_data.nxtExtra = {} );
				extra[ 'code-snippets' ] = { ...( extra[ 'code-snippets' ] || {} ), values: { ...( extra[ 'code-snippets' ]?.values || {} ), adminbar } };
				csToast( { tone: 'success', title: __( 'Settings saved', 'nexter-extension' ) } );
				onClose();
			} )
			.catch( () => csToast( { tone: 'error', title: __( 'Could not save the settings', 'nexter-extension' ) } ) )
			.finally( () => setBusy( false ) );
	};

	return (
		<NxSidePanel
			open={ open }
			onClose={ onClose }
			title={ __( 'Code Snippets settings', 'nexter-extension' ) }
			byline={ showDocs ? <a className="nx-link" href="https://nexterwp.com/docs/add-code-snippets-in-wordpress/" target="_blank" rel="noreferrer noopener">{ __( 'Read how it works', 'nexter-extension' ) }</a> : null }
			footer={ (
				<>
					<NxButton onClick={ onClose }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton variant="primary" loading={ busy } disabled={ adminbar === saved } onClick={ save }>{ __( 'Save', 'nexter-extension' ) }</NxButton>
				</>
			) }
		>
			<div className="nxt_panel_stack">
				<NxPanelGroup>
					<NxPanelRow
						label={ __( 'Admin bar info', 'nexter-extension' ) }
						description={ __( 'Adds a menu to the admin bar listing which snippets ran on the page you are viewing.', 'nexter-extension' ) }
						control={ <NxSwitch checked={ adminbar } onChange={ setAdminbar } label={ __( 'Admin bar info', 'nexter-extension' ) } /> }
					/>
				</NxPanelGroup>
			</div>
		</NxSidePanel>
	);
};

const SnippetList = () => {
	const navigate = useNavigate();
	const installed = '1' == nxt_code_snippet_data.extensioninstall; // eslint-disable-line eqeqeq
	const [ loading, setLoading ] = useState( installed );
	const [ list, setList ] = useState( [] );
	const [ tab, setTab ] = useState( 'all' );
	const [ query, setQuery ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selected, setSelected ] = useState( [] );
	const [ busyIds, setBusyIds ] = useState( [] );
	const [ panel, setPanel ] = useState( '' ); // import | settings
	const [ trash, setTrash ] = useState( null ); // [ids]
	const [ trashing, setTrashing ] = useState( false );
	const [ wdkPopup, setWdkPopup ] = useState( false );
	const [ confirmOff, setConfirmOff ] = useState( false );
	const [ turningOff, setTurningOff ] = useState( false );
	const [ notice, setNotice ] = useState( () => {
		try {
			return 'true' !== window.localStorage.getItem( NOTICE_KEY );
		} catch ( e ) {
			return true;
		}
	} );

	const load = useCallback( () => nxt_get_list_data()
		.then( ( d ) => setList( Array.isArray( d ) ? d : [] ) )
		.finally( () => setLoading( false ) ), [] );

	useEffect( () => {
		if ( ! installed ) return undefined;
		load();
		/* The cloud library announces downloads this way. */
		window.addEventListener( 'triggerhookChanged', load );
		return () => window.removeEventListener( 'triggerhookChanged', load );
	}, [ installed, load ] );

	/* Coming back from installing WDesignKit opens the library it was for. */
	useEffect( () => {
		try {
			if ( 'true' === window.localStorage.getItem( 'wdkitpluginInstalled' ) ) {
				window.localStorage.removeItem( 'wdkitpluginInstalled' );
				openCloudLibrary();
			}
		} catch ( e ) {}
	}, [] );

	const cloud = ! cloudHidden();
	const cloudV2 = cloud && isWDesignKitVersion2Plus();
	const openCloud = ( e ) => ( cloudV2 ? openCloudLibrary( e ) : setWdkPopup( true ) );

	const counts = useMemo( () => {
		const c = { all: list.length };
		LANGS.forEach( ( l ) => {
			c[ l.type ] = list.filter( ( s ) => s.type === l.type ).length;
		} );
		return c;
	}, [ list ] );

	const visible = useMemo( () => {
		const q = query.trim().toLowerCase();
		return list.filter( ( s ) => ( 'all' === tab || s.type === tab ) && ( ! q
			|| ( s.name || '' ).toLowerCase().includes( q )
			|| ( s.description || '' ).toLowerCase().includes( q )
			|| ( s.tags || [] ).some( ( t ) => String( t ).toLowerCase().includes( q ) ) ) );
	}, [ list, tab, query ] );

	useEffect( () => {
		setPage( 1 );
		setSelected( [] );
	}, [ tab, query ] );

	const pageRows = visible.slice( ( page - 1 ) * PER_PAGE, page * PER_PAGE );

	const setStatus = ( id, status ) => setList( ( l ) => l.map( ( s ) => ( s.id === id ? { ...s, status } : s ) ) );

	/* The endpoint flips the status, so only rows not already in the wanted
	   state are sent. */
	const toggle = async ( ids, on ) => {
		const targets = list.filter( ( s ) => ids.includes( s.id ) && isOn( s.status ) !== on );
		if ( ! targets.length ) return 0;
		setBusyIds( ( b ) => [ ...b, ...targets.map( ( s ) => s.id ) ] );
		const results = await Promise.all( targets.map( ( s ) => post( { action: 'fetch_code_snippet_status', post_id: s.id } ).catch( () => null ) ) );
		results.forEach( ( r, i ) => r?.success && setStatus( targets[ i ].id, r.data.status ) );
		setBusyIds( ( b ) => b.filter( ( id ) => ! targets.some( ( s ) => s.id === id ) ) );
		const failed = results.filter( ( r ) => ! r?.success ).length;
		if ( failed ) {
			csToast( { tone: 'error', title: __( 'Some snippets could not be changed', 'nexter-extension' ), body: __( 'A snippet with an error is kept off so it cannot break the site. Open it to see why.', 'nexter-extension' ) } );
		}
		return targets.length - failed;
	};

	const bulkToggle = async ( on ) => {
		const n = await toggle( selected, on );
		csToast( { tone: 'success', title: on
			? sprintf( /* translators: %d: count */ _n( '%d snippet turned on', '%d snippets turned on', n, 'nexter-extension' ), n )
			: sprintf( /* translators: %d: count */ _n( '%d snippet turned off', '%d snippets turned off', n, 'nexter-extension' ), n ) } );
		setSelected( [] );
	};

	const doTrash = async () => {
		setTrashing( true );
		const ids = trash || [];
		const results = await Promise.all( ids.map( ( id ) => post( { action: 'fetch_code_snippet_delete', post_id: id } ).catch( () => null ) ) );
		const gone = ids.filter( ( id, i ) => results[ i ]?.success );
		setList( ( l ) => {
			const next = l.filter( ( s ) => ! gone.includes( s.id ) );
			window.codeList = next;
			return next;
		} );
		setSelected( ( sel ) => sel.filter( ( id ) => ! gone.includes( id ) ) );
		setTrashing( false );
		setTrash( null );
		if ( gone.length ) {
			/* translators: %d: count */
			csToast( { tone: 'success', title: sprintf( _n( '%d snippet deleted', '%d snippets deleted', gone.length, 'nexter-extension' ), gone.length ) } );
		}
		if ( gone.length < ids.length ) csToast( { tone: 'error', title: __( 'Some snippets could not be deleted', 'nexter-extension' ) } );
	};

	const newSnippet = ( type ) => navigate( csPath( '/new' ), { state: { type: type && 'all' !== type ? type : 'php' } } );

	const columns = [
		{
			key: 'status',
			label: <span className="screen-reader-text">{ __( 'On', 'nexter-extension' ) }</span>,
			width: '64px',
			render: ( s ) => (
				<NxSwitch
					size="sm"
					checked={ isOn( s.status ) }
					disabled={ busyIds.includes( s.id ) }
					onChange={ ( v ) => toggle( [ s.id ], v ) }
					label={ sprintf( /* translators: %s: snippet name */ __( 'Run %s', 'nexter-extension' ), s.name ) }
				/>
			),
		},
		{
			key: 'name',
			label: __( 'Snippet', 'nexter-extension' ),
			render: ( s ) => (
				<span className="nxt_table__primary">
					<a className="nxt_cs_name" href={ `#${ csPath( `/edit/${ s.id }` ) }` }>{ s.name || __( '(no name)', 'nexter-extension' ) }</a>
					{ s.description && <span className="nxt_table__sub nxt_cs_desc">{ s.description }</span> }
				</span>
			),
		},
		{ key: 'type', label: __( 'Language', 'nexter-extension' ), width: '112px', className: 'nxt_cs_col--lang', render: ( s ) => <LangBadge type={ s.type } /> },
		{
			key: 'tags',
			label: __( 'Tags', 'nexter-extension' ),
			width: '22%',
			className: 'nxt_cs_col--tags',
			render: ( s ) => {
				const tags = Array.isArray( s.tags ) ? s.tags.filter( Boolean ) : [];
				if ( ! tags.length ) return <span className="nx-muted">—</span>;
				return (
					<span className="nxt_cs_tags" title={ tags.join( ', ' ) }>
						{ tags.slice( 0, 2 ).map( ( t ) => <span key={ t } className="nx-chip nxt_cs_tag">{ t }</span> ) }
						{ tags.length > 2 && <span className="nx-caption">{ `+${ tags.length - 2 }` }</span> }
					</span>
				);
			},
		},
		{ key: 'priority', label: __( 'Priority', 'nexter-extension' ), width: '84px', align: 'right', className: 'nxt_cs_col--prio', render: ( s ) => <span className="nxt_cs_num">{ s.priority || 10 }</span> },
		{ key: 'updated', label: __( 'Updated', 'nexter-extension' ), width: '128px', className: 'nxt_cs_col--updated', render: ( s ) => <span className="nx-muted">{ s.last_updated || '—' }</span> },
		{
			key: 'actions',
			label: <span className="screen-reader-text">{ __( 'Actions', 'nexter-extension' ) }</span>,
			width: '96px',
			align: 'right',
			render: ( s ) => (
				<span className="nxt_table__rowactions">
					<a className="nx-iconbtn nx-iconbtn--sm" href={ `#${ csPath( `/edit/${ s.id }` ) }` } aria-label={ /* translators: %s: item name */ sprintf( __( 'Edit %s', 'nexter-extension' ), s.name ) }><NxIcon.edit size={ 16 } /></a>
					<NxMenuButton
						ariaLabel={ /* translators: %s: item name */ sprintf( __( 'More actions for %s', 'nexter-extension' ), s.name ) }
						align="end"
						items={ [
							{ label: __( 'Export', 'nexter-extension' ), icon: <NxIcon.download size={ 16 } />, onClick: () => window.location.assign( exportUrl( [ s.id ] ) ) },
							...( cloudV2 ? [ { label: __( 'Save to cloud', 'nexter-extension' ), icon: <NxIcon.upload size={ 16 } />, onClick: () => openSaveToCloud( null, s.id ) } ] : [] ),
							{ type: 'separator' },
							{ label: __( 'Delete', 'nexter-extension' ), icon: <NxIcon.trash size={ 16 } />, danger: true, onClick: () => setTrash( [ s.id ] ) },
						] }
					/>
				</span>
			),
		},
	];

	const tabs = [
		{ value: 'all', label: __( 'All', 'nexter-extension' ), count: counts.all },
		...LANGS.map( ( l ) => ( { value: l.type, label: l.name, count: counts[ l.type ] } ) ),
	];

	const actions = installed && (
		<>
			{ cloud && <NxButton icon={ <NxIcon.globe size={ 18 } /> } onClick={ openCloud }>{ __( 'Cloud library', 'nexter-extension' ) }</NxButton> }
			<NxButton icon={ <NxIcon.upload size={ 18 } /> } onClick={ () => setPanel( 'import' ) } data-nxt-panel-keep>{ __( 'Import', 'nexter-extension' ) }</NxButton>
			<button type="button" className="nx-iconbtn nx-iconbtn--bordered" onClick={ () => setPanel( 'settings' ) } data-nxt-panel-keep aria-label={ __( 'Settings', 'nexter-extension' ) }><NxIcon.settings size={ 18 } /></button>
			{ 'valid' !== nxt_code_snippet_data?.isactivate &&
				<NxButton variant="plain" icon={ <NxIcon.sparkle size={ 18 } /> } href="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=nexter&utm_campaign=codesnippets" target="_blank">{ __( 'Upgrade', 'nexter-extension' ) }</NxButton>
			}
			<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => newSnippet( tab ) }>{ __( 'Add snippet', 'nexter-extension' ) }</NxButton>
			<span className="nxt_module_power">
				<span className="nxt_module_power__label" aria-hidden="true">{ __( 'Code Snippets', 'nexter-extension' ) }</span>
				<NxTip content={ __( 'Turn Code Snippets off', 'nexter-extension' ) } position="bottom">
					<NxSwitch checked onChange={ () => setConfirmOff( true ) } label={ __( 'Code Snippets module', 'nexter-extension' ) } />
				</NxTip>
			</span>
		</>
	);

	/* This page only exists while the module is on, so turning it off leaves
	   for the dashboard's Code Snippets screen - the one that turns it back on. */
	const turnOff = async () => {
		setTurningOff( true );
		const form = new FormData();
		form.append( 'action', 'nexter_extra_ext_deactivate' );
		form.append( 'extension_type', 'code-snippets' );
		form.append( 'active_deactive', 'deactive' );
		form.append( 'nexter_nonce', nxt_code_snippet_data?.module_nonce || '' );

		try {
			const res = await fetch( nxt_code_snippet_data.ajax_url, { method: 'POST', body: form } ).then( ( r ) => r.json() );
			if ( res && false !== res.success ) {
				/* Inside the dashboard this is already #/code_snippets: reload so
				   the screen that turns it back on shows. */
				if ( csEmbedded() ) {
					window.location.hash = '#/code_snippets';
					window.location.reload();
					return;
				}
				// Replace: this page no longer exists, so Back should not lead to it.
				window.location.replace( ( nxt_code_snippet_data.dashboard_url || 'admin.php?page=nexter_welcome' ) + '#/code_snippets' );
				return;
			}
		} catch ( e ) {
			// Falls through to the error below.
		}

		setTurningOff( false );
		setConfirmOff( false );
		csToast( { tone: 'error', title: __( 'Could not turn Code Snippets off', 'nexter-extension' ), body: __( 'Please try again.', 'nexter-extension' ) } );
	};

	/* Inside the dashboard its own sidebar leads home, so no brand mark. */
	const title = csEmbedded()
		? __( 'Code Snippets', 'nexter-extension' )
		: <span className="nxt_cs_title"><Brand />{ __( 'Code Snippets', 'nexter-extension' ) }</span>;

	if ( ! installed ) {
		return <NxPage title={ title }><Install_Ext /></NxPage>;
	}

	const firstRun = ! loading && ! list.length;
	const langName = 'all' === tab ? '' : langOf( tab ).name;

	return (
		<NxPage title={ title } actions={ actions }>
			{ cloud && notice &&
				<div className="nxt_cs_notice">
					<Alert variant="info">
						<strong>{ __( 'New:', 'nexter-extension' ) }</strong>{ ' ' }
						<button type="button" className="nx-link nxt_linkbtn" onClick={ openCloud }>{ __( 'Connect to the WDesignKit cloud', 'nexter-extension' ) }</button>{ ' ' }
						{ __( 'to import ready-made snippets or save your own.', 'nexter-extension' ) }
					</Alert>
					<button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_cs_notice__x" aria-label={ __( 'Dismiss', 'nexter-extension' ) } onClick={ () => {
						try {
							window.localStorage.setItem( NOTICE_KEY, 'true' );
						} catch ( e ) {}
						setNotice( false );
					} }><NxIcon.x size={ 16 } /></button>
				</div>
			}

			{ firstRun
				? (
					<div className="nx-card">
						<NxEmpty
							icon={ <NxIcon.code size={ 20 } /> }
							title={ __( 'Add your first snippet', 'nexter-extension' ) }
							description={ __( 'Add PHP, HTML, CSS or JavaScript to your site without editing theme files. A snippet that causes an error is turned off before it can break anything.', 'nexter-extension' ) }
							actions={ (
								<>
									<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => newSnippet( 'php' ) }>{ __( 'Add snippet', 'nexter-extension' ) }</NxButton>
									<NxButton icon={ <NxIcon.upload size={ 18 } /> } onClick={ () => setPanel( 'import' ) } data-nxt-panel-keep>{ __( 'Import', 'nexter-extension' ) }</NxButton>
								</>
							) }
						/>
					</div>
				)
				: (
					<NxTableCard
						tabs={ tabs }
						tab={ tab }
						onTab={ setTab }
						search={ query }
						onSearch={ setQuery }
						searchPlaceholder={ __( 'Search snippets', 'nexter-extension' ) }
						selectedCount={ selected.length }
						onClearSelection={ () => setSelected( [] ) }
						bulkActions={ (
							<>
								<NxButton size="sm" icon={ <NxIcon.power size={ 16 } /> } onClick={ () => bulkToggle( true ) }>{ __( 'Turn on', 'nexter-extension' ) }</NxButton>
								<NxButton size="sm" onClick={ () => bulkToggle( false ) }>{ __( 'Turn off', 'nexter-extension' ) }</NxButton>
								<NxButton size="sm" icon={ <NxIcon.download size={ 16 } /> } onClick={ () => {
									window.open( exportUrl( selected ), '_blank' );
									setSelected( [] );
								} }>{ __( 'Export', 'nexter-extension' ) }</NxButton>
								<NxButton size="sm" variant="danger" icon={ <NxIcon.trash size={ 16 } /> } onClick={ () => setTrash( [ ...selected ] ) }>{ __( 'Delete', 'nexter-extension' ) }</NxButton>
							</>
						) }
						footer={ visible.length > PER_PAGE ? <NxTableFooter page={ page } perPage={ PER_PAGE } total={ visible.length } onPage={ setPage } /> : null }
					>
						<NxTable
							loading={ loading }
							columns={ columns }
							rows={ pageRows }
							selectable
							selected={ selected }
							onSelect={ setSelected }
							rowClassName={ ( s ) => ( isOn( s.status ) ? '' : 'nxt_cs_row--off' ) }
							empty={ query
								? <NxEmpty compact icon={ <NxIcon.search size={ 20 } /> } title={ __( 'No snippet matches that', 'nexter-extension' ) } actions={ <NxButton size="sm" onClick={ () => setQuery( '' ) }>{ __( 'Clear search', 'nexter-extension' ) }</NxButton> } />
								: (
									<NxEmpty
										compact
										icon={ <NxIcon.code size={ 20 } /> }
										title={ sprintf( /* translators: %s: language */ __( 'No %s snippets yet', 'nexter-extension' ), langName ) }
										actions={ <NxButton size="sm" variant="primary" icon={ <NxIcon.plus size={ 16 } /> } onClick={ () => newSnippet( tab ) }>{ /* translators: %s: language */ sprintf( __( 'Add %s snippet', 'nexter-extension' ), langName ) }</NxButton> }
									/>
								) }
						/>
					</NxTableCard>
				)
			}

			<ImportPanel open={ 'import' === panel } onClose={ () => setPanel( '' ) } onDone={ load } />
			<SettingsPanel open={ 'settings' === panel } onClose={ () => setPanel( '' ) } />

			<NxConfirm
				open={ !! trash }
				title={ /* translators: %d: count */ sprintf( _n( 'Delete %d snippet?', 'Delete %d snippets?', ( trash || [] ).length, 'nexter-extension' ), ( trash || [] ).length ) }
				body={ __( 'This removes it for good and it stops running right away. Export it first if you may need it again.', 'nexter-extension' ) }
				confirmLabel={ __( 'Delete', 'nexter-extension' ) }
				busy={ trashing }
				onConfirm={ doTrash }
				onCancel={ () => setTrash( null ) }
			/>

			<NxConfirm
				open={ confirmOff }
				tone="warning"
				title={ __( 'Turn off Code Snippets?', 'nexter-extension' ) }
				body={ __( 'None of your snippets will run on the site until you turn Code Snippets back on. Your snippets are kept.', 'nexter-extension' ) }
				confirmLabel={ __( 'Turn off', 'nexter-extension' ) }
				busy={ turningOff }
				onConfirm={ turnOff }
				onCancel={ () => setConfirmOff( false ) }
			/>

			{ wdkPopup && <WdkPopup closeModal={ () => setWdkPopup( false ) } /> }
		</NxPage>
	);
};

export default SnippetList;
