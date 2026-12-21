/**
 * Resolve SEO template strings (%key%) with live block-editor post data for MetaPreview.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

/**
 * UI-09 — Format a permalink URL for the SERP / Google preview the way real
 * search results display it: host followed by chevron-separated path segments.
 *
 *   https://example.com/2026/04/24/hello-world/
 *     → "example.com › 2026 › 04 › 24 › hello-world"
 *   http://localhost:8881/?p=42
 *     → "localhost:8881"
 *
 * Falls back to the raw input when URL parsing fails (e.g. a non-string or a
 * relative path), so the preview never breaks.
 *
 * @param {string} url
 * @returns {string}
 */
export function formatSerpUrl( url ) {
	if ( ! url || typeof url !== 'string' ) {
		return '';
	}
	try {
		const u = new URL( url );
		// Use host (which already includes the port) so localhost:8881 stays readable.
		const host = u.host;
		const segments = ( u.pathname || '' )
			.split( '/' )
			.map( ( s ) => s.trim() )
			.filter( Boolean )
			.map( ( s ) => {
				try {
					return decodeURIComponent( s );
				} catch {
					return s;
				}
			} );
		if ( segments.length === 0 ) {
			return host;
		}
		return [ host, ...segments ].join( ' › ' );
	} catch {
		// Not a fully-qualified URL — return the original string so callers
		// can still render something rather than a blank line.
		return url;
	}
}

/**
 * Escape text for safe HTML display in preview.
 *
 * @param {string} s
 * @returns {string}
 */
export function escapeHtmlPreview( s ) {
	if ( s == null || s === '' ) {
		return '';
	}
	const str = String( s );
	return str
		.replace( /&/g, '&amp;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' )
		.replace( /"/g, '&quot;' );
}

function stripTags( html ) {
	if ( ! html || typeof html !== 'string' ) {
		return '';
	}
	return html.replace( /<[^>]+>/g, ' ' ).replace( /\s+/g, ' ' ).trim();
}

function wpTrimWords( text, numWords = 25 ) {
	const words = stripTags( text ).split( /\s+/ ).filter( Boolean );
	if ( words.length <= numWords ) {
		return words.join( ' ' );
	}
	return words.slice( 0, numWords ).join( ' ' ) + '…';
}

/**
 * Read current editor + site values for variable replacement.
 *
 * @param {number} [postIdHint] Redux post id (fallback if editor not ready).
 * @returns {Record<string, string>}
 */
export function getLivePreviewValues( postIdHint ) {
	const out = {
		post_title: '',
		title: '',
		site_name: '',
		tagline: '',
		post_excerpt: '',
		post_content: '',
		post_url: '',
		featured_image_url: '',
		date_published: '',
		date_modified: '',
		post_author_name: '',
		term_title: '',
		term_description: '',
		current_date: '',
		current_day: '',
		current_month: '',
		current_year: '',
		current_time: '',
		organization_name: '',
		organization_logo: '',
		organization_url: '',
	};

	const cfg = typeof nxtContentSeoConfig !== 'undefined' ? nxtContentSeoConfig : {};
	if ( cfg.context === 'term' && typeof document !== 'undefined' ) {
		if ( typeof wp !== 'undefined' && wp.data ) {
			const coreSel = wp.data.select( 'core' );
			const site = coreSel.getEntityRecord( 'root', 'site' );
			if ( site ) {
				out.site_name = site.title || '';
				out.tagline = site.description || '';
			}
		}
		out.organization_name = out.site_name;
		out.organization_url = typeof window !== 'undefined' ? window.location.origin : '';
		const nameEl = document.getElementById( 'name' );
		const descEl = document.getElementById( 'description' );
		const name = nameEl && 'value' in nameEl ? String( nameEl.value ) : '';
		const rawDesc = descEl && 'value' in descEl ? String( descEl.value ) : '';
		out.term_title = name;
		out.term_description = stripTags( rawDesc );
		out.post_title = name;
		out.title = name;
		out.post_excerpt = wpTrimWords( stripTags( rawDesc ), 25 );
		out.post_content = stripTags( rawDesc );
		out.post_url = cfg.termArchiveUrl || '';
		const now = new Date();
		out.current_date = now.toLocaleDateString();
		out.current_day = String( now.getDate() );
		out.current_month = String( now.getMonth() + 1 );
		out.current_year = String( now.getFullYear() );
		out.current_time = now.toLocaleTimeString();
		return out;
	}

	if ( typeof wp === 'undefined' || ! wp.data ) {
		return out;
	}

	const coreSel = wp.data.select('core');
	const site = coreSel.getEntityRecord('root', 'site');

	out.site_name = site?.title || '';
	out.tagline = site?.description || '';
	out.organization_name = out.site_name;
	out.organization_url = typeof window !== 'undefined' ? window.location.origin : '';

	const editor = wp.data.select( 'core/editor' );
	const core = wp.data.select( 'core' );
	if ( ! editor || ! editor.getCurrentPostId ) {
		return out;
	}

	const pid = editor.getCurrentPostId();
	const ptype = editor.getCurrentPostType?.() || 'post';
	const title = editor.getEditedPostAttribute?.( 'title' ) ?? '';
	const excerpt = editor.getEditedPostAttribute?.( 'excerpt' ) ?? '';
	let rawContent = '';
	if ( typeof editor.getEditedPostContent === 'function' ) {
		rawContent = editor.getEditedPostContent() || '';
	} else {
		rawContent = editor.getEditedPostAttribute?.( 'content' ) ?? '';
	}

	out.post_title = title;
	out.title = title;
	out.post_excerpt = excerpt || wpTrimWords( rawContent, 30 );
	out.post_content = stripTags( rawContent );

	let link = '';
	if ( typeof editor.getPermalink === 'function' ) {
		link = editor.getPermalink() || '';
	}
	if ( ! link && core && pid && ptype ) {
		const rec = core.getEntityRecord?.( 'postType', ptype, pid );
		link = rec?.link || '';
	}
	out.post_url = link;

	// Featured image, so the Social tab preview matches what get_post_social_image() actually
	// picks on the front end when no per-post Facebook/X image override is set.
	const featuredMediaId = editor.getEditedPostAttribute?.( 'featured_media' ) || 0;
	if ( featuredMediaId && core?.getMedia ) {
		const media = core.getMedia( featuredMediaId );
		const src = media?.media_details?.sizes?.large?.source_url || media?.source_url || '';
		if ( src ) {
			out.featured_image_url = src;
		}
	}

	const post = editor.getCurrentPost?.();
	if ( post ) {
		const d = post.date || post.date_gmt;
		if ( d ) {
			try {
				const dt = new Date( d );
				out.date_published = dt.toLocaleDateString();
				out.date_modified = ( post.modified && new Date( post.modified ).toLocaleDateString() ) || out.date_published;
			} catch ( e ) {
				// ignore
			}
		}
		const authorId = post.author;
		if ( authorId && core?.getEntityRecord ) {
			const user = core.getEntityRecord( 'root', 'user', authorId );
			if ( user?.name ) {
				out.post_author_name = user.name;
			}
		}
	}

	const now = new Date();
	out.current_date = now.toLocaleDateString();
	out.current_day = String( now.getDate() );
	out.current_month = String( now.getMonth() + 1 );
	out.current_year = String( now.getFullYear() );
	out.current_time = now.toLocaleTimeString();

	if ( postIdHint && ! out.post_url && core && ptype ) {
		const rec = core.getEntityRecord?.( 'postType', ptype, postIdHint );
		if ( rec?.link ) {
			out.post_url = rec.link;
		}
	}

	return out;
}

/**
 * Permalink when live resolver could not build a link (uses correct post type).
 *
 * @param {number} postId
 * @returns {string}
 */
export function getEditorPermalinkFallback( postId ) {
	if ( ! postId || typeof wp === 'undefined' || ! wp.data ) {
		return '';
	}
	const core = wp.data.select( 'core' );
	const editor = wp.data.select( 'core/editor' );
	if ( ! core?.getEntityRecord ) {
		return '';
	}
	const pt = typeof editor?.getCurrentPostType === 'function' ? editor.getCurrentPostType() : 'post';
	const rec = core.getEntityRecord( 'postType', pt, postId );
	return rec?.link || '';
}

const VAR_ALIASES = {
	title: 'post_title',
	term_title: 'term_title',
	term_description: 'term_description',
};

/**
 * Replace %key% tokens using live values; unknown keys left unchanged.
 *
 * @param {string} template
 * @param {Record<string, string>} values
 * @returns {string}
 */
export function resolveSeoTemplateLive( template, values ) {
	if ( ! template || typeof template !== 'string' ) {
		return '';
	}
	return template.replace( /%([\w-]+)%/g, ( full, key ) => {
		const k = key.toLowerCase();
		const mapped = VAR_ALIASES[ k ] || k;
		const v = values[ mapped ];
		if ( v !== undefined && v !== null ) {
			return String( v );
		}
		return full;
	} );
}

/**
 * @param {string} str
 * @returns {boolean}
 */
export function templateHasVariables( str ) {
	return typeof str === 'string' && /%[\w-]+%/.test( str );
}
