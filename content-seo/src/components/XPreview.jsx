/**
 * Content SEO – X (Twitter) link preview card.
 * Supports Summary and Summary Large Image layouts.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import React from 'react';
import { __ } from '../utils/i18n';
import { Container, Typography, Field } from 'nexter-ui-component';

const ImagePlaceholder = () => (
	<span className="nxp-text-faint">
		<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
			<circle cx="8.5" cy="8.5" r="1.5" />
			<polyline points="21 15 16 10 5 21" />
		</svg>
	</span>
);

export default function XPreview( {
	image,
	fallbackImage,
	domain,
	title,
	description,
	handle,
	cardLayout = 'summary_large_image',
} ) {
	const imgSrc = image || fallbackImage || '';
	const displayHandle = handle || '@username';
	const displayDate = new Date().toLocaleDateString( 'en-US', { month: 'short', day: 'numeric' } );
	const isLargeImage = cardLayout === 'summary_large_image';

	const ImageBlock = () => (
		<div
			className="nxp-bg-muted nxp-relative nxp-overflow-hidden nxp-flex-center"
			style={ isLargeImage
				? { width: '100%', aspectRatio: '1.91 / 1' }
				: { width: 120, minWidth: 120, alignSelf: 'stretch' }
			}
		>
			{ imgSrc ? (
				<img src={ imgSrc } alt="" style={ { width: '100%', height: '100%', objectFit: 'cover' } } />
			) : (
				<ImagePlaceholder />
			) }
			{ isLargeImage && (
				<span
					className="nxp-absolute nxp-truncate nxp-text-white nxp-px-12 nxp-py-4 nxp-rounded-sm"
					style={ { left: 8, bottom: 8, maxWidth: '92%', background: 'rgba(0,0,0,.72)' } }
				>
					{ title || __( 'Page title', 'nexter-extension' ) }
				</span>
			) }
		</div>
	);

	const ContentBlock = () => (
		<Container direction="column" gap="xs" className="nxp-p-12" style={ { flex: 1, minWidth: 0 } }>
			{ domain && (
				<Typography variant="md" className="nxp-text-muted">{ domain }</Typography>
			) }
			<Typography variant="body" className="nxp-weight-medium nxp-m-0" clamp={ 2 }>
				{ title || __( 'Page title', 'nexter-extension' ) }
			</Typography>
			<Typography variant="md" className="nxp-text-muted nxp-m-0" clamp={ 2 }>
				{ description || __( 'Meta description will appear here.', 'nexter-extension' ) }
			</Typography>
		</Container>
	);

	return (
		<Container direction="column" gap="sm" style={{ maxWidth: '600px'}}>
			<Field label={ __( 'X Preview', 'nexter-extension' ) }>
				<Container
					direction="column"
					gap="xs"
					className="nxp-border nxp-rounded-md nxp-p-12"
					style={ { fontFamily: 'Helvetica, Arial, sans-serif' } }
				>
					{ /* Header: avatar + name/handle/date */ }
					<Container gap="sm" align="start">
						<span
							className="nxp-bg-muted nxp-text-faint nxp-flex-center"
							style={ { width: 40, minWidth: 40, height: 40, borderRadius: '50%' } }
						>
							<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
								<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
							</svg>
						</span>
						<Container direction="column" gap="xs" style={ { flex: 1, minWidth: 0 } }>
							<Container gap="xs" align="center" wrap="wrap">
								<Typography className="nxp-typo--body nxp-weight-medium nxp-m-0">
									{ __( 'Name', 'nexter-extension' ) }
								</Typography>
								<span aria-label="Verified" style={ { display: 'inline-flex' } }>
									<svg width="18" height="18" viewBox="0 0 24 24" fill="#1d9bf0" aria-hidden="true">
										<path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.25 1.336.25 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.074-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
									</svg>
								</span>
								<Typography className="nxp-typo--md nxp-text-muted">
									{ displayHandle } · { displayDate }
								</Typography>
							</Container>
							{ isLargeImage && (
								<div className="nxp-m-0 nxp-title-label nxp-weight-regular">
									{ title || __( 'Sample Post Title', 'nexter-extension' ) }
								</div>
							) }
						</Container>
					</Container>

					{ /* Link card */ }
					<div
						className={ `nxp-border nxp-overflow-hidden${ isLargeImage ? ' nxp-rounded-md' : ' nxp-flex nxp-rounded-lg' }` }
						style={{ marginLeft: '46px'}}
					>
						{ isLargeImage ? (
							<>
								<ImageBlock />
								<div  className="nxp-flex nxp-body nxp-px-12 nxp-py-8">
									<b>{ __( 'Page URL: ', 'nexter-extension' ) }</b>{ domain || 'example.com' }
								</div>
							</>
						) : (
							<>
								<ImageBlock />
								<ContentBlock />
							</>
						) }
					</div>
				</Container>
			</Field>
		</Container>
	);
}
