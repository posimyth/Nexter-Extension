/**
 * Theme Builder on the design system.
 *
 * The dashboard's shell, full screen: a sidebar of template types with
 * counts, one main panel, and the side panel slot for import and the
 * WDesignKit prompt. Templates are cards (their previews are the point);
 * status, search and filters sit in one toolbar above them. Creating a
 * template and editing its conditions still open the server-rendered form
 * from nexter-builder-condition.js - on this page that form is dressed as a
 * side sheet (see tb.scss) rather than a centred popup.
 *
 * Every request is the one the old screen made.
 */
/* global nexter_theme_builder_config, nexter_admin_config, nxtext_ajax_object */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { __, sprintf, _n } from '@wordpress/i18n';
import NxPage from 'nxt-dashboard/components/nx-page';
import NxButton from 'nxt-dashboard/components/nx-button';
import NxSwitch from 'nxt-dashboard/components/nx-switch';
import NxSidePanel from 'nxt-dashboard/components/nx-side-panel';
import { NxPanelGroup } from 'nxt-dashboard/components/nx-panel';
import NxUpload from 'nxt-dashboard/components/nx-upload';
import NxMenuButton from 'nxt-dashboard/components/nx-menu';
import { NxSegmented } from 'nxt-dashboard/components/nx-form';
import { NxSearch } from 'nxt-dashboard/components/nx-data-table';
import { NxEmpty, NxConfirm } from 'nxt-dashboard/components/nx-feedback';
import { NxIcon } from 'nxt-dashboard/components/nx-ui-icons';
import { Alert } from 'nxt-dashboard/components/nx-controls';
import { NxToasts, useNxToasts } from 'nxt-dashboard/components/nx-toast';
import { handleThemeBuilderData, handleThemeBuilderInfo } from '../redux/slice';
import { listGet, nxt_temp_fetch_api, nxtInstallCall } from '../apicall';
import { TYPES, TypeIcon } from './tb-types';

const cfg = () => ( typeof nexter_theme_builder_config !== 'undefined' ? nexter_theme_builder_config : {} );
const dash = () => ( typeof nxtext_ajax_object !== 'undefined' ? nxtext_ajax_object?.dashData || {} : {} );
const adminNonce = () => ( typeof nexter_admin_config !== 'undefined' ? nexter_admin_config.ajax_nonce : cfg().ajax_nonce );

/* The create form and the conditions form come from the server, through the
   builder script that already owns them. */
const openCreate = ( type = '' ) => {
	if ( ! window.NexterBuilder ) return;
	const builder = new window.NexterBuilder();
	builder.nxtBuilderCommon( `action=nexter_ext_temp_popup&nexter_nonce=${ cfg().ajax_nonce }`, true, type );
};

const openConditions = ( t ) => {
	if ( ! window.NexterBuilder ) return;
	/* nextOpenCondition reads the template from its trigger's data attributes */
	const el = document.createElement( 'span' );
	el.setAttribute( 'data-post', t.id );
	el.setAttribute( 'data-type', t.section_page );
	el.setAttribute( 'data-subtype', t.type_slug );
	new window.NexterBuilder().nextOpenCondition( { currentTarget: el, preventDefault() {} }, '', 'edit' );
};

const copyText = ( text ) => {
	if ( navigator.clipboard?.writeText ) return navigator.clipboard.writeText( text );
	const ta = document.createElement( 'textarea' );
	ta.value = text;
	document.body.appendChild( ta );
	ta.select();
	document.execCommand( 'copy' );
	ta.remove();
	return Promise.resolve();
};

const statusOf = ( t ) => {
	if ( 'draft' === t.post_status ) return 'draft';
	return '0' === String( t.status ) ? 'inactive' : 'active';
};

const STATUS_LABEL = {
	active: __( 'Active', 'nexter-extension' ),
	inactive: __( 'Inactive', 'nexter-extension' ),
	draft: __( 'Draft', 'nexter-extension' ),
};

const STATUS_TONE = { active: ' nx-badge--success', inactive: '', draft: ' nx-badge--warning' };

/* ---- Side panels ------------------------------------------------------- */
const ImportPanel = ( { open, onClose, onDone, toast } ) => {
	const [ file, setFile ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );

	const run = () => {
		if ( ! /\.xml$/i.test( file?.name || '' ) ) {
			setError( __( 'Choose an .xml file made by Export Template.', 'nexter-extension' ) );
			return;
		}
		setBusy( true );
		setError( '' );
		const fd = new FormData();
		fd.append( 'action', 'nxt_builder_import_actions' );
		fd.append( '_nonce', cfg().import_temp_nonce );
		fd.append( 'file', file );
		fd.append( 'nxt_action', 'import_template' );
		fd.append( 'after_import', 'no' );
		fetch( nxtext_ajax_object?.ajax_url || cfg().ajaxurl, { method: 'POST', body: fd } )
			.then( ( r ) => r.json() )
			.then( ( d ) => {
				if ( d?.success ) {
					toast( { tone: 'success', title: __( 'Templates imported', 'nexter-extension' ) } );
					setFile( null );
					onDone();
					onClose();
				} else {
					setError( ( 'string' === typeof d?.data ? d.data : d?.data?.message ) || __( 'The file could not be imported.', 'nexter-extension' ) );
				}
			} )
			.catch( () => setError( __( 'The file could not be uploaded. Check your connection and try again.', 'nexter-extension' ) ) )
			.finally( () => setBusy( false ) );
	};

	return (
		<NxSidePanel
			open={ open }
			onClose={ onClose }
			title={ __( 'Import templates', 'nexter-extension' ) }
			byline={ __( 'Add templates exported from this or another site.', 'nexter-extension' ) }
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
					id="nxt-tb-import"
					accept=".xml,text/xml,application/xml"
					hint={ __( 'An .xml file from Export Template', 'nexter-extension' ) }
					label={ __( 'Template file to import', 'nexter-extension' ) }
					file={ file }
					invalid={ !! error }
					disabled={ busy }
					onFile={ ( f ) => {
						setFile( f );
						setError( '' );
					} }
				/>
				</NxPanelGroup>
				{ error && <Alert variant="danger">{ error }</Alert> }
			</div>
		</NxSidePanel>
	);
};

/* Shown instead of the library when WDesignKit is not installed yet. A short offer with one
   decision, so it opens as a dialog in the middle of the screen rather than beside the page. */
const WdkPanel = ( { open, onClose } ) => {
	useEffect( () => {
		if ( ! open ) return undefined;
		const onKey = ( e ) => {
			if ( 'Escape' === e.key ) onClose();
		};
		document.addEventListener( 'keydown', onKey );
		return () => document.removeEventListener( 'keydown', onKey );
	}, [ open, onClose ] );

	if ( ! open ) return null;

	return createPortal(
		<div className="nxt-ds nxt_dialog" role="presentation">
			<div className="nx-scrim nxt_dialog__scrim" onClick={ onClose } />
			<div className="nx-modal nxt_dialog__box nxt_tb_wdk" role="dialog" aria-modal="true" aria-labelledby="nxt-tb-wdk-title">
				<button type="button" className="nxt_tb_wdk__close" onClick={ onClose } aria-label={ __( 'Close', 'nexter-extension' ) }>
					<NxIcon.x size={ 16 } />
				</button>
				<div className="nxt_tb_wdk__head">
					<img className="nxt_tb_wdk_logo" src={ `${ cfg().assets }images/wdesignkit-logo.png` } alt={ __( 'WDesignKit', 'nexter-extension' ) } />
					<h2 className="nxt_tb_wdk__title" id="nxt-tb-wdk-title">{ __( 'Pre-designed templates', 'nexter-extension' ) }</h2>
					<p className="nxt_tb_wdk__lead">{ __( 'Ready-made headers, footers and sections from WDesignKit.', 'nexter-extension' ) }</p>
				</div>
				<div className="nxt_tb_wdk__body">
					<ul className="nxt_tb_wdk__list" aria-label={ __( 'What you get', 'nexter-extension' ) }>
						{ [
							__( 'Build faster with ready-to-use templates', 'nexter-extension' ),
							__( 'Customise them to match your brand', 'nexter-extension' ),
							__( 'Skip repetitive design work', 'nexter-extension' ),
							__( 'Layouts for headers, footers, pages and more', 'nexter-extension' ),
						].map( ( t ) => (
							<li key={ t }>
								<span className="nxt_tb_wdk__tick" aria-hidden="true"><NxIcon.check size={ 12 } /></span>
								<span>{ t }</span>
							</li>
						) ) }
					</ul>
					<p className="nxt_tb_wdk__note">{ __( 'WDesignKit is a free plugin by the same team. It opens the library right here once it is active.', 'nexter-extension' ) }</p>
				</div>
				<div className="nx-modal__footer">
					<NxButton onClick={ onClose }>{ __( 'Not now', 'nexter-extension' ) }</NxButton>
					<NxButton variant="primary" onClick={ ( e ) => nxtInstallCall( e, true, 'wdesignkit' ) }>
						{ cfg().wdkactive ? __( 'Activate WDesignKit', 'nexter-extension' ) : __( 'Install WDesignKit', 'nexter-extension' ) }
					</NxButton>
				</div>
			</div>
		</div>,
		document.body
	);
};

/* ---- Cards ------------------------------------------------------------- */
const TemplateCard = ( { t, showType, preview, busy, onToggle, onDelete, onDuplicate, toast } ) => {
	const status = statusOf( t );
	const editUrl = t.edit_with_elementor || t.edit;
	const type = TYPES.find( ( x ) => x.key === t.type_slug );

	const items = [
		/* Sections place via shortcode/hooks rather than a display location, so there is
		   nothing for this to edit - its AJAX endpoint (nexter_ext_sections_condition_popup)
		   has no condition UI for this type and the popup just opens empty. */
		...( 'section' !== t.type_slug ? [ { label: __( 'Edit conditions', 'nexter-extension' ), icon: <NxIcon.filter size={ 16 } />, onClick: () => openConditions( t ) } ] : [] ),
		{ label: __( 'Preview', 'nexter-extension' ), icon: <NxIcon.eye size={ 16 } />, onClick: () => window.open( t.view, '_blank', 'noopener' ) },
		{ label: __( 'Copy shortcode', 'nexter-extension' ), icon: <NxIcon.copy size={ 16 } />, onClick: () => copyText( `[nexter-builder id="${ t.id }"]` ).then( () => toast( { tone: 'success', title: __( 'Shortcode copied', 'nexter-extension' ) } ) ) },
		{ label: __( 'Export', 'nexter-extension' ), icon: <NxIcon.download size={ 16 } />, onClick: () => window.location.assign( t.export ) },
		...( cfg().duplicateEnabled ? [ { label: __( 'Duplicate', 'nexter-extension' ), icon: <NxIcon.copy size={ 16 } />, onClick: () => onDuplicate( t ) } ] : [] ),
		{ type: 'separator' },
		{ label: __( 'Delete', 'nexter-extension' ), icon: <NxIcon.trash size={ 16 } />, danger: true, onClick: () => onDelete( t ) },
	];

	return (
		<article className={ `nx-card nxt_tb_card${ busy ? ' is-busy' : '' }` }>
			<a className="nxt_tb_card__preview" href={ editUrl } aria-label={ /* translators: %s: item name */ sprintf( __( 'Edit %s', 'nexter-extension' ), t.name ) }>
				{ preview
					? <iframe src={ `${ t.view }?preview_template=true` } loading="lazy" sandbox="allow-same-origin allow-scripts" title={ t.name } tabIndex={ -1 } />
					: <img src={ `${ cfg().assets }svg/${ type?.img || '' }` } alt="" onError={ ( e ) => {
						e.currentTarget.src = `${ cfg().assets }images/default.png`;
					} } /> }
				<span className={ `nx-badge nx-badge--sm nxt_tb_card__status${ STATUS_TONE[ status ] }` }>{ STATUS_LABEL[ status ] }</span>
				<span className="nxt_tb_card__edit"><span className="nx-btn nx-btn--primary nx-btn--sm"><NxIcon.edit size={ 16 } />{ __( 'Edit', 'nexter-extension' ) }</span></span>
			</a>
			<div className="nxt_tb_card__body">
				<div className="nxt_tb_card__row">
					<a className="nxt_tb_card__name" href={ editUrl }>{ t.name || __( '(no title)', 'nexter-extension' ) }</a>
					<NxMenuButton
						ariaLabel={ /* translators: %s: item name */ sprintf( __( 'More actions for %s', 'nexter-extension' ), t.name ) }
						align="end"
						items={ items }
					/>
				</div>
				<div className="nxt_tb_card__meta">
					{ showType && <span className="nx-chip nxt_tb_card__type"><TypeIcon type={ t.type_slug } size={ 14 } />{ t.type_title }</span> }
					<span className="nxt_tb_card__by">
						{ t.author_avtar && <img src={ t.author_avtar } alt="" /> }
						<span>{ t.author_name }</span>
						{ t.last_updated && <span className="nx-muted">{ `· ${ t.last_updated }` }</span> }
					</span>
				</div>
				{ 'draft' !== status &&
					<label className="nxt_tb_card__switch">
						<span className="nx-caption">{ __( 'Show on site', 'nexter-extension' ) }</span>
						<NxSwitch size="sm" checked={ 'active' === status } disabled={ busy } onChange={ ( v ) => onToggle( t, v ) } label={ /* translators: %s: template */ sprintf( __( 'Show %s on the site', 'nexter-extension' ), t.name ) } />
					</label>
				}
			</div>
		</article>
	);
};

const StarterCard = ( { type, installed, onCreate, onHow } ) => (
	<article className="nx-card nxt_tb_card nxt_tb_card--starter">
		<button type="button" className="nxt_tb_card__preview" onClick={ () => onCreate( type.key ) } disabled={ ! installed }>
			<img src={ `${ cfg().assets }svg/${ type.img }` } alt="" />
			<span className="nxt_tb_card__edit"><span className="nx-btn nx-btn--primary nx-btn--sm"><NxIcon.plus size={ 16 } />{ type.add }</span></span>
		</button>
		<div className="nxt_tb_card__body">
			<div className="nxt_tb_card__row">
				<span className="nxt_tb_card__name">{ type.label }</span>
			</div>
			<p className="nx-caption">{ type.hint }</p>
		</div>
	</article>
);

/* ---- App ----------------------------------------------------------------- */
/* The template counts, for a sidebar outside this component (the main
   dashboard's, when Theme Builder opens inside it). */
export const TB_COUNTS_EVENT = 'nxt-tb-counts';

/**
 * `embedded`: shown inside the main dashboard (#/theme-builder/<type>). The
 * dashboard's own sidebar lists the template types, so this renders only the
 * page, its panels and toasts - no full-screen shell - and takes the type
 * from `type` (the URL) instead of its own sidebar.
 */
const TbApp = ( { embedded = false, type = '' } ) => {
	const dispatch = useDispatch();
	const templates = useSelector( ( s ) => s.templates );
	const info = useSelector( ( s ) => s.themebuilderinfo );
	const toasts = useNxToasts();
	const toast = toasts.push;
	const installed = '1' == cfg().extensioninstall; // eslint-disable-line eqeqeq

	const [ ownActive, setActive ] = useState( 'all' );
	const active = embedded ? ( TYPES.some( ( t ) => t.key === type ) ? type : 'all' ) : ownActive;
	const [ query, setQuery ] = useState( '' );
	const [ status, setStatus ] = useState( 'any' );
	const [ panel, setPanel ] = useState( '' ); // import | wdk | how
	const [ busyId, setBusyId ] = useState( null );
	const [ toDelete, setToDelete ] = useState( null );
	const [ deleting, setDeleting ] = useState( false );

	const refresh = useCallback( async () => {
		const list = await listGet();
		dispatch( handleThemeBuilderData( Array.isArray( list?.templates ) ? list.templates : [] ) );
		dispatch( handleThemeBuilderInfo( list?.info || {} ) );
	}, [ dispatch ] );

	useEffect( () => {
		if ( installed ) {
			refresh();
		} else {
			dispatch( handleThemeBuilderData( [] ) );
			dispatch( handleThemeBuilderInfo( {} ) );
		}
	}, [ installed, refresh, dispatch ] );

	/* The server form reloads or redirects when it saves; a template created
	   in it shows up once the form closes, so refresh when it is removed. */
	useEffect( () => {
		const obs = new MutationObserver( ( muts ) => {
			for ( const m of muts ) {
				for ( const n of m.removedNodes ) {
					if ( n.nodeType === 1 && n.classList?.contains( 'nxt-ext-setting-pop' ) ) {
						refresh();
						return;
					}
				}
			}
		} );
		obs.observe( document.body, { childList: true } );
		return () => obs.disconnect();
	}, [ refresh ] );

	const list = Array.isArray( templates ) ? templates : [];
	const loading = null === templates;

	const counts = useMemo( () => {
		const c = { all: list.length };
		TYPES.forEach( ( t ) => {
			c[ t.key ] = list.filter( ( x ) => x.type_slug === t.key ).length;
		} );
		return c;
	}, [ list ] );

	useEffect( () => {
		if ( ! embedded || loading ) return;
		window.__nxtTbCounts = counts;
		window.dispatchEvent( new CustomEvent( TB_COUNTS_EVENT, { detail: counts } ) );
	}, [ embedded, loading, counts ] );

	/* The create and conditions forms are dressed as a side sheet by rules
	   keyed to a body class; the full-screen page has its own, this one marks
	   the dashboard while Theme Builder is open in it. Leaving for another
	   dashboard screen drops any sheet still open, as it lives on the body. */
	useEffect( () => {
		if ( ! embedded ) return undefined;
		document.body.classList.add( 'nxt-tb-embedded' );
		return () => {
			document.body.classList.remove( 'nxt-tb-embedded' );
			document.querySelectorAll( '.nxt-ext-setting-pop' ).forEach( ( el ) => el.remove() );
		};
	}, [ embedded ] );

	const visible = useMemo( () => {
		const q = query.trim().toLowerCase();
		return list.filter( ( t ) => ( 'all' === active || t.type_slug === active )
			&& ( 'any' === status || statusOf( t ) === status )
			&& ( ! q || [ t.name, t.section_page, t.type_title, t.type_slug ].some( ( v ) => String( v || '' ).toLowerCase().includes( q ) ) ) );
	}, [ list, active, status, query ] );

	const activeType = TYPES.find( ( t ) => t.key === active );
	const title = activeType ? activeType.plural : __( 'All templates', 'nexter-extension' );

	const wl = dash().whiteLabel || {};
	const isPro = !! cfg().is_pro && '0' !== String( cfg().is_pro );
	/* The White Label screen that saves these two toggles has no Pro gate of its own
	   (see navMenuConfig.js's 'whitelabel' nav item - visible whenever the extension is
	   installed), so requiring isPro here too meant a Free install could check "Hide
	   WDesignKit Integration", save it, and see no effect. */
	const wdkHidden = 'on' === wl.nxt_template_tab || 'on' === wl.nxt_wdk_integration;
	const openLibrary = () => {
		if ( ! cfg().wdkPlugin ) {
			setPanel( 'wdk' );
			return;
		}
		const wdk = activeType?.wdk || 'all';
		window.WdkitThemeBuilderToggle?.open( null, null, wdk );
	};

	const isTable = ! ( info?.switcher === undefined || [ true, 'true', 1, '1' ].includes( info?.switcher ) );
	const toTable = async () => {
		const res = await nxt_temp_fetch_api( new URLSearchParams( { action: 'nexter_ext_builder_update', nexter_nonce: adminNonce(), updated: 'switcher', checked: false } ) );
		if ( res?.success ) {
			window.location.href = `${ cfg().adminUrl }edit.php?post_type=nxt_builder`;
		} else {
			toast( { tone: 'error', title: __( 'Could not switch to the table view', 'nexter-extension' ) } );
		}
	};

	const toggle = async ( t, on ) => {
		setBusyId( t.id );
		const res = await nxt_temp_fetch_api( new URLSearchParams( { action: 'nexter_ext_status', nexter_nonce: adminNonce(), post_id: t.id, check: on ? 1 : 0 } ) );
		if ( res?.success ) {
			await refresh();
		} else {
			toast( { tone: 'error', title: __( 'Could not change the template', 'nexter-extension' ) } );
		}
		setBusyId( null );
	};

	const duplicate = async ( t ) => {
		setBusyId( t.id );
		const res = await nxt_temp_fetch_api( new URLSearchParams( { action: 'nxt_duplicate_post', nexter_nonce: adminNonce(), original_id: t.id, total: 1 } ) );
		if ( res?.success ) {
			await refresh();
			toast( { tone: 'success', title: __( 'Template duplicated', 'nexter-extension' ), body: __( 'The copy is a draft.', 'nexter-extension' ) } );
		} else {
			toast( { tone: 'error', title: __( 'Could not duplicate the template', 'nexter-extension' ) } );
		}
		setBusyId( null );
	};

	const doDelete = async () => {
		setDeleting( true );
		const res = await nxt_temp_fetch_api( new URLSearchParams( { action: 'nexter_ext_builder_update', nexter_nonce: adminNonce(), post_id: toDelete.id, updated: 'trash' } ) );
		if ( res?.success ) {
			await refresh();
			toast( { tone: 'success', title: __( 'Template deleted', 'nexter-extension' ) } );
		} else {
			toast( { tone: 'error', title: __( 'Could not delete the template', 'nexter-extension' ) } );
		}
		setDeleting( false );
		setToDelete( null );
	};

	const addNew = 'all' === active
		? (
			<NxMenuButton
				label={ __( 'Add template', 'nexter-extension' ) }
				icon={ <NxIcon.plus size={ 18 } /> }
				variant="primary"
				align="end"
				items={ TYPES.map( ( t ) => ( { label: t.label, icon: <TypeIcon type={ t.key } size={ 16 } />, onClick: () => openCreate( t.key ) } ) ) }
			/>
		)
		: <NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => openCreate( active ) }>{ activeType.add }</NxButton>;

	const actions = installed
		? (
			<>
				<NxSegmented
					ariaLabel={ __( 'View', 'nexter-extension' ) }
					value={ isTable ? 'table' : 'grid' }
					onChange={ ( v ) => 'table' === v && toTable() }
					options={ [
						{ value: 'grid', label: <span className="nxt_tb_seg"><NxIcon.grid size={ 16 } />{ __( 'Grid', 'nexter-extension' ) }</span> },
						{ value: 'table', label: <span className="nxt_tb_seg"><NxIcon.list size={ 16 } />{ __( 'Table', 'nexter-extension' ) }</span> },
					] }
				/>
				<NxButton icon={ <NxIcon.upload size={ 18 } /> } onClick={ () => setPanel( 'import' ) } data-nxt-panel-keep>{ __( 'Import', 'nexter-extension' ) }</NxButton>
				{ ! wdkHidden && <NxButton icon={ <NxIcon.sparkle size={ 18 } /> } onClick={ openLibrary } data-nxt-panel-keep>{ __( 'Pre-designed', 'nexter-extension' ) }</NxButton> }
				{ addNew }
			</>
		)
		: null;

	const sidebar = (
		<aside className="nxtext_navbox_cover nxt_tb_side" aria-label={ __( 'Template types', 'nexter-extension' ) }>
			<a className="nxt_tb_brand" href={ cfg().dashboard_url }>
				{ isPro && dash().whiteLabel?.theme_logo
					? <img src={ dash().whiteLabel.theme_logo } alt="" />
					: <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" fill="currentColor" rx="5.833" /><path fill="#fff" d="M12.834 5.32h2.917v11.958a.875.875 0 0 1-.875.875h-2.042zM12.834 19.903h2.042c.483 0 .875.391.875.875v2.041h-2.917z" /></svg> }
				<span>{ __( 'Theme Builder', 'nexter-extension' ) }</span>
			</a>
			<nav className="nx-sidebar nxt_tb_nav">
				<div className="nx-sidebar__group">
					<a className="nx-sidebar__item" href={ cfg().dashboard_url }>
						<span className="nx-sidebar__lead"><NxIcon.arrowLeft size={ 20 } /><span className="nx-sidebar__label">{ __( 'Back to dashboard', 'nexter-extension' ) }</span></span>
					</a>
				</div>
				<hr className="nx-sidebar__divider" />
				<div className="nx-sidebar__group">
					{ [ { key: 'all', label: __( 'All templates', 'nexter-extension' ) }, ...TYPES ].map( ( t ) => (
						<button key={ t.key } type="button" className={ `nx-sidebar__item${ active === t.key ? ' is-active' : '' }` } aria-current={ active === t.key ? 'page' : undefined } onClick={ () => setActive( t.key ) }>
							<span className="nx-sidebar__lead"><TypeIcon type={ t.key } size={ 20 } /><span className="nx-sidebar__label">{ t.navLabel || t.label }</span></span>
							{ installed && ! loading && <span className="nx-sidebar__count">{ counts[ t.key ] || 0 }</span> }
						</button>
					) ) }
				</div>
			</nav>
			<div className="nxt_tb_side__foot">
				{ ! isPro &&
					<NxButton block variant="secondary" icon={ <NxIcon.sparkle size={ 16 } /> } href="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=themebuilder&utm_campaign=nextersettings" target="_blank">{ __( 'Upgrade to Pro', 'nexter-extension' ) }</NxButton>
				}
				{ isPro && 'on' !== wl.nxt_licence_tab && 'valid' !== cfg()?.keyActmsg?.status &&
					<NxButton block href={ `${ cfg().dashboard_url }#/activate_PRO` }>{ __( 'Activate licence', 'nexter-extension' ) }</NxButton>
				}
				{ ! ( isPro && 'on' === wl.nxt_help_link ) &&
					<p className="nx-caption nxt_tb_side__meta">
						{ /* translators: %s: version */ sprintf( __( 'Version %s', 'nexter-extension' ), cfg().version ) }
						{ ' · ' }
						<a className="nx-link" href={ `${ cfg().adminUrl }site-health.php?tab=debug` } target="_blank" rel="noreferrer noopener">{ __( 'System info', 'nexter-extension' ) }</a>
					</p>
				}
			</div>
		</aside>
	);

	let content;
	if ( ! installed ) {
		content = (
			<div className="nx-card">
				<NxEmpty
					icon={ <NxIcon.power size={ 20 } /> }
					title={ __( 'Theme Builder needs Nexter Extension', 'nexter-extension' ) }
					description={ __( 'Install the free Nexter Extension plugin to build headers, footers, archive and single templates.', 'nexter-extension' ) }
					actions={ <NxButton variant="primary" onClick={ ( e ) => nxtInstallCall( e, true, 'nexter-extension' ) }>{ cfg().extensionactivate ? __( 'Activate Nexter Extension', 'nexter-extension' ) : __( 'Install Nexter Extension', 'nexter-extension' ) }</NxButton> }
				/>
			</div>
		);
	} else if ( loading ) {
		content = (
			<div className="nxt_tb_grid" aria-busy="true">
				{ Array.from( { length: 6 } ).map( ( _, i ) => <div key={ i } className="nx-card nxt_tb_card nxt_tb_card--skeleton"><span className="nx-skeleton nxt_tb_card__preview" /><div className="nxt_tb_card__body"><span className="nx-skeleton nx-skeleton--text" /><span className="nx-skeleton nx-skeleton--text nxt_tb_short" /></div></div> ) }
			</div>
		);
	} else if ( ! list.length ) {
		content = (
			<>
				<div className="nxt_tb_intro">
					<h4 className="nxt_tb_intro__title">{ __( 'Build your first template', 'nexter-extension' ) }</h4>
					<p className="nx-caption">{ __( 'Pick what to design. Each template can show everywhere or only where its conditions match.', 'nexter-extension' ) }</p>
				</div>
				<div className="nxt_tb_grid">
					{ ( 'all' === active ? TYPES : TYPES.filter( ( t ) => t.key === active ) ).map( ( t ) => (
						<StarterCard key={ t.key } type={ t } installed={ installed } onCreate={ openCreate } onHow={ () => setPanel( 'how' ) } />
					) ) }
				</div>
			</>
		);
	} else {
		const filtered = !! query || 'any' !== status;
		content = (
			<>
				<div className="nxt_tb_toolbar">
					<NxSearch value={ query } onChange={ setQuery } placeholder={ __( 'Search templates', 'nexter-extension' ) } />
					<NxSegmented
						ariaLabel={ __( 'Status', 'nexter-extension' ) }
						value={ status }
						onChange={ setStatus }
						options={ [
							{ value: 'any', label: __( 'Any status', 'nexter-extension' ) },
							{ value: 'active', label: STATUS_LABEL.active },
							{ value: 'inactive', label: STATUS_LABEL.inactive },
							{ value: 'draft', label: STATUS_LABEL.draft },
						] }
					/>
					<span className="nx-caption nxt_tb_toolbar__count">
						{ /* translators: %d: count */ sprintf( _n( '%d template', '%d templates', visible.length, 'nexter-extension' ), visible.length ) }
					</span>
				</div>
				{ visible.length
					? (
						<div className="nxt_tb_grid">
							{ visible.map( ( t ) => (
								<TemplateCard
									key={ t.id }
									t={ t }
									showType={ 'all' === active }
									preview={ 'all' !== active }
									busy={ busyId === t.id }
									onToggle={ toggle }
									onDelete={ setToDelete }
									onDuplicate={ duplicate }
									toast={ toast }
								/>
							) ) }
						</div>
					)
					: (
						<div className="nx-card">
							{ filtered
								? <NxEmpty compact icon={ <NxIcon.search size={ 20 } /> } title={ __( 'No template matches that', 'nexter-extension' ) } actions={ <NxButton size="sm" onClick={ () => {
									setQuery( '' );
									setStatus( 'any' );
								} }>{ __( 'Clear filters', 'nexter-extension' ) }</NxButton> } />
								: (
									<NxEmpty
										icon={ <TypeIcon type={ active } size={ 20 } /> }
										title={ sprintf( /* translators: %s: template type, plural */ __( 'No %s yet', 'nexter-extension' ), ( activeType?.plural || '' ).toLowerCase() ) }
										description={ activeType?.hint }
										actions={ (
											<>
												<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => openCreate( active ) }>{ activeType?.add }</NxButton>
												{ ! wdkHidden && <NxButton icon={ <NxIcon.sparkle size={ 18 } /> } onClick={ openLibrary } data-nxt-panel-keep>{ __( 'Start from a design', 'nexter-extension' ) }</NxButton> }
											</>
										) }
									/>
								) }
						</div>
					) }
			</>
		);
	}

	const page = <NxPage title={ title } actions={ actions }>{ content }</NxPage>;

	return (
		<div className={ embedded ? 'nxt_tb_embedded' : 'nxt-ds nxtext_dashboard_main_cover nxt_tb_shell' }>
			{ embedded
				? page
				: (
					<div className="nxp-container--flex nxt_tb_row">
						{ sidebar }
						<div className="nxtext_dashinn_main_cover nxt_tb_main">{ page }</div>
						<div id="nxt-shell-panel" className="nxt_shell_panel" />
					</div>
				) }

			<ImportPanel open={ 'import' === panel } onClose={ () => setPanel( '' ) } onDone={ refresh } toast={ toast } />
			<WdkPanel open={ 'wdk' === panel } onClose={ () => setPanel( '' ) } />
			<NxSidePanel
				open={ 'how' === panel }
				onClose={ () => setPanel( '' ) }
				title={ __( 'What is a section?', 'nexter-extension' ) }
				byline={ __( 'A reusable block of content you design once and place anywhere.', 'nexter-extension' ) }
			>
				<div className="nxt_panel_form">
					<p>{ __( 'Use sections for things that repeat across pages - a banner, a promo strip, a call to action. Design it once, then show it with conditions, a hook, or its shortcode. Change it in one place and every page follows.', 'nexter-extension' ) }</p>
					<NxButton variant="primary" icon={ <NxIcon.plus size={ 18 } /> } onClick={ () => {
						setPanel( '' );
						openCreate( 'section' );
					} }>{ __( 'Add a section', 'nexter-extension' ) }</NxButton>
				</div>
			</NxSidePanel>

			<NxConfirm
				open={ !! toDelete }
				title={ sprintf( /* translators: %s: item name */ __( 'Delete “%s”?', 'nexter-extension' ), toDelete?.name || '' ) }
				body={ __( 'This removes the template for good and it stops showing on the site right away. Export it first if you may need it again.', 'nexter-extension' ) }
				confirmLabel={ __( 'Delete', 'nexter-extension' ) }
				busy={ deleting }
				onConfirm={ doDelete }
				onCancel={ () => setToDelete( null ) }
			/>
			<NxToasts items={ toasts.items } dismiss={ toasts.dismiss } />
		</div>
	);
};

export default TbApp;
