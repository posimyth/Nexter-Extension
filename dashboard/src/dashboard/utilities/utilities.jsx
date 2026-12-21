import React, { useState, useEffect, Fragment, useRef  } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './utilities.scss';
import { __, sprintf } from '@wordpress/i18n';
import { nxtdash_save_data, extraOptionsSave, nxtReplaceBtnClick, nxtAdobeFontGet, nxtRegenerateThumb, nxtdash_save_simplefont, nxtdash_save_variablefont } from '../../apicall';
import ProNotice from '../pro-model/pro-notice';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import { Button, Checkbox, Container, CopyInput, Dropdown, Field, FilePick, Input, Progress, RadioGroup, Segmented, Spinner, Textarea, Toggle, ToggleGrid, Tooltip } from '../../components/nx-controls';
import { NxPanelGroup, NxPanelRow } from '../../components/nx-panel';
import { NxIcon } from '../../components/nx-ui-icons';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import { iconFor } from '../../components/nx-icons';

let proAct = (nxtext_ajax_object?.dashData?.activePlan) ? true : false;
let extensionInstall = (nxtext_ajax_object?.dashData?.extensioninstall) ? true : false;
const plugin_url = nxtext_ajax_object?.nxtex_url || '';

var SettingData = [
    {
        key: 'adobe-font',
        name: __('Adobe Fonts', 'nexter-extension'),
        popDesc: __('Connect your Adobe Typekit project ID to use Adobe fonts on your website.', 'nexter-extension'),
        formField: { key: 'adobe-font', label: __('Project ID', 'nexter-extension') },
        doclink: 'https://nexterwp.com/help/nexter-extension/adobe-fonts-extra-options/'
    },
    {
        key: 'custom-upload-font',
        name: __('Custom Fonts Upload', 'nexter-extension'),
        popDesc: __('Upload your custom fonts and use them on your website to give a unique look to your website.', 'nexter-extension'),
        formField: { key: 'custom-upload-font', label: __('adobe scan', 'nexter-extension') },
        doclink: 'https://nexterwp.com/help/nexter-extension/custom-fonts-upload-extra-options/'
    },
    {
        key: 'smtp-email',
        name: __('SMTP Email', 'nexter-extension'),
        popDesc: __('Use Google SMTP or a Custom SMTP to ensure your site’s emails are delivered to inboxes reliably.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/help/nexter-extension/setup-smtp-in-wordpress/',
        formField: { key: 'smtp-email', label: __('SMTP Email', 'nexter-extension') },
        isBeta : true,
    },
    {
        key: 'wp-replace-url',
        name: __('Replace URL & Text', 'nexter-extension'),
        popDesc: __('Easily find and replace URL or text on your website. Useful when moving your site from one domain to another or just moving from http:// to https:// or going from www. to a non www. URL.', 'nexter-extension'),
        formField: { key: 'wp-replace-url', label: __('URL/Text', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/change-url-in-a-wordpress-website/'
    },
    {
        key: 'wp-duplicate-post',
        name: __('Duplicate Post', 'nexter-extension'),
        popDesc: __('This will add a duplicate button to the post, page, custom post types that you can use to duplicate the same.', 'nexter-extension'),
        formField: { key: 'wp-duplicate-post', label: __('Duplicate Post', 'nexter-extension') },
        doclink: 'https://nexterwp.com/docs/duplicate-post-pages-cpt-products-at-bulk-in-wordpress/'
    },
    {
        key: 'regenerate-thumbnails',
        name: __('Regenerate Thumbnails', 'nexter-extension'),
        popDesc: __('Easily regenerate various sizes of image thumbnails at once or individually. This can be useful if image thumbnails are not showing properly on your website.', 'nexter-extension'),
        formField: { key: 'regenerate-thumbnails', label: __('Enter API Key', 'nexter-extension') },
        doclink : 'https://nexterwp.com/docs/regenerate-thumbnails-in-wordpress/'
    },
    {
        key: 'media-replacement',
        name: __('Replace Media', 'nexter-extension'),
        popDesc: __('Replace any existing media file without changing its URL, ID, or file name—perfect for updating images or documents without breaking links.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/replace-media-files-in-wordpress/',
        isPro : true,
        popshow : false,
        showSetting : false,
    },
    {
        key: 'content-post-order',
        name: __('Content Post Order', 'nexter-extension'),
        popDesc: __('Enable a custom order for your posts, pages, or media—perfect for manual sorting or organizing content just the way you want it.', 'nexter-extension'),
        formField: { key: 'content-post-order', label: __('Content Post Order', 'nexter-extension') },
        doclink : 'https://nexterwp.com/docs/reorder-posts-in-wordpress/',
    },
    {
        key: 'taxonomy-order',
        name: __('Taxonomy (Term) Order', 'nexter-extension'),
        popDesc: __('Easily order taxonomy terms (categories, tags or custom taxonomies) to control their display order in both wp-admin and the frontend.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/order-taxonomy-terms-in-wordpress/',
        formField: { key: 'taxonomy-order', label: __('Taxonomy (Term) Order', 'nexter-extension') },
        isPro : true,
        popshow : true,
        showSetting : false,
        isNew : true,
    },
    {
        key: 'disable-gutenberg',
        name: __('Disable Gutenberg', 'nexter-extension'),
        popDesc: __('Turn off the Gutenberg block editor for posts, pages, or both, perfect for those who prefer Classic Editor or use a page builder.', 'nexter-extension'),
        formField: { key: 'disable-gutenberg', label: __('Disable Gutenberg', 'nexter-extension') },
        doclink : 'https://nexterwp.com/docs/disable-gutenberg/',
    },
    {
        key: 'local-user-avatar',
        name: __('Custom User Avatar', 'nexter-extension'),
        popDesc: __('Allow users to set their profile picture by choosing any image from the Media Library—no need for a Gravatar account.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/add-custom-user-avatar-in-wordpress/',
        showSetting : false,
        isPro : true,
    },
    {
        key: 'public-preview-drafts',
        name: __('Public Preview for Drafts', 'nexter-extension'),
        popDesc: __('Enable a temporary public link for your draft content. Let others view unpublished posts/pages before they\'re live. Great for collecting feedback or client approval.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/enable-public-preview-for-unpublished-wordpress-posts/',
        formField: { key: 'public-preview-drafts', label: __('Public Preview for Drafts', 'nexter-extension') },
        isPro : true,
        popshow : true,
        showSetting : false,
    },
    {
        key: 'redirect-404-page',
        name: __('Redirect 404', 'nexter-extension'),
        popDesc: nxtext_ajax_object.pro ? __('When someone visits a broken 404 page or missing link on your site, this setting will send 301 redirect them to the page you choose.','nexter-extension') : __('301 (permanent) redirect to the homepage for all 404 (not found) pages.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/redirect-404-error-page-in-wordpress/',
        formField: { key: 'redirect-404-page', label: __('Redirect 404', 'nexter-extension') },
        isFreemium : true,
        popshow : true,
        showSetting : false,
    },
    {
        key: 'rollback-manager',
        name: __('Rollback Manager', 'nexter-extension'),
        popDesc: __('Easily switch back to restore a plugin or theme to its earlier version in just one click if something breaks after an update.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/rollback-theme-plugin-in-wordpress/',
        formField: { key: 'rollback-manager', label: __('Rollback Manager', 'nexter-extension') },
        showSetting : false
    },
    {
        key: 'view-admin-role',
        name: __('Admin Role Switcher', 'nexter-extension'),
        popDesc: __('View admin pages and the site as a non-administrator user to test and manage user role experiences.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/view-admin-pages-site-as-non-administrator-in-wordpress/',
        formField: { key: 'view-admin-role', label: __('Admin Role Switcher', 'nexter-extension') },
        isNew : true,
    },
    {
        key: 'wp-debug-mode',
        name: __('WP Debug Mode', 'nexter-extension'),
        popDesc: __('Enable Debug Mode to get detailed error logs and developer warnings, making it easier to troubleshoot and fix issues.', 'nexter-extension'),
        doclink : 'https://nexterwp.com/docs/enable-debug-mode-in-wordpress/',
        formField: { key: 'wp-debug-mode', label: __('WP Debug Mode', 'nexter-extension') },
        showSetting : false,
        isNew : true,
    },
];

const canOpenSettings = (setting) => (
    setting.popDesc &&
    (setting.showSetting !== false ||
        (setting.popshow === true && nxtext_ajax_object.pro && (setting.isFreemium || setting.isPro)))
);

var regen_thumbneils = nxtext_ajax_object?.dashData?.intermediateImgSize;
var disable_image_size = nxtext_ajax_object?.dashData?.nxtDisableImg || [];
var get_post_list = nxtext_ajax_object?.dashData?.post_list || [];
var get_taxonomy_list = nxtext_ajax_object?.dashData?.taxonomy_list || [];

var duplicate_post_status = {
    "same": __('Same as Original', 'nexter-extension'),
    "draft": __('Draft', 'nexter-extension'),
    "publish": __('Published', 'nexter-extension'),
    "pending": __('Pending', 'nexter-extension'),
    "private": __('Private', 'nexter-extension')
};

var variation_list = {
    "100": __('Thin 100', 'nexter-extension'),
    "200": __('Extra Light 200', 'nexter-extension'),
    "300": __('Light 300', 'nexter-extension'),
    "400": __('Regular 400', 'nexter-extension'),
    "500": __('Medium 500', 'nexter-extension'),
    "600": __('Semi-Bold 600', 'nexter-extension'),
    "700": __('Bold 700', 'nexter-extension'),
    "800": __('Extra-Bold 800', 'nexter-extension'),
    "900": __('Bolder 900', 'nexter-extension'),
    "100i": __('Thin 100 Italic', 'nexter-extension'),
    "200i": __('Extra Light 200 Italic', 'nexter-extension'),
    "300i": __('Light 300 Italic', 'nexter-extension'),
    "400i": __('Regular 400 Italic', 'nexter-extension'),
    "500i": __('Medium 500 Italic', 'nexter-extension'),
    "600i": __('Semi-Bold 600 Italic', 'nexter-extension'),
    "700i": __('Bold 700 Italic', 'nexter-extension'),
    "800i": __('Extra-Bold 800 Italic', 'nexter-extension'),
    "900i": __('Bolder 900 Italic', 'nexter-extension')
};

var variable_list = {
    'regular': __('Regular', 'nexter-extension'),
    'italic': __('Italic', 'nexter-extension')
};

const Settings = () => {
    const [enabledSettings, setEnabledSettings] = useState(() => {
        const extraSettings = nxtext_ajax_object?.dashData?.nxtExtra || {};
    
        // Initialize the settings object
        const defaultSettings = {
            'adobe-font': { 
                switch: (extraSettings['adobe-font'] && extraSettings['adobe-font'].switch) ? extraSettings['adobe-font'].switch : false,
                values: {

                }
            },
            'wp-duplicate-post': { 
                switch: (extraSettings['wp-duplicate-post'] && extraSettings['wp-duplicate-post'].switch) ? extraSettings['wp-duplicate-post'].switch : false,
                values: {
                    'nxt-duppost-access': 'all_users',
                    'nxt-duppost-author': 'current_author',
                    'nxt-duppost-date': 'original_date',
                    'nxt-duplicate-postfix': 'Copy',
                    'nxt-duplicate-slug': 'copy',
                    'nxt-duppost-status': 'same'
                }
            },
            'custom-upload-font' : {
                switch: (extraSettings['custom-upload-font'] && extraSettings['custom-upload-font'].switch) ? extraSettings['custom-upload-font'].switch : false,
                values: []
            },
            'wp-replace-url' : {
                switch: (extraSettings['wp-replace-url'] && extraSettings['wp-replace-url'].switch) ? extraSettings['wp-replace-url'].switch : false,
            },
            'regenerate-thumbnails' : {
                switch: (extraSettings['regenerate-thumbnails'] && extraSettings['regenerate-thumbnails'].switch) ? extraSettings['regenerate-thumbnails'].switch : false,
            },
            'media-replacement' : {
                switch: (extraSettings['media-replacement'] && extraSettings['media-replacement'].switch) ? extraSettings['media-replacement'].switch : false,
            },
            'content-post-order' : {
                switch: (extraSettings['content-post-order'] && extraSettings['content-post-order'].switch) ? extraSettings['content-post-order'].switch : false,
                values: []
            },
            'disable-gutenberg' : {
                switch: (extraSettings['disable-gutenberg'] && extraSettings['disable-gutenberg'].switch) ? extraSettings['disable-gutenberg'].switch : false,
                values: {
                    'type'           : 'only-on',
                    'posts'          : [],
                    'frontend_style' : false,
                }
            },
            'local-user-avatar' : {
                switch: (extraSettings['local-user-avatar'] && extraSettings['local-user-avatar'].switch) ? extraSettings['local-user-avatar'].switch : false,
            },
            'rollback-manager' : {
                switch: (extraSettings['rollback-manager'] && extraSettings['rollback-manager'].switch) ? extraSettings['rollback-manager'].switch : false,
            },
            'view-admin-role' : {
                switch: (extraSettings['view-admin-role'] && extraSettings['view-admin-role'].switch) ? extraSettings['view-admin-role'].switch : false,
            },
            'public-preview-drafts' : {
                switch: (extraSettings['public-preview-drafts'] && extraSettings['public-preview-drafts'].switch) ? extraSettings['public-preview-drafts'].switch : false,
                values: {
                    posts : [],
                    days : 3
                }
            },
            'redirect-404-page' : {
                switch: (extraSettings['redirect-404-page'] && extraSettings['redirect-404-page'].switch) ? extraSettings['redirect-404-page'].switch : false,
                values: ''
            },
            'wp-debug-mode' : {
                switch: (extraSettings['wp-debug-mode'] && extraSettings['wp-debug-mode'].switch) ? extraSettings['wp-debug-mode'].switch : false
            },
            'taxonomy-order' :{
                switch: (extraSettings['taxonomy-order'] && extraSettings['taxonomy-order'].switch) ? extraSettings['taxonomy-order'].switch : false,
                values: {
                    taxonomy : [],
                }
            },
            'smtp-email' : {
                switch: (extraSettings['smtp-email'] && extraSettings['smtp-email'].switch) ? extraSettings['smtp-email'].switch : false,
                values: {
                    'type' : 'gmail',
                    'gclient_id' : '',
                    'gsecret_key' : '',
                    'custom' : {
                        host: '',
                        port: '',
                        encryption: 'none',
                        autoTLS: true,
                        auth: true,
                        username: '',
                        password: '',
                        from_email: '',
                        from_name : ''
                    }
                }
            },
        };
    
        // Check if keys are present and merge with defaults
        if (!extraSettings['adobe-font'] || !extraSettings['adobe-font']['values']) {
            extraSettings['adobe-font'] = defaultSettings['adobe-font'];
        }
        if (!extraSettings['wp-duplicate-post'] || !extraSettings['wp-duplicate-post']['values']) {
            extraSettings['wp-duplicate-post'] = defaultSettings['wp-duplicate-post'];
        }
        if (!extraSettings['custom-upload-font'] || !extraSettings['custom-upload-font']['values']) {
            extraSettings['custom-upload-font'] = defaultSettings['custom-upload-font'];
        }
        if (!extraSettings['wp-replace-url']) {
            extraSettings['wp-replace-url'] = defaultSettings['wp-replace-url'];
        }
        if (!extraSettings['regenerate-thumbnails']) {
            extraSettings['regenerate-thumbnails'] = defaultSettings['regenerate-thumbnails'];
        }
        if (!extraSettings['media-replacement']) {
            extraSettings['media-replacement'] = defaultSettings['media-replacement'];
        }
        if (!extraSettings['content-post-order']) {
            extraSettings['content-post-order'] = defaultSettings['content-post-order'];
        }
        if (!extraSettings['disable-gutenberg']) {
            extraSettings['disable-gutenberg'] = defaultSettings['disable-gutenberg'];
        }
        if (!extraSettings['local-user-avatar']) {
            extraSettings['local-user-avatar'] = defaultSettings['local-user-avatar'];
        }
        if (!extraSettings['rollback-manager']) {
            extraSettings['rollback-manager'] = defaultSettings['rollback-manager'];
        }
        if (!extraSettings['view-admin-role']) {
            extraSettings['view-admin-role'] = defaultSettings['view-admin-role'];
        }
        if (!extraSettings['public-preview-drafts']) {
            extraSettings['public-preview-drafts'] = defaultSettings['public-preview-drafts'];
        }
        if (!extraSettings['redirect-404-page']) {
            extraSettings['redirect-404-page'] = defaultSettings['redirect-404-page'];
        }
        if (!extraSettings['taxonomy-order']) {
            extraSettings['taxonomy-order'] = defaultSettings['taxonomy-order'];
        }
        if (!extraSettings['smtp-email'] || !extraSettings['smtp-email']['values']) {
            extraSettings['smtp-email'] = defaultSettings['smtp-email'];
        }
        if (!extraSettings['wp-debug-mode']) {
            extraSettings['wp-debug-mode'] = defaultSettings['wp-debug-mode'];
        }
        return {
            ...extraSettings,
        };
    });

    const [message, setMessage] = useState('');
    const [msgType, setMsgType] = useState('');
    const [isError, setIsError] = useState(false);
    const [isGProcess, setGProcess] = useState('');
    const [isCProcess, setCProcess] = useState('');
    const [sendMailProcess, setSendMailProcess] = useState('');
    const [sendMailTo, setSendMailTo] = useState('');
    const popupRef = useRef(null);
    const intervalRef = useRef(null);
    
    const [wpTables, setWpTables] = useState({});
    const [isLoadingTables, setIsLoadingTables] = useState(false);

    const [replaceFind, setReplaceFind] = useState( false );
    const [replaceorelse, setReplaceorElse] = useState('');
    const [processReplace, setProcessReplace] = useState( false );
    const [replaceMsg, setReplaceMsg] = useState( '' );

    const defaultReplaceOpt = {
        'wp-replace-url': {
            'from': '',
            'to': '',
            'case': 'no',
            'guid': 'no',
            'tables': [],
            'limit': 2000
        }
    };

    const [replaceOpt, setReplaceOpt] = useState(defaultReplaceOpt);
    
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [isPopupProVisible, setIsPopupProVisible] = useState(false);
    const [isPopupExtensionInstall, setIsPopupExtensionInstall] = useState(false);
    const [popupData, setPopupData] = useState(null);
    const [popupInputValue, setPopupInputValue] = useState({});
    const [extType, setExtType] = useState('');
    const [disabledRegenSizes, setDisabledRegenSizes] = useState([...disable_image_size]);
    // Live regeneration state; null until the user starts a run.
    const [regenProgress, setRegenProgress] = useState(null);
    const regenStopRef = useRef(false);
    const regenAbortRef = useRef(null);
    const { field: urlField } = useParams();
    const navigate = useNavigate();
    /* Enabling a feature routes to /<screen>/<key>, which opens its settings.
       Remember WHICH field was auto-opened (as Security does), not merely
       that one was: a one-time flag opened only the first feature switched on,
       now that the screen stays mounted between those routes. Cleared when
       the route leaves the field, so off-then-on opens it again. */
    const autoOpenedField = useRef(null);

    useEffect(() => {
        if (!urlField) {
            autoOpenedField.current = null;
            return;
        }
        if (autoOpenedField.current === urlField) return;
        const switchOn = enabledSettings[urlField]?.switch === true;
        if (!switchOn) return;
        const data = SettingData.find((item) => item.key === urlField);
        if (data && data.showSetting!=false) {
            autoOpenedField.current = urlField;
            handleOpenPopup(data);
        }
    }, [urlField, enabledSettings[urlField]?.switch]);

    const [simpleFont, setSimpleFont] = useState(false);
    const [simpleFontEdit, setSimpleFontEdit] = useState(false);
    const [simpleList, setSimpleList] = useState({});
    const [simpleDefList, setSimpleDefList] = useState({});
    const [editFontSId, setEditFontSId] = useState('');
    const [editFontVId, setEditFontVId] = useState('');
    const [variableFont, setVariableFont] = useState(false);
    const [variableFontEdit, setVariableFontEdit] = useState(false);
    const [selectedPostStatus, setSelectedPostStatus] = useState(enabledSettings['wp-duplicate-post']?.values?.['nxt-duppost-status'] || 'same');

    const [defaultSimple, setDefaultSimple] = useState('');
    const [simpleUniId, setSimpleUniId] = useState('');

    const [defaultVariable, setDefaultVariable] = useState('');
    const [VariableUniId, setVariableUniId] = useState('');

    const [isContentDisabled, setIsContentDisabled] = useState(true);
   
    const generateUniqueId = () => {
        return Math.random().toString(36).substr(2, 6);
    };

    const openFontUploader = (key, fontType, type) => {
        const fontUploader = window.wp.media({
            title: __('Select or Upload Font File', 'nexter-extension'),
            button: {
                text: __('Use this file', 'nexter-extension'),
            },
            library: {
                type: ['font/woff2', 'font/ttf', 'font/otf', 'font/woff', 'application/x-font-ttf'], // Restrict to .woff2 and .ttf
            },
            multiple: false,
        });

        fontUploader.on('select', () => {
            const attachment = fontUploader.state().get('selection').first().toJSON();
            if( fontType == 'simple'){
                if(type == 'edit'){
                    const updateSimpleList = { ...simpleList }
                    updateSimpleList[key].filename = attachment.filename
                    updateSimpleList[key].id = attachment.id
                    setSimpleList(updateSimpleList)
                }else{
                    const updateSimpleList = { ...simpleDefList }
                    updateSimpleList[key].filename = attachment.filename
                    updateSimpleList[key].id = attachment.id
                    setSimpleDefList(updateSimpleList)
                    if (simpleUniId && defaultSimple && defaultSimple[simpleUniId]?.simplefont) {
                        setDefaultSimple((prev) => {
                            if (!prev?.[simpleUniId]?.simplefont) {
                                return prev;
                            }
                            return {
                                ...prev,
                                [simpleUniId]: {
                                    ...prev[simpleUniId],
                                    simplefont: {
                                        ...prev[simpleUniId].simplefont,
                                        lists: { ...updateSimpleList },
                                    },
                                },
                            };
                        });
                    }
                }
            }else{
                if(type == 'edit'){
                    setVariableList(editFontVId, key, attachment)
                }else{
                    const updatedSettings = { ...defaultVariable };
                    defaultVariable[VariableUniId].variablefont.lists[key].filename = attachment.filename;
                    defaultVariable[VariableUniId].variablefont.lists[key].id = attachment.id;
                    setDefaultVariable(updatedSettings);
                }
            }
        });

        wp.media.frame.on('upload:complete', function() {
            fontUploader.state().get('library').observeChanges();
        });
        fontUploader.on('open',() => {
            const library = fontUploader.state().get('library');
            library.props.set('type', ['font/woff2', 'font/ttf','font/otf', 'font/woff','application/x-font-ttf']);
            library.props.set('orderby', 'date');
            library.props.set('order', 'DESC');
            library.more().then(() => {
                library.observeChanges();
            });
        });
        fontUploader.open();
    };
    
    const handleFontUpload = () => {
        let total = (enabledSettings['custom-upload-font']?.values?.length ?? 0) || 0;
        if(proAct || (!proAct && total < 5)){
            setSimpleFont(true);
            if(!defaultSimple && !simpleUniId){
                const uniId = generateUniqueId();
                setSimpleUniId(uniId)
                const defaultSimF = { 
                    [uniId] : { 
                        "simplefont": {
                            "font_name": "Simple Font",
                            "lists": {
                                [generateUniqueId()]: {
                                    "id": '',
                                    "filename": "",
                                    "variation": "400"
                                },
                            }
                        },
                        "variablefont": ""
                    }
                };
                setDefaultSimple(defaultSimF);
                let list = defaultSimF[uniId].simplefont?.lists;
                setSimpleDefList(list)
            }
            setIsContentDisabled(false);
        }else{
            alert(__('Upgrade to Pro for more than 5 Custom Fonts!', 'nexter-extension'));
        }

    };
    const handleSFontEdit = (id) => {
        let getData = getFontData(id);
        let list = getData?.simplefont?.lists
        setSimpleList(list)
        setSimpleFontEdit(true);
        setEditFontSId(id);
        setIsContentDisabled(false);
    };

    const handleVFontEdit = (id) => {
        setVariableFontEdit(true);
        setEditFontVId(id);
        setIsContentDisabled(false);
    };

    const handleFontDelete = (e, id) =>{

        let confirma = '';

        confirma = confirm(__('Are you sure you want to remove this font? This action cannot be undone.', 'nexter-extension'));

        if(confirma){
            const updatedSettings = { ...enabledSettings };    
            updatedSettings['custom-upload-font'].values = updatedSettings['custom-upload-font'].values.filter(item => !item.hasOwnProperty(id));    
            setEnabledSettings(updatedSettings);
            handlePopupSave(e);
        }
    }

    const handleVarFontUpload = () => {
        let total = (enabledSettings['custom-upload-font']?.values?.length ?? 0) || 0;
        if(proAct || (!proAct && total < 5)){
            setVariableFont(true);
            if(!defaultVariable && !VariableUniId){
                const uniId = generateUniqueId();
                setVariableUniId(uniId)
                const defaultVarF = { 
                    [uniId] : { 
                        "simplefont": "",
                        "variablefont": {
                            "font_name": "Variable Font",
                            "lists": {
                                "regular": {
                                    "id": "",
                                    "filename": ""
                                },
                                "italic": {
                                    "id": "",
                                    "filename": ""
                                }
                            }
                        },
                    }
                };

                setDefaultVariable(defaultVarF);
            }
            setIsContentDisabled(false);
        }else{
            alert(__('Upgrade to Pro for more than 5 Custom Fonts!', 'nexter-extension'));
        }
    };

    const handleBack = () => {
        setSimpleFont(false);
        setSimpleFontEdit(false);
        setEditFontSId('');
        setVariableFont(false);
        setVariableFontEdit(false);
        setIsContentDisabled(true);
    };
    const handleCheckboxChange = (e, key, opt) => {
        const updateSwitch = { ...enabledSettings }
        updateSwitch[key]['switch'] = e.target.checked
        setEnabledSettings(updateSwitch)
        extraOptionsSave(e, key, opt)
        if (e.target.checked) {
            navigate(`/utilities/${key}`, { replace: true });
        } else if (urlField === key) {
            navigate('/utilities', { replace: true });
        }
    };

    const adobeFontGet = () => {
        let settings = enabledSettings['adobe-font'].values;

        if (!settings || !settings.fonts || settings.fonts.length === 0) {
            return null;
        }
        const renderFontVariant = (variations) => {
            if (!variations || variations.length === 0) return '';
        
            return variations.map((variation) => {
              let formattedVariation = '';
              if (variation[0] === 'n') {
                formattedVariation = parseInt(variation.replace('n', '')) * 100;
                if (formattedVariation === 400) {
                  formattedVariation = 'Regular';
                }
              } else {
                formattedVariation = parseInt(variation.replace('i', '')) * 100 + ' italic';
              }
              return formattedVariation;
            }).join(', ');
        };
        return (
            <NxPanelGroup title={__('Fonts in this project', 'nexter-extension')}>
                {settings.fonts.filter((val) => val && val.name).map((val, key) => (
                    <NxPanelRow
                        key={key}
                        label={val.name}
                        description={sprintf(
                            /* translators: %s: comma-separated font weights */
                            __('Variations: %s', 'nexter-extension'),
                            renderFontVariant(val.variations) || '-'
                        )}
                    />
                ))}
            </NxPanelGroup>
        );
    }

    useEffect(() => {

        const handleEscapeKey = (event) => {
            if (event.key === 'Escape') {
                setIsPopupVisible(false);
                setPopupData(null);
                setPopupInputValue({});
            }
        };

        document.addEventListener('keydown', handleEscapeKey);

        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, []);
    const handleKeyDown = (event) => {
        if((event.metaKey && event.key === 'a') || (event.ctrlKey && event.key === 'a')) {
            event.preventDefault();
            Object.entries(wpTables).map(([id, name]) => {
                const updatedSettings = { ...replaceOpt };
                const index = updatedSettings['wp-replace-url']['tables'].indexOf(id);
                if (index === -1) {
                    updatedSettings['wp-replace-url']['tables'].push(id);
                }
                setReplaceOpt(updatedSettings);
            })
        }
    };

    const fetchWpTables = async () => {
        if (Object.keys(wpTables).length > 0) {
            return;
        }
        
        setIsLoadingTables(true);
        
        try {
            const formData = new FormData();
            formData.append('action', 'nexter_get_replace_url_tables');
            formData.append('nexter_nonce', nexter_admin_config.ajax_nonce);
            
            const response = await fetch(nxtext_ajax_object?.ajax_url, {
                method: 'POST',
                body: formData,
            });
            
            const result = await response.json();
            
            if (result.success && result.data.tables) {
                setWpTables(result.data.tables);
            }
        } catch (error) {
            //console.error('Error fetching tables:', error);
        } finally {
            setIsLoadingTables(false);
        }
    };

    const handleOpenPopup = (data) => {
        /* Always open on the panel's own first screen, never on a font
           form left open in another panel. */
        handleBack();
        setReplaceorElse(data.key);
        setExtType(data.key);
        setPopupData(data);
        const initialPopupInputValue = {};
        Object.keys(data.formField).forEach(key => {
            initialPopupInputValue[key] = enabledSettings[key] || '';
        });
        setPopupInputValue(initialPopupInputValue);
        setIsPopupVisible(true);
        // Fetch tables data when Replace URL popup opens
        if (data.key === 'wp-replace-url') {
            fetchWpTables();
        }
    };

    const handleClosePopup = () => {
        // Drop any finished run so reopening the popup does not show a stale result.
        regenStopRef.current = true;
        setRegenProgress(null);
        handleBack();
        setIsPopupVisible(false);
        setPopupData(null);
        setPopupInputValue({});
    };

    const replaceButtonClick = async (e, fieldKey) => {
        const getID = fieldKey || popupData?.key || 'wp-replace-url';
        if (popupData) {
            setEnabledSettings((prevState) => ({
                ...prevState,
                ...popupInputValue,
            }));

            let replaceData = replaceOpt[getID]
            setReplaceMsg('');
            setProcessReplace(true);
            if (!replaceData.from || !replaceData.from) {
                setReplaceMsg('Please Enter Old URL/Text.');
                setProcessReplace(false);
                return;
            }
            if (!replaceData.to || !replaceData.to) {
                setReplaceMsg('Please Enter New URL/Text.');
                setProcessReplace(false);
                return;
            }
            if (!replaceData.tables || !replaceData.tables.length) {
                setReplaceMsg('Select any table before replace');
                setProcessReplace(false);
                return;
            }

            const formData = new FormData();
            formData.append('extension_type', getID);
            formData.append('action', 'nxt_replace_url');
            Object.entries(replaceOpt[getID]).forEach(([key, value]) => {
                if(key == 'tables'){
                    formData.append(key, JSON.stringify(value));
                }else{
                    formData.append(key, value);
                }
            });
            
            formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
                    
            // handleClosePopup();
            await nxtReplaceBtnClick(e, formData, setReplaceFind, 'replace')
            setProcessReplace(false);
        }
    };

    const handlePopupSave = async (e, fieldKey) => {
        if(simpleFont && validateDefaultSimple(defaultSimple, false)){
            const updatedSettings = { ...enabledSettings };    
            updatedSettings['custom-upload-font'].values.push(defaultSimple);    
            setEnabledSettings(updatedSettings);
        }else if(variableFont && validateDefaultVariable(defaultVariable, false)){
            const updatedSettings = { ...enabledSettings };    
            updatedSettings['custom-upload-font'].values.push(defaultVariable);    
            setEnabledSettings(updatedSettings);
        }

        const getID = fieldKey || popupData?.key;
        if (popupData && getID) {
            setEnabledSettings((prevState) => ({
                ...prevState,
                ...popupInputValue,
            }));

            const formData = new FormData();

            if(getID != 'wp-replace-url' && getID != 'adobe-font' && getID != 'regenerate-thumbnails'){
                formData.append('action', 'nexter_ext_save_data');
            }
            formData.append('extension_type', getID);
            if(getID == 'wp-duplicate-post'){
                formData.append('wpDupPostSet', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'content-post-order'){
                formData.append('post_types', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'disable-gutenberg'){
                formData.append('disable_gutenberg_posts', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'public-preview-drafts'){
                formData.append('preview_drafts', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'taxonomy-order'){
                formData.append('taxonomy_order', JSON.stringify(enabledSettings[getID].values)); 
            }else if(getID == 'redirect-404-page'){
                formData.append('redirect_404', enabledSettings[getID].values); 
            }else if(getID == 'wp-replace-url'){
                formData.append('action', 'nxt_replace_confirm_url');
                Object.entries(replaceOpt[getID]).forEach(([key, value]) => {
                    if(key == 'tables'){
                        formData.append(key, JSON.stringify(value));
                    }else{
                        formData.append(key, value);
                    }
                });
            }else if(getID == 'custom-upload-font'){
                formData.append('fonts', JSON.stringify(enabledSettings[getID].values));
            }else if(getID == 'adobe-font'){
                formData.append('action', 'nexter_ext_save_adobe_font_data');
                formData.append('project_id', enabledSettings[getID].values.project_id);
            }else if(getID == 'regenerate-thumbnails'){
                formData.append('action', 'nexter_regenerate_image_thumbnails');

                let joinedValues = Object.keys(regen_thumbneils).filter(item => !disabledRegenSizes.includes(regen_thumbneils[item])).map(item => regen_thumbneils[item]).join(',');
                                
                formData.append('image_sizes_to_be_generated', joinedValues);
            }else if(getID == 'smtp-email'){
                formData.append('smtpEmail', JSON.stringify(enabledSettings[getID].values));
            }
            
            formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
                    
            if(getID != 'wp-replace-url' && getID != 'adobe-font' && getID != 'regenerate-thumbnails' && getID != 'custom-upload-font'){
                await nxtdash_save_data(e, formData)
                
                setTimeout(() => {
                    handleClosePopup();    
                }, 300);
            }else if(getID == 'wp-replace-url'){
                nxtReplaceBtnClick(e, formData, setReplaceFind, 'confirm');
                setReplaceOpt(defaultReplaceOpt)
                setReplaceFind(false)
            }else if(getID == 'adobe-font'){
                nxtAdobeFontGet(e, formData, enabledSettings, setEnabledSettings);            
            }else if(getID == 'regenerate-thumbnails'){
                let joinedValues = Object.keys(regen_thumbneils).filter(item => !disabledRegenSizes.includes(regen_thumbneils[item])).map(item => regen_thumbneils[item]).join(',');
                regenStopRef.current = false;
                nxtRegenerateThumb(formData, nxtext_ajax_object.ajax_nonce, joinedValues, {
                    onProgress: (state) => setRegenProgress(state),
                    shouldStop: () => regenStopRef.current,
                    abortRef: regenAbortRef,
                });
            }else if(getID == 'custom-upload-font'){
                if(simpleFont && validateDefaultSimple(defaultSimple, true)){
                    nxtdash_save_simplefont(e, formData, setDefaultSimple, setSimpleUniId, setSimpleFont, setIsContentDisabled);                   
                }else if(variableFont && validateDefaultVariable(defaultVariable, true)){
                    nxtdash_save_variablefont(e, formData, setDefaultVariable, setVariableUniId, setVariableFont, setIsContentDisabled);
                }else if(!simpleFont && !variableFont){
                    nxtdash_save_data(e, formData, handleBack)
                }
            }
        }
    };

    const smtpAuthCustom = (e) => {
        e.preventDefault();
        setMsgType('custom')
        let smtpData = enabledSettings['smtp-email']
        if (!smtpData.switch || !smtpData.values || !smtpData.values.custom) {
            setMessage('Please Enter Value.');
            setIsError(true);
            return;
        }
        let customData = smtpData.values.custom;

        if(customData && !customData?.host){
            setMessage('Please Enter SMTP Host.');
            setIsError(true);
            return;
        }
        if(customData && !customData?.port){
            setMessage('Please Enter SMTP Port Value.');
            setIsError(true);
            return;
        }
        if(customData && !customData?.encryption){
            setMessage('Please Choose SMTP Encryption.');
            setIsError(true);
            return;
        }
        if(customData && !customData?.username){
            setMessage('Please Enter Username.');
            setIsError(true);
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (customData && customData?.from_email && !emailPattern.test(customData.from_email)) {
            setMessage('Please Enter a Valid From Email Address.');
            setIsError(true);
            return;
        }

        if(customData && !customData?.password){
            setMessage('Please Enter Password.');
            setIsError(true);
            return;
        }

        const formData = new FormData();
        formData.append('action', 'nxt_smtp_custom_auth');
        formData.append('smtp_nonce', nxtext_ajax_object?.ajax_nonce); // nonce field
        
        formData.append('smtp_type', smtpData?.values?.type || '');
        formData.append('smtp_custom', JSON.stringify(smtpData?.values?.custom || {}));
        
        setMessage('');
        setIsError(false);
        setCProcess('Connecting...')
        fetch(nxtext_ajax_object?.ajax_url, {
            method: 'POST',
            body: formData,
        })
        .then(res => res.json())
        .then(response => {
            if (response.success) {
                if(response.data.message){
                    setMessage(response.data.message);
                }
                setIsError(false);
                setCProcess('✓ Authorized')
                setMsgType('custom')
                const updatedSettings = { ...enabledSettings };
                if(response.data.connect){
                    updatedSettings['smtp-email'].values.custom.connect = response.data.connect;
                }
                setEnabledSettings(updatedSettings);
            }else{
                setMessage(response.data);
                setIsError(true);
                setCProcess('Connection failed')
                setTimeout(() => {
                    setCProcess('Retry Connect Now')
                }, 2500);
                setMsgType('custom')
            }
        })
        .catch(() => {
            setMessage('An error occurred during SMTP.');
            setIsError(true);
            setCProcess('Connect Now')
            setMsgType('custom')
        });
    }
    const smtpAuthGmail = (e) => {
        e.preventDefault();
        setMsgType('gmail')
        let smtpData = enabledSettings['smtp-email']
        if (!smtpData.switch || !smtpData.values) {
            setMessage('Please Enter Fill Value.');
            setIsError(true);
            return;
        }
        if(smtpData.values && smtpData?.values?.type!='gmail'){
            setMessage('Please Select Type Gmail SMTP.');
            setIsError(true);
            return;
        }
        if(smtpData.values && !smtpData?.values?.gclient_id){
            setMessage('Please Enter Client ID.');
            setIsError(true);
            return;
        }
        if(smtpData.values && !smtpData?.values?.gsecret_key){
            setMessage('Please Enter Client Secret.');
            setIsError(true);
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (smtpData.values && smtpData.values?.email && !emailPattern.test(smtpData.values?.email)) {
            setMessage('Please Enter a Valid From Email Address.');
            setIsError(true);
            return;
        }

        const formData = new FormData();
        formData.append('action', 'nxt_smtp_gmail_auth');
        formData.append('smtp_nonce', nxtext_ajax_object?.ajax_nonce); // nonce field
        
        formData.append('smtp_type', smtpData?.values?.type || '');
        formData.append('smtp_gclient', smtpData?.values?.gclient_id || '');
        formData.append('smtp_gsecret', smtpData?.values?.gsecret_key || '');
        formData.append('smtp_from_name', smtpData?.values?.name || '');
        formData.append('smtp_from_email', smtpData?.values?.email || '');
        
        setMessage('');
        setIsError(false);
        setGProcess('Authorizing...')
        fetch(nxtext_ajax_object?.ajax_url, {
            method: 'POST',
            body: formData,
        })
        .then(res => res.json())
        .then(response => {
            if (response.success) {
                if(response.data.oauth_url){
                    const oauthUrl = response.data.oauth_url;
                    const width = 600;
                    const height = 600;
                    const left = window.screen.width / 2 - width / 2;
                    const top = window.screen.height / 2 - height / 2;

                    popupRef.current = window.open(
                        oauthUrl,
                        'Gmail Authorization',
                        `width=${width},height=${height},top=${top},left=${left}`
                    );

                    intervalRef.current = setInterval(() => {
                        if (!popupRef.current || popupRef.current.closed) {
                            clearInterval(intervalRef.current);
                            checkGmailAuthStatus();
                        }
                    }, 100);
                    setMsgType('gmail')
                }else{
                    setMessage(response.data);
                    setIsError(false);
                    setGProcess('Authorization failed')
                    setTimeout(() => {
                        setGProcess('Retry Authorize Gmail')
                        setMessage('')
                    }, 2000);
                    setMsgType('gmail')
                }
            } else {
                setMessage(response.data);
                setIsError(true);
                setGProcess('Authorization failed')
                setTimeout(() => {
                    setGProcess('Retry Authorize Gmail')
                }, 2500);
                setMsgType('gmail')
            }
        })
        .catch(() => {
            setMessage('An error occurred during SMTP.');
            setIsError(true);
            setGProcess('Authorize with Gmail')
            setMsgType('gmail')
        });
    }

    const checkGmailAuthStatus = () => {
        setMsgType('gmail')
        fetch(window?.nxtext_ajax_object?.ajax_url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                action: 'nxt_smtp_gmail_auth_status',
                nonce: nxtext_ajax_object?.gmail_auth_check_nonce,
            }),
        })
        .then((res) => res.json())
        .then((response) => {
            if (response.success) {
                if(response.data.message){
                    setMessage(response.data.message);
                }
                setIsError(false);
                setGProcess('✓ Authorized')
                const updatedSettings = { ...enabledSettings };
                if(response.data.access_token){
                    updatedSettings['smtp-email'].values.access_token = response.data.access_token;
                }
                if(response.data.email_id){
                    updatedSettings['smtp-email'].values.email = response.data.email_id;
                }
                setEnabledSettings(updatedSettings); 
            } else {
                setMessage(response.data);
                setIsError(true);
                setGProcess('Authorization failed')
                setTimeout(() => {
                    setGProcess('Retry Authorize Gmail')
                }, 2500);
            }
        })
        .catch(() => {
            setMessage('Authorization failed: AJAX request failed.');
            setIsError(true);
        });
    };


    //send Test Mail
    const smtpSendMail = (e, smtpType='') => {
        if(smtpType){
            setMsgType(smtpType)
        }
        if(!sendMailTo){
            setMessage('Please Enter Email ID to send the test mail.');
            setIsError(true);
        }
        setMessage('');
        setIsError(false);
        setSendMailProcess('loader');
        fetch(window?.nxtext_ajax_object?.ajax_url, {
            method: 'POST',
            body: new URLSearchParams({
                action: 'nxt_smtp_send_test_email',
                nonce: nxtext_ajax_object?.ajax_nonce,
                send_to : sendMailTo || '',
            }),
        })
        .then((res) => res.json())
        .then((response) => {
            if (response.success) {
                setMessage(response.data);
                setIsError(false);
                setSendMailProcess('success');
            } else {
                setMessage(response.data);
                setIsError(true);
                setSendMailProcess('failed');
            }
            setTimeout(() => {
                setSendMailProcess('');
            }, 2500);
        })
        .catch(() => {
            setMessage('Send Mail failed: AJAX request failed.');
            setSendMailProcess('');
            setIsError(true);
        });
    }

    const validateDefaultSimple = (defaultSimple, alertEnable = false) => {
        const uniId = Object.keys(defaultSimple)[0];
        const simpleFont = defaultSimple[uniId]?.simplefont;
    
        if (!simpleFont?.font_name || simpleFont?.font_name.trim() === "") {
            if(alertEnable){
                alert(__('Font name cannot be empty.', 'nexter-extension'));
            }
            return false;
        }
    
        let uploadedCount = 0;
        for (const listId in simpleFont?.lists) {
            const listItem = simpleFont.lists[listId];
            const hasFile =
                listItem &&
                listItem.filename &&
                String(listItem.filename).trim() !== '' &&
                listItem.id;
            if (hasFile) {
                uploadedCount++;
            }
        }
        if (uploadedCount < 1) {
            if (alertEnable) {
                alert(__('Upload at least one font file for the variants you need. Empty variant rows are ignored.', 'nexter-extension'));
            }
            return false;
        }
        return true;
    };

    const validateDefaultVariable = (defaultVariable, alertEnable = false) => {
        const uniId = Object.keys(defaultVariable)[0]; // Assuming only one key in defaultVariable
        const variableFont = defaultVariable[uniId]?.variablefont;
    
        if (!variableFont?.font_name || variableFont.font_name.trim() === "") {
            if(alertEnable){
                alert(__('Font name cannot be empty.', 'nexter-extension'));
            }
            return false;
        }
    
        if (!variableFont?.lists?.regular?.filename || variableFont.lists.regular.filename.trim() === "") {
            if(alertEnable){
                alert(__('Upload Regular font file.', 'nexter-extension'));
            }
            return false;
        }
    
        return true;
    };

    const changeDupToggle = (val, key, field) => {
        const updatedSettings = { ...enabledSettings };
        updatedSettings[field].values[key] = val;
        setEnabledSettings(updatedSettings); 
    }

    const handleChange = (key, value, field) => {
        const updatedSettings = { ...enabledSettings };
        if (!updatedSettings[field].values.custom) {
            updatedSettings[field].values.custom = {};
        }
        updatedSettings[field].values.custom[key] = value;
        delete updatedSettings[field]?.values?.access_token;
        delete updatedSettings[field]?.values?.custom?.connect;
        setEnabledSettings(updatedSettings);
        setMessage('');
        setIsError(false);
    };

    const changeArrayToggle = (value, key = '', field) => {
        const updated = { ...enabledSettings };

        if (!updated[field]) {
            updated[field] = { values: key ? {} : [] };
        }

        if (!updated[field].values) {
            updated[field].values = {};
        }
        if (key) {
            if (!Array.isArray(updated[field].values?.[key])) {
                updated[field].values[key] = [];
            }

            const index = updated[field].values[key].indexOf(value);
            if (index > -1) {
                updated[field].values[key].splice(index, 1);
            } else {
                updated[field].values[key].push(value);
            }
        } else {
            // Handle direct array
            if (!Array.isArray(updated[field].values)) {
                updated[field].values = [];
            }

            const index = updated[field].values.indexOf(value);
            if (index > -1) {
                updated[field].values.splice(index, 1);
            } else {
                updated[field].values.push(value);
            }
        }
        setEnabledSettings(updated);
    };

    const simpleFontList = (font, id) => {
        const fontName = font.simplefont?.font_name;
        var font_variant = '', simple_font_data = font.simplefont;
        if(simple_font_data && simple_font_data.lists){
            for(const list in simple_font_data.lists){                
                font_variant += (simple_font_data.lists[list].variation) ? variation_list[simple_font_data.lists[list].variation]+', ' : '';                
            }
            font_variant = font_variant.trim().replace(/,\s*$/, '');
        }

        if(fontName){
            return (
                <NxPanelRow
                    key={id}
                    label={fontName}
                    description={font_variant || __('No variants available', 'nexter-extension')}
                    control={
                        <div className="nxt_item_actions">
                            <button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={__('Edit font', 'nexter-extension')} title={__('Edit', 'nexter-extension')} onClick={()=>{ handleSFontEdit(id) }}>
                                <NxIcon.edit size={16} />
                            </button>
                            <button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_remove" aria-label={__('Delete font', 'nexter-extension')} title={__('Delete', 'nexter-extension')} onClick={(e)=>{ handleFontDelete(e, id) }}>
                                <NxIcon.trash size={16} />
                            </button>
                        </div>
                    }
                />
            )
        }
    }

    const simpleFontAddPopup = () => {
        return(
            <>
                <NxPanelGroup>
                <Field label={__('Font Name', 'nexter-extension')} htmlFor="text_field_1" className="nxp-w-full">
                    <Input id="text_field_1" value={defaultSimple[simpleUniId].simplefont.font_name} type="text" placeholder={__('Enter Font Name', 'nexter-extension')} onChange={(e)=> {
                        const updatedefaultSimple = { ...defaultSimple }
                        updatedefaultSimple[simpleUniId].simplefont.font_name = e.target.value
                        setDefaultSimple(updatedefaultSimple)
                    }}/>
                </Field>
                </NxPanelGroup>
                <NxPanelGroup title={__('Font files', 'nexter-extension')} padded>
                <>
                    {simpleDefList && Object.keys(simpleDefList).map((key,index) => (
                        <>
                            <div className="nxt_variant_row" key={key}>
                                <FilePick id={simpleDefList[key].id || 'simple-font'+key} filename={simpleDefList[key].filename || ''} placeholder={__('Upload your font', 'nexter-extension')} onPick={()=>{openFontUploader(key, 'simple', 'add')}} />
                                <Dropdown
                                    options={Object.entries(variation_list).map(([id, name]) => ({
                                        value: id,
                                        label: name,
                                    }))}
                                    value={simpleDefList[key].variation}
                                    size="sm"
                                    onChange={(val) => {
                                        const updateSimpleList = { ...simpleDefList }
                                        updateSimpleList[key].variation = val
                                        setSimpleDefList(updateSimpleList)
                                        if (simpleUniId && defaultSimple?.[simpleUniId]?.simplefont) {
                                            setDefaultSimple((prev) => ({
                                                ...prev,
                                                [simpleUniId]: {
                                                    ...prev[simpleUniId],
                                                    simplefont: {
                                                        ...prev[simpleUniId].simplefont,
                                                        lists: { ...updateSimpleList },
                                                    },
                                                },
                                            }));
                                        }
                                    }}
                                />
                                <button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_remove" aria-label={__('Remove variant', 'nexter-extension')} onClick={()=>{ handleRemoveRow(simpleUniId, key, 'new')}}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16">
                                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.3" d="M6.385 11.23V6.923m3.23 4.307V6.923M1 3.693h14M11.77 14.46H4.23a1.077 1.077 0 0 1-1.077-1.077V3.692h9.692v9.692a1.076 1.076 0 0 1-1.076 1.077ZM9.615 1.538h-3.23a1.077 1.077 0 0 0-1.078 1.077v1.077h5.385V2.615a1.077 1.077 0 0 0-1.077-1.077Z" />
                                    </svg>
                                </button>
                            </div>
                        </>
                    ))}
                </>

                <Button type="button" variant="outline" className="nxt_add_btn" onClick={() => { handleAddRow(simpleUniId, 'new') }}>{__('Add Variant', 'nexter-extension')}</Button>

            </NxPanelGroup>
            </>
        )
    }

    const getFontData = (editFontSId) => {
        for (let i = 0; i < enabledSettings['custom-upload-font'].values.length; i++) {
          if (enabledSettings['custom-upload-font'].values[i].hasOwnProperty(editFontSId)) {
            return enabledSettings['custom-upload-font'].values[i][editFontSId];
          }
        }
        return null;
    };
    const setFontName = (editFontSId, value) => {
        for (let i = 0; i < enabledSettings['custom-upload-font'].values.length; i++) {
          if (enabledSettings['custom-upload-font'].values[i].hasOwnProperty(editFontSId)) {            
            const updatedSettings = { ...enabledSettings };
            enabledSettings['custom-upload-font'].values[i][editFontSId].simplefont.font_name = value
            setEnabledSettings(updatedSettings);
          }
        }
    };
    const setVFontName = (editFontVId, value) => {
        for (let i = 0; i < enabledSettings['custom-upload-font'].values.length; i++) {
          if (enabledSettings['custom-upload-font'].values[i].hasOwnProperty(editFontVId)) {            
            const updatedSettings = { ...enabledSettings };
            enabledSettings['custom-upload-font'].values[i][editFontVId].variablefont.font_name = value
            setEnabledSettings(updatedSettings);
          }
        }
    };
    
    const updateSimpleLists = (editFontSId, updatedList, type) => {
        if(type=='edit'){
            for (let i = 0; i < enabledSettings['custom-upload-font'].values.length; i++) {
              if (enabledSettings['custom-upload-font'].values[i].hasOwnProperty(editFontSId)) {            
                const updatedSettings = { ...enabledSettings };
                enabledSettings['custom-upload-font'].values[i][editFontSId].simplefont.lists = updatedList
                setEnabledSettings(updatedSettings);
              }
            }
        }else{      
            const updatedSettings = { ...defaultSimple };
            updatedSettings[editFontSId].simplefont.lists = updatedList
            setDefaultSimple(updatedSettings);
        }
    };
    const handleAddRow = (editFontSId, type) => {        
        const newId = generateUniqueId();
        const newRow = {
            id: '',
            filename: '',
            variation: '400'
        };

        if(type == 'edit'){
            setSimpleList((prevList) => {
                const updatedList = {
                  ...prevList,
                  [newId]: newRow
                };
            
                updateSimpleLists(editFontSId, updatedList, type);
            
                return updatedList;
            });
        }else{
            setSimpleDefList((prevList) => {
                const updatedList = {
                    ...prevList,
                    [newId]: newRow
                };
            
                updateSimpleLists(editFontSId, updatedList, type);
            
                return updatedList;
            });
        }
    };

    const handleRemoveRow = (editFontSId, key, type) => {
        if(type == 'edit'){
            setSimpleList((prevList) => {
              const updatedList = Object.fromEntries(
                Object.entries(prevList).filter(([id]) => id !== key)
              );
          
              // Pass the updated list to removeSimpleList after state update
              updateSimpleLists(editFontSId, updatedList, type);
          
              return updatedList;
            });
        }else{
            setSimpleDefList((prevList) => {
                const updatedList = Object.fromEntries(
                  Object.entries(prevList).filter(([id]) => id !== key)
                );
            
                // Pass the updated list to removeSimpleList after state update
                updateSimpleLists(editFontSId, updatedList, type);
            
                return updatedList;
              });
        }
    };

    const simpleFontEditPopup = () => {
        let getData = getFontData(editFontSId);
        return(
            <>
                <NxPanelGroup>
                <Field label={__('Font Name', 'nexter-extension')} htmlFor="text_field_1" className="nxp-w-full">
                    <Input id="text_field_1" value={getData?.simplefont?.font_name} type="text" placeholder={__('Enter Font Name', 'nexter-extension')} onChange={(e)=> {
                        setFontName(editFontSId, e.target.value)
                    }}/>
                </Field>
                </NxPanelGroup>
                <NxPanelGroup title={__('Font files', 'nexter-extension')} padded>
                <>
                    {simpleList && Object.keys(simpleList).map((key, index) => (
                        <>
                            <div className="nxt_variant_row" key={key}>
                                <FilePick id={simpleList[key].id || 'simple-font'+key} filename={simpleList[key].filename || ''} placeholder={__('Upload your font', 'nexter-extension')} onPick={()=>{openFontUploader(key, 'simple', 'edit')}} />
                                <Dropdown
                                    options={Object.entries(variation_list).map(([id, name]) => ({
                                        value: id,
                                        label: name,
                                    }))}
                                    value={simpleList[key].variation}
                                    size="sm"
                                    onChange={(val) => {
                                        const updateSimpleList = { ...simpleList }
                                        updateSimpleList[key].variation = val
                                        setSimpleList(updateSimpleList)
                                    }}
                                />
                                <button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_remove" aria-label={__('Remove variant', 'nexter-extension')} onClick={()=>{ handleRemoveRow(editFontSId, key, 'edit')}}>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16">
                                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.3" d="M6.385 11.23V6.923m3.23 4.307V6.923M1 3.693h14M11.77 14.46H4.23a1.077 1.077 0 0 1-1.077-1.077V3.692h9.692v9.692a1.076 1.076 0 0 1-1.076 1.077ZM9.615 1.538h-3.23a1.077 1.077 0 0 0-1.078 1.077v1.077h5.385V2.615a1.077 1.077 0 0 0-1.077-1.077Z" />
                                    </svg>
                                </button>
                            </div>
                        </>
                    ))}
                </>
                <Button type="button" variant="outline" className="nxt_add_btn" onClick={() => { handleAddRow(editFontSId, 'edit') }}>{__('Add Variant', 'nexter-extension')}</Button>
            </NxPanelGroup>
            </>
        )
    }

    const variableFontList = (font, id) => {
        const fontName = font.variablefont?.font_name;
        var font_variant = '', variable_font_data = font.variablefont;
        if(variable_font_data && variable_font_data.lists){
            for(const list in variable_font_data.lists){                
                font_variant += (variable_font_data.lists) ? variable_list[list]+', ' : '';                
            }
            font_variant = font_variant.trim().replace(/,\s*$/, '');
        }

        if(fontName){
            return (
                <NxPanelRow
                    key={id}
                    label={fontName}
                    description={font_variant}
                    control={
                        <div className="nxt_item_actions">
                            <button type="button" className="nx-iconbtn nx-iconbtn--sm" aria-label={__('Edit font', 'nexter-extension')} title={__('Edit', 'nexter-extension')} onClick={()=>{ handleVFontEdit(id) }}>
                                <NxIcon.edit size={16} />
                            </button>
                            <button type="button" className="nx-iconbtn nx-iconbtn--sm nxt_remove" aria-label={__('Delete font', 'nexter-extension')} title={__('Delete', 'nexter-extension')} onClick={(e)=>{ handleFontDelete(e, id) }}>
                                <NxIcon.trash size={16} />
                            </button>
                        </div>
                    }
                />
            )
        }
    }

    const setVariableList = (editFontVId, key, att) => {
        for (let i = 0; i < enabledSettings['custom-upload-font'].values.length; i++) {
          if (enabledSettings['custom-upload-font'].values[i].hasOwnProperty(editFontVId)) {            
            const updatedSettings = { ...enabledSettings };
            enabledSettings['custom-upload-font'].values[i][editFontVId].variablefont.lists[key].filename = att.filename;
            enabledSettings['custom-upload-font'].values[i][editFontVId].variablefont.lists[key].id = att.id;
            setEnabledSettings(updatedSettings);
          }
        }
    };

    const variableFontAddPopup = () => {
        return(
            <>
                <NxPanelGroup>
                <Field label={__('Font Name', 'nexter-extension')} htmlFor="text_field_1" className="nxp-w-full">
                    <Input id="text_field_1" value={defaultVariable[VariableUniId].variablefont.font_name} type="text" placeholder={__('Enter Font Name', 'nexter-extension')} onChange={(e)=> {
                        const updatedefaultVar = { ...defaultVariable }
                        updatedefaultVar[VariableUniId].variablefont.font_name = e.target.value
                        setDefaultVariable(updatedefaultVar)
                    }}/>
                </Field>
                </NxPanelGroup>
                <NxPanelGroup title={__('Font files', 'nexter-extension')} padded>
                <>
                    {defaultVariable[VariableUniId]?.variablefont?.lists && Object.keys(defaultVariable[VariableUniId]?.variablefont?.lists).map((key, index) => (
                        <Field key={index.toString()} label={variable_list[key]} htmlFor="text_field_2" className="nxp-w-full">
                            <FilePick id={defaultVariable[VariableUniId].variablefont.lists[key].id || 'variable-font'+key} filename={defaultVariable[VariableUniId].variablefont.lists[key].filename || ''} placeholder={__('Upload your font', 'nexter-extension')} onPick={()=>{openFontUploader(key, 'variable', 'add')}} />
                        </Field>
                    ))}
                </>
            </NxPanelGroup>
            </>
        )
    }

    const variableFontEditPopup = () => {
        let getData = getFontData(editFontVId);
        return(
            <>
                <NxPanelGroup>
                <Field label={__('Font Name', 'nexter-extension')} htmlFor="ProID" className="nxp-w-full">
                    <Input id="ProID" value={getData?.variablefont?.font_name} type="text" placeholder={__('Enter Font Name', 'nexter-extension')} onChange={(e)=> {
                        setVFontName(editFontVId, e.target.value)
                    }}/>
                </Field>
                </NxPanelGroup>
                <NxPanelGroup title={__('Font files', 'nexter-extension')} padded>
                <>
                    {getData?.variablefont?.lists && Object.keys(getData?.variablefont?.lists).map((key, value) =>  (
                        <Field key={value.toString()} label={variable_list[key]} htmlFor="text_field_2" className="nxp-w-full">
                            <FilePick id={getData?.variablefont?.lists[key].id || 'variable-font'+key} filename={getData?.variablefont?.lists[key].filename} placeholder={__('Upload your font', 'nexter-extension')} onPick={()=>{openFontUploader(key, 'variable', 'edit')}} />
                        </Field>
                    ))}
                </>
            </NxPanelGroup>
            </>
        )
    }

    const keys = SettingData.map(item => item.key);

    const viewResetUrl = `${nxtext_ajax_object?.site_url}/?reset-view=${encodeURIComponent(nxtext_ajax_object?.username)}`;

    const getModalTitle = () => {
        if ((simpleFont || simpleFontEdit) && !isContentDisabled) {
            return __('Simple Font Upload', 'nexter-extension');
        }
        if ((variableFont || variableFontEdit) && !isContentDisabled) {
            return __('Variable Font Upload', 'nexter-extension');
        }
        return popupData?.name || '';
    };

    const handleArrayToggleGrid = (itemId, val, field, subKey = '') => {
        const arr = subKey
            ? enabledSettings[field]?.values?.[subKey]
            : enabledSettings[field]?.values;
        const has = Array.isArray(arr) && arr.includes(itemId);
        if (val !== has) {
            changeArrayToggle(itemId, subKey, field);
        }
    };

    const toggleRegenSize = (sizeId, val) => {
        setDisabledRegenSizes((prev) => {
            if (val) {
                return prev.filter((s) => s !== sizeId);
            }
            return prev.includes(sizeId) ? prev : [...prev, sizeId];
        });
    };

    const renderModalFooter = () => (
        <div className="nxp-flex-between nxp-w-full nxp-flex-wrap nxp-gap-10">
            <div className="nxp-flex nxp-gap-10">
                {!simpleFont && !variableFont && !simpleFontEdit && !variableFontEdit && popupData?.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') && (
                    <Button
                        className="nxp-text-primary nxp-weight-regular nxp-text-hover"
                        variant="underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={popupData.doclink}
                    >
                        {__('Read How it Works', 'nexter-extension')}
                    </Button>
                )}
                {(variableFont || simpleFont || simpleFontEdit || variableFontEdit) && !isContentDisabled && (
                    <Button variant="underline" type="button" className="nxp-text-primary nxp-weight-regular" onClick={handleBack}>
                        {__('Back', 'nexter-extension')}
                    </Button>
                )}
            </div>
            <div className="nxp-flex nxp-gap-10">
                {replaceorelse === 'regenerate-thumbnails' && ['scanning', 'running', 'stopping'].includes(regenProgress?.status) && (
                    <Button
                        type="button"
                        variant="outline"
                        className="nxt-regen-stop"
                        disabled={regenProgress?.status === 'stopping'}
                        onClick={() => {
                            regenStopRef.current = true;
                            regenAbortRef.current?.abort();
                            setRegenProgress((prev) => (prev ? { ...prev, status: 'stopping' } : prev));
                        }}
                    >
                        {__('Stop', 'nexter-extension')}
                    </Button>
                )}
                {((replaceorelse === 'custom-upload-font' && (simpleFont || variableFont || simpleFontEdit || variableFontEdit)) ||
                    (replaceorelse !== 'custom-upload-font' && replaceorelse !== 'smtp-email' && replaceorelse !== 'view-admin-role')) && (
                    <Button
                        type="button"
                        variant="primary"
                        loading={replaceorelse === 'regenerate-thumbnails' && ['scanning', 'running', 'stopping'].includes(regenProgress?.status)}
                        disabled={(replaceorelse === 'wp-replace-url' && !replaceFind) ||
                            (replaceorelse === 'regenerate-thumbnails' && Object.keys(regen_thumbneils || {}).length === 0)}
                        onClick={(e) => handlePopupSave(e, popupData?.key)}
                    >
                        {replaceorelse !== 'wp-replace-url'
                            ? replaceorelse === 'regenerate-thumbnails'
                                ? ((regenProgress?.status === 'done' || regenProgress?.status === 'stopped')
                                    ? __('Regenerate again', 'nexter-extension')
                                    : __('Regenerate', 'nexter-extension'))
                                : __('Save', 'nexter-extension')
                            : __('Confirm', 'nexter-extension')}
                    </Button>
                )}
                {replaceorelse === 'smtp-email' && enabledSettings?.['smtp-email']?.values?.type === 'gmail' && (
                    <Button
                        type="button"
                        variant="primary"
                        className={enabledSettings?.['smtp-email']?.values?.access_token ? 'nxp-smtp-connected' : ''}
                        onClick={(e) => {
                            if (!enabledSettings?.['smtp-email']?.values?.access_token) {
                                smtpAuthGmail(e);
                            }
                        }}
                    >
                        {isGProcess || (enabledSettings?.['smtp-email']?.values?.access_token
                            ? __('✓ Authorized', 'nexter-extension')
                            : __('Authorize with Gmail', 'nexter-extension'))}
                    </Button>
                )}
                {replaceorelse === 'smtp-email' && enabledSettings?.['smtp-email']?.values?.type === 'custom' && (
                    <Button
                        type="button"
                        variant="primary"
                        className={enabledSettings?.['smtp-email']?.values?.custom?.connect ? 'nxp-smtp-connected' : ''}
                        onClick={(e) => {
                            if (!enabledSettings?.['smtp-email']?.values?.custom?.connect) {
                                smtpAuthCustom(e);
                            }
                        }}
                    >
                        {isCProcess || (enabledSettings?.['smtp-email']?.values?.custom?.connect
                            ? __('✓ Authorized', 'nexter-extension')
                            : __('Connect SMTP', 'nexter-extension'))}
                    </Button>
                )}
            </div>
        </div>
    );

    return (
        <NxPage title={__('Utilities', 'nexter-extension')}>
            <NxFeatureGrid>
                {SettingData.map((setting) => (
                    <NxFeatureCard
                        key={setting.key}
                        icon={iconFor(setting.key)}
                        title={setting.name}
                        description={setting.popDesc}
                        isEnabled={
                            enabledSettings?.[setting.key]?.switch === true &&
                            ((nxtext_ajax_object.pro && setting.isPro) || !setting.isPro)
                        }
                        onChange={(e) => {
                            if (extensionInstall && ((!setting.isPro) || (nxtext_ajax_object.pro && setting.isPro))) {
                                handleCheckboxChange(e, setting.key, 'extra');
                            }
                        }}
                        onSettingsClick={
                            canOpenSettings(setting)
                                ? () => handleOpenPopup(setting)
                                : undefined
                        }
                        badge={setting.isNew ? __('NEW', 'nexter-extension') : ''}
                        docsHref={
                            setting.doclink && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === 'on')
                                ? setting.doclink
                                : ''
                        }
                        docsLabel={__('Read Docs', 'nexter-extension')}
                        planLabel={
                            !nxtext_ajax_object.pro && setting.isPro
                                ? __('PRO', 'nexter-extension')
                                : !nxtext_ajax_object.pro && setting.isFreemium
                                  ? __('Freemium', 'nexter-extension')
                                  : ''
                        }
                        isLocked={!extensionInstall || (!nxtext_ajax_object.pro && setting.isPro)}
                        onUpgradeClick={() => {
                            if (!extensionInstall) {
                                setIsPopupExtensionInstall((prev) => !prev);
                            } else {
                                setIsPopupProVisible((prev) => !prev);
                            }
                        }}
                    />
                ))}
            </NxFeatureGrid>

            {isPopupVisible && popupData && (
                <Modal
                    open={isPopupVisible}
                    title={getModalTitle()}
                    byline={isContentDisabled ? popupData.popDesc : ''}
                    onClose={handleClosePopup}
                    className={extType ? `${extType}-popup` : ''}
                    size={['custom-upload-font', 'wp-replace-url', 'smtp-email'].includes(extType) ? 'lg' : 'md'}
                    footerClassName="nxp-flex-between"
                    footer={renderModalFooter()}
                >
                    <div className="nxt_panel_stack">
                        {Object.keys(popupData.formField).map((formKey) => {
                            const field = popupData.formField[formKey];
                            if (formKey === 'label') return null;

                            return (
                                <div className="nxt_panel_field" key={field} id={field}>
                                                {field === 'adobe-font' && (
                                                    <div className="nxt_panel_stack">
                                                    <NxPanelGroup>
                                                    <Field label={__('Project ID', 'nexter-extension')} htmlFor="adobe-project-id">
                                                        <Input
                                                            id="adobe-project-id"
                                                            type="text"
                                                            placeholder={__('Enter Project ID', 'nexter-extension')}
                                                            value={enabledSettings?.[field]?.values?.project_id || ''}
                                                            onChange={(e) => {
                                                                const updatedSettings = { ...enabledSettings };
                                                                updatedSettings[field].values['project_id'] = e.target.value;
                                                                setEnabledSettings(updatedSettings);
                                                            }}
                                                        />
                                                    </Field>
                                                    </NxPanelGroup>
                                                    {adobeFontGet()}
                                                    </div>
                                                )}

                                                {field === 'custom-upload-font' && (() => {
                                                    const values = enabledSettings['custom-upload-font']?.values || [];
                                                    const rowsOf = (render) => values.flatMap((font) => {
                                                        const unID = Object.keys(font)[0];
                                                        return Object.values(font).map((f) => render(f, unID));
                                                    }).filter(Boolean);
                                                    const simpleRows = rowsOf(simpleFontList);
                                                    const variableRows = rowsOf(variableFontList);

                                                    return (
                                                        <div className="nxt_panel_stack">
                                                            {isContentDisabled && (
                                                                <>
                                                                    <NxPanelGroup
                                                                        title={__('Simple fonts', 'nexter-extension')}
                                                                        actions={<Button variant="outline" onClick={handleFontUpload} aria-label={__('Simple Font Upload', 'nexter-extension')}><NxIcon.plus size={16} />{__('Upload', 'nexter-extension')}</Button>}
                                                                    >
                                                                        {simpleRows.length ? simpleRows : <NxPanelRow description={__('One file per weight and style. None uploaded yet.', 'nexter-extension')} />}
                                                                    </NxPanelGroup>
                                                                    <NxPanelGroup
                                                                        title={__('Variable fonts', 'nexter-extension')}
                                                                        actions={<Button variant="outline" onClick={handleVarFontUpload} aria-label={__('Variable Font Upload', 'nexter-extension')}><NxIcon.plus size={16} />{__('Upload', 'nexter-extension')}</Button>}
                                                                    >
                                                                        {variableRows.length ? variableRows : <NxPanelRow description={__('One file covers every weight. None uploaded yet.', 'nexter-extension')} />}
                                                                    </NxPanelGroup>
                                                                </>
                                                            )}
                                                            {simpleFont && !isContentDisabled && simpleFontAddPopup()}
                                                            {simpleFontEdit && !isContentDisabled && simpleFontEditPopup()}
                                                            {variableFont && !isContentDisabled && variableFontAddPopup()}
                                                            {variableFontEdit && !isContentDisabled && variableFontEditPopup()}
                                                        </div>
                                                    );
                                                })()}

                                                {field === 'wp-replace-url' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup title={__('Find and replace', 'nexter-extension')}>
                                                            <Field label={__('Old URL/Text', 'nexter-extension')} htmlFor="Old_URL">
                                                                <Input
                                                                    id="Old_URL"
                                                                    value={replaceOpt[field]['from']}
                                                                    type="text"
                                                                    placeholder={__('http://oldurl.com or old text', 'nexter-extension')}
                                                                    onChange={(e) => {
                                                                        const updatedSettings = { ...replaceOpt };
                                                                        updatedSettings[field].from = e.target.value;
                                                                        setReplaceOpt(updatedSettings);
                                                                    }}
                                                                />
                                                            </Field>
                                                            <Field label={__('New URL/Text', 'nexter-extension')} htmlFor="NewURL">
                                                                <Input
                                                                    id="NewURL"
                                                                    value={replaceOpt[field]['to']}
                                                                    type="text"
                                                                    placeholder={__('http://newurl.com or new text', 'nexter-extension')}
                                                                    onChange={(e) => {
                                                                        const updatedSettings = { ...replaceOpt };
                                                                        updatedSettings[field].to = e.target.value;
                                                                        setReplaceOpt(updatedSettings);
                                                                    }}
                                                                />
                                                            </Field>
                                                        </NxPanelGroup>

                                                        <NxPanelGroup title={__('Options', 'nexter-extension')}>
                                                            <NxPanelRow
                                                                label={__('Case Sensitive', 'nexter-extension')}
                                                                control={
                                                                    <Toggle
                                                                        label={__('Case Sensitive', 'nexter-extension')}
                                                                        checked={replaceOpt[field]?.case === 'yes'}
                                                                        onChange={(val) => {
                                                                            const updatedSettings = { ...replaceOpt };
                                                                            updatedSettings[field].case = val ? 'yes' : 'no';
                                                                            setReplaceOpt(updatedSettings);
                                                                        }}
                                                                    />
                                                                }
                                                            />
                                                            <NxPanelRow
                                                                label={__('Replace GUIDs', 'nexter-extension')}
                                                                control={
                                                                    <Toggle
                                                                        label={__('Replace GUIDs', 'nexter-extension')}
                                                                        checked={replaceOpt[field]?.guid === 'yes'}
                                                                        onChange={(val) => {
                                                                            const updatedSettings = { ...replaceOpt };
                                                                            updatedSettings[field].guid = val ? 'yes' : 'no';
                                                                            setReplaceOpt(updatedSettings);
                                                                        }}
                                                                    />
                                                                }
                                                            />
                                                            <NxPanelRow
                                                                label={__('Search Limit', 'nexter-extension')}
                                                                description={__('Decrease the value if you face any server timeout.', 'nexter-extension')}
                                                                htmlFor="new_url_limit"
                                                                control={
                                                                    <Input
                                                                        id="new_url_limit"
                                                                        type="number"
                                                                        className="nx-input--sm nxt_num"
                                                                        value={replaceOpt[field]['limit']}
                                                                        placeholder={__('Limit', 'nexter-extension')}
                                                                        onChange={(e) => {
                                                                            const updatedSettings = { ...replaceOpt };
                                                                            updatedSettings[field].limit = e.target.value;
                                                                            setReplaceOpt(updatedSettings);
                                                                        }}
                                                                    />
                                                                }
                                                            />
                                                        </NxPanelGroup>

                                                        <NxPanelGroup
                                                            title={__('Select Tables', 'nexter-extension')}
                                                            actions={!isLoadingTables && <span className="nx-hint">{sprintf(
                                                                /* translators: %d: number of selected items */
                                                                __('%d selected', 'nexter-extension'),
                                                                replaceOpt[field]['tables'].length
                                                            )}</span>}
                                                            padded
                                                        >
                                                            {isLoadingTables ? (
                                                                <div className="nxp-flex nxp-justify-center nxp-py-20">
                                                                    <Spinner size="md" />
                                                                </div>
                                                            ) : (
                                                                <div className="nxt_chips" tabIndex={0} onKeyDown={handleKeyDown} role="group" aria-label={__('Database tables', 'nexter-extension')}>
                                                                    {Object.entries(wpTables).map(([id, name]) => {
                                                                        const on = replaceOpt[field]['tables'].includes(id);
                                                                        return (
                                                                            <button
                                                                                type="button"
                                                                                className={'nx-chip' + (on ? ' nx-chip--selected' : '')}
                                                                                aria-pressed={on}
                                                                                key={id}
                                                                                onClick={() => {
                                                                                    const updatedSettings = { ...replaceOpt };
                                                                                    const index = updatedSettings[field]['tables'].indexOf(id);
                                                                                    if (index === -1) {
                                                                                        updatedSettings[field]['tables'].push(id);
                                                                                    } else {
                                                                                        updatedSettings[field]['tables'].splice(index, 1);
                                                                                    }
                                                                                    setReplaceOpt(updatedSettings);
                                                                                }}
                                                                            >{name}</button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                            <p className="nx-hint">{__('Select one or more database tables where you want to search and replace text or URLs. Ctrl/Cmd + A selects all.', 'nexter-extension')}</p>
                                                        </NxPanelGroup>

                                                        <Button type="button" variant="outline" className="nxt_block_btn" loading={processReplace} onClick={(e) => replaceButtonClick(e, field)}>
                                                            {__('Dry Run', 'nexter-extension')}
                                                        </Button>
                                                        {replaceMsg && (
                                                            <div className="nxt-ext-error-message">{replaceMsg}</div>
                                                        )}
                                                    </div>
                                                )}

                                                {field === 'wp-duplicate-post' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup title={__('Who and when', 'nexter-extension')}>
                                                            <NxPanelRow label={__('Who Can Duplicate', 'nexter-extension')} stacked>
                                                                <Segmented
                                                                    className="nxt_seg_fill"
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duppost-access'] || 'all_users'}
                                                                    onChange={(val) => changeDupToggle(val, 'nxt-duppost-access', field)}
                                                                    options={[
                                                                        { value: 'all_users', label: __('All Users', 'nexter-extension') },
                                                                        { value: 'original_user', label: __('Original Author', 'nexter-extension') },
                                                                    ]}
                                                                />
                                                            </NxPanelRow>
                                                            <NxPanelRow label={__('Post Date', 'nexter-extension')} stacked>
                                                                <Segmented
                                                                    className="nxt_seg_fill"
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duppost-date'] || 'original_date'}
                                                                    onChange={(val) => changeDupToggle(val, 'nxt-duppost-date', field)}
                                                                    options={[
                                                                        { value: 'original_date', label: __('Duplicate Time', 'nexter-extension') },
                                                                        { value: 'current_date', label: __('Current Time', 'nexter-extension') },
                                                                    ]}
                                                                />
                                                            </NxPanelRow>
                                                            <NxPanelRow label={__('Post Author', 'nexter-extension')} stacked>
                                                                <Segmented
                                                                    className="nxt_seg_fill"
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duppost-author'] || 'current_author'}
                                                                    onChange={(val) => changeDupToggle(val, 'nxt-duppost-author', field)}
                                                                    options={[
                                                                        { value: 'current_author', label: __('Current User', 'nexter-extension') },
                                                                        { value: 'original_author', label: __('Original Author', 'nexter-extension') },
                                                                    ]}
                                                                />
                                                            </NxPanelRow>
                                                        </NxPanelGroup>
                                                        <NxPanelGroup title={__('The copy', 'nexter-extension')}>
                                                            <NxPanelRow label={__('Post Status', 'nexter-extension')} stacked>
                                                                <Dropdown
                                                                    options={Object.entries(duplicate_post_status).map(([id, name]) => ({
                                                                        value: id,
                                                                        label: name,
                                                                    }))}
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duppost-status'] || 'same'}
                                                                    onChange={(val) => {
                                                                        setSelectedPostStatus(duplicate_post_status[val] || duplicate_post_status.same);
                                                                        changeDupToggle(val, 'nxt-duppost-status', field);
                                                                    }}
                                                                    ariaLabel={__('Post Status', 'nexter-extension')}
                                                                />
                                                            </NxPanelRow>
                                                            <Field label={__('Postfix Text', 'nexter-extension')} htmlFor="postfix_txt">
                                                                <Input
                                                                    id="postfix_txt"
                                                                    placeholder={__('Enter Postfix Text', 'nexter-extension')}
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duplicate-postfix'] || ''}
                                                                    onChange={(e) => {
                                                                        const updatedSettings = { ...enabledSettings };
                                                                        updatedSettings[field].values['nxt-duplicate-postfix'] = e.target.value;
                                                                        setEnabledSettings(updatedSettings);
                                                                    }}
                                                                />
                                                            </Field>
                                                            <Field label={__('Slug Text', 'nexter-extension')} htmlFor="slug_txt">
                                                                <Input
                                                                    id="slug_txt"
                                                                    placeholder={__('Enter Slug Text', 'nexter-extension')}
                                                                    value={enabledSettings?.[field]?.values?.['nxt-duplicate-slug'] || ''}
                                                                    onChange={(e) => {
                                                                        const updatedSettings = { ...enabledSettings };
                                                                        updatedSettings[field].values['nxt-duplicate-slug'] = e.target.value;
                                                                        setEnabledSettings(updatedSettings);
                                                                    }}
                                                                />
                                                            </Field>
                                                        </NxPanelGroup>
                                                    </div>
                                                )}

                                                {field === 'content-post-order' && (
                                                    <NxPanelGroup title={__('Post types', 'nexter-extension')}>

                                                    <ToggleGrid
                                                        columns={2}
                                                        items={Object.keys(get_post_list).map((item) => ({
                                                            key: item,
                                                            label: get_post_list[item],
                                                        }))}
                                                        valueMap={Object.fromEntries(
                                                            Object.keys(get_post_list).map((item) => [
                                                                item,
                                                                !!(enabledSettings[field]?.values?.includes?.(item)),
                                                            ])
                                                        )}
                                                        onChange={(itemId, val) => handleArrayToggleGrid(itemId, val, field)}
                                                    />
                                                    </NxPanelGroup>
                                                )}

                                                {field === 'disable-gutenberg' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup>
                                                            <NxPanelRow label={__('Disable by Post Type', 'nexter-extension')} stacked>
                                                                <Segmented
                                                                    className="nxt_seg_fill"
                                                                    options={[
                                                                        { value: 'only-on',        label: __('Only On', 'nexter-extension') },
                                                                        { value: 'except-on',      label: __('Except On', 'nexter-extension') },
                                                                        { value: 'all-post-types', label: __('All Types', 'nexter-extension') },
                                                                    ]}
                                                                    value={enabledSettings?.[field]?.values?.type || 'only-on'}
                                                                    onChange={(val) => changeDupToggle(val, 'type', field)}
                                                                />
                                                            </NxPanelRow>
                                                        </NxPanelGroup>
                                                        {(enabledSettings?.[field]?.values?.type || 'only-on') !== 'all-post-types' && (
                                                            <NxPanelGroup title={__('Post types', 'nexter-extension')}>
                                                                <ToggleGrid
                                                                    columns={1}
                                                                    items={Object.keys(get_post_list)
                                                                        .filter((item) => item !== 'attachment' && item !== 'product')
                                                                        .map((item) => ({
                                                                            key: item,
                                                                            label: get_post_list[item],
                                                                        }))}
                                                                    valueMap={Object.fromEntries(
                                                                        Object.keys(get_post_list)
                                                                            .filter((item) => item !== 'attachment' && item !== 'product')
                                                                            .map((item) => [
                                                                                item,
                                                                                !!(enabledSettings[field]?.values?.posts?.includes(item)),
                                                                            ])
                                                                    )}
                                                                    onChange={(itemId, val) => handleArrayToggleGrid(itemId, val, field, 'posts')}
                                                                />
                                                            </NxPanelGroup>
                                                        )}
                                                        {(enabledSettings?.[field]?.values?.type || 'only-on') !== 'all-post-types' && (
                                                            <NxPanelGroup title={__('Frontend', 'nexter-extension')}>
                                                                <NxPanelRow
                                                                    label={__('Disable Frontend Block Styles', 'nexter-extension')}
                                                                    description={__('Remove default Gutenberg block CSS from the frontend for the selected types.', 'nexter-extension')}
                                                                    control={
                                                                        <Toggle
                                                                            label={__('Disable Frontend Block Styles', 'nexter-extension')}
                                                                            checked={!!enabledSettings[field]?.values?.frontend_style}
                                                                            onChange={(val) => changeDupToggle(val, 'frontend_style', field)}
                                                                        />
                                                                    }
                                                                />
                                                            </NxPanelGroup>
                                                        )}
                                                    </div>
                                                )}

                                                {field === 'redirect-404-page' && (
                                                    <NxPanelGroup>
                                                        <Field
                                                            label={__('Redirect to', 'nexter-extension')}
                                                            hint={__('This will be added after your main domain. For example: yoursite.com/page-not-found', 'nexter-extension')}
                                                            htmlFor="redirect-404-path"
                                                        >
                                                            <Input
                                                                id="redirect-404-path"
                                                                type="text"
                                                                placeholder={__('Enter Path URL (e.g. new-404-page)', 'nexter-extension')}
                                                                value={enabledSettings?.[field]?.values || ''}
                                                                onChange={(e) => {
                                                                    const updatedSettings = { ...enabledSettings };
                                                                    updatedSettings[field].values = e.target.value;
                                                                    setEnabledSettings(updatedSettings);
                                                                }}
                                                            />
                                                        </Field>
                                                    </NxPanelGroup>
                                                )}

                                                {field === 'public-preview-drafts' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup>
                                                            <NxPanelRow
                                                                label={__('Link expiry', 'nexter-extension')}
                                                                description={__('Set how long the preview link stays active', 'nexter-extension')}
                                                                control={
                                                                    <span className="nxt_inline_unit">
                                                                        <Input
                                                                            type="number"
                                                                            min={1}
                                                                            max={365}
                                                                            step={1}
                                                                            className="nx-input--sm nxt_num"
                                                                            aria-label={__('Days', 'nexter-extension')}
                                                                            value={enabledSettings[field]?.values?.days || 3}
                                                                            onChange={(e) => {
                                                                                const updatedSettings = { ...enabledSettings };
                                                                                if (updatedSettings[field]) {
                                                                                    updatedSettings[field].values.days = e.target.value;
                                                                                }
                                                                                setEnabledSettings(updatedSettings);
                                                                            }}
                                                                        />
                                                                        <span className="nx-hint">{__('days', 'nexter-extension')}</span>
                                                                    </span>
                                                                }
                                                            />
                                                        </NxPanelGroup>
                                                        <NxPanelGroup title={__('Post types', 'nexter-extension')}>
                                                            <ToggleGrid
                                                                columns={1}
                                                                items={Object.keys(get_post_list)
                                                                    .filter((item) => item !== 'attachment')
                                                                    .map((item) => ({
                                                                        key: item,
                                                                        label: get_post_list[item],
                                                                    }))}
                                                                valueMap={Object.fromEntries(
                                                                    Object.keys(get_post_list)
                                                                        .filter((item) => item !== 'attachment')
                                                                        .map((item) => [
                                                                            item,
                                                                            !!(enabledSettings[field]?.values?.posts?.includes(item)),
                                                                        ])
                                                                )}
                                                                onChange={(itemId, val) => handleArrayToggleGrid(itemId, val, field, 'posts')}
                                                            />
                                                        </NxPanelGroup>
                                                    </div>
                                                )}

                                                {field === 'regenerate-thumbnails' && (() => {
                                                    const allSizes      = Object.keys(regen_thumbneils || {}).map((item) => regen_thumbneils[item]);
                                                    const selectedSizes = allSizes.filter((size) => !disabledRegenSizes.includes(size));
                                                    const running       = ['scanning', 'running', 'stopping'].includes(regenProgress?.status);
                                                    const processed     = regenProgress ? Math.min(regenProgress.done + regenProgress.failed, regenProgress.total) : 0;
                                                    const percent       = (regenProgress && regenProgress.total > 0) ? Math.round((processed / regenProgress.total) * 100) : 0;
                                                
                                                    let barVariant = 'brand';
                                                    if (regenProgress?.status === 'done')  barVariant = regenProgress.failed > 0 ? 'warning' : 'success';
                                                    if (regenProgress?.status === 'error') barVariant = 'error';
                                                
                                                    return (
                                                        <div className="nxt_panel_stack">
                                                            {allSizes.length === 0 ? (
                                                                <NxPanelGroup>
                                                                    <NxPanelRow description={__('No image sizes are available. They are either all switched off under Disable Image Sizes, or none are registered yet.', 'nexter-extension')} />
                                                                </NxPanelGroup>
                                                            ) : (
                                                                <NxPanelGroup
                                                                    title={__('Sizes to regenerate', 'nexter-extension')}
                                                                    actions={<span className="nx-hint">{sprintf(
                                                                        /* translators: 1: selected size count, 2: total size count */
                                                                        __('%1$d of %2$d sizes selected', 'nexter-extension'),
                                                                        selectedSizes.length,
                                                                        allSizes.length
                                                                    )}</span>}
                                                                >
                                                                    <ToggleGrid
                                                                        columns={2}
                                                                        items={allSizes.map((size) => ({ key: size, label: size }))}
                                                                        valueMap={Object.fromEntries(allSizes.map((size) => [size, !disabledRegenSizes.includes(size)]))}
                                                                        onChange={(sizeId, val) => toggleRegenSize(sizeId, val)}
                                                                    />
                                                                </NxPanelGroup>
                                                            )}
                                                
                                                            {regenProgress && (
                                                                <div className={`nxt-regen-panel${running ? ' nxt-regen-panel--running' : ''}`}>
                                                                    <div className="nxt-regen-panel__head">
                                                                        <span className="nxt-regen-panel__status">
                                                                            {regenProgress.status === 'scanning' && __('Scanning media library...', 'nexter-extension')}
                                                                            {regenProgress.status === 'running' && sprintf(
                                                                                /* translators: 1: images processed so far, 2: total images */
                                                                                __('Regenerating %1$d of %2$d', 'nexter-extension'), processed, regenProgress.total)}
                                                                            {regenProgress.status === 'stopping' && __('Stopping...', 'nexter-extension')}
                            {regenProgress.status === 'done' && __('Finished', 'nexter-extension')}
                                                                            {regenProgress.status === 'stopped' && __('Stopped', 'nexter-extension')}
                                                                            {regenProgress.status === 'empty' && __('No images found to regenerate', 'nexter-extension')}
                                                                            {regenProgress.status === 'error' && (regenProgress.message || __('Something went wrong', 'nexter-extension'))}
                                                                        </span>
                                                                        {regenProgress.total > 0 && (
                                                                            <span className={`nxt-regen-panel__pct nxt-regen-panel__pct--${barVariant}`}>{percent}%</span>
                                                                        )}
                                                                    </div>
                                                
                                                                    <Progress value={percent} variant={barVariant} />
                                                
                                                                    {regenProgress.total > 0 && (
                                                                        <div className="nxt-regen-stats">
                                                                            <span className="nxt-regen-stat nxt-regen-stat--ok">
                                                                                <i className="nxt-regen-dot" aria-hidden="true" />
                                                                                { /* translators: %d: number of images regenerated */sprintf(__('%d regenerated', 'nexter-extension'), regenProgress.done)}
                                                                            </span>
                                                                            {regenProgress.failed > 0 && (
                                                                                <span className="nxt-regen-stat nxt-regen-stat--fail">
                                                                                    <i className="nxt-regen-dot" aria-hidden="true" />
                                                                                    { /* translators: %d: number of images that failed */sprintf(__('%d failed', 'nexter-extension'), regenProgress.failed)}
                                                                                </span>
                                                                            )}
                                                                            <span className="nxt-regen-stat nxt-regen-stat--rest">
                                                                                <i className="nxt-regen-dot" aria-hidden="true" />
                                                                                { /* translators: %d: number of images remaining */sprintf(__('%d remaining', 'nexter-extension'), Math.max(regenProgress.total - processed, 0))}
                                                                            </span>
                                                                        </div>
                                                                    )}
                                                
                                                                    {running && (
                                                                        <span className="nxt-regen-note">
                                                                            {__('Keep this window open until it finishes.', 'nexter-extension')}
                                                                        </span>
                                                                    )}
                                                
                                                                    {regenProgress.failures?.length > 0 && (
                                                                        <details className="nxt-regen-failures">
                                                                            <summary className="nxp-body">
                                                                                { /* translators: %d: number of images that could not be regenerated */sprintf(__('Show %d image(s) that could not be regenerated', 'nexter-extension'), regenProgress.failures.length)}
                                                                            </summary>
                                                                            <ul>
                                                                                {regenProgress.failures.slice(0, 20).map((fail, idx) => (
                                                                                    <li key={`${fail.id}-${idx}`} className="nxp-body">
                                                                                        { /* translators: 1: image ID, 2: error message */sprintf(__('#%1$s - %2$s', 'nexter-extension'), fail.id, fail.message)}
                                                                                    </li>
                                                                                ))}
                                                                            </ul>
                                                                        </details>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })()}

                                                {field === 'taxonomy-order' && (
                                                    <NxPanelGroup title={__('Taxonomies', 'nexter-extension')}>

                                                    <ToggleGrid
                                                        columns={2}
                                                        items={Object.entries(get_taxonomy_list)
                                                            .filter(([post_type]) => post_type !== 'attachment')
                                                            .flatMap(([post_type, taxonomies]) =>
                                                                Object.entries(taxonomies).map(([taxonomy_key, taxonomy_label]) => ({
                                                                    key: taxonomy_key,
                                                                    label: `${get_post_list[post_type]} › ${taxonomy_label}`,
                                                                }))
                                                            )}
                                                        valueMap={Object.fromEntries(
                                                            Object.entries(get_taxonomy_list)
                                                                .filter(([post_type]) => post_type !== 'attachment')
                                                                .flatMap(([, taxonomies]) =>
                                                                    Object.keys(taxonomies).map((taxonomy_key) => [
                                                                        taxonomy_key,
                                                                        !!(enabledSettings[field]?.values?.taxonomy?.includes(taxonomy_key)),
                                                                    ])
                                                                )
                                                        )}
                                                        onChange={(itemId, val) => handleArrayToggleGrid(itemId, val, field, 'taxonomy')}
                                                    />
                                                    </NxPanelGroup>
                                                )}

                                                {field === 'smtp-email' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup>
                                                            <NxPanelRow label={__('Mailer', 'nexter-extension')} stacked>
                                                                <Segmented
                                                                    className="nxt_seg_fill"
                                                                    options={[
                                                                        { value: 'gmail', label: __('Gmail SMTP', 'nexter-extension') },
                                                                        { value: 'custom', label: __('Custom SMTP', 'nexter-extension') },
                                                                    ]}
                                                                    value={enabledSettings?.[field]?.values?.type || 'gmail'}
                                                                    onChange={(val) => changeDupToggle(val, 'type', field)}
                                                                />
                                                            </NxPanelRow>
                                                        </NxPanelGroup>
                                                        {enabledSettings?.[field]?.values?.type === 'gmail' && (
                                                            <>
                                                                <NxPanelGroup title={__('Sender', 'nexter-extension')}>
                                                                    <Field label={__('From Email', 'nexter-extension')} htmlFor="email_txt">
                                                                    <Input
                                                                        id="email_txt"
                                                                        value={enabledSettings?.[field]?.values?.email || ''}
                                                                        placeholder={__('Enter From Email ID', 'nexter-extension')}
                                                                        onChange={(e) => {
                                                                            const updatedSettings = { ...enabledSettings };
                                                                            updatedSettings[field].values.email = e.target.value;
                                                                            delete updatedSettings[field]?.values?.access_token;
                                                                            setEnabledSettings(updatedSettings);
                                                                            setMessage('');
                                                                            setIsError(false);
                                                                        }}
                                                                    />
                                                                </Field>
                                                                    <Field label={__('From Name', 'nexter-extension')} htmlFor="from_name_txt">
                                                                    <Input
                                                                        id="from_name_txt"
                                                                        placeholder={__('Enter From Name', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.name || ''}
                                                                        onChange={(e) => {
                                                                            const updatedSettings = { ...enabledSettings };
                                                                            updatedSettings[field].values.name = e.target.value;
                                                                            delete updatedSettings[field]?.values?.access_token;
                                                                            setEnabledSettings(updatedSettings);
                                                                            setMessage('');
                                                                            setIsError(false);
                                                                        }}
                                                                    />
                                                                </Field>
                                                                </NxPanelGroup>
                                                                <NxPanelGroup title={__('Google API', 'nexter-extension')}>
                                                                    <Field label={__('Client ID', 'nexter-extension')} htmlFor="client_id">
                                                                    <Input
                                                                        id="client_id"
                                                                        placeholder={__('Enter Google Client ID', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.gclient_id || ''}
                                                                        onChange={(e) => {
                                                                            const updatedSettings = { ...enabledSettings };
                                                                            updatedSettings[field].values.gclient_id = e.target.value;
                                                                            delete updatedSettings[field]?.values?.access_token;
                                                                            setEnabledSettings(updatedSettings);
                                                                            setMessage('');
                                                                            setIsError(false);
                                                                        }}
                                                                    />
                                                                    <p className="nx-hint">
                                                                        {__('Enable Gmail API and Generate Client ID and Secret ID from Google Cloud Platform. Click Here to ', 'nexter-extension')}
                                                                        <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="nx-link">{__('Generate.', 'nexter-extension')}</a>
                                                                    </p>
                                                                </Field>
                                                                    <Field label={__('Client Secret', 'nexter-extension')} htmlFor="secret_id">
                                                                    <Input
                                                                        id="secret_id"
                                                                        type="password"
                                                                        autoComplete="new-password"
                                                                        placeholder={__('Enter Google Client Secret', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.gsecret_key || ''}
                                                                        onChange={(e) => {
                                                                            const updatedSettings = { ...enabledSettings };
                                                                            updatedSettings[field].values.gsecret_key = e.target.value;
                                                                            delete updatedSettings[field]?.values?.access_token;
                                                                            setEnabledSettings(updatedSettings);
                                                                            setMessage('');
                                                                            setIsError(false);
                                                                        }}
                                                                    />
                                                                </Field>
                                                                    {nxtext_ajax_object?.smtp_url && (
                                                                        <CopyInput
                                                                            label={__('Redirect URL', 'nexter-extension')}
                                                                            value={nxtext_ajax_object?.smtp_url || ''}
                                                                            copyText={__('Copy', 'nexter-extension')}
                                                                            copiedText={__('Copied', 'nexter-extension')}
                                                                            copyLabel={__('Copy Redirect URL', 'nexter-extension')}
                                                                        />
                                                                    )}
                                                                </NxPanelGroup>
                                                            </>
                                                        )}
                                                        {enabledSettings?.[field]?.values?.type === 'custom' && (
                                                            <>
                                                                <NxPanelGroup title={__('Sender', 'nexter-extension')}>
                                                                    <Field label={__('From Email', 'nexter-extension')} htmlFor="custom_from_email">
                                                                    <Input
                                                                        type="email"
                                                                        id="custom_from_email"
                                                                        placeholder={__('Enter From Email ID', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.from_email || ''}
                                                                        onChange={(e) => handleChange('from_email', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                    <Field label={__('From Name', 'nexter-extension')} htmlFor="custom_from_name">
                                                                    <Input
                                                                        id="custom_from_name"
                                                                        placeholder={__('Enter From Name', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.from_name || ''}
                                                                        onChange={(e) => handleChange('from_name', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                </NxPanelGroup>
                                                                <NxPanelGroup title={__('Server', 'nexter-extension')}>
                                                                    <Field label={__('SMTP Host', 'nexter-extension')} htmlFor="host">
                                                                    <Input
                                                                        id="host"
                                                                        placeholder={__('Enter SMTP Host', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.host || ''}
                                                                        onChange={(e) => handleChange('host', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                    <Field label={__('SMTP Port', 'nexter-extension')} htmlFor="port">
                                                                    <Input
                                                                        type="number"
                                                                        id="port"
                                                                        placeholder={__('Enter SMTP Port', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.port || ''}
                                                                        onChange={(e) => handleChange('port', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                    <NxPanelRow label={__('Encryption', 'nexter-extension')} stacked>
                                                                        <Segmented
                                                                            className="nxt_seg_fill"
                                                                            value={enabledSettings?.[field]?.values?.custom?.encryption || 'none'}
                                                                            onChange={(val) => handleChange('encryption', val, field)}
                                                                            options={[
                                                                                { value: 'none', label: __('None', 'nexter-extension') },
                                                                                { value: 'ssl', label: __('SSL', 'nexter-extension') },
                                                                                { value: 'tls', label: __('TLS', 'nexter-extension') },
                                                                            ]}
                                                                        />
                                                                    </NxPanelRow>
                                                                    <NxPanelRow
                                                                        label={__('Auto TLS', 'nexter-extension')}
                                                                        description={__('By default, TLS encryption is automatically used if the server supports it.', 'nexter-extension')}
                                                                        control={
                                                                            <Toggle
                                                                                id="auto_tls"
                                                                                label={__('Auto TLS', 'nexter-extension')}
                                                                                checked={!!enabledSettings?.[field]?.values?.custom?.autoTLS}
                                                                                onChange={(val) => handleChange('autoTLS', val, field)}
                                                                            />
                                                                        }
                                                                    />
                                                                    <NxPanelRow
                                                                        label={__('Authentication', 'nexter-extension')}
                                                                        description={__('Sign in to the server with the username and password below.', 'nexter-extension')}
                                                                        control={
                                                                            <Toggle
                                                                                id="auth"
                                                                                label={__('Authentication', 'nexter-extension')}
                                                                                checked={!!enabledSettings?.[field]?.values?.custom?.auth}
                                                                                onChange={(val) => handleChange('auth', val, field)}
                                                                            />
                                                                        }
                                                                    />
                                                                </NxPanelGroup>
                                                                <NxPanelGroup title={__('Credentials', 'nexter-extension')}>
                                                                    <Field label={__('SMTP Username', 'nexter-extension')} htmlFor="username">
                                                                    <Input
                                                                        type="text"
                                                                        autoComplete="new-username"
                                                                        id="username"
                                                                        placeholder={__('Enter SMTP Username', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.username || ''}
                                                                        onChange={(e) => handleChange('username', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                    <Field
                                                                    label={__('SMTP Password', 'nexter-extension')}
                                                                    tooltip={__(
                                                                        'For providers like Brevo, SendGrid or Mailgun, this is your API key, not your account password.',
                                                                        'nexter-extension'
                                                                    )}
                                                                    htmlFor="smtp_password"
                                                                >
                                                                    <Input
                                                                        type="password"
                                                                        autoComplete="new-password"
                                                                        id="smtp_password"
                                                                        placeholder={__('Enter SMTP Password', 'nexter-extension')}
                                                                        value={enabledSettings?.[field]?.values?.custom?.password || ''}
                                                                        onChange={(e) => handleChange('password', e.target.value, field)}
                                                                    />
                                                                </Field>
                                                                </NxPanelGroup>
                                                            </>
                                                        )}
                                                        {((enabledSettings?.[field]?.values?.type === 'gmail' && enabledSettings?.[field]?.values?.access_token && enabledSettings?.[field]?.values?.email) || (enabledSettings?.[field]?.values?.type === 'custom' && enabledSettings?.[field]?.values?.custom?.connect)) && (
                                                                <NxPanelGroup title={__('Test', 'nexter-extension')}>
<Field label={__('Send Test Email', 'nexter-extension')} htmlFor="send_to">
                                                                    <div className="nxt_inline_action">
                                                                        <Input
                                                                            type="email"
                                                                            id="send_to"
                                                                            
                                                                            placeholder={__('Type email here to check SMTP', 'nexter-extension')}
                                                                            value={sendMailTo || ''}
                                                                            onChange={(e) => setSendMailTo(e.target.value || '')}
                                                                        />
                                                                        <Button
                                                                            type="button"
                                                                            variant="primary"
                                                                            
                                                                            loading={sendMailProcess === 'loader'}
                                                                            onClick={(e) => smtpSendMail(e, enabledSettings?.[field]?.values?.type)}
                                                                        >
                                                                            {sendMailProcess === 'success'
                                                                                ? __('Sent', 'nexter-extension')
                                                                                : sendMailProcess === 'failed'
                                                                                  ? __('Failed', 'nexter-extension')
                                                                                  : __('Send', 'nexter-extension')}
                                                                        </Button>
                                                                    </div>
                                                                </Field>
</NxPanelGroup>
                                                            )}
                                                        { msgType == enabledSettings?.[field]?.values?.type && message && 
                                                                <div className={isError ? 'nxt-ext-error-message' : 'nxt-ext-success-message'}>{message}</div>
                                                            }
                                                    </div>
                                                )}

                                                {field === 'view-admin-role' && (
                                                    <div className="nxt_panel_stack">
                                                        <NxPanelGroup padded>
                                                            <img src={nxtext_ajax_object.nxtex_url + 'assets/images/view-admin-role.png'} className="nxt_panel_media" alt="" />
                                                            <p className="nx-prow__desc">{__('Please refresh the page to see your settings in the admin bar.', 'nexter-extension')}</p>
                                                        </NxPanelGroup>
                                                        <div className="nx-alert nx-alert--warning" role="note">
                                                            <span className="nx-alert__icon" aria-hidden="true"><NxIcon.warning size={18} /></span>
                                                            <div className="nx-alert__body">
                                                                <p className="nxt_alert_p">
                                                                    <b>{__('Notice :', 'nexter-extension')}</b>{' '}
                                                                    {__('If you lose access to your administrator account, recover it by visiting: ', 'nexter-extension')}
                                                                    <a href={viewResetUrl} target="_blank" rel="noopener noreferrer" className="nx-link nxt_break">{viewResetUrl}</a>
                                                                </p>
                                                                <p className="nxt_alert_p">
                                                                    <b>{__('Important :', 'nexter-extension')}</b>{' '}
                                                                    {__('If you\'re using', 'nexter-extension')} <b>{__('Ninja Firewall', 'nexter-extension')}</b>,
                                                                    {__(' ensure the option "Block attempts to gain administrative privileges" is unchecked in Firewall Policies before switching to a non-admin role. This prevents accidental lockouts from your admin account.', 'nexter-extension')}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                </div>
                            );
                        })}
                    </div>
                </Modal>
            )}
            {isPopupProVisible &&
                <ProNotice isPopupVisible={isPopupProVisible} setIsPopupVisible={setIsPopupProVisible} />
            }
            {isPopupExtensionInstall &&
                <ExtensionInstallPopup isPopupExtensionInstall={isPopupExtensionInstall} setIsPopupExtensionInstall={setIsPopupExtensionInstall} />
            }
        </NxPage>
    );
}

export default Settings;