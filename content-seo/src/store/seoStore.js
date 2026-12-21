/**
 * Content SEO – Redux slice for SEO panel state.
 * Same state pattern as content-fields (contentTypesSlice).
 *
 * @package Nexter_Extension
 * @since 4.6.0
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
	focusKeyword: '',
	seoScore: 0,
	seoChecklist: [],
	contentAnalysis: {},
	metaTitle: '',
	metaDescription: '',
	/** Resolved from global title/description templates when no post override exists. */
	defaultMetaTitle: '',
	defaultMetaDescription: '',
	/** Raw global templates from GET /seo/post (same as Content SEO settings); used when post meta is empty. */
	globalDefaults: {
		metaTitle: '',
		metaDescription: '',
		fbTitle: '',
		fbDescription: '',
		twTitle: '',
		twDescription: '',
		socialImage: '',
	},
	readabilityScore: 0,
	keywordDensity: 0,
	suggestions: [],
	loading: false,
	error: null,
	postId: 0,
	// Social & Advanced (on-page).
	fbTitle: '',
	fbDescription: '',
	fbImage: '',
	twTitle: '',
	twDescription: '',
	twImage: '',
	noindex: false,
	nofollow: false,
	noarchive: false,
	canonicalUrl: '',
	schemaType: '',
	/** Per-post schema: inherit global page-specific rows vs custom JSON stored in meta. */
	schemaPostCustom: false,
	schemaPostRows: [],
	schemaInheritedRows: [],
	schemaTypes: {},
	schemaVariables: {},
	schemaFieldDefinitions: {},
	/** Snapshot after last load/save (for dirty-field PATCH). */
	seoBaseline: null,
};

const seoSlice = createSlice( {
	name: 'seo',
	initialState,
	reducers: {
		setFocusKeyword: ( state, action ) => {
			state.focusKeyword = action.payload;
		},
		setSeoScore: ( state, action ) => {
			state.seoScore = action.payload;
		},
		setSeoChecklist: ( state, action ) => {
			state.seoChecklist = action.payload;
		},
		setContentAnalysis: ( state, action ) => {
			state.contentAnalysis = action.payload;
		},
		setMetaTitle: ( state, action ) => {
			state.metaTitle = action.payload;
		},
		setMetaDescription: ( state, action ) => {
			state.metaDescription = action.payload;
		},
		setReadabilityScore: ( state, action ) => {
			state.readabilityScore = action.payload;
		},
		setKeywordDensity: ( state, action ) => {
			state.keywordDensity = action.payload;
		},
		setSuggestions: ( state, action ) => {
			state.suggestions = action.payload;
		},
		setLoading: ( state, action ) => {
			state.loading = action.payload;
		},
		setError: ( state, action ) => {
			state.error = action.payload;
		},
		setPostId: ( state, action ) => {
			state.postId = action.payload;
		},
		setSeoData: ( state, action ) => {
			const p = action.payload;
			if ( p.focusKeyword !== undefined ) state.focusKeyword = p.focusKeyword;
			if ( p.seoScore !== undefined ) state.seoScore = p.seoScore;
			if ( p.seoChecklist !== undefined ) state.seoChecklist = p.seoChecklist;
			if ( p.contentAnalysis !== undefined ) state.contentAnalysis = p.contentAnalysis;
			if ( p.metaTitle !== undefined ) state.metaTitle = p.metaTitle;
			if ( p.metaDescription !== undefined ) state.metaDescription = p.metaDescription;
			if ( p.defaultMetaTitle !== undefined ) state.defaultMetaTitle = p.defaultMetaTitle;
			if ( p.defaultMetaDescription !== undefined ) state.defaultMetaDescription = p.defaultMetaDescription;
			if ( p.globalDefaults !== undefined ) {
				state.globalDefaults = {
					metaTitle: p.globalDefaults.metaTitle ?? '',
					metaDescription: p.globalDefaults.metaDescription ?? '',
					fbTitle: p.globalDefaults.fbTitle ?? '',
					fbDescription: p.globalDefaults.fbDescription ?? '',
					twTitle: p.globalDefaults.twTitle ?? '',
					twDescription: p.globalDefaults.twDescription ?? '',
					socialImage: p.globalDefaults.socialImage ?? '',
				};
			}
			if ( p.readabilityScore !== undefined ) state.readabilityScore = p.readabilityScore;
			if ( p.keywordDensity !== undefined ) state.keywordDensity = p.keywordDensity;
			if ( p.suggestions !== undefined ) state.suggestions = p.suggestions;
			if ( p.fb_title !== undefined ) state.fbTitle = p.fb_title;
			if ( p.fb_description !== undefined ) state.fbDescription = p.fb_description;
			if ( p.fb_image !== undefined ) state.fbImage = p.fb_image;
			if ( p.tw_title !== undefined ) state.twTitle = p.tw_title;
			if ( p.tw_description !== undefined ) state.twDescription = p.tw_description;
			if ( p.tw_image !== undefined ) state.twImage = p.tw_image;
			if ( p.noindex !== undefined ) state.noindex = p.noindex;
			if ( p.nofollow !== undefined ) state.nofollow = p.nofollow;
			if ( p.noarchive !== undefined ) state.noarchive = p.noarchive;
			if ( p.canonical_url !== undefined ) state.canonicalUrl = p.canonical_url;
			if ( p.schema_type !== undefined ) state.schemaType = p.schema_type;
			if ( p.schemaPostCustom !== undefined ) state.schemaPostCustom = p.schemaPostCustom;
			if ( p.schemaPostRows !== undefined ) state.schemaPostRows = p.schemaPostRows;
			if ( p.schemaInheritedRows !== undefined ) state.schemaInheritedRows = p.schemaInheritedRows;
			if ( p.schemaTypes !== undefined ) state.schemaTypes = p.schemaTypes;
			if ( p.schemaVariables !== undefined ) state.schemaVariables = p.schemaVariables;
			if ( p.schemaFieldDefinitions !== undefined ) state.schemaFieldDefinitions = p.schemaFieldDefinitions;
		},
		setSeoBaseline: ( state, action ) => {
			state.seoBaseline = action.payload;
		},
	},
} );

export const {
	setFocusKeyword,
	setSeoScore,
	setSeoChecklist,
	setContentAnalysis,
	setMetaTitle,
	setMetaDescription,
	setReadabilityScore,
	setKeywordDensity,
	setSuggestions,
	setLoading,
	setError,
	setPostId,
	setSeoData,
	setSeoBaseline,
} = seoSlice.actions;

export default seoSlice.reducer;
