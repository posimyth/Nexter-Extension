import React,{ useEffect, useState, useRef, useCallback, useMemo } from "react";
import { __, sprintf } from '@wordpress/i18n';
import SnipContent from "./snippets-content";
import SmartConditionalLogic from "./SmartConditionalLogic";
import { useNavigate, useParams, useLocation  } from "react-router-dom";
import { csPath } from "../ds/paths";
import { debounce } from 'lodash';
import { Link } from 'react-router-dom';

import { format } from 'date-fns';
import Flatpickr from 'react-flatpickr';
// import 'flatpickr/dist/themes/airbnb.css';
import 'flatpickr/dist/themes/light.css';
import './SmartConditionalLogic.scss';
import '../style/global.scss';
import isEqual from 'lodash.isEqual';
import WdkPopup from '../reusable/wdk-popup';
import { Tooltip } from 'nexter-ui-component';
import NxSwitch from 'nxt-dashboard/components/nx-switch';
import NxPage from 'nxt-dashboard/components/nx-page';
import NxButton from 'nxt-dashboard/components/nx-button';
import NxSelect from 'nxt-dashboard/components/nx-select';
import NxMenuButton from 'nxt-dashboard/components/nx-menu';
import { NxField } from 'nxt-dashboard/components/nx-form';
import { NxConfirm, NxSkeletonRows } from 'nxt-dashboard/components/nx-feedback';
import { NxIcon } from 'nxt-dashboard/components/nx-ui-icons';
import { Alert } from 'nxt-dashboard/components/nx-controls';
import { LANGS } from '../ds/lang';
import { csToast } from '../ds/toast';

/* The save flow reports through toast.success / toast.error; those now go to
   the design system's notifications. */
const toast = {
    success: ( m ) => csToast( { tone: 'success', title: String( m ?? '' ) } ),
    error: ( m ) => csToast( { tone: 'error', title: String( m ?? '' ) } ),
    info: ( m ) => csToast( { tone: 'info', title: String( m ?? '' ) } ),
};

const phpErrorCodes = [
    'syntax_error',           // Single syntax errors (missing semicolons, quotes, etc.)
    'parse_error',           // Parse errors from syntax checking  
    'multiple_syntax_errors', // Multiple syntax issues found
    'php_parse_error',       // Parse errors during execution
    'php_exception',         // General exceptions during execution
    'php_error',             // Fatal errors during execution
    'execution_error',       // Runtime execution errors
    'empty_code',            // No PHP code provided
    'loopback_request_failed' // Loopback validation failures
];


let autoDDList = {
    'Site-Wide': {
        'For PHP Snippets': {
            run_everywhere: {
                label: __('Run on All Pages (Frontend + Admin)', 'nexter-extension'),
                tooltip: __('Run this PHP snippet on every page (frontend and backend)', 'nexter-extension')
            },
            frontend_only: {
                label: __('Frontend Pages Only', 'nexter-extension'),
                tooltip: __('Run this snippet only on the frontend of the site', 'nexter-extension')
            },
            admin_only: {
                label: __('Admin Dashboard Only', 'nexter-extension'),
                tooltip: __('Run this snippet only in the WordPress admin area', 'nexter-extension')
            }
        },
        'Entire Site (No Placement)': {
            site_header: {
                label: __('Global Header (All Pages)', 'nexter-extension'),
                tooltip: __('Insert into the site-wide header area', 'nexter-extension')
            },
            site_body: {
                label: __('Global Body (All Pages)', 'nexter-extension'),
                tooltip: __('Insert into the site-wide body area', 'nexter-extension')
            },
            site_footer: {
                label: __('Global Footer (All Pages)', 'nexter-extension'),
                tooltip: __('Insert into the site-wide footer area', 'nexter-extension')
            }
        },
        'Entire Admin Area': {
            admin_header: {
                label: __('Admin Header Area', 'nexter-extension'),
                tooltip: __('Insert into the WordPress admin header area', 'nexter-extension')
            },
            admin_footer: {
                label: __('Admin Footer Area', 'nexter-extension'),
                tooltip: __('Insert into the WordPress admin footer area', 'nexter-extension')
            }
        },
        'Target via CSS Selector': {
            before_html_element: {
                label: __('Insert Before Element', 'nexter-extension'),
                tooltip: __('Insert content before a selected HTML element using CSS selector', 'nexter-extension'),
                pro: true
            },
            after_html_element: {
                label: __('Insert After Element', 'nexter-extension'),
                tooltip: __('Insert content after a selected HTML element using CSS selector', 'nexter-extension'),
                pro: true
            },
            start_html_element: {
                label: __('Insert at Start of Element', 'nexter-extension'),
                tooltip: __('Insert content at the start of the selected HTML element', 'nexter-extension'),
                pro: true
            },
            end_html_element: {
                label: __('Insert at End of Element', 'nexter-extension'),
                tooltip: __('Insert content at the end of the selected HTML element', 'nexter-extension'),
                pro: true
            },
            replace_html_element: {
                label: __('Replace Target Element', 'nexter-extension'),
                tooltip: __('Replace the selected HTML element with your custom content', 'nexter-extension'),
                pro: true
            }
        }
    },
    'Specific Pages/Posts': {
        'All Post Types (Page/Post/CPT)': {
            insert_before_post: {
                label: __('Before Post Element', 'nexter-extension'),
                tooltip: __('Insert content before the entire post element', 'nexter-extension')
            },
            insert_after_post: {
                label: __('After Post Element', 'nexter-extension'),
                tooltip: __('Insert content after the entire post element', 'nexter-extension')
            },
            insert_before_content: {
                label: __('Before Post Content', 'nexter-extension'),
                tooltip: __('Insert content before the main content area', 'nexter-extension')
            },
            insert_after_content: {
                label: __('After Post Content', 'nexter-extension'),
                tooltip: __('Insert content after the main content area', 'nexter-extension')
            },
            insert_before_paragraph: {
                label: __('Before Paragraph', 'nexter-extension'),
                tooltip: __('Insert content before a specific paragraph', 'nexter-extension')
            },
            insert_after_paragraph: {
                label: __('After Paragraph', 'nexter-extension'),
                tooltip: __('Insert content after a specific paragraph', 'nexter-extension')
            }
        },
        'Taxonomy & Archive Pages': {
            insert_before_excerpt: {
                label: __('Before Post Excerpt', 'nexter-extension'),
                tooltip: __('Insert content before the excerpt in listings', 'nexter-extension')
            },
            insert_after_excerpt: {
                label: __('After Post Excerpt', 'nexter-extension'),
                tooltip: __('Insert content after the excerpt in listings', 'nexter-extension')
            },
            between_posts: {
                label: __('Between Posts in Loop', 'nexter-extension'),
                tooltip: __('Insert content between post listings', 'nexter-extension')
            },
            before_post: {
                label: __('Before Each Post in Loop', 'nexter-extension'),
                tooltip: __('Insert content before individual posts in archive pages', 'nexter-extension')
            },
            before_x_post: {
                label: __('Before X Post', 'nexter-extension'),
                tooltip: __('Insert content before a specific post number (e.g., before 3rd post)', 'nexter-extension'),
                hasNumberInput: true,
                inputLabel: __('Post Number', 'nexter-extension'),
                inputPlaceholder: __('Enter post number (e.g., 3)', 'nexter-extension')
            },
            after_x_post: {
                label: __('After X Post', 'nexter-extension'),
                tooltip: __('Insert content after a specific post number (e.g., after 2nd post)', 'nexter-extension'),
                hasNumberInput: true,
                inputLabel: __('Post Number', 'nexter-extension'),
                inputPlaceholder: __('Enter post number (e.g., 2)', 'nexter-extension')
            }
        },
        'In Content': {
            insert_after_words: {
                label: __('After X Words in Content', 'nexter-extension'),
                tooltip: __('Insert content after a specified number of words', 'nexter-extension'),
                pro: true
            },
            insert_every_words: {
                label: __('Insert Every X Words', 'nexter-extension'),
                tooltip: __('Insert content at intervals of a specified word count', 'nexter-extension'),
                pro: true
            },
            insert_after_25: {
                label: __('After 25% of Content', 'nexter-extension'),
                tooltip: __('Insert content after the first 25% of the content', 'nexter-extension'),
                pro: true
            },
            insert_after_33: {
                label: __('After 33% of Content', 'nexter-extension'),
                tooltip: __('Insert content after 33% of the content', 'nexter-extension'),
                pro: true
            },
            insert_middle_content: {
                label: __('Midpoint (50%) of Content', 'nexter-extension'),
                tooltip: __('Insert content in the middle of the main content', 'nexter-extension'),
                pro: true
            },
            insert_after_66: {
                label: __('After 66% of Content', 'nexter-extension'),
                tooltip: __('Insert content after 66% of the content', 'nexter-extension'),
                pro: true
            },
            insert_after_75: {
                label: __('After 75% of Content', 'nexter-extension'),
                tooltip: __('Insert content after 75% of the content', 'nexter-extension'),
                pro: true
            },
            insert_after_80: {
                label: __('After 80% of Content', 'nexter-extension'),
                tooltip: __('Insert content after 80% of the content', 'nexter-extension'),
                pro: true
            }
        }
    },
    'eCommerce-Specific': {
        'WooCommerce': {
            wc_before_list_products: {
                label: __('Before Product Listing', 'nexter-extension'),
                tooltip: __('Insert content before product listing on shop/archive pages', 'nexter-extension')
            },
            wc_after_list_products: {
                label: __('After Product Listing', 'nexter-extension'),
                tooltip: __('Insert content after product listing on shop/archive pages', 'nexter-extension')
            },
            wc_before_single_product: {
                label: __('Before Single Product', 'nexter-extension'),
                tooltip: __('Insert content before the single product wrapper', 'nexter-extension')
            },
            wc_after_single_product: {
                label: __('After Single Product', 'nexter-extension'),
                tooltip: __('Insert content after the single product wrapper', 'nexter-extension')
            },
            wc_before_single_product_summary: {
                label: __('Before Product Summary', 'nexter-extension'),
                tooltip: __('Insert content before the summary section of single product', 'nexter-extension')
            },
            wc_after_single_product_summary: {
                label: __('After Product Summary', 'nexter-extension'),
                tooltip: __('Insert content after the summary section of single product', 'nexter-extension')
            },
            wc_before_cart: {
                label: __('Before Cart Content', 'nexter-extension'),
                tooltip: __('Insert content before the cart contents', 'nexter-extension')
            },
            wc_after_cart: {
                label: __('After Cart Content', 'nexter-extension'),
                tooltip: __('Insert content after the cart contents', 'nexter-extension')
            },
            wc_before_checkout_form: {
                label: __('Before Checkout Form', 'nexter-extension'),
                tooltip: __('Insert content before the checkout form', 'nexter-extension')
            },
            wc_after_checkout_form: {
                label: __('After Checkout Form', 'nexter-extension'),
                tooltip: __('Insert content after the checkout form', 'nexter-extension')
            },
            wc_before_checkout_button: {
                label: __('Before Checkout Button', 'nexter-extension'),
                tooltip: __('Insert content before the checkout button', 'nexter-extension')
            },
            wc_after_checkout_button: {
                label: __('After Checkout Button', 'nexter-extension'),
                tooltip: __('Insert content after the checkout button', 'nexter-extension')
            },
            wc_before_thank_you_page: {
                label: __('Before Thank You Page', 'nexter-extension'),
                tooltip: __('Insert content before the order confirmation (Thank You) page', 'nexter-extension')
            }
        },
        'Easy Digital Downloads': {
            edd_purchase_link_top: {
                label: __('Before Purchase Button', 'nexter-extension'),
                tooltip: __('Insert content before the purchase/download button', 'nexter-extension')
            },
            edd_purchase_link_end: {
                label: __('After Purchase Button', 'nexter-extension'),
                tooltip: __('Insert content after the purchase/download button', 'nexter-extension')
            },
            edd_before_download_content: {
                label: __('Before Single Download', 'nexter-extension'),
                tooltip: __('Insert content before the single download content', 'nexter-extension')
            },
            edd_after_download_content: {
                label: __('After Single Download', 'nexter-extension'),
                tooltip: __('Insert content after the single download content', 'nexter-extension')
            },
            edd_before_checkout_cart: {
                label: __('Before Checkout Cart', 'nexter-extension'),
                tooltip: __('Insert content before the EDD checkout cart', 'nexter-extension')
            },
            edd_after_checkout_cart: {
                label: __('After Checkout Cart', 'nexter-extension'),
                tooltip: __('Insert content after the EDD checkout cart', 'nexter-extension')
            },
            edd_before_purchase_form: {
                label: __('Before Checkout Form', 'nexter-extension'),
                tooltip: __('Insert content before the EDD checkout form', 'nexter-extension')
            },
            edd_after_purchase_form: {
                label: __('After Checkout Form', 'nexter-extension'),
                tooltip: __('Insert content after the EDD checkout form', 'nexter-extension')
            }
        },
        'MemberPress': {
            'mepr-above-checkout-form': {
                label: __('Before Registration Form', 'nexter-extension'),
                tooltip: __('Insert content above the MemberPress registration form', 'nexter-extension')
            },
            'mepr-checkout-before-submit': {
                label: __('Before Submit (Checkout) Button', 'nexter-extension'),
                tooltip: __('Insert content before the MemberPress checkout submit button', 'nexter-extension')
            },
            'mepr-checkout-before-coupon-field': {
                label: __('Before Coupon (Checkout) Field', 'nexter-extension'),
                tooltip: __('Insert content before the coupon field in checkout', 'nexter-extension')
            },
            'mepr_before_account_subscriptions': {
                label: __('Before Content (Subscription Tab)', 'nexter-extension'),
                tooltip: __('Insert content before the subscriptions section in MemberPress', 'nexter-extension')
            },
            'mepr-login-form-before-submit': {
                label: __('Before Submit Button (Login Form)', 'nexter-extension'),
                tooltip: __('Insert content before the login form submit button', 'nexter-extension')
            },
            'mepr_unauthorized_message_before': {
                label: __('Before Unauthorized Message', 'nexter-extension'),
                tooltip: __('Insert content before unauthorized access message', 'nexter-extension')
            },
            'mepr_unauthorized_message_after': {
                label: __('After Unauthorized Message', 'nexter-extension'),
                tooltip: __('Insert content after unauthorized access message', 'nexter-extension')
            }
        }
    }
};


const Create_Edit_Snippet = (props) => {
    const navigate = useNavigate();

    const { state } = useLocation();

    const { id } = useParams();
    const [loader, setLoader] = useState(true);
    const [title, setTitle] = useState('');
    const langCode = useRef('');
    const phpCode = useRef('');
    const htmlCode = useRef('');
    const cssCode = useRef('');
    const javaSCode = useRef('');
    const [isOpen, setIsOpen] = useState(false);
    const [selectedOption, setSelectedOption] = useState(state?.type == 'all' ? "php" : state?.type || "php");
    const [insertion, setInsertion] = useState('auto');
    const [customname, setCustomname] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [tags, setTags] = useState([]);
    const [snippet_note, setSnippetNote] = useState('');

    const [hooksPriority, setHooksPriority] = useState(10);
    const [message, setMessage] = useState('');
    const [warning, setWarning] = useState(true);
    const [titleError, setTitleError] = useState('');
    
    const [in_ex_option, setInExOpt] = useState([]);
    const [specificOpt, setSpecificOpt] = useState([]);
    const [displayRules, setDisplayRules] = useState({ include: [], exclude: [] });

    const [saveButton, setSaveButton] = useState(__('Create', 'nexter-extension'));

    const [inSubField, setInSubField] = useState([]);
    const [exSubField, setExSubField] = useState([]);

    // Initialize state with null values
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [formattedStart, setFormattedStart] = useState('');
    const [formattedEnd, setFormattedEnd] = useState('');

    const [shortcodeAName, setShortcodeAName] = useState('');
    const [shortcodeAttr, setShortcodeAttr] = useState([]);

    const snipRef = useRef(null);
    
    // Unique Flatpickr refs for edit_snippet to prevent conflicts with SmartConditionalLogic
    const editSnippetFlatpickrInstancesRef = useRef(new Map());
    const editSnippetDatePickerOpenRef = useRef(false);
    
    const [attrTags, setAttrTags] = useState(false);
    const [iscopied, setIscopied] = useState(false);
    const [isccopied, setIsCcopied] = useState(false);

    const [compressCode, setCompressCode] = useState(false);
    const [on_ajax_work, setOnAjaxWork] = useState(false);

    const [locationList, setLocationList] = useState ([]);    

    const [langCodeState, setLangCodeState] = useState('');

    const [autoDropDown, setAutoDropDown] = useState(false);
    const [activeTab, setActiveTab] = useState('Site-Wide');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [selectedLocationLabel, setSelectedLocationLabel] = useState('');
    
    // Word-based insertion settings
    const [wordCount, setWordCount] = useState(100);
    const [wordInterval, setWordInterval] = useState(200);
    const [postNumber, setPostNumber] = useState(1);

    // eCommerce plugin popup state
    const [showECommercePopup, setShowECommercePopup] = useState(false);
    const [missingECommercePlugin, setMissingECommercePlugin] = useState('');

    // Pro upgrade popup state
    const [showProUpgradePopup, setShowProUpgradePopup] = useState(false);
    const [proFeatureType, setProFeatureType] = useState('');
    const [previousInsertion, setPreviousInsertion] = useState('auto');

    // Dynamic Conditional Logic state
    const [smartConditionalLogic, setSmartConditionalLogic] = useState({
        enabled: false,
        conditions: []
    });

    // WDesignKit popup state
    const [showWdkPopup, setShowWdkPopup] = useState(false);

    // CSS Selector state
    const [cssSelector, setCssSelector] = useState('');
    const [elementIndex, setElementIndex] = useState(0);

    // Handle conditional logic updates
    const handleConditionalLogicUpdate = (data) => {
        // setSmartConditionalLogic(data);
        
        /** New Added for Avoid Re-render of SmartConditionalLogic Start */
        if (!isEqual(data, smartConditionalLogic)) {
            setSmartConditionalLogic(data);
          }
        /** New Added for Avoid Re-render of SmartConditionalLogic End */
        
        // Note: Keep old Display Rules data for user confirmation
        // Users can manually clear or keep the old system alongside the new one
    };

    // Get default location based on snippet type for migration
    const getDefaultLocationForType = (type) => {
        const defaultLocations = {
            'htmlmixed': 'site_header',  // HTML → Global Header (All Pages)
            'css': 'site_header',        // CSS → Global Header (All Pages)  
            'javascript': 'site_header', // JavaScript → Global Header (All Pages)
            'php': 'run_everywhere'      // PHP → Run Code Everywhere
        };
        
        return defaultLocations[type] || 'site_header';
    };

    // Helper function to find location label from autoDDList
    const findLocationLabel = (locationValue) => {
        for (const tab in autoDDList) {
            for (const group in autoDDList[tab]) {
                for (const [value, {label}] of Object.entries(autoDDList[tab][group])) {
                    if (value === locationValue) {
                        return label;
                    }
                }
            }
        }
        return '';
    };

    // Helper function to filter locations based on code type
    const getFilteredLocations = (codeType) => {
        const filtered = JSON.parse(JSON.stringify(autoDDList)); // Deep clone to avoid reference issues
        
        // First, reset any disabled states that might have been set
        if (filtered['Site-Wide'] && filtered['Site-Wide']['For PHP Snippets']) {
            Object.keys(filtered['Site-Wide']['For PHP Snippets']).forEach(key => {
                if (filtered['Site-Wide']['For PHP Snippets'][key].disabled !== undefined) {
                    delete filtered['Site-Wide']['For PHP Snippets'][key].disabled;
                }
                // Remove PHP Only from tooltip if it was added
                if (filtered['Site-Wide']['For PHP Snippets'][key].tooltip) {
                    filtered['Site-Wide']['For PHP Snippets'][key].tooltip = 
                        filtered['Site-Wide']['For PHP Snippets'][key].tooltip.replace(' (PHP Only)', '');
                }
            });
        }
        
        // For PHP code, show all locations enabled
        if (codeType === 'php') {
            // Always include eCommerce options, but mark them as disabled if plugins aren't available
            if (filtered['eCommerce-Specific'] && nxt_code_snippet_data?.ecommerce_plugins) {
                const eCommerceFiltered = {};
                
                // WooCommerce options - always include but mark as disabled if not active
                if (filtered['eCommerce-Specific'].WooCommerce) {
                    eCommerceFiltered.WooCommerce = {};
                    Object.entries(filtered['eCommerce-Specific'].WooCommerce).forEach(([key, value]) => {
                        eCommerceFiltered.WooCommerce[key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.woocommerce,
                            pluginType: 'WooCommerce'
                        };
                    });
                }
                
                // EDD options - always include but mark as disabled if not active
                if (filtered['eCommerce-Specific']['Easy Digital Downloads']) {
                    eCommerceFiltered['Easy Digital Downloads'] = {};
                    Object.entries(filtered['eCommerce-Specific']['Easy Digital Downloads']).forEach(([key, value]) => {
                        eCommerceFiltered['Easy Digital Downloads'][key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.edd,
                            pluginType: 'Easy Digital Downloads'
                        };
                    });
                }
                
                // MemberPress options - always include but mark as disabled if not active
                if (filtered['eCommerce-Specific'].MemberPress) {
                    eCommerceFiltered.MemberPress = {};
                    Object.entries(filtered['eCommerce-Specific'].MemberPress).forEach(([key, value]) => {
                        eCommerceFiltered.MemberPress[key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.memberpress,
                            pluginType: 'MemberPress'
                        };
                    });
                }
                
                // Always show eCommerce section
                filtered['eCommerce-Specific'] = eCommerceFiltered;
            }
            
            return filtered;
        }
        
        // For CSS/JS/HTML, keep but disable PHP-only locations
        if (['css', 'javascript', 'htmlmixed'].includes(codeType)) {
            // Mark PHP-only locations as disabled
            if (filtered['Site-Wide'] && filtered['Site-Wide']['For PHP Snippets']) {
                Object.keys(filtered['Site-Wide']['For PHP Snippets']).forEach(key => {
                    const currentTooltip = filtered['Site-Wide']['For PHP Snippets'][key].tooltip;
                    filtered['Site-Wide']['For PHP Snippets'][key] = {
                        ...filtered['Site-Wide']['For PHP Snippets'][key],
                        disabled: true,
                        tooltip: currentTooltip.includes('(PHP Only)') ? currentTooltip : `${currentTooltip} (PHP Only)`
                    };
                });
            }
            
            // Always include eCommerce options for CSS/JS/HTML too, but mark as disabled if plugins aren't available
            if (filtered['eCommerce-Specific'] && nxt_code_snippet_data?.ecommerce_plugins) {
                const eCommerceFiltered = {};
                
                // WooCommerce options
                if (filtered['eCommerce-Specific'].WooCommerce) {
                    eCommerceFiltered.WooCommerce = {};
                    Object.entries(filtered['eCommerce-Specific'].WooCommerce).forEach(([key, value]) => {
                        eCommerceFiltered.WooCommerce[key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.woocommerce,
                            pluginType: 'WooCommerce'
                        };
                    });
                }
                
                // EDD options
                if (filtered['eCommerce-Specific']['Easy Digital Downloads']) {
                    eCommerceFiltered['Easy Digital Downloads'] = {};
                    Object.entries(filtered['eCommerce-Specific']['Easy Digital Downloads']).forEach(([key, value]) => {
                        eCommerceFiltered['Easy Digital Downloads'][key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.edd,
                            pluginType: 'Easy Digital Downloads'
                        };
                    });
                }
                
                // MemberPress options
                if (filtered['eCommerce-Specific'].MemberPress) {
                    eCommerceFiltered.MemberPress = {};
                    Object.entries(filtered['eCommerce-Specific'].MemberPress).forEach(([key, value]) => {
                        eCommerceFiltered.MemberPress[key] = {
                            ...value,
                            disabled: !nxt_code_snippet_data.ecommerce_plugins.memberpress,
                            pluginType: 'MemberPress'
                        };
                    });
                }
                
                // Always show eCommerce section
                filtered['eCommerce-Specific'] = eCommerceFiltered;
            }
            
            return filtered;
        }
        
        return filtered;
    };

    // Memoized handlers for Schedule section Flatpickr to prevent re-renders
    const handleStartDateChange = useCallback((selectedDates, dateStr) => {
        if (selectedDates.length > 0) {
            const date = selectedDates[0];
            setStartDate(date);
            setFormattedStart(format(date, 'yyyy-MM-dd HH:mm:ss'));
        }
    }, []);

    const handleEndDateChange = useCallback((selectedDates, dateStr) => {
        if (selectedDates.length > 0) {
            const date = selectedDates[0];
            setEndDate(date);
            setFormattedEnd(format(date, 'yyyy-MM-dd HH:mm:ss'));
        }
    }, []);

    const handleDatePickerOpen = useCallback(() => {
        editSnippetDatePickerOpenRef.current = true;
    }, []);

    const handleDatePickerClose = useCallback(() => {
        setTimeout(() => {
            editSnippetDatePickerOpenRef.current = false;
        }, 100);
    }, []);

    // Memoize the Flatpickr options with proper dependency array
    const startDateOptions = useMemo(() => ({
        enableTime: true,
        closeOnSelect: false,
        dateFormat: "Y-m-d H:i:S",
        static: true,
        clickOpens: true,
        allowInput: false,
        defaultDate: startDate,
        onReady: (selectedDates, dateStr, instance) => {
            editSnippetFlatpickrInstancesRef.current.set('scheduleStart', instance);
        },
        onOpen: handleDatePickerOpen,
        onClose: handleDatePickerClose,
        onDestroy: () => {
            editSnippetFlatpickrInstancesRef.current.delete('scheduleStart');
        }
    }), [startDate, handleDatePickerOpen, handleDatePickerClose]);

    const endDateOptions = useMemo(() => ({
        enableTime: true,
        closeOnSelect: false,
        dateFormat: "Y-m-d H:i:S",
        static: true,
        clickOpens: true,
        allowInput: false,
        defaultDate: endDate,
        onReady: (selectedDates, dateStr, instance) => {
            editSnippetFlatpickrInstancesRef.current.set('scheduleEnd', instance);
        },
        onOpen: handleDatePickerOpen,
        onClose: handleDatePickerClose,
        onDestroy: () => {
            editSnippetFlatpickrInstancesRef.current.delete('scheduleEnd');
        }
    }), [endDate, handleDatePickerOpen, handleDatePickerClose]);

    React.useEffect(() => {
        const convertToOptionsFormat = (data) => {
            return Object.keys(data).map(key => {
              const group = data[key];
              const options = Object.keys(group.value).map(optionKey => ({
                label: group.value[optionKey],
                value: optionKey              
              }));
              
              return {
                label: group.label,
                options: options 
              };
            });
          };
          setInExOpt(convertToOptionsFormat(nxt_code_snippet_data.in_ex_option));
    }, [nxt_code_snippet_data?.in_ex_option]);

    // Set default location when language type changes for new snippets
    React.useEffect(() => {
        // Only set default for new snippets (no ID) and when selectedOption is available
        if (!id && selectedOption) {
            const defaultLocation = getDefaultLocationForType(selectedOption);
            setSelectedLocation(defaultLocation);
            setSelectedLocationLabel(findLocationLabel(defaultLocation));
        }
    }, [selectedOption, id]);

    React.useEffect(() => {
        const fetchData = async () => {
            if(id){
                setLoader(true);
                setSaveButton(__('Update', 'nexter-extension'));
                try {
                    const response = await fetch(nxt_code_snippet_data.ajax_url, {
                        method: 'POST',
                        body : new URLSearchParams({
                            action: 'get_edit_snippet_data',
                            nonce: nxt_code_snippet_data.nonce,
                            post_id: id,
                        }),
                    });
        
                    const result = await response.json();
        
                    if (result.success) {
                        setTitle(result.data.name);
                        setSelectedOption(result.data.type);
                        setInsertion(result.data.insertion || 'auto');
                        
                        // Handle location with migration logic from old codeExecute system
                        let finalLocation = result.data.location;
                        
                        // If no location but has old codeExecute, migrate it (PHP only)
                        if (!finalLocation && result.data.codeExecute && result.data.type === 'php') {
                            const migrationMap = {
                                'global': 'run_everywhere',
                                'admin': 'admin_only', 
                                'front-end': 'frontend_only'
                            };
                            finalLocation = migrationMap[result.data.codeExecute] || getDefaultLocationForType(result.data.type);
                        }
                        
                        // Final fallback to default based on code type
                        if (!finalLocation) {
                            finalLocation = getDefaultLocationForType(result.data.type);
                        }
                        
                        setSelectedLocation(finalLocation);
                        setSelectedLocationLabel(findLocationLabel(finalLocation));
                        setCustomname(result.data.customname);
                        setCompressCode(result.data.compresscode || false);
                        setOnAjaxWork(result.data.on_ajax_work || false);
                        setFormattedStart(result.data.startDate || '');
                        setFormattedEnd(result.data.endDate || '');
                        setShortcodeAttr(result.data.shortcodeattr || []);
                        handleSetLangCode(result.data.langCode, result.data.type);
                        setTags(result.data.tags);
                        setSnippetNote(result.data.description || '');
                        setIsActive(result.data.status || false);

                        setHooksPriority(result.data.hooksPriority || 10);
                        setDisplayRules({ include: result.data.include_data || [], exclude: result.data.exclude_data || [] });
                        setInSubField(result.data.in_sub_data || []);
                        setExSubField(result.data.ex_sub_data || []);
                        
                        // Load word-based insertion settings
                        setWordCount(result.data.word_count || 100);
                        setWordInterval(result.data.word_interval || 200);
                        setPostNumber(result.data.post_number || 1);

                        // Load CSS Selector settings
                        setCssSelector(result.data.css_selector || '');
                        setElementIndex(result.data.element_index || 0);

                        // Load Dynamic Conditional Logic data
                        if (result.data.smart_conditional_logic) {
                            try {
                                const smartLogicData = typeof result.data.smart_conditional_logic === 'string' 
                                    ? JSON.parse(result.data.smart_conditional_logic) 
                                    : result.data.smart_conditional_logic;
                                setSmartConditionalLogic(smartLogicData);
                            } catch (error) {
                                console.error('Error parsing Dynamic Conditional Logic data:', error);
                                setSmartConditionalLogic({
                                    enabled: false,
                                    conditions: []
                                });
                            }
                        } else {
                            setSmartConditionalLogic({
                                enabled: false,
                                conditions: []
                            });
                        }

                        if(result.data.startDate){
                            let parsedStartDate = new Date(result.data.startDate.replace(' ', 'T'));
                            setStartDate(parsedStartDate)
                        }
                        if(result.data.endDate){
                            let parsedEndDate = new Date(result.data.endDate.replace(' ', 'T'));
                            setEndDate(parsedEndDate)
                        }


                    } else {
                        toast.error(result.data);
                        //setMessage(result.data);
                        setWarning(true);
                    }
                    setLoader(false);
                } catch (error) {
                    toast.error(__('An error occurred while fetching data.', 'nexter-extension'));
                    //setMessage(__('An error occurred while fetching data.', 'nexter-extension'));
                    setWarning(false);
                    setLoader(false);
                }
            }else{
                setLoader(false);
            }
        };
        fetchData();
    }, [id]);

    // Existing useEffect for location-related logic
    useEffect(() => {
        // Find the tab for the selected location
        const findTabForLocation = (locationValue) => {
            for (const [tabName, tabGroups] of Object.entries(autoDDList)) {
                for (const groups of Object.values(tabGroups)) {
                    if (groups[locationValue]) {
                        return tabName;
                    }
                }
            }
            return 'Site-Wide'; // Default to Site-Wide if no tab found
        };

        // If a location is selected, automatically set the active tab
        if (selectedLocation) {
            const activeTabForLocation = findTabForLocation(selectedLocation);
            setActiveTab(activeTabForLocation);
        }
    }, [selectedLocation]);

    React.useEffect(() => {
        if (localStorage.getItem('wdkitpluginInstalled') === 'true') {
            handleExport();
            localStorage.removeItem('wdkitpluginInstalled');
        }
    }, []);

    const loadingSVG = <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="10"/><circle cx="50" cy="20" r="6" fill="#fff"><animateTransform attributeName="transform" dur="1s" from="0 50 50" repeatCount="indefinite" to="360 50 50" type="rotate"/></circle></svg>

    useEffect(() => {
        function handleKeySave(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                e.preventDefault();
                const btn = document.querySelector(".nxt-code-create-btn");

                if (btn) {
                    btn.click();   // React onClick will fire
                }
            }
        }

        window.addEventListener("keydown", handleKeySave);

        return () => {
            window.removeEventListener("keydown", handleKeySave);
        };
    }, []);

 
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        setMessage('')
        if(title.trim()===''){
            setTitleError(__('Please Enter Snippet Name', 'nexter-extension'));
            toast.error(__('Enter Title of Snippet', 'nexter-extension'));
            setWarning(false);
            return;
        }

        if(!langCode.current || langCode.current.trim() === ''){
            toast.error(__('Please Enter Some Code', 'nexter-extension'));
            setWarning(false);
            return;
        }
        
        // Check for lint errors before saving - only for CSS and JavaScript
        if (snipRef.current && snipRef.current.hasLintErrors && snipRef.current.hasLintErrors()) {
            const lintErrors = snipRef.current.getLintErrors ? snipRef.current.getLintErrors() : [];
            const errorCount = lintErrors.length;
            let errorMessage = __('Code has lint errors. Please fix them before saving.', 'nexter-extension');
            
            if (errorCount > 0 && lintErrors[0]) {
                const firstError = lintErrors[0];
                const line = firstError.from ? firstError.from.line + 1 : '?';
                const col = firstError.from ? firstError.from.ch + 1 : '?';
                const message = firstError.message || __('Unknown error', 'nexter-extension');
                errorMessage = __('Code lint error at line', 'nexter-extension') + ` ${line}, col ${col}: ${message}`;
                
                if (errorCount > 1) {
                    errorMessage += ` (${errorCount} ${__('errors total', 'nexter-extension')})`;
                }
            }
            
            toast.error(errorMessage);
            setWarning(false);
            return;
        }
        
        // Clear error if title is valid
        setTitleError('');
        
        const formData = new FormData();
        if(id){
            setSaveButton(loadingSVG);
            formData.append('action', 'update_edit_code_snippets');
            formData.append('post_id', id);
        }else {
            setLoader(true);
            formData.append('action', 'create_code_snippets');
        }
        
        formData.append('nonce', nxt_code_snippet_data.nonce);
        formData.append('title', title);
        formData.append('type', selectedOption);
        formData.append('insertion', insertion);
        formData.append('location', selectedLocation);
        formData.append('customname', customname);
        formData.append('compresscode', compressCode);
        formData.append('on_ajax_work', on_ajax_work);
        formData.append('startDate', formattedStart);
        formData.append('endDate', formattedEnd);
        formData.append('shortcodeattr', shortcodeAttr);
        formData.append('lang-code', langCode.current);
        formData.append('status', isActive);
        formData.append('tags', tags);
        formData.append('snippet_note', snippet_note);
        formData.append('hooks_priority', hooksPriority);
        
        // Note: displayRules, inSubField, exSubField are loaded for migration
        // but NOT saved to prevent storing old format data
        
        // Add word-based insertion settings
        formData.append('word_count', wordCount);
        formData.append('word_interval', wordInterval);
        formData.append('post_number', postNumber);
        
        // Add CSS Selector settings
        formData.append('css_selector', cssSelector);
        formData.append('element_index', elementIndex);
    
        // Add Dynamic Conditional Logic data
        formData.append('smart_conditional_logic', JSON.stringify(smartConditionalLogic));
    
        try {
          const response = await fetch(nxt_code_snippet_data.ajax_url, {
            method: 'POST',
            body: formData
          });
    
          const result = await response.json();
          let newID = ''
          if (result.success) {
            if( result.data.message ){
                if(result.data.id){
                    newID = result.data.id
                }
                //setMessage(result.data.message);
                toast.success(result.data.message);
            }else{
                toast.success(result.data);
            }
            setWarning(true);
          } else if(!result.success && result.data.errors && result.data.errors[0]) {
            if(result.data.id){
                newID = result.data.id
            }
            toast.error(result.data.errors[0].message);
            // setMessage(result.data.errors[0].message);
            if(result.data.code){
                if(phpErrorCodes.includes(result.data.code)){
                    setIsActive(false);
                }
            }
            
            setWarning(false);
          }else if(!result.success && result.data.message) {
            if(result.data.id){
                newID = result.data.id
            }
            if(result.data.code && result.data.type){
                setMessage("<b>Warning : </b> There is error in code, Line <b class=\'nxt-snip-errr\'>"+result.data.line+"</b> : <b class=\'nxt-snip-errr\'>\""+result.data.message+ "\".</b>");
                if(result.data.code){
                    if(phpErrorCodes.includes(result.data.code)){
                        setIsActive(false);
                    }
                }
            }else{
                setMessage(result.data.message);
                if(result.data.code){
                    if(phpErrorCodes.includes(result.data.code)){
                        setIsActive(false);
                    }
                }
            }
            setWarning(false);
          }else{
            toast.error(result.data);
            setWarning(false);
          }
          setLoader(false);
          setSaveButton(__('Saved', 'nexter-extension'));
          if(!id){
            setTimeout(() => {
                if(newID){
                    navigate(csPath('/edit/'+newID));
                }
            }, 1500);
          }else if(id){
            setTimeout(() => {
                setSaveButton(__('Update', 'nexter-extension'));
            }, 1500);
          }
        } catch (error) {
            if(result.data.code){
                if(phpErrorCodes.includes(result.data.code)){
                    setIsActive(false);
                }
            }
          toast.error(__('An error occurred', 'nexter-extension'));
          //setMessage(__('An error occurred', 'nexter-extension'));
          setWarning(false);
          setLoader(false);
        }
    };

    const findshortcode = async () => {
        const formData = new FormData();
        if(id){
            formData.append('action', 'find_where_shortcode_usage');
            formData.append('post_id', id);
            formData.append('nonce', nxt_code_snippet_data.nonce);

            try {
                const response = await fetch(nxt_code_snippet_data.ajax_url, {
                    method: 'POST',
                    body: formData
                });
            
                const result = await response.json();
                if (result.success) {
                    setLocationList(result.data)
                }else{
                    // setMessage(result.data);
                    // setWarning(false);
                }
            } catch (error) {
            
            }
        }
    }

    const handlePriority = (e) => {
        setHooksPriority(e.target.value);
    };

    const handletitleChange = (value) => {
        if (title !== value) {
            setTitle(value);
            // Clear error when user starts typing
            if (value.trim() !== '') {
                setTitleError('');
            }
        }
    };
    
    const handleTitleBlur = () => {
        if (title.trim() === '') {
            setTitleError(__('Please Enter Snippet Name', 'nexter-extension'));
            toast.error(__('Enter Title of Snippet', 'nexter-extension'));
        } else {
            setTitleError('');
        }
    };
    const handleNoteChange = (value) => {
        setSnippetNote(value);
    };

    const handleNavigation = (e) => {
		e.preventDefault();
		navigate(csPath('/new'));
		window.location.reload();
	};
    
    const handleisActiveChange = () => {
        setIsActive(!((isActive==1 || isActive==true) ? true : false));
    };
    
    const handleIsOpenChange = (e) => {
        e.preventDefault();
        setIsOpen(!isOpen);
    };

    const handleOptionClick = (e, optionText) => {
        e.preventDefault();
        
        setSelectedOption(optionText);
        if(optionText=='php'){
            langCode.current = phpCode.current;
        }else if(optionText=='css'){
            langCode.current = cssCode.current;
        }else if(optionText=='htmlmixed'){
            langCode.current = htmlCode.current;
        }else if(optionText=='javascript'){
            langCode.current = javaSCode.current;
        }
        setIsOpen(false);
    };

    const handleSetLangCode = (val, type='') => {
        if(type==''){
            type = selectedOption
        }
        if(type=='php'){
            phpCode.current = val || '';    
            langCode.current = val || '';
            setLangCodeState(val || '');
        }else if(type=='css'){
            cssCode.current = val || '';    
            langCode.current = val || '';
            setLangCodeState(val || '');
        }else if(type=='htmlmixed'){
            htmlCode.current = val || '';
            langCode.current = val || '';
            setLangCodeState(val || '');
        }else if(type=='javascript'){
            javaSCode.current = val || '';
            langCode.current = val || '';
            setLangCodeState(val || '');
        }
    }
    
    const removeTag = (indexToRemove) => {
        setTags(tags.filter((_, index) => index !== indexToRemove));
    };

    const pushPopAttr = (action, attr) => {
        setShortcodeAttr(prev => {
            if (action === 'push' && !prev.includes(attr)) {
                setShortcodeAName('')
                return [...prev, attr];
            } else if (action === 'pop') {
                return prev.filter(item => item !== attr);
            }
            return prev;
        });
    };

    const addTag = (event) => {
        /* if (event.key === "Enter" && event.target.value !== "") {
            setTags([...tags, event.target.value]);
            event.target.value = "";
        } */
        if ((event.key === "Enter" || event.key === ",") && event.target.value.trim() !== "") {
            const newTags = event.target.value.split(",").map((tag) => tag.trim());
            setTags((prevTags) => [...prevTags, ...newTags.filter((tag) => tag)]);
            event.target.value = "";
            //event.preventDefault(); // Prevent form submission if inside a form
        }
    };

    // Helper function to check if any eCommerce plugin is active
    const hasActiveECommercePlugin = () => {
        return nxt_code_snippet_data?.ecommerce_plugins && (
            nxt_code_snippet_data?.ecommerce_plugins.woocommerce ||
            nxt_code_snippet_data?.ecommerce_plugins.edd ||
            nxt_code_snippet_data?.ecommerce_plugins.memberpress
        );
    };

    // Handle eCommerce option interaction
    const handleECommerceOptionClick = (pluginType) => {
        let pluginName = '';
        switch(pluginType) {
            case 'WooCommerce':
                pluginName = 'WooCommerce';
                break;
            case 'Easy Digital Downloads':
                pluginName = 'Easy Digital Downloads';
                break;
            case 'MemberPress':
                pluginName = 'MemberPress';
                break;
            default:
                pluginName = 'a supported eCommerce plugin';
        }
        setMissingECommercePlugin(pluginName);
        setShowECommercePopup(true);
    };

    // Handle Pro option interaction
    const handleProOptionClick = (featureType = 'general') => {
        setProFeatureType(featureType);
        setShowProUpgradePopup(true);
    };

    // Handle Pro popup close with revert functionality
    const handleProPopupClose = () => {
        setShowProUpgradePopup(false);
        // If this was triggered by shortcode selection, revert back to previous selection
        if (proFeatureType === 'shortcode') {
            setInsertion(previousInsertion);
        }
    };

    // Get dynamic title based on feature type
    const getProFeatureTitle = (featureType) => {
        const titles = {
            'css_selector': __("CSS Selectors are a PRO feature", 'nexter-extension'),
            'content_based': __("Content-based insertion is a PRO feature", 'nexter-extension'),
            'scheduling': __("Scheduling is a PRO feature", 'nexter-extension'),
            'device_targeting': __("Device targeting is a PRO feature", 'nexter-extension'),
            'conditional_logic': __("Conditional logic is a PRO feature", 'nexter-extension'),
            'shortcode': __("Shortcode is a PRO feature", 'nexter-extension'),
            'general': __("Shortcode is a PRO feature", 'nexter-extension')
        };
        
        return titles[featureType] || titles['general'];
    };

    // Get dynamic description based on feature type
    const getProFeatureDescription = (featureType) => {
        const descriptions = {
            'css_selector': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock the ability to insert snippets anywhere on your site using CSS selectors to target any HTML element.", 'nexter-extension'),
            'content_based': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock advanced content-based insertion options to precisely control where your snippets appear.", 'nexter-extension'),
            'scheduling': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock powerful scheduling options to limit when your snippet is active on the site.", 'nexter-extension'),
            'device_targeting': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock device targeting options to control when your snippets appear on different devices.", 'nexter-extension'),
            'conditional_logic': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock dynamic conditional logic to show snippets based on device, date, time, and more.", 'nexter-extension'),
            'shortcode': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock custom shortcodes with advanced attributes to manually place snippets anywhere on your site.", 'nexter-extension'),
            'general': __("Upgrade to Nexter Extension PRO Unlimited Site Plan to unlock all advanced snippet features including flexible insertion options, powerful scheduling, device targeting, conditional logic, and more.", 'nexter-extension')

        };
        
        return descriptions[featureType] || descriptions['general'];
    };

    // CSS Selector handlers
    const handleCssSelectorChange = (e) => {
        setCssSelector(e.target.value);
    };

    const handleElementIndexChange = (e) => {
        const value = parseInt(e.target.value) || 0;
        setElementIndex(Math.max(0, value)); // Ensure non-negative
    };

    // Check if current location is a CSS selector location
    const isCssSelectorLocation = () => {
        const cssSelectorLocations = [
            'before_html_element',
            'after_html_element', 
            'start_html_element',
            'end_html_element',
            'replace_html_element'
        ];
        return cssSelectorLocations.includes(selectedLocation);
    };

    // Expose Display Rules data and date picker ref to window for Dynamic Conditional Logic migration and conflict prevention
    useEffect(() => {
        window.displayRules = displayRules;
        window.inSubField = inSubField;
        window.exSubField = exSubField;
        window.editSnippetDatePickerOpenRef = editSnippetDatePickerOpenRef;
    }, [displayRules, inSubField, exSubField]);



    const insertionType = [
        {
          name: __('Automatic Placement','nexter-extension'),
          value: 'auto'
        },
        {
           name: __('Insert via Shortcode','nexter-extension'),
           value: 'shortcode'
        },
    ];

    const selectType = {
            'php' : <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18"><path fill="#5c6eb3" d="M18 9A9.002 9.002 0 0 1 .317 11.377 9 9 0 1 1 18 9"/><path fill="#f0f0f1" d="M4.577 6.267H1.262l-.945 5.11a9 9 0 0 0 .882 2.115h.308l.366-1.979h1.821c2.218 0 2.814-1.991 2.957-2.969a2.03 2.03 0 0 0-2.074-2.277m.48 2.442c-.08.554-.49 1.683-1.747 1.683H2.08l.55-2.974H3.88c1.22 0 1.258.737 1.176 1.291M17.648 6.498a2.2 2.2 0 0 0-1.006-.231h-3.314l-1.335 7.225h1.58l.366-1.979h1.821c.986 0 1.652-.395 2.099-.918a9.06 9.06 0 0 0-.211-4.097m-.525 2.211c-.08.554-.49 1.683-1.748 1.683h-1.23l.55-2.974h1.252c1.22 0 1.257.737 1.176 1.291M10.872 6.29h-1.92l.36-1.949H7.74l-1.335 7.225h1.573l.768-4.154h1.006c.668 0 1.12.143 1.025.763s-.643 3.362-.643 3.362h1.597s.62-3.052.716-3.91c.095-.86-.692-1.336-1.574-1.336"/></svg>,
        'css' : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><g clipPath="url(#a)"><path fill="#264de4" d="M17.507 1.26 16.1 17l-6.316 1.751-6.299-1.749L2.083 1.26z"/><path fill="#fff" d="m5.3 8.389.173 1.93h4.321V8.39zM9.794 4.479H4.952l.175 1.93h4.667zM9.794 15.41v-2.008l-.008.002-2.15-.58-.138-1.54H5.559l.27 3.031 3.956 1.098z"/><path fill="#fff" d="m12.166 10.318-.225 2.504-2.153.581v2.009l3.958-1.097.03-.326.453-5.084.047-.518.349-3.908H9.788v1.93h2.72l-.175 1.978H9.788v1.93z"/></g><defs><clipPath id="a"><path fill="#fff" d="M2.083 1.25H17.51v17.5H2.083z"/></clipPath></defs></svg>,
       'htmlmixed' : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill="#f16529" d="m14.539 6.375.17-1.914H5.29l.5 5.84h6.52l-.233 2.5-2.1.574-2.087-.58-.141-1.526H5.888l.237 3.041 3.856 1.094h.04v-.011l3.825-1.083.529-5.95H7.518l-.16-1.985zM2.5 1.25h15l-1.364 15.729L9.98 18.75l-6.115-1.771z"/></svg>,
        'javascript' : <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill="#f7df1e" d="M1 2.667C1 1.747 1.746 1 2.667 1h14.666C18.253 1 19 1.746 19 2.667v14.666c0 .92-.746 1.667-1.667 1.667H2.667C1.747 19 1 18.254 1 17.333zM6.378 15.65c-.368.222-.52.698-.243 1.026.455.537 1.144.914 2.135.914 1.5 0 2.53-.8 2.53-2.55v-4.93a.85.85 0 0 0-1.7 0V15c0 .86-.35 1.08-.9 1.08a.9.9 0 0 1-.582-.19c-.37-.289-.838-.481-1.24-.24m6.009-.182c-.38.22-.53.709-.24 1.038.569.645 1.444 1.084 2.653 1.084 1.6 0 2.8-.83 2.8-2.36 0-1.41-.81-2.04-2.25-2.66l-.42-.18c-.73-.31-1.04-.52-1.04-1.02 0-.41.31-.73.81-.73.201 0 .374.037.528.118.403.21.885.397 1.264.146.342-.227.46-.694.177-.99-.506-.529-1.153-.744-1.969-.744-1.51 0-2.48.96-2.48 2.23 0 1.38.81 2.03 2.03 2.55l.42.18c.78.34 1.24.55 1.24 1.13 0 .48-.45.83-1.15.83-.494 0-.864-.152-1.159-.402-.344-.292-.824-.446-1.214-.22"/><path fill="#000" d="M9.95 9.26c.47 0 .85.38.85.85v4.93c0 1.75-1.03 2.55-2.53 2.55-.991 0-1.68-.377-2.135-.914-.278-.328-.125-.804.243-1.026.402-.241.87-.049 1.24.24.152.118.336.19.582.19.55 0 .9-.22.9-1.08v-4.89c0-.47.38-.85.85-.85M14.7 9.17c.816 0 1.463.215 1.969.743.284.297.165.764-.177.99-.379.252-.861.066-1.264-.145a1.1 1.1 0 0 0-.528-.118c-.5 0-.81.32-.81.73 0 .5.31.71 1.04 1.02l.42.18c1.44.62 2.25 1.25 2.25 2.66 0 1.53-1.2 2.36-2.8 2.36-1.209 0-2.084-.439-2.652-1.084-.29-.33-.14-.818.239-1.038.39-.226.87-.072 1.214.22.295.25.665.402 1.159.402.7 0 1.15-.35 1.15-.83 0-.58-.46-.79-1.24-1.13l-.42-.18c-1.22-.52-2.03-1.17-2.03-2.55 0-1.27.97-2.23 2.48-2.23"/></svg>
    }

    const InExSubOpt = [
        { value: 'set-day', label: 'Select Days', options : [
            {
                "value": "1",
                "label": "Monday"
            },
            {
                "value": "2",
                "label": "Tuesday"
            },
            {
                "value": "3",
                "label": "Wednesday"
            },
            {
                "value": "4",
                "label": "Thursday"
            },
            {
                "value": "5",
                "label": "Friday"
            },
            {
                "value": "6",
                "label": "Saturday"
            },
            {
                "value": "7",
                "label": "Sunday"
            }
        ] },
        { value: 'os', label: 'Operating System', options : [
            {
                "value": "iphone",
                "label": "iPhone"
            },
            {
                "value": "windows",
                "label": "Windows"
            },
            {
                "value": "open_bsd",
                "label": "OpenBSD"
            },
            {
                "value": "sun_os",
                "label": "SunOS"
            },
            {
                "value": "linux",
                "label": "Linux"
            },
            {
                "value": "safari",
                "label": "Safari"
            },
            {
                "value": "mac_os",
                "label": "Mac OS"
            },
            {
                "value": "qnx",
                "label": "QNX"
            },
            {
                "value": "beos",
                "label": "BeOS"
            },
            {
                "value": "os2",
                "label": "OS/2"
            },
            {
                "value": "search_bot",
                "label": "Search Bot"
            }
        ] },
        { value: 'browser', label: 'Browser', options : [
            {
                "value": "ie",
                "label": "Internet Explorer"
            },
            {
                "value": "firefox",
                "label": "Mozilla Firefox"
            },
            {
                "value": "chrome",
                "label": "Google Chrome"
            },
            {
                "value": "opera_mini",
                "label": "Opera Mini"
            },
            {
                "value": "opera",
                "label": "Opera"
            },
            {
                "value": "safari",
                "label": "Safari"
            }
        ] },
        { value: 'login-status', label: 'Login Status', options : [
            {
                "value": "logged-in",
                "label": "Logged In"
            },
            {
                "value": "logged-out",
                "label": "Logged Out"
            }
        ] },
        { value: 'user-roles', label: 'User Roles', options : Object.entries(nxt_code_snippet_data?.user_role || {}).map(([value, label]) => ({
            value,
            label
          })) },
    ];


    const fetchOptions = async (inputValue) => {
        if (inputValue.length < 2) return; 

        if (typeof inputValue === 'string') {
            try {
                const response = await fetch(nxt_code_snippet_data.ajax_url, {
                    method: 'POST',
                    body : new URLSearchParams({
                        action: 'nexter_get_particular_posts_query',
                        nonce: nxt_code_snippet_data.nonce,
                        q: inputValue,
                    }),
                });

                const data = await response.json();
                if(data){
                    const transformed = data.map(group => {
                        const options = group.children.map(child => ({
                            label: child.text,
                            value: child.id
                        }));
                        
                        return {
                            label: group.text,
                            options: options
                        };
                    });
                    setSpecificOpt(transformed);
                }
                
            } catch (error) {
               console.error('Error fetching options:', error);
            }
        }else {
            return
        }
    };

    const debouncedFetch = debounce(fetchOptions, 300);
    
    // Add memoized remove handlers
    const handleStartDateRemove = useCallback(() => {
        setStartDate('');
        setFormattedStart('');
        // Clear the Flatpickr instance
        const instance = editSnippetFlatpickrInstancesRef.current.get('scheduleStart');
        if (instance) {
            instance.clear();
        }
    }, []);

    const handleEndDateRemove = useCallback(() => {
        setEndDate('');
        setFormattedEnd('');
        // Clear the Flatpickr instance
        const instance = editSnippetFlatpickrInstancesRef.current.get('scheduleEnd');
        if (instance) {
            instance.clear();
        }
    }, []);

    // Memoize the Flatpickr wrapper components
    const StartDatePicker = useMemo(() => (
        <div className="nxt-shortcode-field">
            <div className="flatpickr-wrapper">
                <Flatpickr
                    id="scheduleStart"
                    className="nx-input"
                    onChange={handleStartDateChange}
                    placeholder={__("Start Date", 'nexter-extension')}
                    options={startDateOptions}
                />
                {startDate && (
                    <span className="nxt-time-remove" onClick={handleStartDateRemove}>+</span>
                )}
            </div>
        </div>
    ), [startDate, handleStartDateChange, handleStartDateRemove, startDateOptions]);

    const EndDatePicker = useMemo(() => (
        <div className="nxt-shortcode-field">
            <div className="flatpickr-wrapper">
                <Flatpickr
                    id="scheduleEnd"
                    className="nx-input"
                    onChange={handleEndDateChange}
                    placeholder={__("End Date", 'nexter-extension')}
                    options={endDateOptions}
                />
                {endDate && (
                    <span className="nxt-time-remove" onClick={handleEndDateRemove}>+</span>
                )}
            </div>
        </div>
    ), [endDate, handleEndDateChange, handleEndDateRemove, endDateOptions]);

    const CheckMarkIcon = () => (
        <svg className="nxt-auto-option-check" xmlns="http://www.w3.org/2000/svg" width="17" height="13" viewBox="0 0 17 13" fill="none">
            <path d="M1 8L5 12L16 1" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );

    const SuccessIcon = () => (
        <svg className="nxt-alert-message" xmlns="http://www.w3.org/2000/svg" width="14" height="15" viewBox="0 0 16 17" fill="none"><path fillRule="evenodd" clipRule="evenodd" d="M8 16.5C12.4183 16.5 16 12.9183 16 8.5C16 4.08172 12.4183 0.5 8 0.5C3.58172 0.5 0 4.08172 0 8.5C0 12.9183 3.58172 16.5 8 16.5ZM11.7071 7.20711C12.0976 6.81658 12.0976 6.18342 11.7071 5.79289C11.3166 5.40237 10.6834 5.40237 10.2929 5.79289L7 9.08579L5.70711 7.79289C5.31658 7.40237 4.68342 7.40237 4.29289 7.79289C3.90237 8.18342 3.90237 8.81658 4.29289 9.20711L6.29289 11.2071C6.68342 11.5976 7.31658 11.5976 7.70711 11.2071L11.7071 7.20711Z" fill="#1A1A1A"/></svg>
    );

    const WarningIcon = () => (
        <svg className="nxt-alert-message" xmlns="http://www.w3.org/2000/svg" width="14" height="15" viewBox="0 0 16 17" fill="none"><path d="M8 0.5C3.584 0.5 0 4.084 0 8.5C0 12.916 3.584 16.5 8 16.5C12.416 16.5 16 12.916 16 8.5C16 4.084 12.416 0.5 8 0.5ZM12 9.3H4V7.7H12V9.3Z" fill="#FF1400"/></svg>
    );

    // Add export functionality
    const handleExport = async (e) => {
        if(e){
            e.preventDefault();
        }
        if (!id) {
            alert(__('Please save the snippet first before exporting.', 'nexter-extension'));
            return;
        }
        
        // Enable code snippet setting before opening WDesignKit modal
        await enableCodeSnippetSetting();
        
        // Create iframe for WDesignKit integration
        const createWDesignKitIframe = () => {
            try {
                let iframeWin = null;
                // Remove existing iframe if any
                const existingIframe = document.querySelector('#wkit-iframe-modal');
                if (existingIframe) {
                    existingIframe.remove();
                }

                // Create modal container if it doesn't exist
                let modalContainer = document.querySelector('#wkit-builder-modal');
                if (!modalContainer) {
                    modalContainer = document.createElement('div');
                    modalContainer.id = 'wkit-builder-modal';
                    modalContainer.className = 'wkit-builder-modal';
                    modalContainer.innerHTML = `
                        <div id="wkit-background-modal" class="wkit-background-modal"></div>
                        <div id="wkit-contentbox-modal" class="wkit-contentbox-modal wkit-nxtext"></div>
                    `;
                    document.body.appendChild(modalContainer);
                }

                const contentBox1 = modalContainer.querySelector('#wkit-contentbox-modal');
                if (!contentBox1) return;

                // Insert loader initially
                // Create loader element
                const loaderDiv = document.createElement('div');
                loaderDiv.id = "wkit-loader";
                loaderDiv.style.cssText = "display:flex;align-items:center;justify-content:center;height:100%;position:absolute;top:0;left:0;right:0;bottom:0;background:#fff;z-index:10;transition: opacity 0.3s ease;border-radius: 6px;";
                loaderDiv.innerHTML = `<div class="snippet-loader"><svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" stroke="#1717CC" viewBox="0 0 38 38"><g fill="none" fill-rule="evenodd" stroke-width="2" transform="translate(1 1)"><circle cx="18" cy="18" r="18" stroke-opacity=".3"/><path d="M36 18c0-9.94-8.06-18-18-18"><animateTransform attributeName="transform" type="rotate" from="0 18 18" to="360 18 18" dur="1s" repeatCount="indefinite" /></path></g></svg></div>`;

                contentBox1.innerHTML = '';
                contentBox1.appendChild(loaderDiv);

                // Create iframe
                const iframe = document.createElement('iframe');
                iframe.id = 'wkit-iframe-modal';
                iframe.className = 'wkit-main-menu-dashbord';
                iframe.style.visibility = 'hidden';
                iframe.style.padding = '0';
                
                // Set iframe source with snippet ID parameter
                let wdesignkitUrl = nxtext_ajax_object?.dashData?.wdkitUrl || '';
                
                // If WDesignKit URL is not available in AJAX object, construct it from admin URL
                if (!wdesignkitUrl) {
                    const adminUrl = nxtext_ajax_object?.adminUrl || window.location.origin + '/wp-admin/';
                    wdesignkitUrl = adminUrl + 'admin.php?page=wdesign-kit';
                }
                
                if (wdesignkitUrl) {
                    iframe.src = `${wdesignkitUrl}#/save_snippets?snippet_id=${id}`;
                } else {
                    console.error("WDesignKit URL not found");
                    alert(__('WDesignKit plugin URL not found. Please ensure WDesignKit is properly installed and activated.', 'nexter-extension'));
                    return;
                }

                // Clear modal content and add iframe
                const contentBox = modalContainer.querySelector('#wkit-contentbox-modal');
                if (contentBox) {
                    contentBox.appendChild(iframe);
                }

                // Add close event listener to background
                const backgroundModal = modalContainer.querySelector('#wkit-background-modal');
                if (backgroundModal) {
                    backgroundModal.onclick = function(e) {
                        e.preventDefault();
                        e.stopPropagation();
                        closeModal();
                    };
                }

                // Add escape key handler
                const handleEscapeKey = function(e) {
                    if (e.key === 'Escape') {
                        closeModal();
                    }
                };
                document.addEventListener('keydown', handleEscapeKey);

                // Function to properly close modal and cleanup
                function closeModal() {
                    modalContainer.classList.remove("wkit-open");
                    iframeWin.wdkit_save_snippet = false;
                    // Clean up event listeners
                    document.removeEventListener('keydown', handleEscapeKey);
                    window.removeEventListener('message', handleMessage);
                    
                    // Remove iframe to prevent any cross-window communication issues
                    setTimeout(() => {
                        const iframe = modalContainer.querySelector('#wkit-iframe-modal');
                        if (iframe) {
                            iframe.remove();
                        }
                    }, 100);
                }

                // Add message listener for iframe communication
                const handleMessage = function(event) {
                    if (event.data && event.data.action === 'closeWDesignKitModal') {
                        closeModal();
                        window.removeEventListener('message', handleMessage);
                    }
                };
                window.addEventListener('message', handleMessage);

                // Add iframe load event listener
                iframe.onload = function() {
					try {
                        iframeWin = iframe.contentWindow;
                        if (iframeWin) {
                            iframeWin.wdkit_save_snippet = ['browse','save_snippet'];
                        }
						const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
						if (iframeDoc) {
							const style = iframeDoc.createElement('style');
							style.innerHTML = `
								#adminmenumain, /* Left admin menu */
								#wpadminbar,    /* Top admin bar */
								.notice,        /* WP notices */
								#screen-meta-links {
									display: none !important;
								}
								#wpcontent {
									margin-left: 0 !important;
								}
								html {
									padding: 0 !important;
								}
								body {
									background: #fff !important;
								}
                                .wkit-main-menu-dashbord {
                                    background: var(--color_white);
                                }
							`;
							iframeDoc.head.appendChild(style);
							
							// Function to sync dark mode state
							const syncDarkMode = () => {
								try {
									const iframeWindow = iframe.contentWindow;
									if (iframeWindow && iframeWindow.document) {
										const wdesignkitApp = iframeWindow.document.getElementById('wdesignkit-app-dashboard');
										
										if (wdesignkitApp) {
											if (wdesignkitApp.classList.contains('wdkit-dark-mode')) {
												// Add dark mode class to iframe element itself in parent document
												iframe.classList.add('wdkit-dark-mode');
											} else {
												// Remove dark mode class from iframe element itself in parent document
												iframe.classList.remove('wdkit-dark-mode');
											}
										}
									}
								} catch (err) {
									console.error('Error syncing dark mode:', err);
								}
							};
							
							// Initial dark mode sync
							setTimeout(syncDarkMode, 100);
							
							// Listen for dark mode changes using MutationObserver
							try {
								const iframeWindow = iframe.contentWindow;
								if (iframeWindow && iframeWindow.document) {
									const observer = new iframeWindow.MutationObserver((mutations) => {
										mutations.forEach((mutation) => {
											if (mutation.type === 'attributes' && 
												mutation.attributeName === 'class' && 
												mutation.target.id === 'wdesignkit-app-dashboard') {
												syncDarkMode();
											}
										});
									});
									
									// Start observing when the app container is available
									const checkAndObserve = () => {
										const wdesignkitApp = iframeWindow.document.getElementById('wdesignkit-app-dashboard');
										if (wdesignkitApp) {
											observer.observe(wdesignkitApp, { attributes: true, attributeFilter: ['class'] });
										} else {
											setTimeout(checkAndObserve, 100);
										}
									};
									
									setTimeout(checkAndObserve, 200);
								}
							} catch (err) {
								console.error('Error setting up dark mode observer:', err);
							}
							
                            // Remove loader and show iframe
                            const loaderEl = contentBox.querySelector('#wkit-loader');
                            loaderEl.style.opacity = '0';
                            setTimeout(() => {
                                if (loaderEl) loaderEl.remove();
                            }, 300);

                            iframe.style.visibility = 'visible';
						}
					} catch (err) {
						console.error('Error styling iframe content:', err);
					}
				};

                iframe.onerror = function() {
                    console.error('Failed to load WDesignKit iframe');
                    alert(__('Failed to load WDesignKit interface. Please check if WDesignKit is properly installed and activated.', 'nexter-extension'));
                };

                // Open modal
                modalContainer.classList.add("wkit-open");
            } catch (error) {
                console.error('Error creating WDesignKit iframe:', error);
                alert(__('Error opening WDesignKit interface. Please try again.', 'nexter-extension'));
            }
        };

        // Initialize iframe modal
        createWDesignKitIframe();
    };

    // Check if WDesignKit plugin is active
    const isWDesignKitActive = () => {
        return nxtext_ajax_object?.dashData?.wdkPlugin || false;
    };

    // Check if WDesignKit version is 2.0 or above
    const isWDesignKitVersion2Plus = () => {
        const version = nxtext_ajax_object?.dashData?.wdkVersion || '1.0.0';
        return isWDesignKitActive() && versionCompare(version, '2.0.0') >= 0;
    };

    // Enable code snippet setting via WDesignKit hook
    const enableCodeSnippetSetting = async () => {
        try {
            const formData = new FormData();
            formData.append('action', 'nexter_enable_code_snippet');
            formData.append('nexter_nonce', nexter_admin_config.ajax_nonce);

            const response = await fetch(nexter_admin_config.ajaxurl, {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                return true;
            } else {
                return false;
            }
        } catch (error) {
            return false;
        }
    };

    // Version comparison helper function
    const versionCompare = (v1, v2) => {
        const normalize = v => v.replace(/^[^\d]+/, '').replace(/[^\d.]/g, '');
        const n1 = normalize(v1).split('.');
        const n2 = normalize(v2).split('.');
        
        for (let i = 0; i < Math.max(n1.length, n2.length); i++) {
            const num1 = parseInt(n1[i] || 0);
            const num2 = parseInt(n2[i] || 0);
            if (num1 > num2) return 1;
            if (num1 < num2) return -1;
        }
        return 0;
    };

    const NxtTooltip = ({ text }) => {
        return (
            <Tooltip className="nxp-px-8" content={text} />
        );
    };

    /* ---- Design system layout -------------------------------------------
       The editor takes the page; everything that describes the snippet sits
       in a rail beside it (the Zoho CRM / Supabase function-editor layout),
       and where it runs follows underneath. Same state and handlers as
       before - only the arrangement and the controls changed. */
    const isActiveOn = isActive == 1 || isActive === true;
    const saving = 'string' !== typeof saveButton;
    const ready = ( loader === false && id ) || ! id;
    const proLocked = ! nxt_code_snippet_data.is_pro;

    const pageTitle = (
        <span className="nxt_cs_crumbs">
            <Link to={ csPath( '/' ) } className="nx-iconbtn nx-iconbtn--sm" aria-label={ __( 'Back to all snippets', 'nexter-extension' ) }><NxIcon.arrowLeft size={ 18 } /></Link>
            <Link to={ csPath( '/' ) } className="nxt_cs_crumbs__root">{ __( 'Code Snippets', 'nexter-extension' ) }</Link>
            <NxIcon.chevRight size={ 14 } className="nxt_cs_crumbs__sep" />
            <span className="nxt_cs_crumbs__here">{ title || ( id ? __( 'Untitled snippet', 'nexter-extension' ) : __( 'New snippet', 'nexter-extension' ) ) }</span>
        </span>
    );

    const pageActions = ready && (
        <>
            <label className="nxt_cs_active" htmlFor="snippet-active-switch">
                <span className={ `nx-badge nx-badge--sm${ isActiveOn ? ' nx-badge--success' : '' }` }>{ isActiveOn ? __( 'Active', 'nexter-extension' ) : __( 'Inactive', 'nexter-extension' ) }</span>
                <span className="nx-switch">
                    <input id="snippet-active-switch" type="checkbox" role="switch" checked={ isActiveOn } onChange={ handleisActiveChange } aria-label={ __( 'Run this snippet', 'nexter-extension' ) } />
                    <span className="nx-switch__track" />
                </span>
            </label>
            <NxButton variant="primary" loading={ saving } onClick={ handleSubmit } title={ __( 'Command / Ctrl + S to save', 'nexter-extension' ) }>
                { saving ? __( 'Saving', 'nexter-extension' ) : ( ! id ? __( 'Create snippet', 'nexter-extension' ) : ( 'Saved' === saveButton ? __( 'Saved', 'nexter-extension' ) : __( 'Save changes', 'nexter-extension' ) ) ) }
            </NxButton>
        </>
    );

    const ProBadge = () => <span className="nx-badge nx-badge--sm nx-badge--danger nxt_cs_pro">{ __( 'Pro', 'nexter-extension' ) }</span>;

    return(
        <>
        <NxPage title={ pageTitle } actions={ pageActions } bodyClass="nxt_cs_editor_body">
            { message &&
                <Alert variant={ warning ? 'success' : 'danger' }>
                    <span dangerouslySetInnerHTML={ { __html: message } } />
                </Alert>
            }
            { ready &&
                <>
                <div className="nxt_cs_editor">
                    <div className="nxt_cs_editor__main">
                        <section className="nx-card nxt_cs_code" aria-label={ __( 'Code', 'nexter-extension' ) }>
                            <div className="nxt_cs_code__head">
                                <span className="nxt_cs_code__title">{ __( 'Code', 'nexter-extension' ) }</span>
                                <div className="nxt_cs_code__tools">
                                    { insertion == 'shortcode' && shortcodeAttr && shortcodeAttr.length > 0 &&
                                        <NxMenuButton
                                            label={ __( 'Insert attribute', 'nexter-extension' ) }
                                            size="sm"
                                            align="end"
                                            items={ shortcodeAttr.map( ( item ) => {
                                                const tag = selectedOption === 'php' ? `$${ item }` : `{{${ item }}}`;
                                                return { label: tag, onClick: () => snipRef.current?.insertText( tag ) };
                                            } ) }
                                        />
                                    }
                                    <NxSelect
                                        className="nxt_cs_lang_select"
                                        ariaLabel={ __( 'Language', 'nexter-extension' ) }
                                        value={ selectedOption }
                                        onChange={ ( v ) => handleOptionClick( { preventDefault() {} }, v ) }
                                        options={ LANGS.map( ( l ) => ( { value: l.type, label: <span className="nxt_cs_lang"><l.Logo />{ l.name }</span> } ) ) }
                                    />
                                </div>
                            </div>
                            <div className="nxt-inner-tab-wrapper nxt-d-flex nxt_cs_code__body">
                                <SnipContent
                                    ref={snipRef}
                                    key={`${selectedOption}-${id || 'new'}`}
                                    type={selectedOption}
                                    value={langCodeState}
                                    onChange={(val,type) => handleSetLangCode(val,type)}
                                />
                            </div>
                        </section>

                        <section className="nx-card nxt_cs_card nxt_cs_placement">
                            <div className="nxt_cs_card__head">
                                <h4 className="nxt_cs_card__title">{ __( 'Where it runs', 'nexter-extension' ) }</h4>
                                <p className="nx-caption">{ __( 'Run it automatically in a spot you pick, or only where you paste its shortcode.', 'nexter-extension' ) }</p>
                            </div>
                            <div className="nxt-code-snippet-common-box">
                    <>
                        <div className="nxt-code-sec-inner">
                            <div className="nxt-selct-run-code-wrapper">
                                <label className="nxt-common-info-title">{__("Method",'nexter-extension')}</label>
                            {insertionType.map((item, index) => (
                                <div className="nxt-radio-container nxt-code-p-2 nxt-snippet-insertion" key={index} onClick={
                                    () => {
                                        // Store previous insertion type for potential revert
                                        setPreviousInsertion(insertion);
                                        // Set the new insertion type
                                        setTimeout(()=>{
                                            setInsertion(item.value);
                                        },100);
                                        
                                        // If shortcode is selected by non-Pro user, show Pro popup
                                        if (item.value === 'shortcode' && !nxt_code_snippet_data.is_pro) {
                                            // Small delay to let the UI update before showing popup
                                            handleProOptionClick('shortcode');
                                        }
                                    } }>
                                    <input type="radio" className="custom-radio" id={`radio-insertion-${item.value}`} value={item.value} name="code-insertion" readOnly checked={item.value == 'shortcode' && !nxt_code_snippet_data.is_pro ? false : insertion === item.value} />
                                    <label className="nxt-common-box" htmlFor={`radio-insertion-${item.value}`}>
                                        <h3 className="nxt-everyewhere-title" style={{opacity: (item.value === 'shortcode' && !nxt_code_snippet_data.is_pro) ? '0.6' : ''}}>{item.name}</h3>
                                    </label>

                                    { item.value === 'shortcode' && !nxt_code_snippet_data.is_pro && (
                                        <ProBadge />
                                    )}
                                </div>
                            ))}
                            </div>
                            { insertion == 'auto' &&
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="shortcode" className="nxp-title-label">{__("Location",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <div className={`nxt-location-selector ${autoDropDown ? 'active' : ''}`} onClick={()=>{
                                            setAutoDropDown(!autoDropDown)
                                        }}>
                                            <span>{selectedLocationLabel}</span>
                                            <svg className={`nxt-dropdown-arrow ${autoDropDown ? 'rotated' : ''}`} height="20" width="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.516 7.548c0.436-0.446 1.043-0.481 1.576 0l3.908 3.747 3.908-3.747c0.533-0.481 1.141-0.446 1.574 0 0.436 0.445 0.408 1.197 0 1.615-0.406 0.418-4.695 4.502-4.695 4.502-0.217 0.223-0.502 0.335-0.787 0.335s-0.57-0.112-0.789-0.335c0 0-4.287-4.084-4.695-4.502s-0.436-1.17 0-1.615z"></path></svg>
                                        </div>
                                    </div>
                                    {selectedOption === "php" &&
                                        <div className="nxt-shortcode-field">
                                            <div className="nxt-shortcode-strip">
                                                <div className="nxtext_h_with_tip">
                                                    <label htmlFor="nxt_ajax_work" className="nxp-title-label">{__("Run on AJAX requests",'nexter-extension')}</label>
                                                </div>
                                            </div>
                                            <NxSwitch checked={ !! on_ajax_work } onChange={ () => setOnAjaxWork( ! on_ajax_work ) } label={ __( 'Run on AJAX requests', 'nexter-extension' ) } />
                                        </div>
                                    }
                                </div>
                            }
                            { (insertion == 'auto' && autoDropDown) &&
                                <div className="nxt-auto-dropdown-panel">
                                    {/* Tabs */}
                                    <div className="nxt-auto-tabs">
                                        {Object.keys(getFilteredLocations(selectedOption)).map(tab => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`nxt-auto-tab ${activeTab === tab ? 'active' : ''}`}>
                                            {tab}
                                        </button>
                                        ))}
                                    </div>

                                    {/* Show eCommerce notice if no plugins are available */}
                                    {activeTab === 'eCommerce-Specific' && (!nxt_code_snippet_data?.ecommerce_plugins || 
                                        (!nxt_code_snippet_data.ecommerce_plugins.woocommerce && 
                                        !nxt_code_snippet_data.ecommerce_plugins.edd && 
                                        !nxt_code_snippet_data.ecommerce_plugins.memberpress)) && (
                                        <Alert variant="warning"><strong>{__('Notice', 'nexter-extension')}:</strong> {__('No supported eCommerce plugins detected. Install and activate WooCommerce, Easy Digital Downloads, or MemberPress to access eCommerce-specific code snippet locations.', 'nexter-extension')}</Alert>
                                    )}

                                    {/* Tab Content */}
                                    <div className="nxt-auto-tab-content">
                                        {Object.entries(getFilteredLocations(selectedOption)[activeTab] || {}).map(([group, values]) => (
                                        <div key={group} className="nxt-auto-group">
                                            <div className="nxt-auto-group-title nxp-title-label">
                                            {group} 
                                            {(group === 'WooCommerce' && !nxt_code_snippet_data.ecommerce_plugins.woocommerce) ||
                                            (group === 'Easy Digital Downloads' && !nxt_code_snippet_data.ecommerce_plugins.edd) ||
                                            (group === 'MemberPress' && !nxt_code_snippet_data.ecommerce_plugins.memberpress) ? (
                                                <span className="nx-badge nx-badge--sm nxt_cs_pro">{__('Not installed', 'nexter-extension')}</span>
                                            ) : null}
                                            </div>
                                            <div className="nxt-auto-options">
                                            {Object.entries(values).map(([value, option]) => {
                                                const { label, tooltip, hook, disabled, pluginType, pro } = option;
                                                
                                                const isECommerceDisabled = disabled || false;
                                                const isProDisabled = pro && !nxt_code_snippet_data.is_pro;
                                                const isAnyDisabled = isECommerceDisabled || isProDisabled;
                                                
                                                return (
                                                    <div key={value} className={`nxt-auto-option ${selectedLocation === value ? 'selected' : ''} ${isAnyDisabled ? 'disabled' : ''}`} data-value={value}
                                                        onClick={() => {
                                                            if (isAnyDisabled) {
                                                                if (isECommerceDisabled && pluginType) {
                                                                    handleECommerceOptionClick(pluginType);
                                                                } else if (isProDisabled && pro) {
                                                                    // Determine feature type based on the location value
                                                                    let featureType = 'general';
                                                                    const cssSelectorLocations = ['before_html_element', 'after_html_element', 'start_html_element', 'end_html_element', 'replace_html_element'];
                                                                    const contentBasedLocations = ['insert_after_words', 'insert_every_words', 'insert_middle_content', 'insert_after_25', 'insert_after_75', 'insert_after_33', 'insert_after_66', 'insert_after_80'];
                                                                    
                                                                    if (cssSelectorLocations.includes(value)) {
                                                                        featureType = 'css_selector';
                                                                    } else if (contentBasedLocations.includes(value)) {
                                                                        featureType = 'content_based';
                                                                    }
                                                                    
                                                                    handleProOptionClick(featureType);
                                                                }
                                                            } else {
                                                                setSelectedLocation(value);
                                                                setSelectedLocationLabel(label);
                                                                setAutoDropDown(false); // Close dropdown after selection
                                                            }
                                                        }}>
                                                        <div className="nxt-auto-option-inner" style={{
                                                            cursor: isAnyDisabled ? 'not-allowed' : 'pointer',
                                                            opacity: isAnyDisabled ? 0.6 : 1,
                                                            pointerEvents: 'auto'
                                                        }}>
                                                            <span className="nxt-auto-option-label">{label}</span>
                                                            <span className="nxt-auto-option-icons">
                                                            {(pro && isProDisabled) && (
                                                                <ProBadge />
                                                            )}
                                                            { ((!pro && !isECommerceDisabled) || (option.disabled && option.tooltip.includes('(PHP Only)')) || (pro && !isProDisabled)) &&
                                                                /* These options sit right under the tab bar with no room above them for
                                                                   the default "top" placement, which pushed the tooltip up over the
                                                                   tabs and the "For PHP Snippets" label instead of flipping below. */
                                                                <Tooltip className="nxp-px-8" position="bottom" content={option.disabled && option.tooltip.includes('(PHP Only)') ? option.tooltip : tooltip || __('Click to select this location', 'nexter-extension')} />
                                                            }
                                                            </span>
                                                        </div>
                                                        { ((pro || isECommerceDisabled) && !option.tooltip.includes('(PHP Only)')) &&
                                                            <span className={`tooltiptext-require-pro ${(pro || isECommerceDisabled) ? '' : 'extra-manage-tt'}`}>
                                                            {pro 
                                                                ? __('This is a PRO feature - Click to upgrade', 'nexter-extension') 
                                                                : isECommerceDisabled && pluginType 
                                                                    ? sprintf(
                                                                        /* translators: %s: Plugin type */
                                                                        __('%s plugin is required for this field', 'nexter-extension'),
                                                                        pluginType
                                                                    )
                                                                    : option.disabled && option.tooltip.includes('(PHP Only)')
                                                                        ? option.tooltip
                                                                        : tooltip || __('Click to select this location', 'nexter-extension')
                                                            }
                                                        </span>
                                                        }
                                                    </div>
                                                );
                                            })}
                                            </div>
                                        </div>
                                        ))}
                                    </div>
                                </div>
                            }
                            
                            {/* Word-based insertion settings */}
                            { insertion == 'auto' && selectedLocation === 'insert_after_words' &&
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="wordCount" className="nxp-title-label">{__("Word Count",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <input 
                                            id="wordCount" 
                                            className="nxtext_text_field" 
                                            type="number" 
                                            min="1" 
                                            max="10000"
                                            value={wordCount} 
                                            onChange={(e) => setWordCount(parseInt(e.target.value) || 100)}
                                            placeholder="100"
                                        />
                                        <small className="nxt-field-description" style={{ color: '#666', fontSize: '12px'}}>{__("Insert content after this many words in the post/page content.",'nexter-extension')}</small>
                                    </div>
                                </div>
                            }
                            
                            { insertion == 'auto' && selectedLocation === 'insert_every_words' &&
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="wordInterval" className="nxp-title-label">{__("Word Interval",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <input 
                                            id="wordInterval" 
                                            className="nxtext_text_field" 
                                            type="number" 
                                            min="1" 
                                            max="10000"
                                            value={wordInterval} 
                                            onChange={(e) => setWordInterval(parseInt(e.target.value) || 200)}
                                            placeholder="200"
                                        />
                                        <small className="nxt-field-description" style={{ color: '#666', fontSize: '12px'}}>{__("Insert content at regular intervals of this many words throughout the post/page content.",'nexter-extension')}</small>
                                    </div>
                                </div>
                            }
                            
                            {/* Post number settings for Before X Post and After X Post */}
                            { insertion == 'auto' && (selectedLocation === 'before_x_post' || selectedLocation === 'after_x_post') &&
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="postNumber" className="nxp-title-label">{__("Post Number",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <input 
                                            id="postNumber" 
                                            className="nxtext_text_field" 
                                            type="number" 
                                            min="1" 
                                            max="100"
                                            value={postNumber} 
                                            onChange={(e) => setPostNumber(parseInt(e.target.value) || 1)}
                                            placeholder="1"
                                        />
                                        <small className="nxt-field-description" style={{ color: '#666', fontSize: '12px'}}>
                                            {selectedLocation === 'before_x_post' 
                                                ? __("Insert content before this post number (e.g., 3 = before 3rd post).",'nexter-extension')
                                                : __("Insert content after this post number (e.g., 2 = after 2nd post).",'nexter-extension')
                                            }
                                        </small>
                                    </div>
                                </div>
                            }
                            
                            {/* CSS Selector settings */}
                            { insertion == 'auto' && isCssSelectorLocation() &&
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="cssSelector" className="nxp-title-label">{__("CSS Selector",'nexter-extension')}</label>
                                                <Tooltip className="nxp-px-8" content={__("Enter a CSS selector to target specific HTML elements (e.g., '.my-class', '#header', 'div.content')",'nexter-extension')} />
                                            </div>
                                        </div>
                                        <input 
                                            id="cssSelector" 
                                            className="nxtext_text_field" 
                                            type="text" 
                                            value={cssSelector} 
                                            onChange={handleCssSelectorChange}
                                            placeholder=".my-class, #header, div.content"
                                        />
                                        <small className="nxt-field-description" style={{ color: '#666', fontSize: '12px'}}>{__("Target elements using CSS selectors. Examples: .class-name, #element-id, tag.class, [attribute='value']",'nexter-extension')}</small>
                                    </div>
                                    
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="elementIndex" className="nxp-title-label">{__("Element Index",'nexter-extension')}</label>
                                                <Tooltip className="nxp-px-8" content={__("When multiple elements match the CSS selector, specify which one to target (0 = first match, 1 = second match, etc.)",'nexter-extension')} />
                                            </div>
                                        </div>
                                        <input 
                                            id="elementIndex" 
                                            className="nxtext_text_field" 
                                            type="number" 
                                            min="0" 
                                            max="999"
                                            value={elementIndex} 
                                            onChange={handleElementIndexChange}
                                            placeholder="0"
                                        />
                                        <small className="nxt-field-description" style={{ color: '#666', fontSize: '12px'}}>{__("Choose which element to target when multiple elements match the CSS selector. 0 targets ALL matches, 1 targets the first match, 2 targets the second match, and so on.",'nexter-extension')}</small>
                                    </div>
                                </div>
                            }
                            
                            { insertion == 'shortcode' && nxt_code_snippet_data.is_pro == '1' &&
                            <>
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="shortcode" className="nxp-title-label">{__("Generated Shortcode",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <input id="shortcode" className="nxtext_text_field" type="text" value={(id) ? `[nexter_snippet post_id="${id}"]` : __("Save the snippet to generate and view the shortcode.", 'nexter-extension')} readOnly/>
                                        { !iscopied &&
                                            <svg onClick={(e) => {
                                                let closeW = e.target.closest('.nxt-shortcode-field')
                                                const input = closeW.querySelector('#shortcode');
                                                if (input) {
                                                    const textToCopy = input.value;
                                                
                                                    if (navigator.clipboard && window.isSecureContext) {
                                                    navigator.clipboard.writeText(textToCopy).then(() => {
                                                        setIscopied(true);
                                                        setTimeout(()=>{
                                                            setIscopied(false);
                                                        }, 2000)
                                                    }).catch(err => {
                                                        console.error('Clipboard error:', err);
                                                    });
                                                    } else {
                                                    input.select();
                                                    try {
                                                        document.execCommand('copy');
                                                        setIscopied(true);
                                                        setTimeout(()=>{
                                                            setIscopied(false);
                                                        }, 2000)
                                                    } catch (err) {
                                                        console.error('Fallback copy failed:', err);
                                                    }
                                                    window.getSelection()?.removeAllRanges();
                                                    }
                                                }
                                            }} className='nxt-scode-copy' style={{ bottom: '12px' }} xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><g clipPath="url(#clip0_2640_6373)"><path d="M11.6666 5.25H6.41666C5.77233 5.25 5.25 5.77233 5.25 6.41666V11.6666C5.25 12.311 5.77233 12.8333 6.41666 12.8333H11.6666C12.311 12.8333 12.8333 12.311 12.8333 11.6666V6.41666C12.8333 5.77233 12.311 5.25 11.6666 5.25Z" stroke="#040404" strokeWidth="1.12499" strokeLinecap="round" strokeLinejoin="round"/><path d="M2.916 8.74991H2.33267C2.02326 8.74991 1.72651 8.627 1.50772 8.4082C1.28893 8.18941 1.16602 7.89267 1.16602 7.58325V2.33329C1.16602 2.02387 1.28893 1.72712 1.50772 1.50833C1.72651 1.28954 2.02326 1.16663 2.33267 1.16663H7.58264C7.89206 1.16663 8.1888 1.28954 8.40759 1.50833C8.62639 1.72712 8.7493 2.02387 8.7493 2.33329V2.91662" stroke="#040404" strokeWidth="1.12499" strokeLinecap="round" strokeLinejoin="round"/></g><defs><clipPath id="clip0_2640_6373"><rect width="13.9999" height="13.9999" fill="white"/></clipPath></defs></svg>
                                        }
                                        { iscopied &&
                                            <svg className="nxt-scode-copy nxt-scode-copied" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3.5 7L6 9.5L10.5 4.5" stroke="#040404" strokeWidth="1.125" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                        }
                                    </div>
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="customShortcode" className="nxp-title-label">{__("User-Defined Shortcode",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <div className="nxt-extra-custom-wrap">
                                            <input id="customShortcode" className="nxtext_text_field" placeholder={__("Shortcode Name", 'nexter-extension')} type="text" value={customname} onChange={(e)=>{setCustomname(e.target.value)}}/>
                                            <div className="nxt-custom-extra-wrap">
                                                <input id="customShortcodetext" className="nxtext_text_field" placeholder={__("Shortcode", 'nexter-extension')} type="text" value={(customname && id) ? `[${customname} post_id="${id}"]`  : ``} readOnly/>
                                            </div>
                                            { !isccopied &&
                                                <svg onClick={(e) => {
                                                    let closeW = e.target.closest('.nxt-shortcode-field')
                                                    const input = closeW.querySelector('#customShortcode');
                                                    if (input) {
                                                        const textToCopy = input.value;
                                                        let abc = `[${textToCopy} post_id="${id}"]`;

                                                        if (navigator.clipboard && window.isSecureContext) {
                                                            navigator.clipboard.writeText(abc).then(() => {
                                                            setIsCcopied(true);
                                                            setTimeout(()=>{
                                                                setIsCcopied(false);
                                                            }, 2000)
                                                        }).catch(err => {
                                                            console.error('Clipboard error:', err);
                                                        });
                                                        } else {
                                                            const tempTextarea = document.createElement("textarea");
                                                            tempTextarea.value = abc;
                                                            document.body.appendChild(tempTextarea);
                                                            tempTextarea.select();
                                                            try {
                                                                document.execCommand("copy");
                                                                setIsCcopied(true);
                                                                setTimeout(()=>{
                                                                    setIsCcopied(false);
                                                                }, 2000)
                                                            } catch (err) {
                                                                console.error("Fallback copy failed:", err);
                                                            }
                                                            document.body.removeChild(tempTextarea);
                                                        }
                                                        window.getSelection()?.removeAllRanges();
                                                    }
                                                }} className='nxt-scode-copy' style={{ bottom: '12px' }} xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><g clipPath="url(#clip0_2640_6373)"><path d="M11.6666 5.25H6.41666C5.77233 5.25 5.25 5.77233 5.25 6.41666V11.6666C5.25 12.311 5.77233 12.8333 6.41666 12.8333H11.6666C12.311 12.8333 12.8333 12.311 12.8333 11.6666V6.41666C12.8333 5.77233 12.311 5.25 11.6666 5.25Z" stroke="#040404" strokeWidth="1.12499" strokeLinecap="round" strokeLinejoin="round"/><path d="M2.916 8.74991H2.33267C2.02326 8.74991 1.72651 8.627 1.50772 8.4082C1.28893 8.18941 1.16602 7.89267 1.16602 7.58325V2.33329C1.16602 2.02387 1.28893 1.72712 1.50772 1.50833C1.72651 1.28954 2.02326 1.16663 2.33267 1.16663H7.58264C7.89206 1.16663 8.1888 1.28954 8.40759 1.50833C8.62639 1.72712 8.7493 2.02387 8.7493 2.33329V2.91662" stroke="#040404" strokeWidth="1.12499" strokeLinecap="round" strokeLinejoin="round"/></g><defs><clipPath id="clip0_2640_6373"><rect width="13.9999" height="13.9999" fill="white"/></clipPath></defs></svg>
                                            }
                                            { isccopied &&
                                                <svg className="nxt-scode-copy nxt-scode-copied" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3.5 7L6 9.5L10.5 4.5" stroke="#040404" strokeWidth="1.125" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                            }
                                        </div>
                                    </div>
                                </div>
                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="shortcodeAttr" className="nxp-title-label">{__("Shortcode Parameters",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <div className="tags-input-container">
                                            {shortcodeAttr && shortcodeAttr.map((item, index) => (
                                                <div key={index} className="nxt-select-custom-tag">
                                                    <span className="nxt-code-tag-name">{item}</span>
                                                    <span className="tag-close-icon" onClick={() => pushPopAttr('pop', item)}>
                                                        &times;
                                                    </span>
                                                </div>
                                            ))}
                                            <input 
                                                id="shortcodeAttr" 
                                                type="text" 
                                                className="nxt-tag-custom-add"
                                                placeholder={__("Type attribute and press Enter or comma to add", 'nexter-extension')} 
                                                value={shortcodeAName} 
                                                onChange={(e) => setShortcodeAName(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if ((e.key === "Enter" || e.key === ",") && e.target.value.trim() !== "") {
                                                        e.preventDefault(); // Prevent form submission
                                                        const newAttrs = e.target.value.split(",").map((attr) => attr.trim());
                                                        pushPopAttr('push', newAttrs[0]); // Only take the first value since we're already handling comma in the split
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                
                                {/* { (shortcodeAttr && shortcodeAttr.length > 0) &&
                                    <div className="nxt-shortcode-inner shortcode-attributes">
                                            {
                                                shortcodeAttr.map((item, index) => (
                                                    <div key={index} className="nxt-scode-attr-item">
                                                        <span>{item}</span>
                                                        <span class="tag-close-icon" onClick={()=>{
                                                            pushPopAttr('pop', item)
                                                        }}>×</span>
                                                    </div>
                                                ))
                                            }
                                    </div>
                                } */}

                                <div className="nxt-shortcode-inner">
                                    <div className="nxt-shortcode-field">
                                        <div className="nxt-shortcode-strip">
                                            <div className="nxtext_h_with_tip">
                                                <label htmlFor="shortcode" className="nxp-title-label">{__("Shortcode Usage Locations",'nexter-extension')}</label>
                                            </div>
                                        </div>
                                        <button className="nxt-sc-find-btn" onClick={()=>{ findshortcode() }}>
                                            {__("Find where this shortcode is used",'nexter-extension')}
                                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M6.16732 5.50065C6.16732 4.76427 6.76427 4.16732 7.50065 4.16732C8.23703 4.16732 8.83398 4.76427 8.83398 5.50065C8.83398 5.76609 8.75642 6.0134 8.62273 6.22118C8.22426 6.84043 7.50065 7.43094 7.50065 8.16732V8.50065M7.49531 10.834H7.5013M14.1673 7.50065C14.1673 11.1825 11.1825 14.1673 7.50065 14.1673C3.81875 14.1673 0.833984 11.1825 0.833984 7.50065C0.833984 3.81875 3.81875 0.833984 7.50065 0.833984C11.1825 0.833984 14.1673 3.81875 14.1673 7.50065Z" stroke="#141B34" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                        </button>
                                        
                                        {Array.isArray(locationList) && locationList.length > 0 && (
                                            <ul className="nxt-used-sc-list">
                                                {locationList.map((page, index) => (
                                                    <li key={index}>
                                                        <a href={page.url} target="_blank" rel="noopener noreferrer">
                                                            {page.name} 
                                                        </a>
                                                        <span>({page.post_type})</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    <div className="nxt-shortcode-field">
                                        { selectedOption!='php' && 
                                        <>
                                            <div className="nxt-shortcode-strip">
                                                <div className="nxtext_h_with_tip">
                                                    <label htmlFor="shortcode" className="nxp-title-label">{__("Compress Output",'nexter-extension')}</label>
                                                </div>
                                            </div>
                                            <div className="nxt-compress-code-wrap">
                                                {__("Compress by removing spaces & comments",'nexter-extension')}
                                                <NxSwitch checked={ !! compressCode } onChange={ () => setCompressCode( ! compressCode ) } label={ __( 'Compress output', 'nexter-extension' ) } />
                                            </div>
                                        </>
                                        }
                                    </div>
                                </div>
                            </>
                            }
                        </div>
                    </>
                </div>
                        </section>

                        <SmartConditionalLogic
                            isEnabled={smartConditionalLogic.enabled}
                            conditions={smartConditionalLogic.conditions}
                            onUpdate={handleConditionalLogicUpdate}
                            displayRules={displayRules}
                            inSubField={inSubField}
                            exSubField={exSubField}
                            onProOptionClick={handleProOptionClick}
                            isPro={nxt_code_snippet_data.is_pro}
                        />
                    </div>

                    <aside className="nxt_cs_editor__rail" aria-label={ __( 'Snippet details', 'nexter-extension' ) }>
                        <section className="nx-card nxt_cs_card">
                            <div className="nxt_cs_card__head">
                                <h4 className="nxt_cs_card__title">{ __( 'Details', 'nexter-extension' ) }</h4>
                            </div>
                            <div className="nxt_cs_card__body">
                                <NxField label={ __( 'Name', 'nexter-extension' ) } htmlFor="snippet-name">
                                    <input
                                        type="text"
                                        id="snippet-name"
                                        className="nx-input"
                                        placeholder={ __( 'For example: Disable emojis', 'nexter-extension' ) }
                                        value={ title }
                                        onChange={ ( e ) => handletitleChange( e.target.value ) }
                                        onBlur={ handleTitleBlur }
                                        aria-invalid={ titleError ? 'true' : undefined }
                                        aria-describedby={ titleError ? 'snippet-name-error' : undefined }
                                        required
                                    />
                                    { titleError && <span id="snippet-name-error" className="nxt_cs_error">{ titleError }</span> }
                                </NxField>
                                <NxField label={ __( 'Description', 'nexter-extension' ) } htmlFor="snippet-note" hint={ __( 'What it does, for whoever opens it next.', 'nexter-extension' ) }>
                                    <textarea
                                        id="snippet-note"
                                        className="nx-input nx-textarea"
                                        rows="3"
                                        value={ snippet_note }
                                        onChange={ ( e ) => handleNoteChange( e.target.value ) }
                                    />
                                </NxField>
                                <NxField label={ __( 'Tags', 'nexter-extension' ) } htmlFor="tag-custom-add" hint={ __( 'Press Enter or a comma after each tag.', 'nexter-extension' ) }>
                                    <div className="nx-input nxt_cs_tagbox" onClick={ ( e ) => e.currentTarget.querySelector( 'input' )?.focus() }>
                                        { tags && tags.map( ( tag, index ) => (
                                            <span key={ `${ tag }-${ index }` } className="nx-chip">
                                                { tag }
                                                <button type="button" className="nx-chip__x" onClick={ () => removeTag( index ) } aria-label={ /* translators: %s: tag */ sprintf( __( 'Remove tag %s', 'nexter-extension' ), tag ) }><NxIcon.x size={ 12 } /></button>
                                            </span>
                                        ) ) }
                                        <input
                                            type="text"
                                            id="tag-custom-add"
                                            className="nxt_cs_tagbox__input"
                                            onKeyDown={ ( event ) => {
                                                if ( 'Enter' === event.key || ',' === event.key ) {
                                                    event.preventDefault();
                                                    addTag( { key: 'Enter', target: event.target } );
                                                } else if ( 'Backspace' === event.key && ! event.target.value && tags.length ) {
                                                    removeTag( tags.length - 1 );
                                                }
                                            } }
                                            onBlur={ ( event ) => addTag( { key: 'Enter', target: event.target } ) }
                                        />
                                    </div>
                                </NxField>
                            </div>
                        </section>

                        <section className="nx-card nxt_cs_card">
                            <div className="nxt_cs_card__head">
                                <h4 className="nxt_cs_card__title">{ __( 'Timing', 'nexter-extension' ) }</h4>
                            </div>
                            <div className="nxt_cs_card__body">
                                <NxField
                                    label={ <>{ __( 'Schedule', 'nexter-extension' ) }{ proLocked && <ProBadge /> }</> }
                                    hint={ __( 'Run only between these dates. Leave empty to run all the time.', 'nexter-extension' ) }
                                >
                                    <div className={ `nxt_cs_dates${ proLocked ? ' is-locked' : '' }` }>
                                        { proLocked && <button type="button" className="nxt_cs_dates__lock" onClick={ () => handleProOptionClick( 'scheduling' ) } aria-label={ __( 'Scheduling is a Pro feature', 'nexter-extension' ) } /> }
                                        { StartDatePicker }
                                        { EndDatePicker }
                                    </div>
                                </NxField>
                                <NxField label={ __( 'Priority', 'nexter-extension' ) } htmlFor="snippet-priority-input" hint={ __( 'Lower numbers run first. The default is 10.', 'nexter-extension' ) }>
                                    <input
                                        type="number"
                                        className="nx-input nxt_cs_priority"
                                        id="snippet-priority-input"
                                        value={ hooksPriority }
                                        onChange={ handlePriority }
                                        min="1"
                                        max="999"
                                    />
                                </NxField>
                            </div>
                        </section>
                    </aside>
                </div>
                </>
            }
            { ! ready &&
                <div className="nxt_cs_editor">
                    <div className="nxt_cs_editor__main"><NxSkeletonRows rows={ 6 } /></div>
                    <aside className="nxt_cs_editor__rail"><NxSkeletonRows rows={ 4 } /></aside>
                </div>
            }
        </NxPage>

        <NxConfirm
            open={ showECommercePopup }
            tone="info"
            title={ sprintf( /* translators: %s: plugin name */ __( '%s is not installed', 'nexter-extension' ), missingECommercePlugin ) }
            body={ sprintf( /* translators: %s: plugin name */ __( 'This location needs %s. Install and activate it, then come back to pick it.', 'nexter-extension' ), missingECommercePlugin ) }
            confirmLabel={ __( 'Install plugin', 'nexter-extension' ) }
            cancelLabel={ __( 'Not now', 'nexter-extension' ) }
            onConfirm={ () => {
                window.open( `${ window.location.origin }/wp-admin/plugin-install.php?tab=search&s=${ encodeURIComponent( missingECommercePlugin ) }`, '_blank' );
                setShowECommercePopup( false );
            } }
            onCancel={ () => setShowECommercePopup( false ) }
        />

        <NxConfirm
            open={ showProUpgradePopup }
            tone="info"
            title={ getProFeatureTitle( proFeatureType ) }
            body={ getProFeatureDescription( proFeatureType ) }
            confirmLabel={ __( 'Upgrade to Pro', 'nexter-extension' ) }
            cancelLabel={ __( 'Not now', 'nexter-extension' ) }
            onConfirm={ () => {
                window.open( 'https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=extension&utm_campaign=nextersettings', '_blank' );
                handleProPopupClose();
            } }
            onCancel={ handleProPopupClose }
        />

        {((showWdkPopup && nxt_code_snippet_data.is_pro == '1' && nxt_code_snippet_data?.whiteLabel?.nxt_wdk_integration !== 'on') || (showWdkPopup && !nxt_code_snippet_data.is_pro)) && <WdkPopup closeModal={() => setShowWdkPopup(false)} />}
    </>
    );
}

export default Create_Edit_Snippet;
