/**
 * Content SEO – Facebook link preview card + Sharing Debugger shortcut.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */
import React from 'react';
import { __ } from '../utils/i18n';
import { getEditorPermalinkFallback } from '../utils/seoPreviewResolve';
import { Container, Typography, Button, Field } from 'nexter-ui-component';

const FB_DEBUG_BASE = 'https://developers.facebook.com/tools/debug/?q=';

const DebugIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 12 12" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M5.45.5c-2.23.004-3.398.059-4.145.805C.5 2.111.5 3.407.5 6s0 3.889.805 4.695c.806.805 2.102.805 4.694.805s3.89 0 4.695-.806c.746-.746.8-1.914.804-4.144M11.229.803l-5.81 5.844m5.81-5.844C10.927.501 8.893.53 8.463.535m2.766.268c.302.302.273 2.339.267 2.77"/></svg>
);

/** Opens Meta Sharing Debugger with the current post URL in a new tab. */
function FacebookSharingDebuggerButton( { postUrl, postId } ) {
	const pageUrl = postUrl || getEditorPermalinkFallback( postId );
	const disabled = ! pageUrl;

	return (
		<Button
			variant="ghost"
			size="sm"
			icon
			href={ pageUrl ? `${ FB_DEBUG_BASE }${ encodeURIComponent( pageUrl ) }` : undefined }
			target="_blank"
			disabled={ disabled }
			className="nxp-text-primary nxp-absolute nxp-bg-default"
			style={ { top: 8, right: 8, zIndex: 1 } }
			aria-label={ __( 'Open Facebook Sharing Debugger for this page in a new tab', 'nexter-extension' ) }
			title={ __( 'Facebook Sharing Debugger — debug Open Graph tags for this URL', 'nexter-extension' ) }
		>
			<DebugIcon />
		</Button>
	);
}

export default function FacebookPreview( {
	image,
	fallbackImage,
	domain,
	title,
	description,
	postUrl,
	postId,
} ) {
	const imgSrc = image || fallbackImage || '';

	return (
		<Container direction="column" gap="sm" style={{ maxWidth: '600px'}}>
			<Field label={ __( 'Facebook Preview', 'nexter-extension' ) }>
			<div className="nxp-border nxp-rounded-md nxp-relative nxp-overflow-hidden" style={{ fontFamily: 'Arial, sans-serif' }}>
				<FacebookSharingDebuggerButton postUrl={ postUrl } postId={ postId } />
				<div
					className="nxp-bg-muted"
					style={ { width: '100%', aspectRatio: '1.91 / 1', display: 'flex', alignItems: 'center', justifyContent: 'center' } }
				>
					{ imgSrc ? (
						<img src={ imgSrc } alt="" style={ { width: '100%', height: '100%', objectFit: 'cover' } } />
					) : (
						<span className="nxp-text-faint">
							<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
								<rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
								<circle cx="8.5" cy="8.5" r="1.5" />
								<polyline points="21 15 16 10 5 21" />
							</svg>
						</span>
					) }
				</div>

				<Container
					direction="column"
					gap="xs"
					className="nxp-p-12"
				>
					{ domain && (
						<div className="nxp-body">
							<b>{ __( 'Page URL: ', 'nexter-extension' ) }</b>{ domain }
						</div>
					) }
					<p className={ `nxp-m-0 nxp-subheading nxp-weight-medium`}>
						{ title || __( 'Page title', 'nexter-extension' ) }
					</p>
					<Typography variant="sm" className="nxp-text-muted nxp-m-0" clamp={ 2 }>
						{ description || __( 'Meta description will appear here.', 'nexter-extension' ) }
					</Typography>
				</Container>
			</div>
			</Field>
		</Container>
	);
}
