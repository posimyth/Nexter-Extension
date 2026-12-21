/**
 * Content SEO – Link Redirection manager (table + modal panel).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { __, sprintf } from '../utils/i18n';
import {
	Button,
	Spinner,
	Container,
	Typography,
	Field,
	Input,
	Dropdown,
	Toggle,
	Checkbox,
	Tooltip,
	Modal,
	Table,
	Search,
	ConfirmButton,
	Toast,
} from 'nexter-ui-component';
import {
	getRedirection,
	patchRedirectionAuto,
	createRedirectionRule,
	updateRedirectionRule,
	patchRedirectionRule,
	deleteRedirectionRule,
} from '../api/settingsApi';

const CONDITION_OPTIONS = [
	{ value: 'exact_match', label: __( 'Exact Match', 'nexter-extension' ) },
	{ value: 'contains', label: __( 'Contains', 'nexter-extension' ) },
	{ value: 'starts_with', label: __( 'Starts With', 'nexter-extension' ) },
	{ value: 'ends_with', label: __( 'Ends With', 'nexter-extension' ) },
	{ value: 'regex', label: __( 'Regex', 'nexter-extension' ) },
];

const QUERY_PARAM_OPTIONS = [
	{ value: '', label: __( 'Select an option', 'nexter-extension' ) },
	{ value: 'match_any_order', label: __( 'Exactly Match In Any Order', 'nexter-extension' ) },
	{ value: 'ignore_all', label: __( 'Ignore All Parameters', 'nexter-extension' ) },
	{ value: 'ignore_pass', label: __( 'Ignore And Pass Parameters To Target', 'nexter-extension' ) },
];

const STATUS_CODE_OPTIONS = [
	{ value: 301, label: __( '301 — Moved Permanently', 'nexter-extension' ) },
	{ value: 302, label: __( '302 — Found (Temporary)', 'nexter-extension' ) },
	{ value: 307, label: __( '307 — Temporary Redirect', 'nexter-extension' ) },
	{ value: 308, label: __( '308 — Permanent Redirect', 'nexter-extension' ) },
	{ value: 410, label: __( '410 — Content Deleted (Gone)', 'nexter-extension' ) },
	{ value: 451, label: __( '451 — Unavailable For Legal Reasons', 'nexter-extension' ) },
];

// 410/451 are "content gone" responses that send no Location header — no destination needed.
const GONE_STATUS_CODES = [ 410, 451 ];

// Visually-hidden text — gives icon-only buttons an accessible name for screen readers.
const SR_ONLY = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

function conditionLabel( value ) {
	const o = CONDITION_OPTIONS.find( ( x ) => x.value === value );
	return o ? o.label : value;
}

const EditIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="m10.95 3.07.66-.66a1.4 1.4 0 0 1 1.98 1.98l-.66.66m-1.98-1.98L6.51 7.51a2.64 2.64 0 0 0-.694 1.226l-.483 1.93 1.93-.482A2.64 2.64 0 0 0 8.49 9.49l4.44-4.44m-1.98-1.98 1.98 1.98"/><path stroke="currentColor" strokeLinejoin="round" strokeWidth="1.33" d="M12.667 9c0 2.191 0 3.287-.606 4.025q-.166.202-.37.37C10.955 14 9.859 14 7.668 14h-.334c-2.514 0-3.77 0-4.552-.781S2 11.18 2 8.666v-.333c0-2.192 0-3.287.605-4.025q.167-.203.37-.37c.738-.605 1.833-.605 4.025-.605"/></svg>
);

const TrashIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.33" d="m13 3.667-.413 6.683c-.106 1.708-.159 2.562-.586 3.176-.212.303-.484.56-.8.752-.64.389-1.495.389-3.206.389-1.713 0-2.57 0-3.209-.39a2.7 2.7 0 0 1-.8-.753c-.428-.615-.48-1.47-.583-3.18L3 3.667M2 3.666h12m-3.296 0-.455-.939c-.303-.623-.454-.935-.715-1.13a1.3 1.3 0 0 0-.183-.114c-.288-.15-.635-.15-1.328-.15-.71 0-1.066 0-1.36.156a1.3 1.3 0 0 0-.185.12c-.264.202-.41.525-.706 1.172l-.403.885M6.333 11V7M9.667 11V7"/></svg>
);

/**
 * Append the server's reason to a generic failure line.
 *
 * The REST layer already produces a specific, actionable message for every rejection — redirecting a
 * URL to itself, a rule loop (with the offending chain), an over-long chain, the rule limit, a
 * missing source or destination — and settingsApi's handleResponse() puts it on `err.message`. Every
 * catch here threw that away, so "Could not save redirect." was the only thing a user ever saw, with
 * no way to tell which rule or which reason was at fault.
 *
 * The generic line is kept as the prefix so the toast never degrades to a bare browser string like
 * "Failed to fetch" with no context.
 *
 * @param {string} fallback Generic message shown on its own when the server said nothing.
 * @param {Error}  err      Rejection from the API layer.
 * @return {string} Message to show.
 */
function withReason( fallback, err ) {
	const detail = typeof err?.message === 'string' ? err.message.trim() : '';
	return detail ? `${ fallback } ${ detail }` : fallback;
}

let toastId = 0;
function useToasts() {
	const [ toasts, setToasts ] = useState( [] );
	const push = useCallback( ( message, type = 'success' ) => {
		const id = ++toastId;
		setToasts( ( prev ) => [ ...prev, { id, message, type } ] );
		// Errors now carry the server's reason, and a loop chain can be a long sentence, so they stay
		// up longer than the success confirmations — which say nothing worth reading twice.
		window.setTimeout( () => {
			setToasts( ( prev ) => prev.filter( ( t ) => t.id !== id ) );
		}, 'error' === type ? 12000 : 4500 );
	}, [] );
	const dismiss = useCallback( ( id ) => {
		setToasts( ( prev ) => prev.filter( ( t ) => t.id !== id ) );
	}, [] );
	return { toasts, push, dismiss };
}

function ToastStack( { toasts, onDismiss } ) {
	if ( typeof document === 'undefined' || ! toasts.length ) return null;
	return createPortal(
		<div
			aria-live="polite"
			style={ { position: 'fixed', bottom: 20, right: 20, zIndex: 99999, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 380 } }
		>
			{ toasts.map( ( t ) => (
				<Toast
					key={ t.id }
					variant={ t.type === 'error' ? 'error' : 'success' }
					title={ t.message }
					onClose={ () => onDismiss( t.id ) }
				/>
			) ) }
		</div>,
		document.body
	);
}

const emptyForm = () => ( {
	from_url: '',
	to_url: '',
	condition: 'exact_match',
	query_params: '',
	status_code: 301,
	enabled: true,
} );

export default function LinkRedirects( { activeItemId, subTabItems, headingLabel, onSubTabClick } ) {
	const [ loading, setLoading ] = useState( true );
	const [ rules, setRules ] = useState( [] );
	const [ autoRedirect, setAutoRedirect ] = useState( false );
	const [ search, setSearch ] = useState( '' );
	const [ panelOpen, setPanelOpen ] = useState( false );
	const [ editingId, setEditingId ] = useState( null );
	const [ form, setForm ] = useState( emptyForm );
	const [ errors, setErrors ] = useState( {} );
	const [ saving, setSaving ] = useState( false );
	const [ togglingId, setTogglingId ] = useState( null );
	const { toasts, push, dismiss } = useToasts();

	const load = useCallback( () => {
		setLoading( true );
		getRedirection()
			.then( ( data ) => {
				setAutoRedirect( !! data?.auto_redirect );
				setRules( Array.isArray( data?.rules ) ? data.rules : [] );
			} )
			.catch( ( err ) => push( withReason( __( 'Could not load redirections.', 'nexter-extension' ), err ), 'error' ) )
			.finally( () => setLoading( false ) );
	}, [ push ] );

	useEffect( () => {
		load();
	}, [ load ] );

	// When arriving from a "Create redirect" action in the 404 Monitor, open the Add-New form
	// pre-filled with the 404 path as the source. The value is handed over via sessionStorage.
	useEffect( () => {
		let from = '';
		try {
			from = window.sessionStorage.getItem( 'nxtSeoRedirectPrefillFrom' ) || '';
			if ( from ) {
				window.sessionStorage.removeItem( 'nxtSeoRedirectPrefillFrom' );
			}
		} catch ( e ) {
			from = '';
		}
		if ( from ) {
			setEditingId( null );
			setForm( { ...emptyForm(), from_url: from } );
			setPanelOpen( true );
		}
	}, [] );

	const filteredRules = useMemo( () => {
		const q = search.trim().toLowerCase();
		if ( ! q ) return rules;
		return rules.filter( ( r ) => {
			const a = ( r.from_url || '' ).toLowerCase();
			const b = ( r.to_url || '' ).toLowerCase();
			const c = conditionLabel( r.condition || '' ).toLowerCase();
			return a.includes( q ) || b.includes( q ) || c.includes( q );
		} );
	}, [ rules, search ] );

	const onAutoToggle = useCallback( ( next ) => {
		setAutoRedirect( next );
		patchRedirectionAuto( next )
			.then( () => {
				push(
					next
						? __( 'Auto redirect enabled', 'nexter-extension' )
						: __( 'Auto redirect disabled', 'nexter-extension' )
				);
			} )
			.catch( ( err ) => {
				setAutoRedirect( ! next );
				push( withReason( __( 'Could not save setting.', 'nexter-extension' ), err ), 'error' );
			} );
	}, [ push ] );

	const openAdd = () => {
		setEditingId( null );
		setForm( emptyForm() );
		setErrors( {} );
		setPanelOpen( true );
	};

	const openEdit = ( rule ) => {
		setEditingId( rule.id );
		setForm( {
			from_url: rule.from_url || '',
			to_url: rule.to_url || '',
			condition: rule.condition || 'exact_match',
			query_params: rule.query_params || '',
			status_code: Number( rule.status_code ) || 301,
			enabled: !! rule.enabled,
		} );
		setErrors( {} );
		setPanelOpen( true );
	};

	const closePanel = () => {
		setPanelOpen( false );
		setEditingId( null );
		setErrors( {} );
	};

	const savePanel = () => {
		const isGone = GONE_STATUS_CODES.includes( Number( form.status_code ) );
		const nextErrors = {};
		if ( ! form.from_url?.trim() ) {
			nextErrors.from_url = __( 'A From URL is required.', 'nexter-extension' );
		}
		if ( ! isGone && ! form.to_url?.trim() ) {
			nextErrors.to_url = __( 'A To URL is required.', 'nexter-extension' );
		}
		// Catch a broken pattern here rather than letting the save come back as a 400.
		if ( form.condition === 'regex' && form.from_url?.trim() ) {
			try {
				new RegExp( form.from_url.trim() );
			} catch ( e ) {
				nextErrors.from_url = __( 'This is not a valid regular expression.', 'nexter-extension' );
			}
		}
		if ( Object.keys( nextErrors ).length ) {
			setErrors( nextErrors );
			push( __( 'Please fill in the required fields.', 'nexter-extension' ), 'error' );
			return;
		}
		setErrors( {} );

		// Soft warning + confirmation for a risky rule (B-10-W): a "Starts With /" (or "Contains /")
		// rule matches EVERY request, and an external destination sends all visitors off-site. A
		// single such rule can redirect 100% of traffic off-domain, so confirm before saving.
		const cond     = form.condition || 'exact_match';
		const fromPath = ( form.from_url || '' ).trim().replace( /^https?:\/\/[^/]+/i, '' ).replace( /\/+$/, '' );
		let matchesAll = ( cond === 'starts_with' || cond === 'contains' ) && ( fromPath === '' || fromPath === '/' );
		// A pattern matching both the root and an arbitrary path is a catch-all.
		if ( cond === 'regex' ) {
			try {
				const re = new RegExp( ( form.from_url || '' ).trim() );
				matchesAll = re.test( '/' ) && re.test( '/nxt-catch-all-probe-9f2c' );
			} catch ( e ) {
				matchesAll = false;
			}
		}
		let toHost = '';
		try { toHost = form.to_url ? new URL( form.to_url, window.location.origin ).host.toLowerCase() : ''; } catch ( e ) { toHost = ''; }
		const isExternal = !! toHost && toHost !== window.location.host.toLowerCase();
		if ( matchesAll || isExternal ) {
			const lines = [];
			if ( matchesAll ) {
				lines.push( cond === 'regex'
					? __( 'This pattern matches ALL requests, so it affects every page on your site.', 'nexter-extension' )
					: __( 'This rule matches ALL requests (Starts With “/”), so it affects every page on your site.', 'nexter-extension' ) );
			}
			if ( isExternal ) { lines.push( __( 'The destination is an external domain, so visitors will be sent off-site.', 'nexter-extension' ) ); }
			const proceed = ( typeof window !== 'undefined' && typeof window.confirm === 'function' )
				? window.confirm( lines.join( '\n' ) + '\n\n' + __( 'Save this rule anyway?', 'nexter-extension' ) )
				: true;
			if ( ! proceed ) {
				return;
			}
		}

		setSaving( true );
		const payload = { ...form, status_code: Number( form.status_code ) || 301, enabled: form.enabled !== false };
		if ( isGone ) {
			payload.to_url = '';
		}
		const p = editingId
			? updateRedirectionRule( editingId, { ...payload, id: editingId } )
			: createRedirectionRule( payload );
		p.then( () => {
			push( __( 'Redirect saved.', 'nexter-extension' ) );
			closePanel();
			load();
		} )
			.catch( ( err ) => push( withReason( __( 'Could not save redirect.', 'nexter-extension' ), err ), 'error' ) )
			.finally( () => setSaving( false ) );
	};

	const onRowToggle = ( rule, enabled ) => {
		setTogglingId( rule.id );
		patchRedirectionRule( rule.id, { enabled } )
			.then( () => {
				setRules( ( prev ) => prev.map( ( r ) => ( r.id === rule.id ? { ...r, enabled } : r ) ) );
				push( enabled ? __( 'Rule enabled.', 'nexter-extension' ) : __( 'Rule disabled.', 'nexter-extension' ) );
			} )
			.catch( ( err ) => push( withReason( __( 'Could not update rule.', 'nexter-extension' ), err ), 'error' ) )
			.finally( () => setTogglingId( null ) );
	};

	const onDelete = ( rule ) => {
		deleteRedirectionRule( rule.id )
			.then( () => {
				push( __( 'Rule deleted.', 'nexter-extension' ) );
				load();
			} )
			.catch( ( err ) => push( withReason( __( 'Could not delete rule.', 'nexter-extension' ), err ), 'error' ) );
	};

	const columns = [
		{ key: 'enable', label: __( 'Enable', 'nexter-extension' ) },
		{ key: 'type', label: __( 'Rule Type', 'nexter-extension' ) },
		{ key: 'from', label: __( 'From', 'nexter-extension' ) },
		{ key: 'to', label: __( 'To URL', 'nexter-extension' ) },
	];

	const tableRows = filteredRules.map( ( r ) => ( {
		__rule: r,
		enable: (
			<Checkbox
				checked={ !! r.enabled }
				disabled={ togglingId === r.id }
				onChange={ ( next ) => onRowToggle( r, next ) }
				aria-label={ __( 'Enable redirect', 'nexter-extension' ) }
			/>
		),
		type: (
			<span className="nxp-rounded-full nxp-px-12 nxp-py-4 nxp-bg-muted nxp-text-sm nxp-weight-medium" style={{    textWrapMode: 'nowrap'}}>
				{ conditionLabel( r.condition ) }
			</span>
		),
		from: <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ r.from_url }</Typography>,
		to: <Typography variant="sm" className="nxp-text-muted nxp-m-0">{ r.to_url }</Typography>,
	} ) );

	if ( loading ) {
		return (
			<Container className="nxp-section-cover nxp-w-full nxp-flex-center nxp-h-full">
				<Spinner size="lg" />
			</Container>
		);
	}

	return (
		<Container direction="column" gap="20" className="nxp-w-full">
			<Container className="nxp-section-cover nxp-sticky" justify="between" align="center" wrap="wrap" gap="md">
				<h3 className="nxp-subheading">{ headingLabel || __( 'Link Redirects', 'nexter-extension' ) }</h3>
				<Button variant="primary" onClick={ openAdd }>{ __( 'Add New', 'nexter-extension' ) }</Button>
			</Container>

			{/* { subTabItems && (
				<Container className="nxp-section-cover nxp-p-10" align="center" wrap="wrap" gap="xs">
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
			) } */}

			<ToastStack toasts={ toasts } onDismiss={ dismiss } />

			<Modal
				open={ panelOpen }
				onClose={ closePanel }
				title={ __( '301 Redirect Manager', 'nexter-extension' ) }
				byline={ __( 'Set up 301 redirects to guide visitors and search engines to the correct URLs and avoid broken links.', 'nexter-extension' ) }
				footer={
					<Container gap="sm" justify="end" className="nxp-w-full">
						<Button variant="secondary" onClick={ closePanel }>{ __( 'Cancel', 'nexter-extension' ) }</Button>
						<Button variant="primary" onClick={ savePanel } loading={ saving } disabled={ saving }>
							{ saving ? __( 'Saving…', 'nexter-extension' ) : __( 'Save', 'nexter-extension' ) }
						</Button>
					</Container>
				}
			>
				<Container direction="column" gap="lg" className='nxp-scroll-area' style={{maxHeight: '45vh', paddingRight: '8px'}}>
					<Field label={ __( 'From', 'nexter-extension' ) } tooltip={ __( 'Enter the original URL you want to redirect.', 'nexter-extension' ) } htmlFor="redir-from" error={ errors.from_url } invalid={ !! errors.from_url }>
						<Input
							id="redir-from"
							name="from_url"
							invalid={ !! errors.from_url }
							placeholder={ __( 'Enter Website URL', 'nexter-extension' ) }
							value={ form.from_url }
							onChange={ ( e ) => { const v = e.target.value; setForm( ( f ) => ( { ...f, from_url: v } ) ); if ( errors.from_url ) setErrors( ( prev ) => ( { ...prev, from_url: undefined } ) ); } }
						/>
					</Field>
					<Field label={ __( 'Condition', 'nexter-extension' ) } tooltip={ __( 'Choose how the URL should be matched.', 'nexter-extension' ) }>
						<Dropdown
							value={ form.condition }
							options={ CONDITION_OPTIONS }
							onChange={ ( val ) => setForm( ( f ) => ( { ...f, condition: val } ) ) }
						/>
					</Field>
					<Field label={ __( 'Redirect Type', 'nexter-extension' ) } tooltip={ __( 'HTTP status code sent to the browser. 301/308 are permanent, 302/307 temporary; 410/451 mark the content as gone (no destination).', 'nexter-extension' ) }>
						<Dropdown
							value={ Number( form.status_code ) || 301 }
							options={ STATUS_CODE_OPTIONS }
							onChange={ ( val ) => setForm( ( f ) => ( { ...f, status_code: Number( val ) || 301 } ) ) }
							maxHeight='150px'
						/>
					</Field>
					{ ! GONE_STATUS_CODES.includes( Number( form.status_code ) ) && (
						<Field label={ __( 'To URL', 'nexter-extension' ) } tooltip={ __( 'Enter the destination URL where users should be redirected.', 'nexter-extension' ) } htmlFor="redir-to" error={ errors.to_url } invalid={ !! errors.to_url }>
							<Input
								id="redir-to"
								name="to_url"
								invalid={ !! errors.to_url }
								placeholder={ __( 'Destination URL', 'nexter-extension' ) }
								value={ form.to_url }
								onChange={ ( e ) => { const v = e.target.value; setForm( ( f ) => ( { ...f, to_url: v } ) ); if ( errors.to_url ) setErrors( ( prev ) => ( { ...prev, to_url: undefined } ) ); } }
							/>
						</Field>
					) }
					<Field label={ __( 'Query Parameters', 'nexter-extension' ) } tooltip={ __( 'Decide how to handle extra URL parts (you can ignore them, match them exactly, or keep them in the redirect).', 'nexter-extension' ) }>
						<Dropdown
							value={ form.query_params || '' }
							options={ QUERY_PARAM_OPTIONS }
							placeholder={ __( 'Select an option', 'nexter-extension' ) }
							onChange={ ( val ) => setForm( ( f ) => ( { ...f, query_params: val } ) ) }
							maxHeight='110px'
						/>
					</Field>
				</Container>
			</Modal>

			<Container direction="column" gap="md" className="nxp-section-cover">
				<Container justify="between" align="center" wrap="wrap" gap="md">
					<div className="nxp-subheading">{ __( 'Redirects', 'nexter-extension' ) }</div>
					<Container align="center" wrap="wrap" gap="md">
						<Search className="nxp-w-auto" value={ search } onChange={ setSearch } placeholder={ __( 'Search…', 'nexter-extension' ) } />
						<Container gap="xs" align="center">
							<Toggle checked={ autoRedirect } onChange={ onAutoToggle } aria-label={ __( 'Auto Redirect', 'nexter-extension' ) } />
							<Typography variant="sm" className="nxp-weight-medium nxp-m-0">{ __( 'Auto Redirect', 'nexter-extension' ) }</Typography>
							<Tooltip content={ __( 'Automatically creates a redirect when a post, page, category, or custom post type URL is changed.', 'nexter-extension' ) } position="left" />
						</Container>
					</Container>
				</Container>

				{ rules.length === 0 ? (
					<Container direction="column" gap="md" align="center" className="nxp-text-center nxp-p-32">
						<div className="nxp-subheading">{ sprintf( /* translators: %s: product / brand name */ __( 'Welcome to %s Redirection Manager', 'nexter-extension' ), ( typeof nxtContentSeoConfig !== 'undefined' && nxtContentSeoConfig?.whiteLabelData?.brandname ) || __( 'Nexter SEO', 'nexter-extension' ) ) }</div>
						<p className='nxp-body'>
							{ __( 'Your redirection links will be displayed here', 'nexter-extension' ) }
						</p>
						<Button variant="primary" onClick={ openAdd }>
							<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.333" d="M8 3.332v9.333M3.333 8h9.333" /></svg>
							{ __( 'Add New', 'nexter-extension' ) }
						</Button>
					</Container>
				) : filteredRules.length === 0 ? (
					<Typography variant="sm" className="nxp-text-muted nxp-text-center nxp-p-16">
						{ __( 'No redirects match your search.', 'nexter-extension' ) }
					</Typography>
				) : (
					<Table
						columns={ columns }
						rows={ tableRows }
						actions={ ( row ) => (
							<>
								<Button variant="ghost" size="sm" icon onClick={ () => openEdit( row.__rule ) } aria-label={ __( 'Edit', 'nexter-extension' ) }>
									<EditIcon />
								</Button>
								<ConfirmButton
									variant="link"
									size="sm"
									message={ __( 'Remove this redirect?', 'nexter-extension' ) }
									confirmText={ __( 'Remove', 'nexter-extension' ) }
									cancelText={ __( 'Cancel', 'nexter-extension' ) }
									onConfirm={ () => onDelete( row.__rule ) }
								>
									<TrashIcon />
									<span style={ SR_ONLY }>{ __( 'Delete redirect', 'nexter-extension' ) }</span>
								</ConfirmButton>
							</>
						) }
					/>
				) }
			</Container>
		</Container>
	);
}
