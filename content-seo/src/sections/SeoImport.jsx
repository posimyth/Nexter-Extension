/**
 * Content SEO – Migrate From Other SEO Plugins.
 *
 * Four steps: detect what is on the site, preview exactly what would change, run the import in
 * slices, then report. The run is driven from here because the server does one bounded slice per
 * request and reports where to resume — see class-nxt-seo-importer.php.
 *
 * @package Nexter_Extension
 * @since 4.7.10
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { __, _n } from '../utils/i18n';
import { detectImportSources, dryRunImport, runImportBatch, resetImport, verifyImport } from '../api/settingsApi';
import { Alert, Button, Checkbox, Container, Spinner, Typography } from 'nexter-ui-component';

/* Category ids the run endpoint accepts. Order is the order the server works in. */
const CATEGORIES = [
	{ id: 'settings', label: __( 'Global settings', 'nexter-extension' ) },
	{ id: 'postmeta', label: __( 'Post meta', 'nexter-extension' ) },
	{ id: 'termmeta', label: __( 'Term meta', 'nexter-extension' ) },
	{ id: 'redirections', label: __( 'Redirections', 'nexter-extension' ) },
];

const BATCH_SIZE = 100;

/*
 * The product name shown on this screen. Every other SEO screen already reads the Pro
 * white-label brand, so a rebranded install had one screen still saying "Nexter SEO".
 */
const BRAND = ( typeof nxtContentSeoConfig !== 'undefined' && nxtContentSeoConfig?.whiteLabelData?.brandname )
	|| __( 'Nexter SEO', 'nexter-extension' );

/* Backoff between retries of a failed slice. Index 0 is unused — the first call is not a retry. */
const RETRY_DELAYS = [ 0, 1000, 3000, 7000 ];

const PHASE_START = __( 'Preparing…', 'nexter-extension' );
const PHASE_VERIFY = __( 'Checking the imported values', 'nexter-extension' );

const sleep = ( ms ) => new Promise( ( resolve ) => setTimeout( resolve, ms ) );

/* What the run is working on right now, so the bar is not the only thing moving. */
function phaseLabel( res, live ) {
	const remaining = res?.remaining || {};
	if ( Number( remaining.posts ) > 0 ) {
		return __( 'Importing post meta', 'nexter-extension' );
	}
	if ( Number( remaining.terms ) > 0 ) {
		return __( 'Importing term meta', 'nexter-extension' );
	}
	if ( live.redirectionsDone || live.settingsDone ) {
		return __( 'Finishing up', 'nexter-extension' );
	}
	return PHASE_START;
}

/* How many objects a category has, so a category with nothing to do can be hidden. */
function categoryCount( id, counts ) {
	if ( ! counts ) {
		return 0;
	}
	switch ( id ) {
		case 'settings':
			return counts.has_settings ? 1 : 0;
		case 'postmeta':
			return Number( counts.posts_remaining ) || 0;
		case 'termmeta':
			return Number( counts.terms_remaining ) || 0;
		case 'redirections':
			return Number( counts.redirections ) || 0;
		default:
			return 0;
	}
}

function ProgressBar( { value, total } ) {
	const pct = total > 0 ? Math.min( 100, Math.round( ( value / total ) * 100 ) ) : 0;
	return (
		<div
			className="nxp-rounded-md"
			style={ { height: '10px', background: 'var(--nxp-color-border, #e3e7ee)', overflow: 'hidden' } }
			role="progressbar"
			aria-valuenow={ pct }
			aria-valuemin={ 0 }
			aria-valuemax={ 100 }
		>
			<div style={ { height: '100%', width: `${ pct }%`, background: 'var(--nxp-color-primary, #1717cc)', transition: 'width .2s' } } />
		</div>
	);
}

/* ---------------------------------------------------------------------
 * Step 1 — detect
 * --------------------------------------------------------------------- */
function SourceCard( { row, onChoose, onReset, busy, resetting } ) {
	const c = row.counts || {};
	const bits = [];
	if ( c.posts_remaining ) {
		/* translators: %d: number of posts */
		bits.push( sprintfOne( _n( '%d post', '%d posts', c.posts_remaining, 'nexter-extension' ), c.posts_remaining ) );
	}
	if ( c.terms_remaining ) {
		/* translators: %d: number of terms */
		bits.push( sprintfOne( _n( '%d term', '%d terms', c.terms_remaining, 'nexter-extension' ), c.terms_remaining ) );
	}
	if ( c.redirections ) {
		/* translators: %d: number of redirects */
		bits.push( sprintfOne( _n( '%d redirection', '%d redirections', c.redirections, 'nexter-extension' ), c.redirections ) );
	}
	if ( c.has_settings ) {
		bits.push( __( 'global settings', 'nexter-extension' ) );
	}

	const nothingLeft = ! bits.length;

	return (
		<Container className="nxp-section-cover" justify="between" align="center" wrap="wrap" gap="md">
			<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
				<div className="nxp-subheading">
					{ row.label }
					{ ! c.plugin_active && (
						<span className="nxp-text-sm nxp-text-muted nxp-weight-regular">
							{ ' ' }{ __( '(plugin inactive — its data is still here)', 'nexter-extension' ) }
						</span>
					) }
				</div>
				<Typography variant="sm" className="nxp-text-muted nxp-m-0">
					{ nothingLeft
						? __( 'Everything from this plugin has already been imported.', 'nexter-extension' )
						: bits.join( ' · ' ) }
				</Typography>
			</Container>
			{ nothingLeft ? (
				<Button
					variant="secondary"
					loading={ resetting }
					disabled={ busy || resetting }
					onClick={ () => {
						// eslint-disable-next-line no-alert
						const ok = window.confirm(
							__( 'This clears the markers for this plugin and removes the values that import wrote, so it can be imported again. Values you set yourself are left alone.', 'nexter-extension' )
						);
						if ( ok ) {
							onReset( row.source );
						}
					} }
				>
					{ __( 'Import it again', 'nexter-extension' ) }
				</Button>
			) : (
				<Button variant="primary" onClick={ () => onChoose( row.source ) } disabled={ busy }>
					{ __( 'Import Data', 'nexter-extension' ) }
				</Button>
			) }
		</Container>
	);
}

/* ---------------------------------------------------------------------
 * Step 2 — preview
 * --------------------------------------------------------------------- */
function Preview( { preview, selected, onToggle } ) {
	const counts = preview.counts || {};
	const diff = preview.settings_diff || {};
	const diffKeys = Object.keys( diff );
	const skipped = Array.isArray( preview.skipped ) ? preview.skipped : [];
	const notes = Array.isArray( preview.notes ) ? preview.notes : [];
	const unknown = preview.unknown_variables || {};
	const unknownKeys = Object.keys( unknown );

	return (
		<Container direction="column" gap="20">
			<Alert variant="info">
				{ __( 'Nothing has been written yet. This is what the import would do.', 'nexter-extension' ) }
			</Alert>

			<Container className="nxp-section-cover" direction="column" gap="md">
				<div className="nxp-title-label">{ __( 'What to import', 'nexter-extension' ) }</div>
				{ CATEGORIES.map( ( cat ) => {
					const n = categoryCount( cat.id, counts );
					if ( ! n ) {
						return null;
					}
					return (
						<Checkbox
							key={ cat.id }
							checked={ selected.includes( cat.id ) }
							onChange={ () => onToggle( cat.id ) }
							label={ 'settings' === cat.id ? cat.label : `${ cat.label } (${ n })` }
						/>
					);
				} ) }
			</Container>

			{ diffKeys.length > 0 && (
				<Container className="nxp-section-cover" direction="column" gap="md">
					<div className="nxp-title-label">
						{ /* translators: %d: number of settings that change */ sprintfOne( __( 'Settings that change (%d)', 'nexter-extension' ), diffKeys.length ) }
					</div>
					<div style={ { overflowX: 'auto' } }>
						<table className="nxp-w-full" style={ { borderCollapse: 'collapse', fontSize: '13px' } }>
							<thead>
								<tr>
									<th style={ cellHead }>{ __( 'Setting', 'nexter-extension' ) }</th>
									<th style={ cellHead }>{ __( 'Now', 'nexter-extension' ) }</th>
									<th style={ cellHead }>{ __( 'After import', 'nexter-extension' ) }</th>
								</tr>
							</thead>
							<tbody>
								{ diffKeys.map( ( k ) => (
									<tr key={ k }>
										<td style={ cell }>
											{ settingLabel( k ) }
											{ settingLabel( k ) !== k && (
												<div style={ { opacity: 0.55, fontSize: '11px', marginTop: '2px' } }><code>{ k }</code></div>
											) }
										</td>
										<td style={ cell }>{ renderValue( diff[ k ]?.from ) }</td>
										<td style={ cell }>{ renderValue( diff[ k ]?.to ) }</td>
									</tr>
								) ) }
							</tbody>
						</table>
					</div>
				</Container>
			) }

			{ notes.length > 0 && (
				<Container className="nxp-section-cover" direction="column" gap="md">
					<div className="nxp-title-label">{ __( 'Imported, but stored differently', 'nexter-extension' ) }</div>
					{ notes.map( ( n, i ) => (
						<Typography key={ `${ n.key }-${ i }` } variant="body-small" style={ { opacity: 0.85 } }>
							<strong>{ n.key }</strong>
							{ n.count ? ` · ${ n.count }` : '' }
							{ ' — ' }
							{ n.reason }
						</Typography>
					) ) }
				</Container>
			) }

			{ skipped.length > 0 && (
				<Container className="nxp-section-cover" direction="column" gap="md">
					<div className="nxp-title-label">{ __( 'Will be skipped', 'nexter-extension' ) }</div>
					{ skipped.map( ( s, i ) => (
						<Typography key={ `${ s.key }-${ i }` } variant="body-small" style={ { opacity: 0.85 } }>
							<strong>{ settingLabel( s.key ) }</strong>
							{ s.count ? ` · ${ s.count }` : '' }
							{ ' — ' }
							{ s.reason }
						</Typography>
					) ) }
				</Container>
			) }

			{ unknownKeys.length > 0 && (
				<Alert variant="warning">
					{ sprintfOne( /* translators: %s: product name */ __( 'These template variables have no %s equivalent and will be dropped rather than rendered as literal text:', 'nexter-extension' ), BRAND ) }
					{ ' ' }
					{ unknownKeys.map( ( k ) => `${ k } (${ unknown[ k ] })` ).join( ', ' ) }
				</Alert>
			) }
		</Container>
	);
}

/* ---------------------------------------------------------------------
 * Step 3 — progress
 * --------------------------------------------------------------------- */
function PhaseRow( { label, done, detail } ) {
	return (
		<Container justify="between" align="center" gap="md">
			<Typography variant="sm" className={ done ? 'nxp-m-0' : 'nxp-m-0 nxp-text-muted' }>
				{ done ? '✓ ' : '· ' }{ label }
			</Typography>
			<Typography variant="sm" className="nxp-text-muted nxp-m-0">
				{ detail || ( done ? __( 'Imported', 'nexter-extension' ) : __( 'Waiting', 'nexter-extension' ) ) }
			</Typography>
		</Container>
	);
}

function Progress( { totals, progress, categories = [], onCancel, cancelling } ) {
	// One-shot phases count as one unit each next to the per-object counts, so the headline
	// percentage moves from the very first slice instead of sitting at 0 until posts start.
	const wantSettings  = categories.includes( 'settings' );
	const wantRedirects = categories.includes( 'redirections' );
	const units = ( wantSettings ? 1 : 0 ) + ( wantRedirects ? 1 : 0 ) + ( totals.posts || 0 ) + ( totals.terms || 0 );
	const done  = ( progress.settingsDone ? 1 : 0 ) + ( progress.redirectionsDone ? 1 : 0 ) + ( progress.postsDone || 0 ) + ( progress.termsDone || 0 );
	const pct   = units > 0 ? Math.min( 100, Math.round( ( done / units ) * 100 ) ) : 0;
	const preparing = progress.phase === PHASE_START;

	return (
		<Container direction="column" gap="20">
			<Container className="nxp-section-cover" direction="column" gap="md">
				<Container justify="between" align="center" gap="md" wrap="wrap">
					<Container align="center" gap="md">
						<Spinner size="sm" />
						<Typography variant="body-small" style={ { fontWeight: 600 } }>{ progress.phase || PHASE_START }</Typography>
					</Container>
					<Container align="center" gap="md">
						{ progress.retries > 0 && (
							<Typography variant="sm" className="nxp-text-muted nxp-m-0">
								{ /* translators: %d: number of slices retried */ sprintfOne( __( '%d retried', 'nexter-extension' ), progress.retries ) }
							</Typography>
						) }
						<Typography variant="body-small" style={ { fontWeight: 600 } }>{ `${ pct }%` }</Typography>
					</Container>
				</Container>
				<ProgressBar value={ done } total={ units } />
				{ preparing && (
					<Typography variant="sm" className="nxp-text-muted nxp-m-0">
						{ __( 'Reading the other plugin\'s data and importing the global settings first. The first step can take a moment.', 'nexter-extension' ) }
					</Typography>
				) }
				{ wantSettings && <PhaseRow label={ __( 'Global settings', 'nexter-extension' ) } done={ !! progress.settingsDone } /> }
				{ wantRedirects && <PhaseRow label={ __( 'Redirections', 'nexter-extension' ) } done={ !! progress.redirectionsDone } /> }

				{ totals.posts > 0 && (
					<Container direction="column" gap="xs">
						<Container justify="between">
							<Typography variant="body-small">{ __( 'Posts', 'nexter-extension' ) }</Typography>
							<Typography variant="body-small">{ `${ progress.postsDone } / ${ totals.posts }` }</Typography>
						</Container>
						<ProgressBar value={ progress.postsDone } total={ totals.posts } />
					</Container>
				) }

				{ progress.kept > 0 && (
				<Typography variant="body-small" style={ { opacity: 0.8 } }>
					{ /* translators: 1: number of existing values kept, 2: product name */ sprintfArgs( _n( '%1$d of your own %2$s values was kept — the imported one was skipped', '%1$d of your own %2$s values were kept — the imported ones were skipped', progress.kept, 'nexter-extension' ), progress.kept, BRAND ) }
				</Typography>
			) }

			{ totals.terms > 0 && (
					<Container direction="column" gap="xs">
						<Container justify="between">
							<Typography variant="body-small">{ __( 'Terms', 'nexter-extension' ) }</Typography>
							<Typography variant="body-small">{ `${ progress.termsDone } / ${ totals.terms }` }</Typography>
						</Container>
						<ProgressBar value={ progress.termsDone } total={ totals.terms } />
					</Container>
				) }
			</Container>

			{ Array.isArray( progress.failed ) && progress.failed.length > 0 && (
				<Alert variant="warning">
					{ __( 'Some steps did not finish. The rest of the import is still running and the details are listed when it stops.', 'nexter-extension' ) }
				</Alert>
			) }

			<Alert variant="info">
				{ __( 'Safe to leave this page — each object is marked as it is imported, so resuming picks up where it stopped and never repeats work.', 'nexter-extension' ) }
			</Alert>

			<Container justify="end">
				<Button variant="secondary" onClick={ onCancel } disabled={ cancelling }>
					{ cancelling ? __( 'Stopping…', 'nexter-extension' ) : __( 'Stop after this batch', 'nexter-extension' ) }
				</Button>
			</Container>
		</Container>
	);
}

/* ---------------------------------------------------------------------
 * Step 4 — done
 * --------------------------------------------------------------------- */
function Done( { result, sourceLabel, pluginActive, onReset, onBack, onRetry, resetting, verification } ) {
	const failed = Array.isArray( result.failed ) ? result.failed : [];
	const parts = [];
	if ( result.settingsDone ) {
		parts.push( __( 'global settings', 'nexter-extension' ) );
	}
	if ( result.redirectionsDone ) {
		parts.push( __( 'redirections', 'nexter-extension' ) );
	}
	if ( result.postsDone ) {
		/* translators: %d: number of posts */
		parts.push( sprintfOne( _n( '%d post', '%d posts', result.postsDone, 'nexter-extension' ), result.postsDone ) );
	}
	if ( result.termsDone ) {
		/* translators: %d: number of terms */
		parts.push( sprintfOne( _n( '%d term', '%d terms', result.termsDone, 'nexter-extension' ), result.termsDone ) );
	}

	return (
		<Container direction="column" gap="20">
			<Alert variant={ result.stopped ? 'warning' : 'success' }>
				{ result.stopped
					? __( 'Import stopped. Nothing already imported was lost — start it again to continue from here.', 'nexter-extension' )
					: __( 'Import complete.', 'nexter-extension' ) }
				{ parts.length > 0 && ` ${ parts.join( ' · ' ) }` }
			</Alert>

			{ result.kept > 0 && (
				<Typography variant="body-small" style={ { opacity: 0.8 } }>
					{ /* translators: 1: number of existing values kept, 2: product name */ sprintfArgs( _n( '%1$d value you had already set in %2$s was left exactly as it was — the import skipped it rather than replacing your work.', '%1$d values you had already set in %2$s were left exactly as they were — the import skipped those rather than replacing your work.', result.kept, 'nexter-extension' ), result.kept, BRAND ) }
				</Typography>
			) }

			{ result.retries > 0 && (
				<Typography variant="body-small" style={ { opacity: 0.8 } }>
					{ /* translators: %d: number of slices retried */ sprintfOne( _n( '%d slice was retried after a temporary error and then succeeded.', '%d slices were retried after a temporary error and then succeeded.', result.retries, 'nexter-extension' ), result.retries ) }
				</Typography>
			) }

			{ failed.length > 0 && (
				<Container className="nxp-section-cover" direction="column" gap="md">
					<div className="nxp-title-label">{ __( 'Steps that did not finish', 'nexter-extension' ) }</div>
					<table style={ { borderCollapse: 'collapse', width: '100%' } }>
						<thead>
							<tr>
								<th style={ cellHead }>{ __( 'Step', 'nexter-extension' ) }</th>
								<th style={ cellHead }>{ __( 'Error', 'nexter-extension' ) }</th>
								<th style={ cellHead }>{ __( 'Attempts', 'nexter-extension' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ failed.map( ( f, i ) => (
								<tr key={ `${ f.phase }-${ i }` }>
									<td style={ cell }>{ f.phase }</td>
									<td style={ cell }>{ f.message }</td>
									<td style={ cell }>{ f.attempts }</td>
								</tr>
							) ) }
						</tbody>
					</table>
					<Typography variant="body-small" style={ { opacity: 0.8 } }>
						{ __( 'Retrying continues from where it stopped — everything already imported stays imported and is not written again.', 'nexter-extension' ) }
					</Typography>
					<Container gap="md" wrap="wrap">
						<Button variant="primary" onClick={ onRetry }>
							{ __( 'Retry the failed steps', 'nexter-extension' ) }
						</Button>
					</Container>
				</Container>
			) }

			{ verification && (
				<Alert variant={ verification.verified ? 'success' : 'warning' }>
					{ verificationMessage( verification ) }
				</Alert>
			) }

			{ pluginActive && (
				<Alert variant="warning">
					{ /* translators: %s: source plugin name */ sprintfOne(
						__( '%s is still active. Two SEO plugins output their own meta tags, so deactivate it once you have checked a few pages.', 'nexter-extension' ),
						sourceLabel
					) }
				</Alert>
			) }

			<Container className="nxp-section-cover" direction="column" gap="md">
				<div className="nxp-title-label">{ __( 'Import it again', 'nexter-extension' ) }</div>
				<Typography variant="body-small" style={ { opacity: 0.8 } }>
					{ __( 'Clears the per-object markers and removes the values this import wrote, so the whole source can be imported again and picks up anything that changed. Values you set yourself are kept, and the source plugin\'s own data is never touched.', 'nexter-extension' ) }
				</Typography>
				<Container gap="md" wrap="wrap">
					<Button variant="secondary" onClick={ onReset } loading={ resetting } disabled={ resetting }>
						{ __( 'Reset markers', 'nexter-extension' ) }
					</Button>
					<Button variant="secondary" onClick={ onBack }>
						{ __( 'Back to sources', 'nexter-extension' ) }
					</Button>
				</Container>
			</Container>
		</Container>
	);
}

/* ---------------------------------------------------------------------
 * helpers
 * --------------------------------------------------------------------- */
const cellHead = { border: '1px solid var(--nxp-color-border, #e3e7ee)', padding: '6px 9px', textAlign: 'left', background: 'var(--nxp-color-surface-alt, #eef1f5)' };
const cell = { border: '1px solid var(--nxp-color-border, #e3e7ee)', padding: '6px 9px', textAlign: 'left', verticalAlign: 'top', wordBreak: 'break-word' };

/* Single-placeholder replace. The bundle has no sprintf and %d/%s is all these strings use. */
function sprintfOne( template, value ) {
	return String( template ).replace( /%[ds]/, value );
}

/* Numbered placeholders (%1$d, %2$s), for the strings that carry a count and the brand name. */
function sprintfArgs( template, ...values ) {
	return String( template ).replace( /%(\d+)\$[ds]/g, ( match, index ) => values[ index - 1 ] );
}

/*
 * Plain-language names for the settings the preview lists.
 *
 * The table used to print the raw option key, so a non-technical user was asked to decide
 * whether a change to `noindex_taxonomies` was safe — which defeats the point of showing a
 * diff. The raw key is still rendered underneath for developers.
 */
const SETTING_LABELS = {
	meta_title_template: __( 'Post title template', 'nexter-extension' ),
	meta_description_template: __( 'Post description template', 'nexter-extension' ),
	archive_title_template: __( 'Archive title template', 'nexter-extension' ),
	archive_description_template: __( 'Archive description template', 'nexter-extension' ),
	home_title: __( 'Homepage title', 'nexter-extension' ),
	home_description: __( 'Homepage description', 'nexter-extension' ),
	home_og_title: __( 'Homepage social title', 'nexter-extension' ),
	home_og_description: __( 'Homepage social description', 'nexter-extension' ),
	home_og_image: __( 'Homepage social image', 'nexter-extension' ),
	noindex_post_types: __( 'Post types hidden from search engines', 'nexter-extension' ),
	noindex_taxonomies: __( 'Categories and tags hidden from search engines', 'nexter-extension' ),
	noindex_archives: __( 'Archives hidden from search engines', 'nexter-extension' ),
	nofollow_post_types: __( 'Post types whose links are not followed', 'nexter-extension' ),
	nofollow_taxonomies: __( 'Categories and tags whose links are not followed', 'nexter-extension' ),
	nofollow_archives: __( 'Archives whose links are not followed', 'nexter-extension' ),
	noarchive_post_types: __( 'Post types search engines may not cache', 'nexter-extension' ),
	noarchive_taxonomies: __( 'Categories and tags search engines may not cache', 'nexter-extension' ),
	noarchive_archives: __( 'Archives search engines may not cache', 'nexter-extension' ),
	disable_author_archives: __( 'Author archive pages turned off', 'nexter-extension' ),
	disable_date_archives: __( 'Date archive pages turned off', 'nexter-extension' ),
	redirect_attachment_pages: __( 'Attachment pages redirected to the file', 'nexter-extension' ),
	sitemap_include_images: __( 'Images included in the sitemap', 'nexter-extension' ),
	enable_xml_sitemap: __( 'XML sitemap enabled', 'nexter-extension' ),
	robots_txt_custom: __( 'Custom robots.txt rules', 'nexter-extension' ),
	default_social_image: __( 'Default social sharing image', 'nexter-extension' ),
	twitter_card_layout: __( 'X card layout', 'nexter-extension' ),
	facebook_page_url: __( 'Facebook page URL', 'nexter-extension' ),
	facebook_author_url: __( 'Facebook author URL', 'nexter-extension' ),
	twitter_site: __( 'X profile', 'nexter-extension' ),
	instagram_url: __( 'Instagram URL', 'nexter-extension' ),
	linkedin_url: __( 'LinkedIn URL', 'nexter-extension' ),
	youtube_url: __( 'YouTube URL', 'nexter-extension' ),
	pinterest_url: __( 'Pinterest URL', 'nexter-extension' ),
	tiktok_url: __( 'TikTok URL', 'nexter-extension' ),
	telegram_url: __( 'Telegram URL', 'nexter-extension' ),
	whatsapp_url: __( 'WhatsApp URL', 'nexter-extension' ),
	yelp_url: __( 'Yelp URL', 'nexter-extension' ),
	bluesky_url: __( 'Bluesky URL', 'nexter-extension' ),
	google_verification: __( 'Google site verification', 'nexter-extension' ),
	bing_verification: __( 'Bing site verification', 'nexter-extension' ),
	pinterest_verification: __( 'Pinterest site verification', 'nexter-extension' ),
	facebook_verification: __( 'Facebook site verification', 'nexter-extension' ),
};

/* The friendly name for a setting key, or the key itself when we have no name for it. */
function settingLabel( key ) {
	return SETTING_LABELS[ key ] || key;
}

/* One sentence for the verify step, in the right number. */
function verificationMessage( verification ) {
	const checked = Number( verification.checked ) || 0;
	if ( verification.verified ) {
		return sprintfArgs( /* translators: 1: number of values checked, 2: product name */ _n( 'Checked %1$d imported value — it is present in %2$s.', 'Checked %1$d imported values — every one of them is present in %2$s.', checked, 'nexter-extension' ), checked, BRAND );
	}
	const missing = Math.max( 0, checked - ( Number( verification.matched ) || 0 ) );
	/* A failure with nothing checked has no count to report — the server explains it instead. */
	if ( ! missing ) {
		return verification.reason || __( 'The import could not be verified.', 'nexter-extension' );
	}
	return sprintfArgs( /* translators: 1: number of values missing, 2: product name */ _n( '%1$d imported value is missing or different in %2$s. Open the affected post to check it.', '%1$d imported values are missing or different in %2$s. Open one of the affected posts to check it.', missing, 'nexter-extension' ), missing, BRAND );
}

function renderValue( v ) {
	if ( v === null || v === undefined || v === '' ) {
		return <span style={ { opacity: 0.5 } }>{ __( '(empty)', 'nexter-extension' ) }</span>;
	}
	if ( typeof v === 'boolean' ) {
		return v ? __( 'On', 'nexter-extension' ) : __( 'Off', 'nexter-extension' );
	}
	if ( typeof v === 'object' ) {
		// A settings value like noindex_post_types is a compact, space-less JSON blob with no
		// natural break points, so without the same truncation the string values get below, it
		// runs the table cell wide with no indication there is more to see.
		const json = JSON.stringify( v );
		const short = json.length > 90 ? `${ json.slice( 0, 90 ) }…` : json;
		return <code title={ json }>{ short }</code>;
	}
	const s = String( v );
	return s.length > 90 ? `${ s.slice( 0, 90 ) }…` : s;
}

/* ---------------------------------------------------------------------
 * section
 * --------------------------------------------------------------------- */
export default function SeoImport( { headingLabel } ) {
	const [ step, setStep ] = useState( 'detect' );
	const [ loading, setLoading ] = useState( true );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( null );
	const [ sources, setSources ] = useState( [] );
	const [ source, setSource ] = useState( null );
	const [ preview, setPreview ] = useState( null );
	const [ selected, setSelected ] = useState( [] );
	const [ totals, setTotals ] = useState( { posts: 0, terms: 0 } );
	const [ progress, setProgress ] = useState( { postsDone: 0, termsDone: 0, kept: 0, settingsDone: false, redirectionsDone: false, retries: 0, failed: [], phase: '' } );
	const [ result, setResult ] = useState( null );
	const [ verification, setVerification ] = useState( null );
	const [ cancelling, setCancelling ] = useState( false );
	const [ resetting, setResetting ] = useState( false );

	/* The run loop is async and the user can navigate away mid-import. */
	const alive = useRef( true );
	const cancelRef = useRef( false );
	useEffect( () => () => {
		alive.current = false;
	}, [] );

	const loadSources = useCallback( () => {
		setLoading( true );
		setError( null );
		detectImportSources()
			.then( ( res ) => {
				if ( ! alive.current ) {
					return;
				}
				setSources( Array.isArray( res?.sources ) ? res.sources : [] );
			} )
			.catch( ( e ) => alive.current && setError( e.message ) )
			.finally( () => alive.current && setLoading( false ) );
	}, [] );

	useEffect( loadSources, [ loadSources ] );

	const chooseSource = useCallback( ( slug ) => {
		setBusy( true );
		setError( null );
		setSource( slug );
		dryRunImport( slug )
			.then( ( res ) => {
				if ( ! alive.current ) {
					return;
				}
				setPreview( res );
				/* Default to every category that actually has something in it. */
				setSelected( CATEGORIES.filter( ( c ) => categoryCount( c.id, res?.counts ) > 0 ).map( ( c ) => c.id ) );
				setStep( 'preview' );
			} )
			.catch( ( e ) => alive.current && setError( e.message ) )
			.finally( () => alive.current && setBusy( false ) );
	}, [] );

	const toggleCategory = useCallback( ( id ) => {
		setSelected( ( prev ) => ( prev.includes( id ) ? prev.filter( ( x ) => x !== id ) : [ ...prev, id ] ) );
	}, [] );

	/* Ask for one slice at a time until the server says done. */
	const start = useCallback( async ( { retryFailed = false } = {} ) => {
		const counts = preview?.counts || {};
		const startTotals = {
			posts: selected.includes( 'postmeta' ) ? Number( counts.posts_remaining ) || 0 : 0,
			terms: selected.includes( 'termmeta' ) ? Number( counts.terms_remaining ) || 0 : 0,
		};
		const live = {
			postsDone: 0,
			termsDone: 0,
			kept: 0,
			settingsDone: false,
			redirectionsDone: false,
			retries: 0,
			failed: [],
			phase: PHASE_START,
		};

		setTotals( startTotals );
		setProgress( live );
		setError( null );
		setVerification( null );
		cancelRef.current = false;
		setCancelling( false );
		setStep( 'running' );

		// A slice that fails on a timeout or a lock held by a dying request is worth retrying;
		// a rejected request (bad source, no permission) never becomes valid by asking again.
		let attempt = 0;
		// Only the first call carries the retry flag; it clears the recorded failure counts so a
		// phase parked by its attempt budget gets another go.
		let clearFailures = retryFailed;
		const runSlice = async () => {
			for ( ;; ) {
				try {
					const res = await runImportBatch( source, selected, BATCH_SIZE, clearFailures );
					clearFailures = false;
					attempt = 0;
					return res;
				} catch ( e ) {
					const status = Number( e?.status ) || 0;
					const retryable = 0 === status || 409 === status || 429 === status || status >= 500;
					attempt += 1;
					if ( ! retryable || attempt >= RETRY_DELAYS.length ) {
						throw e;
					}
					live.retries += 1;
					// translators: %d: retry attempt number
					live.phase = sprintfOne( __( 'Retrying after an error (attempt %d)', 'nexter-extension' ), attempt + 1 );
					setProgress( { ...live } );
					await sleep( RETRY_DELAYS[ attempt ] );
					if ( ! alive.current || cancelRef.current ) {
						throw e;
					}
				}
			}
		};

		try {
			for ( ;; ) {
				const res = await runSlice();
				if ( ! alive.current ) {
					return;
				}

				const imported = res?.imported || {};
				if ( imported.settings ) {
					live.settingsDone = true;
				}
				if ( imported.redirections ) {
					live.redirectionsDone = true;
				}
				if ( imported.posts ) {
					live.postsDone += Number( imported.posts.imported ) || 0;
					live.kept += Number( imported.posts.kept_existing ) || 0;
				}
				if ( imported.terms ) {
					live.termsDone += Number( imported.terms.imported ) || 0;
					live.kept += Number( imported.terms.kept_existing ) || 0;
				}

				// The server reports which phases failed rather than throwing, so the run keeps
				// going and the failures are listed at the end instead of vanishing. Only this
				// run's failures count — res.errors is the persistent log and still holds
				// entries from earlier attempts that have since succeeded.
				live.failed = Object.values( res?.failed || {} );
				live.phase = phaseLabel( res, live );
				setProgress( { ...live } );

				if ( res?.done ) {
					live.phase = PHASE_VERIFY;
					setProgress( { ...live } );
					const check = await verifyImport( source, 50 ).catch( () => null );
					if ( ! alive.current ) {
						return;
					}
					setVerification( check );
					setResult( { ...live, stopped: false } );
					setStep( 'done' );
					return;
				}
				// A phase failed and there is nothing left to do about it here: stop rather than
				// spinning on a slice that will keep failing the same way.
				if ( live.failed.length && ! imported.posts && ! imported.terms ) {
					setResult( { ...live, stopped: true } );
					setStep( 'done' );
					return;
				}
				if ( cancelRef.current ) {
					setResult( { ...live, stopped: true } );
					setStep( 'done' );
					return;
				}
			}
		} catch ( e ) {
			if ( alive.current ) {
				// Whatever landed before the failure is already marked on the server, so show the
				// partial result and let the user resume — never send them back to square one.
				setError( e.message );
				setResult( { ...live, stopped: true } );
				setStep( 'done' );
			}
		}
	}, [ preview, selected, source ] );

	const cancel = useCallback( () => {
		cancelRef.current = true;
		setCancelling( true );
	}, [] );

	const resetSource = useCallback( ( slug ) => {
		setResetting( true );
		setError( null );
		resetImport( slug )
			.then( () => {
				if ( ! alive.current ) {
					return;
				}
				setStep( 'detect' );
				setPreview( null );
				setResult( null );
				loadSources();
			} )
			.catch( ( e ) => alive.current && setError( e.message ) )
			.finally( () => alive.current && setResetting( false ) );
	}, [ loadSources ] );

	const doReset = useCallback( () => resetSource( source ), [ resetSource, source ] );

	const backToSources = useCallback( () => {
		setStep( 'detect' );
		setPreview( null );
		setResult( null );
		loadSources();
	}, [ loadSources ] );

	const currentRow = sources.find( ( s ) => s.source === source ) || {};
	const detected = sources.filter( ( s ) => s.detected );

	// Same full-height loading card every other section shows while it fetches.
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
				<h3 className="nxp-subheading nxp-py-10">{ headingLabel || __( 'Migrate From Other SEO Plugins', 'nexter-extension' ) }</h3>
				{ 'preview' === step && (
					<Container gap="md" wrap="wrap">
						<Button variant="secondary" onClick={ backToSources }>{ __( 'Back', 'nexter-extension' ) }</Button>
						<Button variant="primary" onClick={ () => start() } disabled={ ! selected.length }>
							{ __( 'Start Import', 'nexter-extension' ) }
						</Button>
					</Container>
				) }
			</Container>

			{ error && <Alert variant="error">{ error }</Alert> }

			{ /* An import writes to the database and this screen has no undo, so say so before the button, not after. */ }
			{ 'preview' === step && (
				<Alert variant="warning">
					{ __( 'Back up your site before you start. The import writes directly to your database and cannot be undone from this screen.', 'nexter-extension' ) }
					{ ' ' }
					{ sprintfOne( /* translators: %s: product name */ __( 'Nothing you have already set in %s is overwritten, and the other plugin\'s own data is left untouched.', 'nexter-extension' ), BRAND ) }
				</Alert>
			) }

			<Container direction="column" gap="20" role="tabpanel">
				{ ! loading && 'detect' === step && (
					detected.length === 0 ? (
						<Container direction="column" gap="md" className="nxp-section-cover">
							<Alert variant="info">
								{ __( 'No data from Yoast SEO, Rank Math, SureRank or All in One SEO was found on this site, so there is nothing to import.', 'nexter-extension' ) }
							</Alert>
						</Container>
					) : (
						<Container direction="column" gap="md">
							<Container className="nxp-section-cover nxp-p-10">
								<Typography variant="sm" className="nxp-text-muted nxp-m-0">
									{ __( 'Your existing SEO data can be brought across. You will see exactly what changes before anything is written, and the other plugin\'s data is never deleted.', 'nexter-extension' ) }
								</Typography>
							</Container>
							{ detected.map( ( row ) => (
								<SourceCard key={ row.source } row={ row } onChoose={ chooseSource } onReset={ resetSource } busy={ busy } resetting={ resetting } />
							) ) }
						</Container>
					)
				) }

				{ ! loading && 'preview' === step && preview && (
					<Preview preview={ preview } selected={ selected } onToggle={ toggleCategory } />
				) }

				{ 'running' === step && (
					<Progress totals={ totals } progress={ progress } categories={ selected } onCancel={ cancel } cancelling={ cancelling } />
				) }

				{ 'done' === step && result && (
					<Done
						result={ result }
						sourceLabel={ currentRow.label || source }
						pluginActive={ !! currentRow?.counts?.plugin_active }
						onReset={ doReset }
						onBack={ backToSources }
						onRetry={ () => start( { retryFailed: true } ) }
						resetting={ resetting }
						verification={ verification }
					/>
				) }
			</Container>
		</Container>
	);
}
