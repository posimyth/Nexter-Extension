/**
 * The SEO REST client, shared with the SEO editor panel.
 *
 * It lives in content-seo/ because the post editor's SEO sidebar uses the same
 * calls; the dashboard imports it from there rather than keeping a copy that
 * could drift. It reads nxtContentSeoConfig, which the dashboard page localises
 * (see Nexter_Content_SeoRank::get_app_config()).
 */
export * from 'nxt-content-seo/api/settingsApi';
export { SAVE_TOAST_EVENT } from 'nxt-content-seo/utils/saveToast';
