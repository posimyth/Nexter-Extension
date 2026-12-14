/**
 * Plain-language names for the settings the migration preview lists, so the
 * reader decides on "Homepage title" rather than on `home_title`.
 */
import { __ } from '@wordpress/i18n';

export const SETTING_LABELS = {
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

export const settingLabel = ( key ) => SETTING_LABELS[ key ] || key;
