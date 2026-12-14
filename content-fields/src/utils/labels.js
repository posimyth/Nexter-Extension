/**
 * Shared label / key helpers for the Content Types forms.
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { __, sprintf } from '@wordpress/i18n';

// Mirrors the server's reserved list (Admin_Logic::reserved_keys): core types/taxonomies + public query vars.
const RESERVED_KEYS = new Set( ( 'post page attachment revision category post_tag post_format link_category nav_menu nav_menu_item custom_css customize_changeset oembed_cache user_request wp_block page_template wp_template wp_template_part wp_navigation wp_global_styles wp_font_family wp_font_face wp_theme wp_template_part_area wp_pattern_category nxt_builder nxt_content_types attachment_id author author_name calendar cat category__and category__in category__not_in category_name comments_per_page comments_popup cpage date day embed error exact feed fields hour m minute monthnum more name nopaging offset order orderby p page_id paged pagename pb perm post__in post__not_in post_mime_type post_status post_type posts posts_per_archive_page posts_per_page preview robots rest_route s search second sentence showposts static status subpost subpost_id tag tag__and tag__in tag__not_in tag_id tag_slug__and tag_slug__in taxonomy tb term terms theme title type types w withcomments withoutcomments year' ).split( ' ' ) );

/**
 * Inline message when a post type / taxonomy key is reserved by WordPress, else ''.
 *
 * @param {string} kind 'cpt' or 'taxonomy'.
 * @param {string} key  Key as typed.
 * @return {string}
 */
export function reservedKeyMessage( kind, key ) {
	const k = ( key || '' ).trim();
	if ( ! k || ! RESERVED_KEYS.has( k ) ) return '';
	return 'taxonomy' === kind
		? sprintf( /* translators: %s: reserved taxonomy key */ __( '"%s" is reserved by WordPress and cannot be used as a taxonomy key.', 'nexter-extension' ), k )
		: sprintf( /* translators: %s: reserved post type key */ __( '"%s" is reserved by WordPress and cannot be used as a post type key.', 'nexter-extension' ), k );
}

/** Naive English singular guess from a plural label ("Movies" -> "Movie"); '' when unsure. */
export function guessSingular( plural ) {
	const text = sanitizeLabelText( plural );
	if ( text.length > 3 && /ies$/i.test( text ) ) return text.slice( 0, -3 ) + ( /IES$/.test( text ) ? 'Y' : 'y' );
	if ( /(sses|xes|ches|shes)$/i.test( text ) ) return text.slice( 0, -2 );
	if ( /[^s]s$/i.test( text ) ) return text.slice( 0, -1 );
	return '';
}

/** Trim, collapse whitespace, strip angle brackets (avoids HTML injection in labels). */
export function sanitizeLabelText( raw ) {
	if ( raw == null ) return '';
	let text = String( raw );
	text = text.replace( /[<>]/g, '' );
	text = text.replace( /\s+/g, ' ' );
	return text.trim();
}

/**
 * Generate a WordPress-compatible key from a label.
 * Lowercase, spaces → dashes, restricted charset, collapse/trim dashes, clamp length.
 *
 * @param {string}  label
 * @param {Object}  [opts]
 * @param {number}  [opts.max=32]          Max length (CPT key = 20, taxonomy key = 32).
 * @param {boolean} [opts.allowDigits=true] CPT keys historically disallow digits.
 * @returns {string}
 */
export function labelToKey( label, { max = 32, allowDigits = true } = {} ) {
	if ( ! label || typeof label !== 'string' ) return '';
	let key = label.toLowerCase().trim();
	key = key.replace( /\s+/g, '-' );
	key = key.replace( allowDigits ? /[^a-z0-9_-]/g : /[^a-z_-]/g, '' );
	key = key.replace( /-+/g, '-' ).replace( /^-|-$/g, '' );
	return key.slice( 0, max );
}

/** Custom Post Type labels from singular + plural base values (register_post_type defaults). */
export function generateCptLabels( singularRaw, pluralRaw ) {
	const singular = sanitizeLabelText( singularRaw );
	const plural = sanitizeLabelText( pluralRaw );
	if ( ! singular && ! plural ) return {};

	const s = singular || plural || __( 'Item', 'nexter-extension' );
	const p = plural || singular || __( 'Items', 'nexter-extension' );
	const sl = s.toLowerCase();

	return {
		menu_name: p,
		name_admin_bar: s,
		add_new: __( 'Add New', 'nexter-extension' ),
		/* translators: %s: singular name */
		add_new_item: sprintf( __( 'Add New %s', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		new_item: sprintf( __( 'New %s', 'nexter-extension' ), s ),
		/* translators: %s: item name */
		edit_item: sprintf( __( 'Edit %s', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		update_item: sprintf( __( 'Update %s', 'nexter-extension' ), s ),
		/* translators: %s: singular or plural name of the content type */
		view_item: sprintf( __( 'View %s', 'nexter-extension' ), s ),
		/* translators: %s: singular or plural name of the content type */
		view_items: sprintf( __( 'View %s', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		search_items: sprintf( __( 'Search %s', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		not_found: sprintf( __( 'No %s found.', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		not_found_in_trash: sprintf( __( 'No %s found in Trash.', 'nexter-extension' ), p ),
		/* translators: %s: singular name */
		parent_item: sprintf( __( 'Parent %s', 'nexter-extension' ), s ),
		/* translators: %s: plural name */
		all_items: sprintf( __( 'All %s', 'nexter-extension' ), p ),
		/* translators: %s: singular or plural name of the content type */
		archives: sprintf( __( '%s Archives', 'nexter-extension' ), s ),
		/* translators: %s: singular or plural name of the content type */
		attributes: sprintf( __( '%s Attributes', 'nexter-extension' ), s ),
		/* translators: %s: singular name, lowercase */
		insert_into_item: sprintf( __( 'Insert into %s', 'nexter-extension' ), sl ),
		/* translators: %s: singular name, lowercase */
		uploaded_to_this_item: sprintf( __( 'Uploaded to this %s', 'nexter-extension' ), sl ),
		/* translators: %s: singular name */
		featured_image: sprintf( __( '%s Featured Image', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		set_featured_image: sprintf( __( 'Set %s Featured Image', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		remove_featured_image: sprintf( __( 'Remove %s Featured Image', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		use_featured_image: sprintf( __( 'Use as %s Featured Image', 'nexter-extension' ), s ),
		/* translators: %s: plural name */
		items_list: sprintf( __( '%s List', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		items_list_navigation: sprintf( __( '%s List Navigation', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		filter_items_list: sprintf( __( 'Filter %s List', 'nexter-extension' ), p ),
	};
}

/** Taxonomy labels from singular + plural base values (register_taxonomy defaults). */
export function generateTaxonomyLabels( singularRaw, pluralRaw ) {
	const singular = sanitizeLabelText( singularRaw );
	const plural = sanitizeLabelText( pluralRaw );
	if ( ! singular && ! plural ) return {};

	const s = singular || plural || __( 'Item', 'nexter-extension' );
	const p = plural || singular || __( 'Items', 'nexter-extension' );

	return {
		/* translators: %s: plural name */
		all_items: sprintf( __( 'All %s', 'nexter-extension' ), p ),
		/* translators: %s: singular name */
		parent_item: sprintf( __( 'Parent %s', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		parent_item_colon: sprintf( __( 'Parent %s:', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		new_item_name: sprintf( __( 'New %s Name', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		add_new_item: sprintf( __( 'Add New %s', 'nexter-extension' ), s ),
		/* translators: %s: item name */
		edit_item: sprintf( __( 'Edit %s', 'nexter-extension' ), s ),
		/* translators: %s: singular name */
		update_item: sprintf( __( 'Update %s', 'nexter-extension' ), s ),
		/* translators: %s: singular or plural name of the content type */
		view_item: sprintf( __( 'View %s', 'nexter-extension' ), s ),
		separate_items_with_commas: __( 'Separate items with commas', 'nexter-extension' ),
		add_or_remove_items: __( 'Add or remove items', 'nexter-extension' ),
		choose_from_most_used: __( 'Choose from the most used items', 'nexter-extension' ),
		popular_items: __( 'Popular Items', 'nexter-extension' ),
		/* translators: %s: plural name */
		search_items: sprintf( __( 'Search %s', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		not_found: sprintf( __( 'No %s found.', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		no_terms: sprintf( __( 'No %s', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		items_list: sprintf( __( '%s list', 'nexter-extension' ), p ),
		/* translators: %s: plural name */
		items_list_navigation: sprintf( __( '%s list navigation', 'nexter-extension' ), p ),
	};
}
