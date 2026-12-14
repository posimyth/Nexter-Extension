/**
 * SEO - Redirects - Redirection Manager.
 *
 * Every redirect rule in one table card - status tabs, search, bulk actions,
 * paging - with adding and editing in the side panel. Rules save one at a time
 * as they are added, changed or switched, so there is no save bar here.
 *
 * A rule that would catch every URL on the site, or send visitors to another
 * domain, is not saved on the first click: the panel says what it will do and
 * the button becomes "Save anyway".
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf, _n } from '@wordpress/i18n';
import { NxSettingsGroup, NxSettingRow } from '../../../components/nx-settings';
import { NxEmpty, NxConfirm } from '../../../components/nx-feedback';
import { NxTableCard, NxTable, NxTableFooter } from '../../../components/nx-data-table';
import { NxField } from '../../../components/nx-form';
import { NxPanelGroup, NxPanelRow } from '../../../components/nx-panel';
import NxSidePanel from '../../../components/nx-side-panel';
import NxSwitch from '../../../components/nx-switch';
import NxSelect from '../../../components/nx-select';
import NxButton from '../../../components/nx-button';
import { NxIcon } from '../../../components/nx-ui-icons';
import { Alert } from '../../../components/nx-controls';
import { SeoPage, useSeo } from '../seo-context';
import {
	getRedirection,
	patchRedirectionAuto,
	createRedirectionRule,
	updateRedirectionRule,
	patchRedirectionRule,
	deleteRedirectionRule,
} from '../seo-api';
import { shortUrl } from '../parts/audit-utils';

const MATCHES = [
	{ value: 'exact_match', label: __( 'Exact match', 'nexter-extension' ) },
	{ value: 'contains', label: __( 'Contains', 'nexter-extension' ) },
	{ value: 'starts_with', label: __( 'Starts with', 'nexter-extension' ) },
	{ value: 'ends_with', label: __( 'Ends with', 'nexter-extension' ) },
	{ value: 'regex', label: __( 'Regular expression', 'nexter-extension' ) },
];

const QUERY_OPTIONS = [
	{ value: '', label: __( 'Default', 'nexter-extension' ) },
	{ value: 'match_any_order', label: __( 'Must match, in any order', 'nexter-extension' ) },
	{ value: 'ignore_all', label: __( 'Ignore them', 'nexter-extension' ) },
	{ value: 'ignore_pass', label: __( 'Ignore and pass them on', 'nexter-extension' ) },
];

const CODES = [
	{ value: 301, label: __( '301 · Moved permanently', 'nexter-extension' ) },
	{ value: 302, label: __( '302 · Found (temporary)', 'nexter-extension' ) },
	{ value: 307, label: __( '307 · Temporary redirect', 'nexter-extension' ) },
	{ value: 308, label: __( '308 · Permanent redirect', 'nexter-extension' ) },
	{ value: 410, label: __( '410 · Gone', 'nexter-extension' ) },
	{ value: 451, label: __( '451 · Unavailable for legal reasons', 'nexter-extension' ) },
];

const GONE = [ 410, 451 ];
const PER_PAGE = 20;

const matchLabel = ( v ) => ( MATCHES.find( ( m ) => m.value === v ) || {} ).label || v;
const emptyRule = () => ( { from_url: '', to_url: '', condition: 'exact_match', query_params: '', status_code: 301, enabled: true } );
const reason = ( msg, err ) => ( err?.message ? `${ msg } ${ String( err.message ).trim() }` : msg );

/* What a rule is about to do that deserves a second look. */
const risks = ( form ) => {
	const out = [];
	const cond = form.condition || 'exact_match';
	const from = ( form.from_url || '' ).trim();
	const path = from.replace( /^https?:\/\/[^/]+/i, '' ).replace( /\/+$/, '' );
	let catchAll = ( 'starts_with' === cond || 'contains' === cond ) && ( '' === path || '/' === path );
	if ( 'regex' === cond ) {
		try {
			const re = new RegExp( from );
			catchAll = re.test( '/' ) && re.test( '/nxt-catch-all-probe-9f2c' );
		} catch ( e ) {
			catchAll = false;
		}
	}
	if ( catchAll ) out.push( __( 'This rule matches every address on your site, so every page will redirect.', 'nexter-extension' ) );
	if ( ! GONE.includes( Number( form.status_code ) ) && form.to_url ) {
		try {
			const host = new URL( form.to_url, window.location.origin ).host.toLowerCase();
			if ( host && host !== window.location.host.toLowerCase() ) out.push( __( 'The destination is on another website, so visitors will leave yours.', 'nexter-extension' ) );
		} catch ( e ) {}
	}
	return out;
};

/* ---- Panel ------------------------------------------------------------------ */

const RulePanel = ( { open, editing, initial, onClose, onSaved } ) => {
	const { toast } = useSeo();
	const [ form, setForm ] = useState( emptyRule );
	const [ errors, setErrors ] = useState( {} );
	const [ saving, setSaving ] = useState( false );
	const [ confirmed, setConfirmed ] = useState( false );

	useEffect( () => {
		if ( open ) {
			setForm( { ...emptyRule(), ...( initial || {} ) } );
			setErrors( {} );
			setConfirmed( false );
		}
	}, [ open, initial ] );

	const set = ( k, v ) => {
		setForm( ( f ) => ( { ...f, [ k ]: v } ) );
		setErrors( ( e ) => ( { ...e, [ k ]: undefined } ) );
		setConfirmed( false );
	};

	const gone = GONE.includes( Number( form.status_code ) );
	const warnings = risks( form );

	/* The warning sits under the form, while the button that raised it is in
	   the footer; bring it into view so "Save anyway" is never unexplained. */
	const warningRef = useRef( null );
	useEffect( () => {
		if ( confirmed && warningRef.current ) warningRef.current.scrollIntoView( { block: 'nearest', behavior: 'smooth' } );
	}, [ confirmed ] );

	const save = () => {
		const e = {};
		if ( ! form.from_url?.trim() ) e.from_url = __( 'Enter the address to redirect from.', 'nexter-extension' );
		if ( ! gone && ! form.to_url?.trim() ) e.to_url = __( 'Enter where it should go.', 'nexter-extension' );
		if ( 'regex' === form.condition && form.from_url?.trim() ) {
			try {
				new RegExp( form.from_url.trim() ); // eslint-disable-line no-new
			} catch ( err ) {
				e.from_url = __( 'This is not a valid regular expression.', 'nexter-extension' );
			}
		}
		if ( Object.keys( e ).length ) {
			setErrors( e );
			return;
		}
		if ( warnings.length && ! confirmed ) {
			setConfirmed( true );
			return;
		}
		setSaving( true );
		const payload = { ...form, status_code: Number( form.status_code ) || 301, enabled: false !== form.enabled, to_url: gone ? '' : form.to_url };
		( editing ? updateRedirectionRule( editing, { ...payload, id: editing } ) : createRedirectionRule( payload ) )
			.then( () => {
				toast( { tone: 'success', title: editing ? __( 'Redirect updated', 'nexter-extension' ) : __( 'Redirect added', 'nexter-extension' ) } );
				onSaved();
			} )
			.catch( ( err ) => toast( { tone: 'error', title: __( 'Could not save the redirect', 'nexter-extension' ), body: err?.message, duration: 0 } ) )
			.finally( () => setSaving( false ) );
	};

	return (
		<NxSidePanel
			open={ open }
			title={ editing ? __( 'Edit redirect', 'nexter-extension' ) : __( 'Add redirect', 'nexter-extension' ) }
			byline={ __( 'Send visitors and search engines from an old address to the right one.', 'nexter-extension' ) }
			onClose={ onClose }
			footer={
				<>
					<NxButton size="sm" onClick={ onClose } disabled={ saving }>{ __( 'Cancel', 'nexter-extension' ) }</NxButton>
					<NxButton size="sm" variant={ confirmed ? 'danger' : 'primary' } loading={ saving } onClick={ save }>
						{ confirmed ? __( 'Save anyway', 'nexter-extension' ) : __( 'Save redirect', 'nexter-extension' ) }
					</NxButton>
				</>
			}
		>
			<div className="nxt_panel_stack">
				<NxPanelGroup title={ __( 'Old address', 'nexter-extension' ) }>
					<NxField label={ __( 'From', 'nexter-extension' ) } htmlFor="nxt-redir-from" hint={ errors.from_url ? undefined : __( 'A path like /old-page/, or a full address on this site.', 'nexter-extension' ) }>
						<input id="nxt-redir-from" className={ `nx-input${ errors.from_url ? ' nx-input--error' : '' }` } value={ form.from_url } placeholder="/old-page/" onChange={ ( e ) => set( 'from_url', e.target.value ) } />
						{ errors.from_url && <span className="nx-error">{ errors.from_url }</span> }
					</NxField>
					<NxField label={ __( 'Match', 'nexter-extension' ) }>
						<NxSelect options={ MATCHES } value={ form.condition } onChange={ ( v ) => set( 'condition', v ) } ariaLabel={ __( 'Match', 'nexter-extension' ) } />
					</NxField>
				</NxPanelGroup>
				<NxPanelGroup title={ __( 'Destination', 'nexter-extension' ) }>
					<NxField label={ __( 'Type', 'nexter-extension' ) } hint={ __( '301 for moved for good, 302 for now. 410 tells search engines the page is gone.', 'nexter-extension' ) }>
						<NxSelect options={ CODES } value={ Number( form.status_code ) || 301 } onChange={ ( v ) => set( 'status_code', Number( v ) ) } ariaLabel={ __( 'Type', 'nexter-extension' ) } />
					</NxField>
					{ ! gone &&
						<NxField label={ __( 'To', 'nexter-extension' ) } htmlFor="nxt-redir-to">
							<input id="nxt-redir-to" className={ `nx-input${ errors.to_url ? ' nx-input--error' : '' }` } value={ form.to_url } placeholder="/new-page/" onChange={ ( e ) => set( 'to_url', e.target.value ) } />
							{ errors.to_url && <span className="nx-error">{ errors.to_url }</span> }
						</NxField>
					}
				</NxPanelGroup>
				<NxPanelGroup title={ __( 'Options', 'nexter-extension' ) }>
					<NxField label={ __( 'Query strings', 'nexter-extension' ) } hint={ __( 'What to do with ?parameters on the old address.', 'nexter-extension' ) }>
						<NxSelect options={ QUERY_OPTIONS } value={ form.query_params || '' } onChange={ ( v ) => set( 'query_params', v ) } ariaLabel={ __( 'Query strings', 'nexter-extension' ) } />
					</NxField>
					<NxPanelRow
						label={ __( 'Active', 'nexter-extension' ) }
						description={ __( 'Turn off to keep the rule without using it.', 'nexter-extension' ) }
						control={ <NxSwitch checked={ false !== form.enabled } onChange={ ( v ) => set( 'enabled', v ) } label={ __( 'Active', 'nexter-extension' ) } /> }
					/>
				</NxPanelGroup>
				{ confirmed && warnings.length > 0 &&
					<div ref={ warningRef }>
						<Alert variant="warning">{ warnings.join( ' ' ) } { __( 'Press Save anyway if that is what you want.', 'nexter-extension' ) }</Alert>
					</div>
				}
			</div>
		</NxSidePanel>
	);
};

/* ---- Screen ---------------------------------------------------------------- */

const Redirects = () => {
	const { toast } = useSeo();
	const [ loading, setLoading ] = useState( true );
	const [ rules, setRules ] = useState( [] );
	const [ auto, setAuto ] = useState( false );
	const [ tab, setTab ] = useState( 'all' );
	const [ query, setQuery ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ selected, setSelected ] = useState( [] );
	const [ panel, setPanel ] = useState( { open: false, editing: null, initial: null } );
	const [ removing, setRemoving ] = useState( null ); // [ ids ]
	const [ busy, setBusy ] = useState( false );

	const load = useCallback( () => getRedirection()
		.then( ( d ) => {
			setAuto( !! d?.auto_redirect );
			setRules( Array.isArray( d?.rules ) ? d.rules : [] );
		} )
		.catch( ( e ) => toast( { tone: 'error', title: reason( __( 'Could not load redirects.', 'nexter-extension' ), e ) } ) )
		.finally( () => setLoading( false ) ), [ toast ] );

	useEffect( () => {
		load();
		/* "Redirect" on a 404 Monitor row lands here with the address filled in. */
		try {
			const from = window.sessionStorage.getItem( 'nxtSeoRedirectPrefillFrom' );
			if ( from ) {
				window.sessionStorage.removeItem( 'nxtSeoRedirectPrefillFrom' );
				setPanel( { open: true, editing: null, initial: { from_url: from } } );
			}
		} catch ( e ) {}
	}, [] ); // eslint-disable-line react-hooks/exhaustive-deps

	const counts = useMemo( () => ( {
		all: rules.length,
		on: rules.filter( ( r ) => r.enabled ).length,
		off: rules.filter( ( r ) => ! r.enabled ).length,
	} ), [ rules ] );

	const visible = useMemo( () => {
		const q = query.trim().toLowerCase();
		return rules
			.filter( ( r ) => ( 'on' === tab ? r.enabled : 'off' === tab ? ! r.enabled : true ) )
			.filter( ( r ) => ! q || `${ r.from_url } ${ r.to_url } ${ matchLabel( r.condition ) }`.toLowerCase().includes( q ) );
	}, [ rules, tab, query ] );

	useEffect( () => {
		setPage( 1 );
		setSelected( [] );
	}, [ tab, query ] );

	const pageRows = visible.slice( ( page - 1 ) * PER_PAGE, page * PER_PAGE );

	const setAutoRedirect = ( v ) => {
		setAuto( v );
		patchRedirectionAuto( v )
			.then( () => toast( { tone: 'success', title: v ? __( 'Automatic redirects on', 'nexter-extension' ) : __( 'Automatic redirects off', 'nexter-extension' ) } ) )
			.catch( ( e ) => {
				setAuto( ! v );
				toast( { tone: 'error', title: reason( __( 'Could not change the setting.', 'nexter-extension' ), e ) } );
			} );
	};

	const toggleRule = ( rule, v ) => {
		setRules( ( list ) => list.map( ( r ) => ( r.id === rule.id ? { ...r, enabled: v } : r ) ) );
		patchRedirectionRule( rule.id, { enabled: v } ).catch( ( e ) => {
			setRules( ( list ) => list.map( ( r ) => ( r.id === rule.id ? { ...r, enabled: ! v } : r ) ) );
			toast( { tone: 'error', title: reason( __( 'Could not update the rule.', 'nexter-extension' ), e ) } );
		} );
	};

	const bulkEnable = async ( v ) => {
		setBusy( true );
		const ids = [ ...selected ];
		await Promise.allSettled( ids.map( ( id ) => patchRedirectionRule( id, { enabled: v } ) ) );
		setRules( ( list ) => list.map( ( r ) => ( ids.includes( r.id ) ? { ...r, enabled: v } : r ) ) );
		setSelected( [] );
		setBusy( false );
		toast( { tone: 'success', title: sprintf( v ? /* translators: %d: number of redirects */ _n( '%d redirect turned on', '%d redirects turned on', ids.length, 'nexter-extension' ) : /* translators: %d: number of redirects */ _n( '%d redirect turned off', '%d redirects turned off', ids.length, 'nexter-extension' ), ids.length ) } );
	};

	const remove = async () => {
		setBusy( true );
		const ids = removing || [];
		const results = await Promise.allSettled( ids.map( ( id ) => deleteRedirectionRule( id ) ) );
		const failed = results.filter( ( r ) => 'rejected' === r.status ).length;
		setBusy( false );
		setRemoving( null );
		setSelected( [] );
		if ( failed ) toast( { tone: 'error', title: __( 'Some redirects could not be deleted.', 'nexter-extension' ) } );
		else toast( { tone: 'success', title: sprintf( /* translators: %d: count */ _n( '%d redirect deleted', '%d redirects deleted', ids.length, 'nexter-extension' ), ids.length ) } );
		load();
	};

	const openEdit = ( r ) => setPanel( {
		open: true,
		editing: r.id,
		initial: { from_url: r.from_url || '', to_url: r.to_url || '', condition: r.condition || 'exact_match', query_params: r.query_params || '', status_code: Number( r.status_code ) || 301, enabled: !! r.enabled },
	} );

	const columns = [
		{
			key: 'on',
			label: <span className="screen-reader-text">{ __( 'Active', 'nexter-extension' ) }</span>,
			width: '64px',
			render: ( r ) => <NxSwitch size="sm" checked={ !! r.enabled } onChange={ ( v ) => toggleRule( r, v ) } label={ /* translators: %s: address */ sprintf( __( 'Redirect from %s', 'nexter-extension' ), r.from_url ) } />,
		},
		{
			key: 'from',
			label: __( 'From', 'nexter-extension' ),
			render: ( r ) => (
				<span className="nxt_table__primary">
					<strong className="nx-mono nxt_redir_url" title={ r.from_url }>{ shortUrl( r.from_url ) }</strong>
					<span className="nxt_table__sub">{ matchLabel( r.condition ) }</span>
				</span>
			),
		},
		{
			key: 'to',
			label: __( 'To', 'nexter-extension' ),
			render: ( r ) => ( GONE.includes( Number( r.status_code ) )
				? <span className="nx-muted">{ __( 'No destination - page gone', 'nexter-extension' ) }</span>
				: <span className="nx-mono nxt_redir_url" title={ r.to_url }>{ shortUrl( r.to_url ) }</span> ),
		},
		{ key: 'code', label: __( 'Type', 'nexter-extension' ), width: '88px', render: ( r ) => <span className={ `nx-badge nx-badge--sm${ GONE.includes( Number( r.status_code ) ) ? ' nx-badge--warning' : '' }` }>{ r.status_code || 301 }</span> },
		{
			key: 'actions',
			label: <span className="screen-reader-text">{ __( 'Actions', 'nexter-extension' ) }</span>,
			align: 'right',
			width: '96px',
			render: ( r ) => (
				<span className="nxt_table__rowactions">
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ () => openEdit( r ) } data-nxt-panel-keep aria-label={ /* translators: %s: address */ sprintf( __( 'Edit redirect from %s', 'nexter-extension' ), r.from_url ) }><NxIcon.edit size={ 16 } /></button>
					<button type="button" className="nx-iconbtn nx-iconbtn--sm" onClick={ () => setRemoving( [ r.id ] ) } aria-label={ /* translators: %s: address */ sprintf( __( 'Delete redirect from %s', 'nexter-extension' ), r.from_url ) }><NxIcon.trash size={ 16 } /></button>
				</span>
			),
		},
	];

	const actions = (
		<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => setPanel( { open: true, editing: null, initial: null } ) } data-nxt-panel-keep>
			{ __( 'Add redirect', 'nexter-extension' ) }
		</NxButton>
	);

	return (
		<SeoPage narrow actions={ actions }>
			<NxSettingsGroup>
				<NxSettingRow
					label={ __( 'Redirect changed URLs automatically', 'nexter-extension' ) }
					description={ __( 'When a post, page or category’s address changes, the old one redirects to the new one by itself.', 'nexter-extension' ) }
					control={ <NxSwitch checked={ auto } disabled={ loading } onChange={ setAutoRedirect } label={ __( 'Redirect changed URLs automatically', 'nexter-extension' ) } /> }
				/>
			</NxSettingsGroup>

			<NxTableCard
				tabs={ [
					{ value: 'all', label: __( 'All', 'nexter-extension' ), count: counts.all },
					{ value: 'on', label: __( 'Active', 'nexter-extension' ), count: counts.on },
					{ value: 'off', label: __( 'Off', 'nexter-extension' ), count: counts.off },
				] }
				tab={ tab }
				onTab={ setTab }
				search={ query }
				onSearch={ rules.length || query ? setQuery : undefined }
				searchPlaceholder={ __( 'Search redirects', 'nexter-extension' ) }
				selectedCount={ selected.length }
				onClearSelection={ () => setSelected( [] ) }
				bulkActions={
					<>
						<NxButton size="sm" disabled={ busy } onClick={ () => bulkEnable( true ) }>{ __( 'Turn on', 'nexter-extension' ) }</NxButton>
						<NxButton size="sm" disabled={ busy } onClick={ () => bulkEnable( false ) }>{ __( 'Turn off', 'nexter-extension' ) }</NxButton>
						<NxButton size="sm" variant="danger" icon={ <NxIcon.trash size={ 16 } /> } disabled={ busy } onClick={ () => setRemoving( [ ...selected ] ) }>{ __( 'Delete', 'nexter-extension' ) }</NxButton>
					</>
				}
				footer={ visible.length > PER_PAGE ? <NxTableFooter page={ page } perPage={ PER_PAGE } total={ visible.length } onPage={ setPage } /> : null }
			>
				<NxTable
					loading={ loading }
					columns={ columns }
					rows={ pageRows }
					selectable
					selected={ selected }
					onSelect={ setSelected }
					empty={ rules.length
						? (
							<NxEmpty
								compact
								icon={ <NxIcon.search size={ 20 } /> }
								title={ __( 'No redirects match', 'nexter-extension' ) }
								description={ query ? __( 'Try another word, or clear the search.', 'nexter-extension' ) : __( 'None in this view.', 'nexter-extension' ) }
								actions={ query && <NxButton size="sm" onClick={ () => setQuery( '' ) }>{ __( 'Clear search', 'nexter-extension' ) }</NxButton> }
							/>
						)
						: (
							<NxEmpty
								icon={ <NxIcon.link size={ 20 } /> }
								title={ __( 'No redirects yet', 'nexter-extension' ) }
								description={ __( 'Add one when a page moves, so old links and search results still land somewhere useful.', 'nexter-extension' ) }
								actions={ <NxButton variant="primary" size="sm" icon={ <NxIcon.plus size={ 16 } /> } onClick={ () => setPanel( { open: true, editing: null, initial: null } ) } data-nxt-panel-keep>{ __( 'Add redirect', 'nexter-extension' ) }</NxButton> }
							/>
						)
					}
				/>
			</NxTableCard>

			<RulePanel
				open={ panel.open }
				editing={ panel.editing }
				initial={ panel.initial }
				onClose={ () => setPanel( ( p ) => ( { ...p, open: false } ) ) }
				onSaved={ () => {
					setPanel( ( p ) => ( { ...p, open: false } ) );
					load();
				} }
			/>

			<NxConfirm
				open={ !! removing }
				title={ removing && removing.length > 1
					? sprintf( /* translators: %d: count */ __( 'Delete %d redirects?', 'nexter-extension' ), removing.length )
					: __( 'Delete this redirect?', 'nexter-extension' ) }
				body={ __( 'Visitors to the old address will get a “not found” page instead.', 'nexter-extension' ) }
				confirmLabel={ __( 'Delete', 'nexter-extension' ) }
				busy={ busy }
				onConfirm={ remove }
				onCancel={ () => setRemoving( null ) }
			/>
		</SeoPage>
	);
};

export default Redirects;
