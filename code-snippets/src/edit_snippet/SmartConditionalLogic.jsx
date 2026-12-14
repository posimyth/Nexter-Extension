import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Select from 'react-select';
import { format } from 'date-fns';
import Flatpickr from 'react-flatpickr';
import 'flatpickr/dist/themes/light.css';
import { COUNTRIES } from '../constants/countries';
import CreatableSelect from 'react-select/creatable';
import isEqual from 'lodash.isEqual';
import { __, sprintf } from '@wordpress/i18n';
import { Tooltip } from 'nexter-ui-component';
import { Alert } from 'nxt-dashboard/components/nx-controls';
import NxSwitch from 'nxt-dashboard/components/nx-switch';
import NxButton from 'nxt-dashboard/components/nx-button';
import { NxIcon } from 'nxt-dashboard/components/nx-ui-icons';
import { NxConfirm } from 'nxt-dashboard/components/nx-feedback';

/**
 * Dynamic Conditional Logic Component
 * 
 * This component provides an advanced conditional logic system that seamlessly replaces
 * 
 */

// Move CheckMarkIcon component here, before CustomOperatorDropdown
const CheckMarkIcon = () => (
    <svg className="nxt-auto-option-check" xmlns="http://www.w3.org/2000/svg" width="17" height="13" viewBox="0 0 17 13" fill="none">
        <path d="M1 8L5 12L16 1" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

// Add this new component before the SmartConditionalLogic component
const CustomOperatorDropdown = ({ value, operators, onChange, groupId, allowedOperators }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Filter operators to only show allowed ones
    const filteredOperators = Object.entries(operators).filter(([key]) => 
        allowedOperators.includes(key)
    );

    return (
        <div className="nxt-custom-operator-dropdown" ref={dropdownRef}>
            <button 
                type="button"
                className={`nxt-code-dropdown-btn ${isOpen ? 'active' : ''}`}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span>{operators[value] || value}</span>
                {/* <svg className={`nxt-dropdown-arrow ${isOpen ? 'rotated' : ''}`} width="12" height="8" viewBox="0 0 12 8" fill="none">
                    <path d="M2.02246 0.571289C2.09066 0.57138 2.15519 0.60532 2.19531 0.660156L6 5.9043L9.80469 0.660156C9.84487 0.605246 9.90924 0.571289 9.97754 0.571289H10.9824C11.0692 0.571605 11.1194 0.67035 11.0674 0.741211L6.3457 7.25195C6.17566 7.4876 5.8248 7.48746 5.65332 7.25195L0.930664 0.741211C0.880121 0.670285 0.93072 0.571394 1.01758 0.571289H2.02246Z" fill="#666"/>
                </svg> */}
                <svg className={`nxt-dropdown-arrow ${isOpen ? 'rotated' : ''}`} height="20" width="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.516 7.548c0.436-0.446 1.043-0.481 1.576 0l3.908 3.747 3.908-3.747c0.533-0.481 1.141-0.446 1.574 0 0.436 0.445 0.408 1.197 0 1.615-0.406 0.418-4.695 4.502-4.695 4.502-0.217 0.223-0.502 0.335-0.787 0.335s-0.57-0.112-0.789-0.335c0 0-4.287-4.084-4.695-4.502s-0.436-1.17 0-1.615z"></path></svg>
            </button>
            {isOpen && (
                <div className="nxt-operator-dropdown-panel">
                    {filteredOperators.map(([key, label]) => (
                        <div 
                            key={key}
                            className={`nxt-operator-option ${value === key ? 'selected' : ''}`}
                            onClick={() => {
                                onChange(key);
                                setIsOpen(false);
                            }}
                        >
                            {label}
                            {value === key && <CheckMarkIcon />}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const SmartConditionalLogic = ({ 
    isEnabled = false, 
    showConditions = false, 
    conditions = [], 
    onUpdate,
    displayRules = { include: [], exclude: [] },
    inSubField = {},
    exSubField = {},
    onProOptionClick,
    isPro = false
}) => {

    
    // Helper functions defined first
    function createNewCondition() {
        return {
            id: Date.now() + Math.random(),
            field: 'login-status',
            operator: 'is',
            value: [],
            subOptions: []
        };
    }

    function createNewGroup() {
        return {
            id: Date.now() + Math.random(),
            conditions: [createNewCondition()]
        };
    }

    const [enabled, setEnabled] = useState(isEnabled);
    const [conditionGroups, setConditionGroups] = useState(() => {
        if (conditions.length > 0) {
            // Process conditions to ensure values are arrays
            const processedConditions = conditions.map((group) => ({
                ...group,
                conditions: group.conditions.map((condition) => ({
                    ...condition,
                    value: Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : [])
                }))
            }));
            return processedConditions;
        }
        return [createNewGroup()];
    });

    /** New Added for Avoid Re-render of SmartConditionalLogic Start */
    useEffect(() => {
        setEnabled(isEnabled);

        if (conditions && conditions.length > 0) {
            const formattedConditions = conditions.map(group => ({
                ...group,
                conditions: group.conditions.map(condition => ({
                    ...condition,
                    value: Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : [])
                }))
            }));

            if (!isEqual(formattedConditions, conditionGroups)) {
                setConditionGroups(formattedConditions);
            }
        }
    }, [isEnabled, conditions]);
    /** New Added for Avoid Re-render of SmartConditionalLogic End */


    const [activeTabsByGroup, setActiveTabsByGroup] = useState({});
    const [showFieldDropdown, setShowFieldDropdown] = useState(null);
    const [specificOptions, setSpecificOptions] = useState([]);
    
    // eCommerce plugin popup state
    const [showECommercePopup, setShowECommercePopup] = useState(false);
    const [missingECommercePlugin, setMissingECommercePlugin] = useState('');
    
    // Ref to track when date pickers are open to prevent unwanted re-renders
    const datePickerOpenRef = useRef(false);
    
    // Ref to store Flatpickr instances for proper cleanup with unique naming
    const smartConditionalFlatpickrInstancesRef = useRef(new Map());

    // Migration-related states
    const [migrationData, setMigrationData] = useState(null);
    const [migrationCompleted, setMigrationCompleted] = useState(false);

    // Pro-only fields that require upgrade
    const proFields = [
        // Who (Pro fields)
        'user_meta',
        'device_type',
        'cookie_name',
        'cookie_value',
        'country',
        'continent',
        'session',
        
        // Where (Pro fields)
        'taxonomy_term',
        'page_url',
        'post_meta',
        'post_status',
        'page_template',
        'author',
        'url_path',
        'http_referrer',
        'user_agent',
        'query_string',
        
        // Advanced (Pro fields)
        'date',
        'date_time',
        'current_time',
        'snippet_loaded',
        'ip_address'
    ];

    // Check if a field is Pro-only
    const isProField = (fieldKey) => {
        return !isPro && proFields.includes(fieldKey);
    };

    // eCommerce field to plugin mapping
    const ecommerceFieldPlugins = {
        // WooCommerce fields
        'wc_page': 'woocommerce',
        'wc_customer_orders': 'woocommerce',
        'wc_customer_spent': 'woocommerce',
        'wc_cart_total': 'woocommerce',
        'wc_product_in_cart': 'woocommerce',
        
        // EDD fields
        'edd_page': 'edd',
        
        // MemberPress fields
        'mp_page': 'memberpress',
        'mp_user': 'memberpress'
    };

    // Check if an eCommerce field should be disabled due to missing plugin
    const isECommerceFieldDisabled = (fieldKey) => {
        const requiredPlugin = ecommerceFieldPlugins[fieldKey];
        if (!requiredPlugin) return false;
        
        return !nxt_code_snippet_data?.ecommerce_plugins?.[requiredPlugin];
    };

    // Get plugin name for eCommerce field
    const getECommercePluginName = (fieldKey) => {
        const requiredPlugin = ecommerceFieldPlugins[fieldKey];
        const pluginNames = {
            'woocommerce': 'WooCommerce',
            'edd': 'Easy Digital Downloads', 
            'memberpress': 'MemberPress'
        };
        return pluginNames[requiredPlugin] || '';
    };

    // Handle Pro field clicks
    const handleProFieldClick = (fieldKey) => {
        if (isProField(fieldKey) && onProOptionClick) {
            onProOptionClick('conditional_logic');
        }
    };

    // Handle eCommerce field clicks when plugin is missing
    const handleECommerceFieldClick = (fieldKey) => {
        const pluginName = getECommercePluginName(fieldKey);
        if (pluginName) {
            setMissingECommercePlugin(pluginName);
            setShowECommercePopup(true);
        }
    };

    // Migration field mapping from old Display Rules to new Dynamic Conditional Logic
    const migrationFieldMapping = {
        'login-status': 'login-status',
        'user-roles': 'user-roles',
        'os': 'os',
        'browser': 'browser',
        'set-day': 'set-day',
        'particular-post': 'particular-post',
        // Default page types → page_type field
        'default-front': 'page_type',
        'default-blog': 'page_type',
        'default-search': 'page_type',
        'default-404': 'page_type',
        'default-author': 'page_type',
        'default-date': 'page_type',
        'default-woo-shop': 'wc_page',
        // Standard page groups → page_type field
        'standard-universal': 'page_type',
        'standard-singulars': 'page_type',
        'standard-archives': 'page_type',
        // Dynamic post types (will be added automatically by generateMigrationPreview)
        // Dynamic taxonomies (will be added automatically by generateMigrationPreview)
    };

    // Simple prop synchronization with debouncing
    useEffect(() => {
        setEnabled(isEnabled);

        if (conditions && conditions.length > 0) {
            const formattedConditions = conditions.map(group => ({
                ...group,
                conditions: group.conditions.map(condition => ({
                    ...condition,
                    value: Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : [])
                }))
            }));
            setConditionGroups(formattedConditions);
        }
    }, [isEnabled, conditions]);

    // Initialize active tabs for existing groups - optimized
    useEffect(() => {
        setActiveTabsByGroup(prev => {
            const updated = { ...prev };
            
            conditionGroups.forEach(group => {
                if (!updated[group.id]) {
                    updated[group.id] = 'who';
                }
            });
            
            // Clean up tabs for removed groups
            Object.keys(updated).forEach(groupId => {
                if (!conditionGroups.find(group => group.id.toString() === groupId)) {
                    delete updated[groupId];
                }
            });
            
            return updated;
        });
    }, [conditionGroups.length]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Check if the click is outside any dropdown or Flatpickr elements
            // Also exclude popup elements to prevent dropdown closing when popup opens/closes
            if (!event.target.closest('.nxt-conditional-dropdown-panel') && 
                !event.target.closest('.nxt-conditional-dropdown-button') &&
                !event.target.closest('.flatpickr-calendar') &&
                !event.target.closest('.flatpickr-input') &&
                !event.target.closest('#scheduleStart') &&
                !event.target.closest('#scheduleEnd') &&
                !event.target.closest('.pro-upgrade-popup') &&
                !event.target.closest('.ecommerce-plugin-popup')) {
                setShowFieldDropdown(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Automatically perform migration on component mount
    useEffect(() => {
        if (!migrationCompleted) {
            performAutomaticMigration();
        }
    }, []);

    // Cleanup Flatpickr instances on unmount
    useEffect(() => {
        return () => {
            // Clean up any remaining Flatpickr instances
            smartConditionalFlatpickrInstancesRef.current.forEach((instance) => {
                try {
                    if (instance && typeof instance.destroy === 'function') {
                        instance.destroy();
                    }
                } catch (error) {
                    // Ignore cleanup errors
                    console.warn('Flatpickr cleanup error:', error);
                }
            });
            smartConditionalFlatpickrInstancesRef.current.clear();
        };
    }, []);

    // Function to automatically perform migration without UI
    const performAutomaticMigration = useCallback(() => {
        // Check if Display Rules exist and Smart Conditional Logic is not enabled or has no conditions
        const hasDisplayRules = displayRules && (
            (displayRules.include && displayRules.include.length > 0) ||
            (displayRules.exclude && displayRules.exclude.length > 0)
        );

        const hasSmartConditions = enabled && conditions.length > 0;

        if (hasDisplayRules && !hasSmartConditions) {
            const migrationPreview = generateMigrationPreview(displayRules);
            if (migrationPreview.mappableFields.length > 0) {
                // Directly perform migration inline without setting state first
                performDirectMigration(migrationPreview);
            }
        }
    }, [enabled, conditions.length, displayRules, inSubField, exSubField, onUpdate]);

    // Value mapping for special migration cases
    const getConvertedFieldValue = (oldField, originalValues) => {
        const valueMapping = {
            'default-front': [{ value: 'front_page', label: 'Front Page' }],
            'default-blog': [{ value: 'blog_page', label: 'Blog Page' }],
            'default-search': [{ value: 'search_page', label: 'Search Page' }],
            'default-404': [{ value: '404_page', label: '404 Page' }],
            'default-author': [{ value: 'author_page', label: 'Author Page' }],
            'default-date': [{ value: 'date_page', label: 'Date Archive' }],
            'default-woo-shop': [{ value: 'shop', label: 'Shop Page' }],
            'standard-universal': [{ value: 'universal', label: 'Entire Website' }],
            'standard-singulars': [{ value: 'singular', label: 'Singular' }],
            'standard-archives': [{ value: 'archive', label: 'Archive' }]
        };

        // If this field has predefined values, use them
        if (valueMapping[oldField]) {
            return valueMapping[oldField];
        }

        // Handle dynamic post types and taxonomies
        if (oldField.includes('|entire')) {
            const postType = oldField.split('|')[0];
            return [{ value: postType, label: postType.charAt(0).toUpperCase() + postType.slice(1) }];
        }
        
        if (oldField.includes('|tax-archive|')) {
            const parts = oldField.split('|');
            const taxonomy = parts[parts.length - 1];
            return [{ value: taxonomy, label: taxonomy.charAt(0).toUpperCase() + taxonomy.slice(1) }];
        }

        // Otherwise, use the original values from sub-fields
        return originalValues.map(val => ({
            value: val.value || val,
            label: val.label || val
        }));
    };

    // Direct migration function that doesn't rely on state
    const performDirectMigration = useCallback((migrationPreview) => {
        const newConditionGroups = [];

        // Group conditions by include/exclude type
        const includeConditions = migrationPreview.mappableFields.filter(f => f.type === 'include');
        const excludeConditions = migrationPreview.mappableFields.filter(f => f.type === 'exclude');

        // Helper function to get field values for direct migration
        const getDirectFieldValues = (oldField, fieldType) => {
            let values = [];
            
            // Special handling for 'particular-post' - values are stored in 'specific' subfield
            if (oldField === 'particular-post') {
                if (fieldType === 'include') {
                    values = inSubField['specific'] || [];
                } else {
                    values = exSubField['specific'] || [];
                }
            } else {
                if (fieldType === 'include') {
                    values = inSubField[oldField] || [];
                } else {
                    values = exSubField[oldField] || [];
                }
            }
            
            // Use converted values for special cases, original values for others
            return getConvertedFieldValue(oldField, values);
        };

        // Create a single group with ALL conditions (AND logic only, no OR groups)
        // This accurately reflects how the old Display Rules system worked
        const allConditions = [
            ...includeConditions.map(field => ({
                id: Date.now() + Math.random() + Math.random(),
                field: field.newField,
                operator: field.operator, // 'is' for include conditions
                value: getDirectFieldValues(field.oldField, field.type),
                subOptions: []
            })),
            ...excludeConditions.map(field => ({
                id: Date.now() + Math.random() + Math.random(),
                field: field.newField,
                operator: field.operator, // 'is_not' for exclude conditions
                value: getDirectFieldValues(field.oldField, field.type),
                subOptions: []
            }))
        ];

        // Only create a group if we have conditions to migrate
        if (allConditions.length > 0) {
            const singleGroup = {
                id: Date.now() + Math.random(),
                conditions: allConditions
            };
            newConditionGroups.push(singleGroup);
        }

        // Update the condition groups
        setConditionGroups(newConditionGroups);
        setEnabled(true);
        setMigrationCompleted(true);

        // Update parent and signal successful migration
        if (onUpdate) {
            onUpdate({
                enabled: true,
                conditions: newConditionGroups,
                clearOldDisplayRules: true // Signal to clear old data
            });
        }
    }, [inSubField, exSubField, onUpdate]);

    // Check if a field is a dynamic post type or taxonomy
    const getDynamicFieldMapping = useCallback((fieldValue) => {
        // Check if it's a dynamic post type pattern (e.g., "post|entire", "page|entire|archive")
        if (fieldValue.includes('|entire')) {
            return 'post_type';
        }
        
        // Check if it's a taxonomy pattern (e.g., "post|entire|tax-archive|category")
        if (fieldValue.includes('|tax-archive|')) {
            return 'taxonomy_type';
        }
        
        return null;
    }, []);

    // Extract post type or taxonomy from field value
    const extractDynamicValue = useCallback((fieldValue, fieldType) => {
        if (fieldType === 'post_type') {
            // Extract post type from "post|entire" or "post|entire|archive"
            return fieldValue.split('|')[0];
        } else if (fieldType === 'taxonomy_type') {
            // Extract taxonomy from "post|entire|tax-archive|category"
            const parts = fieldValue.split('|');
            return parts[parts.length - 1]; // Last part is the taxonomy
        }
        return fieldValue;
    }, []);

    // Generate migration preview
    const generateMigrationPreview = useCallback((displayRules) => {
        const mappableFields = [];
        const unmappableFields = [];

        // Process include rules
        if (displayRules.include) {
            displayRules.include.forEach(rule => {
                const staticMapping = migrationFieldMapping[rule.value];
                const dynamicMapping = getDynamicFieldMapping(rule.value);
                
                if (staticMapping) {
                    mappableFields.push({
                        oldField: rule.value,
                        newField: staticMapping,
                        label: rule.label,
                        type: 'include',
                        operator: 'is'
                    });
                } else if (dynamicMapping) {
                    mappableFields.push({
                        oldField: rule.value,
                        newField: dynamicMapping,
                        label: rule.label,
                        type: 'include',
                        operator: 'is'
                    });
                } else {
                    unmappableFields.push({
                        field: rule.value,
                        label: rule.label,
                        type: 'include'
                    });
                }
            });
        }

        // Process exclude rules
        if (displayRules.exclude) {
            displayRules.exclude.forEach(rule => {
                const staticMapping = migrationFieldMapping[rule.value];
                const dynamicMapping = getDynamicFieldMapping(rule.value);
                
                if (staticMapping) {
                    mappableFields.push({
                        oldField: rule.value,
                        newField: staticMapping,
                        label: rule.label,
                        type: 'exclude',
                        operator: 'is_not'
                    });
                } else if (dynamicMapping) {
                    mappableFields.push({
                        oldField: rule.value,
                        newField: dynamicMapping,
                        label: rule.label,
                        type: 'exclude',
                        operator: 'is_not'
                    });
                } else {
                    unmappableFields.push({
                        field: rule.value,
                        label: rule.label,
                        type: 'exclude'
                    });
                }
            });
        }

        return { mappableFields, unmappableFields };
    }, [migrationFieldMapping, getDynamicFieldMapping]);

    // Perform the actual migration
    const performMigration = useCallback(() => {
        if (!migrationData) return;

        const newConditionGroups = [];

        // Group conditions by include/exclude type
        const includeConditions = migrationData.mappableFields.filter(f => f.type === 'include');
        const excludeConditions = migrationData.mappableFields.filter(f => f.type === 'exclude');

        // Create a single group with ALL conditions (AND logic only, no OR groups)
        // This accurately reflects how the old Display Rules system worked
        const allConditions = [
            ...includeConditions.map(field => ({
                id: Date.now() + Math.random() + Math.random(),
                field: field.newField,
                operator: field.operator, // 'is' for include conditions
                value: getFieldValues(field.oldField, field.newField),
                subOptions: []
            })),
            ...excludeConditions.map(field => ({
                id: Date.now() + Math.random() + Math.random(),
                field: field.newField,
                operator: field.operator, // 'is_not' for exclude conditions
                value: getFieldValues(field.oldField, field.newField),
                subOptions: []
            }))
        ];

        // Only create a group if we have conditions to migrate
        if (allConditions.length > 0) {
            const singleGroup = {
                id: Date.now() + Math.random(),
                conditions: allConditions
            };
            newConditionGroups.push(singleGroup);
        }

        // Update the condition groups
        setConditionGroups(newConditionGroups);
        setEnabled(true);
        setMigrationCompleted(true);

        // Update parent
        if (onUpdate) {
            onUpdate({
                enabled,
                conditions: newConditionGroups
            });
        }
    }, [migrationData, onUpdate, inSubField, exSubField]);

    // Get field values from old Display Rules system
    const getFieldValues = useCallback((oldField, newField) => {
        if (!inSubField || !exSubField) return [];

        // Get values based on the migration type
        const currentMigrationField = migrationData.mappableFields.find(field => field.oldField === oldField);
        if (!currentMigrationField) return [];

        let values = [];
        
        // Special handling for 'particular-post' - values are stored in 'specific' subfield
        if (oldField === 'particular-post') {
            if (currentMigrationField.type === 'include') {
                values = inSubField['specific'] || [];
            } else {
                values = exSubField['specific'] || [];
            }
        } else {
            if (currentMigrationField.type === 'include') {
                values = inSubField[oldField] || [];
            } else {
                values = exSubField[oldField] || [];
            }
        }
        
        // Convert to new format expected by Smart Conditional Logic
        return values.map(val => ({
            value: val.value || val,
            label: val.label || val
        }));
    }, [inSubField, exSubField, migrationData]);

    // Helper function to get active tab for a group
    const getActiveTabForGroup = (groupId) => {
        // First check if there's a manually set active tab
        if (activeTabsByGroup[groupId]) {
            return activeTabsByGroup[groupId];
        }

        // Default to 'who' if no manual selection
        return 'who';
    };

    // Helper function to set active tab for a specific group - optimized
    const setActiveTabForGroup = (groupId, tabKey) => {
        setActiveTabsByGroup(prev => ({
            ...prev,
            [groupId]: tabKey
        }));
    };

    // Define the 4 main tabs with comprehensive conditions
    const conditionTabs = {
        'who': {
            label: __('User Conditions', 'nexter-extension'),
            fields: {
                'login-status': {
                    label: __('User Login Status', 'nexter-extension'),
                    description: __('Control visibility based on whether user is logged in or out. Perfect for showing different content to members vs visitors.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'logged-in', label: __('Logged In', 'nexter-extension') },
                        { value: 'logged-out', label: __('Logged Out', 'nexter-extension') }
                    ],
                    position: 'right'
                },
                'user-roles': {
                    label: __('User Role Type', 'nexter-extension'),
                    description: __('Target specific users based on their WordPress role (Administrator, Editor, Author, etc.). Great for role-based content access.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: Object.entries(nxt_code_snippet_data?.user_role || {}).map(([value, label]) => ({
                        value,
                        label
                    })),
                    position: 'right'
                },
                'user_meta': {
                    label: __('Custom User Meta Field', 'nexter-extension'),
                    description: __('Check custom user metadata fields. Use "meta_key" to check existence or "meta_key=value" to match specific values. Ideal for custom user data.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'exists', 'not_exists'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('meta_key or meta_key=value', 'nexter-extension'),
                    position: 'left'
                },
                'device_type': {
                    label: __('Type of Device', 'nexter-extension'),
                    description: __('Show content based on visitor device type. Perfect for responsive design customizations and mobile-specific features.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'desktop', label: __('Desktop', 'nexter-extension') },
                        { value: 'mobile', label: __('Mobile', 'nexter-extension') }
                    ],
                    position: 'right'
                },
                'browser': {
                    label: __('Browser Name', 'nexter-extension'),
                    description: __('Target users based on their web browser. Useful for browser-specific styling, features, or compatibility messages.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'chrome', label: __('Google Chrome', 'nexter-extension') },
                        { value: 'firefox', label: __('Mozilla Firefox', 'nexter-extension') },
                        { value: 'safari', label: __('Safari', 'nexter-extension') },
                        { value: 'edge', label: __('Microsoft Edge', 'nexter-extension') },
                        { value: 'opera', label: __('Opera', 'nexter-extension') },
                        { value: 'opera_mini', label: __('Opera Mini', 'nexter-extension') },
                        { value: 'brave', label: __('Brave Browser', 'nexter-extension') },
                        { value: 'vivaldi', label: __('Vivaldi', 'nexter-extension') },
                        { value: 'samsung', label: __('Samsung Internet', 'nexter-extension') },
                        { value: 'ie', label: __('Internet Explorer', 'nexter-extension') }
                    ]
                },
                'os': {
                    label: __('Operating System (OS)', 'nexter-extension'),
                    description: __('Display content based on visitor operating system. Great for platform-specific instructions or download links.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'iphone', label: __('iPhone', 'nexter-extension') },
                        { value: 'windows', label: __('Windows', 'nexter-extension') },
                        { value: 'open_bsd', label: __('OpenBSD', 'nexter-extension') },
                        { value: 'sun_os', label: __('SunOS', 'nexter-extension') },
                        { value: 'linux', label: __('Linux', 'nexter-extension') },
                        { value: 'mac_os', label: __('Mac OS', 'nexter-extension') },
                        { value: 'qnx', label: __('QNX', 'nexter-extension') },
                        { value: 'beos', label: __('BeOS', 'nexter-extension') },
                        { value: 'os2', label: __('OS/2', 'nexter-extension') },
                        { value: 'search_bot', label: __('Search Bot', 'nexter-extension') }
                    ]
                },
                'cookie_name': {
                    label: __('Cookie Key Name', 'nexter-extension'),
                    description: __('Check if a specific browser cookie exists. Perfect for tracking user preferences, consent states, or custom application data.', 'nexter-extension'),
                    operators: ['exists', 'not_exists'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('cookie_name', 'nexter-extension')
                },
                'cookie_value': {
                    label: __('Cookie Value Match', 'nexter-extension'),
                    description: __('Match specific cookie values using "cookie_name=value" format. Ideal for tracking user settings, A/B test variants, or personalization.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('cookie_name=value', 'nexter-extension')
                },
                'country': {
                    label: __('Visitor Country', 'nexter-extension'),
                    description: __('Show content based on visitor geographic location. Great for country-specific offers, legal notices, or localized content.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: COUNTRIES
                },
                'continent': {
                    label: __('Visitor Continent', 'nexter-extension'),
                    description: __('Target users by continent for broad geographic targeting. Useful for regional promotions or timezone-appropriate content.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'AF', label: __('Africa', 'nexter-extension') },
                        { value: 'AN', label: __('Antarctica', 'nexter-extension') },
                        { value: 'AS', label: __('Asia', 'nexter-extension') },
                        { value: 'EU', label: __('Europe', 'nexter-extension') },
                        { value: 'NA', label: __('North America', 'nexter-extension') },
                        { value: 'OC', label: __('Oceania', 'nexter-extension') },
                        { value: 'SA', label: __('South America', 'nexter-extension') }
                    ]
                },
                'session': {
                    label: __('Session Variable Name', 'nexter-extension'),
                    description: __('Check PHP session variables. Use "session_key" to verify existence or "session_key=value" for specific values. Great for user state tracking.', 'nexter-extension'),
                    operators: ['exists', 'not_exists', 'is', 'is_not', 'contains', 'not_contains'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('session_key or session_key=value', 'nexter-extension')
                }
            }
        },
        'where': {
            label: __('Content Location Conditions', 'nexter-extension'),
            fields: {
                'page_type': {
                    label: __('Target Page Type', 'nexter-extension'),
                    description: __('Target specific WordPress page types like homepage, blog, search results, or 404 pages. Essential for page-specific customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'front_page', label: __('Front Page', 'nexter-extension') },
                        { value: 'blog_page', label: __('Blog Page', 'nexter-extension') },
                        { value: 'search_page', label: __('Search Page', 'nexter-extension') },
                        { value: '404_page', label: __('404 Page', 'nexter-extension') },
                        { value: 'author_page', label: __('Author Page', 'nexter-extension') },
                        { value: 'date_page', label: __('Date Archive', 'nexter-extension') },
                        { value: 'singular', label: __('Singular', 'nexter-extension') },
                        { value: 'archive', label: __('Archive', 'nexter-extension') },
                        { value: 'universal', label: __('Entire Website', 'nexter-extension') }
                    ],
                    position: 'right'
                },
                'post_type': {
                    label: __('Target Post Type', 'nexter-extension'),
                    description: __('Show content on specific WordPress post types (posts, pages, custom post types). Perfect for content type-specific functionality.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: nxt_code_snippet_data?.post_types || [
                        { value: 'post', label: __('Posts', 'nexter-extension') },
                        { value: 'page', label: __('Pages', 'nexter-extension') },
                        { value: 'attachment', label: __('Attachments', 'nexter-extension') }
                    ],
                    position: 'right'
                },

                'taxonomy_page': {
                    label: __('Taxonomy Archive Page', 'nexter-extension'),
                    description: __('Target taxonomy archive pages like category, tag, or custom taxonomy listings. Great for archive-specific customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: (() => {
                        const baseValues = [
                            { value: 'category', label: __('Category Archive', 'nexter-extension') },
                            { value: 'tag', label: __('Tag Archive', 'nexter-extension') },
                            { value: 'post_format', label: __('Post Format Archive', 'nexter-extension') }
                        ];
                        
                        // Add WooCommerce taxonomies if available
                        if (nxt_code_snippet_data?.ecommerce_plugins?.woocommerce) {
                            baseValues.push(
                                { value: 'product_cat', label: __('Product Category Archive (WooCommerce)', 'nexter-extension') },
                                { value: 'product_tag', label: __('Product Tag Archive (WooCommerce)', 'nexter-extension') }
                            );
                        }
                        
                        // Add EDD taxonomies if available
                        if (nxt_code_snippet_data?.ecommerce_plugins?.edd) {
                            baseValues.push(
                                { value: 'download_category', label: __('Download Category Archive (EDD)', 'nexter-extension') },
                                { value: 'download_tag', label: __('Download Tag Archive (EDD)', 'nexter-extension') }
                            );
                        }
                        
                        // Always add the catch-all option at the end
                        baseValues.push({ value: 'taxonomy', label: __('Any Custom Taxonomy Archive', 'nexter-extension') });
                        
                        return baseValues;
                    })(),
                    position: 'left'
                },
                'taxonomy_type': {
                    label: __('Type of Taxonomy', 'nexter-extension'),
                    description: __('Match specific taxonomy types in your WordPress site. Useful for targeting content related to specific classification systems.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: nxt_code_snippet_data?.taxonomies || [
                        { value: 'category', label: __('Category', 'nexter-extension') },
                        { value: 'post_tag', label: __('Tag', 'nexter-extension') }
                    ],
                    position: 'right'
                },
                'taxonomy_term': {
                    label: __('Taxonomy Name (Term)', 'nexter-extension'),
                    description: __('Target specific taxonomy terms (categories, tags, etc.). Search and select exact terms for precise content targeting.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'search',
                    values: [],
                    position: 'right'
                },
                'page_url': {
                    label: __('Full Page URL', 'nexter-extension'),
                    description: __('Match URLs using exact match, contains, starts with, or ends with patterns. Perfect for URL-based targeting and redirects.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'starts_with', 'ends_with'],
                    valueType: 'text',
                    values: [],
                    position: 'left'
                },
                'post_meta': {
                    label: __('Post Meta Field (Custom Key)', 'nexter-extension'),
                    description: __('Check custom post metadata. Use "meta_key" to verify existence or "meta_key=value" for specific values. Great for custom fields.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'exists', 'not_exists'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('meta_key or meta_key=value', 'nexter-extension')
                },
                'post_status': {
                    label: __('Post Publication Status', 'nexter-extension'),
                    description: __('Target posts based on their publishing status. Useful for draft previews, private content, or status-specific functionality.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'publish', label: __('Published', 'nexter-extension') },
                        { value: 'draft', label: __('Draft', 'nexter-extension') },
                        { value: 'private', label: __('Private', 'nexter-extension') },
                        { value: 'pending', label: __('Pending Review', 'nexter-extension') },
                        { value: 'auto-draft', label: __('Auto-Draft', 'nexter-extension') },
                        { value: 'inherit', label: __('Inherit', 'nexter-extension') },
                        { value: 'trash', label: __('Trash', 'nexter-extension') }
                    ]
                },
                'particular-post': {
                    label: __('Specific Posts or Pages', 'nexter-extension'),
                    description: __('Target specific posts or pages by searching and selecting them. Perfect for page-specific customizations or exclusions.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'search',
                    values: []
                },
                'page_template': {
                    label: __('Assigned Page Template', 'nexter-extension'),
                    description: __('Show content based on the WordPress template being used. Great for template-specific styling or functionality.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: nxt_code_snippet_data?.page_templates || [
                        { value: 'default', label: __('Default Template', 'nexter-extension') },
                        { value: 'page.php', label: __('Page Template', 'nexter-extension') },
                        { value: 'single.php', label: __('Single Template', 'nexter-extension') },
                        { value: 'archive.php', label: __('Archive Template', 'nexter-extension') },
                        { value: 'custom', label: __('Custom Template', 'nexter-extension') }
                    ]
                },
                'author': {
                    label: __('Author', 'nexter-extension'),
                    description: __('Target content based on post/page author. Search and select specific authors for author-based customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'search',
                    values: []
                },
                'url_path': {
                    label: __('URL Path (after domain)', 'nexter-extension'),
                    description: __('Match URL paths with wildcard support. Use "/path" for exact match or "/path/*" for wildcard patterns. Great for section-based targeting.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'starts_with', 'ends_with'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('/path or /path/* (wildcards supported)', 'nexter-extension')
                },
                'http_referrer': {
                    label: __('HTTP Referrer URL', 'nexter-extension'),
                    description: __('Target visitors based on referring website. Perfect for tracking traffic sources, showing referrer-specific content, or welcome messages.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'starts_with', 'ends_with'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('https://example.com or google.com (supports wildcards)', 'nexter-extension')
                },
                'user_agent': {
                    label: __('Visitor User Agent String', 'nexter-extension'),
                    description: __('Match browser user agent strings for detailed browser/device detection. Supports wildcards for flexible matching patterns.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains', 'starts_with', 'ends_with'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('Mozilla/5.0* or Chrome or Mobile (supports wildcards)', 'nexter-extension')
                },
                'query_string': {
                    label: __('URL Query Parameter', 'nexter-extension'),
                    description: __('Check URL parameters. Use "param_name" to verify existence or "param_name=value" for specific values. Great for tracking campaigns.', 'nexter-extension'),
                    operators: ['exists', 'not_exists', 'is', 'is_not', 'contains', 'not_contains'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('param_name or param_name=value', 'nexter-extension')
                }
            }
        },
        'ecommerce': {
            label: __('eCommerce Conditions', 'nexter-extension'),
            fields: {
                'wc_page': {
                    label: __('Specific WooCommerce Page', 'nexter-extension'),
                    description: __('Target specific WooCommerce pages like shop, cart, checkout, or product pages. Essential for eCommerce-specific customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'shop', label: __('Shop Page', 'nexter-extension') },
                        { value: 'cart', label: __('Cart Page', 'nexter-extension') },
                        { value: 'checkout', label: __('Checkout Page', 'nexter-extension') },
                        { value: 'account', label: __('My Account Page', 'nexter-extension') },
                        { value: 'product', label: __('Single Product', 'nexter-extension') },
                        { value: 'product_category', label: __('Product Category', 'nexter-extension') },
                        { value: 'product_tag', label: __('Product Tag', 'nexter-extension') }
                    ],
                    position: 'right'
                },
                'wc_customer_orders': {
                    label: __('WooCommerce Customer Order Count', 'nexter-extension'),
                    description: __('Target customers based on their total order count. Perfect for loyalty programs and repeat customer incentives.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'greater_than', 'less_than'],
                    valueType: 'number',
                    values: [],
                    position: 'right'
                },
                'wc_customer_spent': {
                    label: __('WooCommerce Customer Lifetime Spend', 'nexter-extension'),
                    description: __('Target customers based on their lifetime spending amount. Great for VIP programs and spending-based tier benefits.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'greater_than', 'less_than'],
                    valueType: 'number',
                    values: [],
                    position: 'left'
                },
                'wc_cart_total': {
                    label: __('WooCommerce Current Cart Total', 'nexter-extension'),
                    description: __('Show content based on current cart value. Perfect for free shipping thresholds, minimum order promotions, and cart-based incentives.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'greater_than', 'less_than'],
                    valueType: 'number',
                    values: [],
                    position: 'right'
                },
                'wc_product_in_cart': {
                    label: __('WooCommerce Specific Product in Cart', 'nexter-extension'),
                    description: __('Check if specific products are currently in cart. Ideal for product-specific upsells, cross-sells, and complementary offers.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'search',
                    values: [],
                    position: 'right'
                },
                'edd_page': {
                    label: __('Specific EDD Page', 'nexter-extension'),
                    description: __('Target specific Easy Digital Downloads pages like checkout, purchase history, or download pages. Perfect for digital store customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'checkout', label: __('EDD Checkout', 'nexter-extension') },
                        { value: 'purchase_history', label: __('Purchase History', 'nexter-extension') },
                        { value: 'download', label: __('Single Download', 'nexter-extension') },
                        { value: 'download_category', label: __('Download Category', 'nexter-extension') },
                        { value: 'download_tag', label: __('Download Tag', 'nexter-extension') }
                    ],
                    position: 'left'
                },
                'mp_page': {
                    label: __('Specific MemberPress Page', 'nexter-extension'),
                    description: __('Target specific MemberPress pages like login, account, pricing, or checkout. Essential for membership site customizations.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: 'login', label: __('Login Page', 'nexter-extension') },
                        { value: 'account', label: __('Account Page', 'nexter-extension') },
                        { value: 'thank_you', label: __('Thank You Page', 'nexter-extension') }
                    ]
                },
                'mp_user': {
                    label: __('Specific MemberPress User', 'nexter-extension'),
                    description: __('Target users based on their active MemberPress membership. Perfect for member-exclusive content and subscription-based access control.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: nxt_code_snippet_data.memberpress_memberships || []
                },
            }
        },
        'advanced': {
            label: __('Advanced Conditions', 'nexter-extension'),
            fields: {
                'date': {
                    label: __('Specific Date', 'nexter-extension'),
                    description: __('Show content based on specific dates or date ranges. Perfect for time-sensitive promotions, seasonal content, and event-based displays.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'before', 'after'],
                    valueType: 'date',
                    values: [],
                    position: 'right'
                },
                'date_time': {
                    label: __('Specific Date & Time', 'nexter-extension'),
                    description: __('Precise date and time targeting with hour/minute control. Ideal for flash sales, limited-time offers, and timezone-specific content.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'before', 'after'],
                    valueType: 'datetime',
                    values: [],
                    position: 'right'
                },
                'set-day': {
                    label: __('Specific Day of the Week', 'nexter-extension'),
                    description: __('Target content based on specific days of the week. Great for day-specific promotions, business hours, and weekly recurring content.', 'nexter-extension'),
                    operators: ['is', 'is_not'],
                    valueType: 'select',
                    values: [
                        { value: '1', label: __('Monday', 'nexter-extension') },
                        { value: '2', label: __('Tuesday', 'nexter-extension') },
                        { value: '3', label: __('Wednesday', 'nexter-extension') },
                        { value: '4', label: __('Thursday', 'nexter-extension') },
                        { value: '5', label: __('Friday', 'nexter-extension') },
                        { value: '6', label: __('Saturday', 'nexter-extension') },
                        { value: '7', label: __('Sunday', 'nexter-extension') }
                    ],
                    position: 'left'
                },
                'current_time': {
                    label: __('Time of Day (Hour/Minute)', 'nexter-extension'),
                    description: __('Display content based on the current time of day. Perfect for business hours, time-based greetings, and daily scheduling.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'before', 'after'],
                    valueType: 'time',
                    values: []
                },
                'snippet_loaded': {
                    label: __('Triggered Snippet Condition', 'nexter-extension'),
                    description: __('Check if another snippet has already loaded on the page. Great for preventing conflicts and creating snippet dependencies.', 'nexter-extension'),
                    operators: ['is_loaded', 'is_not_loaded'],
                    valueType: 'search',
                    values: [],
                    placeholder: __('Search for a snippet...', 'nexter-extension')
                },
                'ip_address': {
                    label: __('Visitor IP Address', 'nexter-extension'),
                    description: __('Target specific IP addresses or ranges using CIDR notation. Useful for internal testing, admin access, or blocking/allowing specific IPs.', 'nexter-extension'),
                    operators: ['is', 'is_not', 'contains', 'not_contains'],
                    valueType: 'text',
                    values: [],
                    placeholder: __('192.168.1.1 or 10.0.0.0/8 (CIDR supported)', 'nexter-extension')
                }
            }
        }
    };

    // Get all fields from all tabs for condition operations
    const getAllFields = () => {
        const allFields = {};
        Object.values(conditionTabs).forEach(tab => {
            Object.assign(allFields, tab.fields);
        });
        return allFields;
    };

    // Available operators
    const operators = {
        'is': __('is', 'nexter-extension'),
        'is_not': __('is not', 'nexter-extension'),
        'contains': __('contains', 'nexter-extension'),
        'not_contains': __('does not contain', 'nexter-extension'),
        'starts_with': __('starts with', 'nexter-extension'),
        'ends_with': __('ends with', 'nexter-extension'),
        'exists': __('exists', 'nexter-extension'),
        'not_exists': __('does not exist', 'nexter-extension'),
        'before': __('before', 'nexter-extension'),
        'after': __('after', 'nexter-extension'),
        'greater_than': __('greater than', 'nexter-extension'),
        'less_than': __('less than', 'nexter-extension'),
        'is_empty': __('is empty', 'nexter-extension'),
        'is_not_empty': __('is not empty', 'nexter-extension'),
        'has_subscription': __('has active subscription', 'nexter-extension'),
        'no_subscription': __('has no subscription', 'nexter-extension'),
        'subscription_expired': __('has expired subscription', 'nexter-extension'),
        'is_active': __('is active', 'nexter-extension'),
        'is_inactive': __('is inactive', 'nexter-extension'),
        'is_loaded': __('is loaded', 'nexter-extension'),
        'is_not_loaded': __('is not loaded', 'nexter-extension')
    };

    // Fetch specific options for search fields (posts, authors, etc.)
    const fetchSpecificOptions = async (inputValue, fieldType = 'particular-post') => {
        if (inputValue.length < 2) return;

        let action = 'nexter_get_particular_posts_query';
        
        // Use different endpoints for different field types
        if (fieldType === 'taxonomy_term') {
            action = 'nexter_get_taxonomy_terms';
        } else if (fieldType === 'author') {
            action = 'nexter_get_authors';
        } else if (fieldType === 'snippet_loaded') {
            action = 'fetch_snippet_list_for_conditions';
        }

        try {
            const response = await fetch(nxt_code_snippet_data.ajax_url, {
                method: 'POST',
                body: new URLSearchParams({
                    action: action,
                    nonce: nxt_code_snippet_data.nonce,
                    q: inputValue,
                }),
            });

            const data = await response.json();
            if (data) {
                if (fieldType === 'snippet_loaded') {
                    // Handle snippet list response format
                    if (data.success && data.data) {
                        const snippetOptions = data.data
                            .filter(snippet => snippet.name.toLowerCase().includes(inputValue.toLowerCase()))
                            .map(snippet => ({
                                label: `${snippet.name} (${snippet.type.toUpperCase()})`,
                                value: snippet.id.toString()
                            }));
                        
                        const transformed = [{
                            label: __('Available Snippets', 'nexter-extension'),
                            options: snippetOptions
                        }];
                        setSpecificOptions(transformed);
                    }
                } else if (fieldType === 'author') {
                    // Special handling for author search to ensure we're getting user data
                    // The response should have groups with user objects inside children
                    if (Array.isArray(data) && data.length > 0 && data[0].children) {
                        // Standard format from AJAX endpoint
                        const transformed = data.map(group => ({
                            label: group.text || __('Authors', 'nexter-extension'),
                            options: group.children.map(user => ({
                                label: user.text,
                                value: user.id // This should be in format "user-123"
                            }))
                        }));
                        setSpecificOptions(transformed);
                    } else {
                        // Fallback in case data format is unexpected
                        console.warn('Author data format unexpected:', data);
                        setSpecificOptions([{
                            label: __('Authors', 'nexter-extension'),
                            options: []
                        }]);
                    }
                } else {
                    // Handle other field types (posts, taxonomies, etc.)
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
                    setSpecificOptions(transformed);
                }
            }
        } catch (error) {
            console.error('Error fetching specific options:', error);
        }
    };

    // Add new condition to a group - memoized
    const addCondition = useCallback((groupId) => {
        setConditionGroups(prev => prev.map(group => 
            group.id === groupId 
                ? { ...group, conditions: [...group.conditions, createNewCondition()] }
                : group
        ));
    }, []);

    // Remove condition from a group - memoized
    const removeCondition = useCallback((groupId, conditionId) => {
        setConditionGroups(prev => prev.map(group => 
            group.id === groupId 
                ? { ...group, conditions: group.conditions.filter(c => c.id !== conditionId) }
                : group
        ).filter(group => group.conditions.length > 0));
    }, []);

    // Add new group - memoized
    const addGroup = useCallback(() => {
        setConditionGroups(prev => [...prev, createNewGroup()]);
    }, []);

    // Update condition - memoized with debouncing for date/datetime fields
    const updateCondition = useCallback((groupId, conditionId, field, value, immediate = false) => {
        setConditionGroups(prev => prev.map(group => 
            group.id === groupId 
                ? {
                    ...group, 
                    conditions: group.conditions.map(condition => 
                        condition.id === conditionId 
                            ? { ...condition, [field]: value }
                            : condition
                    )
                }
                : group
        ));
    }, []);

    // Function to find which tab a field belongs to
    const getTabForField = (fieldKey) => {
        for (const [tabKey, tabData] of Object.entries(conditionTabs)) {
            if (Object.keys(tabData.fields).includes(fieldKey)) {
                return tabKey;
            }
        }
        return 'who';
    };

    // Function to handle clicking on a condition field button
    const handleConditionFieldClick = (groupId, conditionId) => {
        // When opening the dropdown for a condition, switch to the tab containing its field
        const group = conditionGroups.find(g => g.id === groupId);
        const condition = group?.conditions.find(c => c.id === conditionId);
        
        if (condition?.field) {
            const tabKey = getTabForField(condition.field);
            setActiveTabForGroup(groupId, tabKey);
        }

        // Toggle dropdown
        setShowFieldDropdown(
            showFieldDropdown === `${groupId}-${conditionId}` 
                ? null 
                : `${groupId}-${conditionId}`
        );
    };

    // Handle field selection from custom dropdown - optimized
    const handleFieldSelect = (groupId, conditionId, fieldKey) => {
        const field = getAllFields()[fieldKey];
        
        // Find which tab contains this field
        const targetTab = getTabForField(fieldKey);

        // Update the active tab for this group
        setActiveTabForGroup(groupId, targetTab);
        
        // Batch all updates together to prevent multiple re-renders
        setConditionGroups(prev => prev.map(group => 
            group.id === groupId 
                ? {
                    ...group, 
                    conditions: group.conditions.map(condition => 
                        condition.id === conditionId 
                            ? { 
                                ...condition, 
                                field: fieldKey,
                                value: [], // Reset value for new field type
                                operator: field?.operators?.[0] || 'is' // Reset to first available operator
                            }
                            : condition
                    )
                }
                : group
        ));
        
        // Close dropdown after field selection
        setShowFieldDropdown(null);
    };

    // Handle enable/disable
    const handleEnable = (isEnabled) => {
        setEnabled(isEnabled);
        if (onUpdate) {
            onUpdate({
                enabled: isEnabled,
                conditions: conditionGroups
            });
        }
    };

    // Update parent when conditions change - with debouncing and date picker awareness
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            // Skip update if date picker is currently open to prevent closing
            // Check both own date picker and Schedule date picker state
            const isOwnDatePickerOpen = datePickerOpenRef.current;
            const isScheduleDatePickerOpen = window.editSnippetDatePickerOpenRef?.current || false;
            
            if (onUpdate && !isOwnDatePickerOpen && !isScheduleDatePickerOpen) {
                onUpdate({
                    enabled,
                    conditions: conditionGroups
                });
            }
        }, 200); // Increased delay to allow Flatpickr to settle

        return () => clearTimeout(timeoutId);
    }, [conditionGroups, enabled, onUpdate]);

    const allFields = getAllFields();

    // Helper function to render tab content for a specific group - optimized
    const renderTabContent = (groupId, conditionId) => {
        const activeTab = getActiveTabForGroup(groupId);
        const fields = conditionTabs[activeTab]?.fields || {};
        const noEcommercePlugin = activeTab === 'ecommerce' && !(
            nxt_code_snippet_data?.ecommerce_plugins?.woocommerce ||
            nxt_code_snippet_data?.ecommerce_plugins?.edd ||
            nxt_code_snippet_data?.ecommerce_plugins?.memberpress
        );

        return (
            <>
            { noEcommercePlugin &&
                <Alert variant="warning"><strong>{__('Notice', 'nexter-extension')}:</strong> {__('No supported eCommerce plugins detected. Install and activate WooCommerce, Easy Digital Downloads, or MemberPress to use eCommerce conditions.', 'nexter-extension')}</Alert>
            }
            <div className="nxt-conditional-fields-options" key={`fields-${groupId}-${activeTab}`}>
                {Object.entries(fields).map(([fieldKey, field]) => {
                    const isFieldPro = isProField(fieldKey);
                    const isECommerceDisabled = isECommerceFieldDisabled(fieldKey);
                    const isAnyDisabled = isFieldPro || isECommerceDisabled;
                    const pluginName = getECommercePluginName(fieldKey);
                    
                    return (
                        <div key={`field-${fieldKey}-${groupId}-${activeTab}`} 
                            className={`nxt-conditional-field-option ${isFieldPro ? 'pro-field' : ''} ${isECommerceDisabled ? 'ecommerce-disabled' : ''} ${
                                conditionGroups.find(g => g.id === groupId)?.conditions.find(c => c.id === conditionId)?.field === fieldKey ? 'selected' : ''
                            }`}
                            
                            onMouseDown={(e) => {
                                // Prevent mousedown from triggering click outside
                                e.stopPropagation();
                            }}
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                
                                if (isFieldPro) {
                                    handleProFieldClick(fieldKey);
                                } else if (isECommerceDisabled) {
                                    handleECommerceFieldClick(fieldKey);
                                } else {
                                    handleFieldSelect(groupId, conditionId, fieldKey);
                                }
                            }}
                        >
                            <div className="nxt-conditional-field-option-inner" style={{
                                opacity: isAnyDisabled ? 0.6 : 1,
                                cursor: isAnyDisabled ? 'not-allowed' : 'pointer',
                                position: 'relative'
                            }}>
                                <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                                    {field.label}
                                    {isFieldPro && (
                                        <span className="nx-badge nx-badge--sm nx-badge--danger">{__('Pro', 'nexter-extension')}</span>
                                    )}
                                    {isECommerceDisabled && (
                                        <span className="nx-badge nx-badge--sm">{__('Not installed', 'nexter-extension')}</span>
                                    )}
                                </span>
                                { (!isFieldPro && !isECommerceDisabled) &&
                                    <Tooltip className="nxp-px-8" content={field.description} position={field.position || 'top'} />
                                }
                                {conditionGroups.find(g => g.id === groupId)?.conditions.find(c => c.id === conditionId)?.field === fieldKey && (
                                    <CheckMarkIcon />
                                )}
                            </div>
                            { (isFieldPro || isECommerceDisabled) &&
                                <span className={`tooltiptext-require-pro ${(isFieldPro || isECommerceDisabled) ? '' : 'extra-manage-tt'}`} style={{position: 'absolute'}}>
                                    {isFieldPro 
                                        ? __('This is a PRO feature - Click to upgrade', 'nexter-extension')
                                        : sprintf(
                                            /* translators: %s: Plugin type */
                                            __('%s plugin is required for this field', 'nexter-extension'),
                                            pluginName
                                        )
                                    }
                                </span>
                            }
                        </div>
                    );
                })}
            </div>
            </>
        );
    };

    // Render value input based on field type
    const renderValueInput = (condition, group) => {
        const field = allFields[condition.field];
        if (!field) return null;

        // Some operators don't need values (exists, not_exists, is_empty, is_not_empty, etc.)
        // BUT some fields need input even with exists/not_exists operators (cookie_name, query_string, session, user_meta, post_meta)
        const operatorsWithoutValues = ['exists', 'not_exists', 'is_empty', 'is_not_empty', 'is_active', 'is_inactive', 'has_subscription', 'no_subscription', 'subscription_expired'];
        const fieldsNeedingInputWithExists = ['cookie_name', 'query_string', 'session', 'user_meta', 'post_meta'];
        
        if (operatorsWithoutValues.includes(condition.operator) && !fieldsNeedingInputWithExists.includes(condition.field)) {
            return null; // Don't render any input for these operators
        }

        // Ensure condition.value is always an array for consistency
        const conditionValue = Array.isArray(condition.value) ? condition.value : [];

        switch (field.valueType) {
            case 'select':
                return (
                    <Select
                        className="nxt-react-select"
                        value={conditionValue}
                        onChange={(val) => updateCondition(group.id, condition.id, 'value', val || [])}
                        options={field.values}
                        isMulti={true}
                        isClearable={false}
                        isSearchable={true}
                        placeholder={__('Select values...', 'nexter-extension')}
                        styles={{
                            control: (provided, state) => ({
                                ...provided,
                                minHeight: 'var(--nx-ctrl-h-md)',
                                border: '1px solid var(--nx-border)',
                                borderRadius: 'var(--nx-radius-ctrl)',
                                boxShadow: 'none',
                                '&:hover': {
                                    borderColor: 'var(--nx-border-focus)'
                                },
                                fontSize: '14px',
                                color: 'var(--nx-text)',
                            }),
                            valueContainer: (provided) => ({
                                ...provided,
                                padding: '2px 8px'
                            }),
                            input: (provided) => ({
                                ...provided,
                                margin: '0px'
                            }),
                            indicatorSeparator: () => ({
                                display: 'none'
                            }),
                            indicatorsContainer: (provided) => ({
                                ...provided,
                                height: '38px'
                            }),
                            dropdownIndicator: (provided, state) => ({
                                ...provided,
                                transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.3s ease, color 0.3s ease',
                                color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-border)',
                                '&:hover': {
                                    color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-border)'
                                }
                            }),
                            option: (provided, state) => ({
                                ...provided,
                                backgroundColor: state.isSelected 
                                    ? 'var(--nx-primary)' 
                                    : state.isFocused 
                                        ? 'var(--nx-surface-hover)' 
                                        : 'transparent',
                                color: state.isSelected ? 'var(--nx-primary-fg)' : 'var(--nx-text)',
                                cursor: 'pointer',
                                ':active': {
                                    backgroundColor: state.isSelected ? 'var(--nx-primary)' : 'var(--nx-bg-muted)'
                                }
                            }),
                            menu: (provided, state) => ({
                                ...provided,
                                zIndex: 9999,
                                border: '1px solid var(--nx-border) !important',
                                boxShadow: 'var(--nx-shadow-dropdown) !important',
                                marginTop: '4px',
                                overflow: 'hidden',
                                '&:hover': {
                                    border: '1px solid var(--nx-border) !important'
                                }
                            }),
                            menuList: (provided) => ({
                                ...provided,
                                padding: '4px'
                            })
                        }}
                    />
                );

            case 'search':
                return (
                    <Select
                        className="nxt-react-select"
                        value={conditionValue}
                        onChange={(val) => updateCondition(group.id, condition.id, 'value', val || [])}
                        options={specificOptions}
                            placeholder={
                                condition.field === 'author' 
                                    ? __('Search for authors...', 'nexter-extension') 
                                    : __('Type to search...', 'nexter-extension')
                            }
                        onInputChange={(inputValue) => {
                            if (typeof inputValue === 'string' && inputValue.length >= 2) {
                                fetchSpecificOptions(inputValue, condition.field);
                                }
                            }}
                        isMulti={true}
                        isClearable={true}
                        isSearchable={true}
                        styles={{
                            control: (provided, state) => ({
                                ...provided,
                                minHeight: 'var(--nx-ctrl-h-md)',
                                border: '1px solid var(--nx-border)',
                                borderRadius: 'var(--nx-radius-ctrl)',
                                boxShadow: 'none',
                                '&:hover': {
                                    borderColor: 'var(--nx-border-focus)'
                                },
                                fontSize: '14px',
                                color: 'var(--nx-text)',
                            }),
                            valueContainer: (provided) => ({
                                ...provided,
                                padding: '2px 8px'
                            }),
                            input: (provided) => ({
                                ...provided,
                                margin: '0px'
                            }),
                            indicatorSeparator: () => ({
                                display: 'none'
                            }),
                            indicatorsContainer: (provided) => ({
                                ...provided,
                                height: '38px'
                            }),
                            dropdownIndicator: (provided, state) => ({
                                ...provided,
                                transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.3s ease, color 0.3s ease',
                                color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-border)',
                                '&:hover': {
                                    color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-border)'
                                }
                            }),
                            option: (provided, state) => ({
                                ...provided,
                                backgroundColor: state.isSelected 
                                    ? 'var(--nx-primary)' 
                                    : state.isFocused 
                                        ? 'var(--nx-surface-hover)' 
                                        : 'transparent',
                                color: state.isSelected ? 'var(--nx-primary-fg)' : 'var(--nx-text)',
                                cursor: 'pointer',
                                ':active': {
                                    backgroundColor: state.isSelected ? 'var(--nx-primary)' : 'var(--nx-bg-muted)'
                                }
                            }),
                            menu: (provided, state) => ({
                                ...provided,
                                zIndex: 9999,
                                border: '1px solid var(--nx-border) !important',
                                boxShadow: 'var(--nx-shadow-dropdown) !important',
                                marginTop: '4px',
                                overflow: 'hidden',
                                '&:hover': {
                                    border: '1px solid var(--nx-border) !important'
                                }
                            }),
                            menuList: (provided) => ({
                                ...provided,
                                padding: '4px'
                            })
                        }}
                    />
                );

            case 'date': {
                // Get the current value
                const currentValue = Array.isArray(condition.value) ? condition.value[0] || '' : condition.value || '';
                
                return (
                    <Flatpickr
                        key={`date-picker-${group.id}-${condition.id}`}
                        className="nxt-conditional-input"
                        // DON'T use value prop - it conflicts with Flatpickr's state management
                        options={{ 
                            dateFormat: "Y-m-d",
                            closeOnSelect: true,
                            clickOpens: true,
                            allowInput: true,
                            static: false,
                            defaultDate: currentValue || null,
                            onChange: (selectedDates, dateStr, instance) => {
                                // Prevent re-renders while updating
                                datePickerOpenRef.current = true;
                                
                                // Update React state with a small delay to prevent conflicts
                                setTimeout(() => {
                                    updateCondition(group.id, condition.id, 'value', dateStr);
                                    datePickerOpenRef.current = false;
                                }, 10);
                            },
                            onReady: (selectedDates, dateStr, instance) => {
                                // Store instance reference for proper cleanup
                                const instanceKey = `date-${group.id}-${condition.id}`;
                                smartConditionalFlatpickrInstancesRef.current.set(instanceKey, instance);
                                
                                // Set the initial value if we have one
                                if (currentValue) {
                                    // Use setTimeout to ensure Flatpickr is fully initialized
                                    setTimeout(() => {
                                        instance.setDate(currentValue, false);
                                    }, 0);
                                }
                            },
                            onOpen: () => {
                                // Mark date picker as open to prevent parent updates
                                datePickerOpenRef.current = true;
                            },
                            onClose: () => {
                                setTimeout(() => {
                                    datePickerOpenRef.current = false;
                                    // Check if Schedule date picker is also closed before triggering parent update
                                    const isScheduleDatePickerOpen = window.editSnippetDatePickerOpenRef?.current || false;
                                    
                                    if (onUpdate && !datePickerOpenRef.current && !isScheduleDatePickerOpen) {
                                        onUpdate({
                                            enabled,
                                            conditions: conditionGroups
                                        });
                                    }
                                }, 300);
                            },
                            onDestroy: () => {
                                // Clean up instance reference
                                const instanceKey = `date-${group.id}-${condition.id}`;
                                smartConditionalFlatpickrInstancesRef.current.delete(instanceKey);
                            }
                        }}
                        placeholder={__('Select date...', 'nexter-extension')}
                    />
                );
            }

            case 'datetime': {
                // Get the current value
                const currentValue = Array.isArray(condition.value) ? condition.value[0] || '' : condition.value || '';
                
                return (
                    <Flatpickr
                        key={`datetime-picker-${group.id}-${condition.id}`}
                        className="nxt-conditional-input"
                        // DON'T use value prop - it conflicts with Flatpickr's state management
                        options={{ 
                            enableTime: true, 
                            closeOnSelect: false, 
                            dateFormat: "Y-m-d H:i:S",
                            clickOpens: true,
                            allowInput: true,
                            static: false,
                            defaultDate: currentValue || null,
                            onChange: (selectedDates, dateStr, instance) => {
                                // Prevent re-renders while updating
                                datePickerOpenRef.current = true;
                                
                                // Update React state with a small delay to prevent conflicts
                                setTimeout(() => {
                                    updateCondition(group.id, condition.id, 'value', dateStr);
                                    datePickerOpenRef.current = false;
                                }, 10);
                            },
                            onReady: (selectedDates, dateStr, instance) => {
                                // Store instance reference for proper cleanup
                                const instanceKey = `datetime-${group.id}-${condition.id}`;
                                smartConditionalFlatpickrInstancesRef.current.set(instanceKey, instance);
                                
                                // Set the initial value if we have one
                                if (currentValue) {
                                    // Use setTimeout to ensure Flatpickr is fully initialized
                                    setTimeout(() => {
                                        instance.setDate(currentValue, false);
                                    }, 0);
                                }
                            },
                            onOpen: () => {
                                // Mark date picker as open to prevent parent updates
                                datePickerOpenRef.current = true;
                            },
                            onClose: () => {
                                // Mark date picker as closed and allow parent updates
                                setTimeout(() => {
                                    datePickerOpenRef.current = false;
                                    // Check if Schedule date picker is also closed before triggering parent update
                                    const isScheduleDatePickerOpen = window.editSnippetDatePickerOpenRef?.current || false;
                                    
                                    if (onUpdate && !datePickerOpenRef.current && !isScheduleDatePickerOpen) {
                                        onUpdate({
                                            enabled,
                                            conditions: conditionGroups
                                        });
                                    }
                                }, 300);
                            },
                            onDestroy: () => {
                                // Clean up instance reference
                                const instanceKey = `datetime-${group.id}-${condition.id}`;
                                smartConditionalFlatpickrInstancesRef.current.delete(instanceKey);
                            }
                        }}
                        placeholder={__('Select date & time...', 'nexter-extension')}
                    />
                );
            }

            case 'time':
                return (
                    <input 
                        id="nxt_time_input"
                        name="nxt_time_input"
                        type="time"
                        className="nxt-conditional-input"
                        value={Array.isArray(condition.value) ? condition.value[0] || '' : condition.value || ''}
                        onChange={(e) => updateCondition(group.id, condition.id, 'value', e.target.value)}
                    />
                );

            case 'number':
                return (
                    <input 
                        id="nxt_number_input"
                        name="nxt_number_input"
                        type="number"
                        className="nxt-conditional-input"
                        value={Array.isArray(condition.value) ? condition.value[0] || '' : condition.value || ''}
                        onChange={(e) => updateCondition(group.id, condition.id, 'value', e.target.value)}
                        placeholder={__('Enter number...', 'nexter-extension')}
                        min="0"
                        step="1"
                    />
                );

            case 'textArray':
                // Create a CreatableSelect component for text array values (like post_meta)
                const isExistsOperator = ['exists', 'not_exists'].includes(condition.operator);
                const isPostMetaField = condition.field === 'post_meta';
                
                // Special placeholder for post_meta with exists/not_exists operators
                let placeholder = field.placeholder || __('Enter value(s)...', 'nexter-extension');
                if (isPostMetaField && isExistsOperator) {
                    placeholder = __('Enter meta key to check (e.g. _thumbnail_id)', 'nexter-extension');
                } else if (isPostMetaField) {
                    placeholder = __('Format: meta_key=meta_value or just meta_key', 'nexter-extension');
                }
                
                return (
                    <>
                        <CreatableSelect
                            className="nxt-react-select"
                            value={conditionValue.map(val => ({ label: val, value: val }))}
                            onChange={(vals) => updateCondition(
                                group.id, 
                                condition.id, 
                                'value', 
                                vals.map(v => v.value) || []
                            )}
                            isMulti={true}
                            placeholder={placeholder}
                            formatCreateLabel={(input) => `Add "${input}"`}
                            styles={{
                                control: (provided, state) => ({
                                    ...provided,
                                    minHeight: 'var(--nx-ctrl-h-md)',
                                    border: '1px solid var(--nx-border)',
                                    borderRadius: 'var(--nx-radius-ctrl)',
                                    boxShadow: 'none',
                                    '&:hover': {
                                        borderColor: 'var(--nx-border-focus)'
                                    },
                                    fontSize: '14px'
                                }),
                                valueContainer: (provided) => ({
                                    ...provided,
                                    padding: '2px 8px'
                                }),
                                input: (provided) => ({
                                    ...provided,
                                    margin: '0px'
                                }),
                                indicatorSeparator: () => ({
                                    display: 'none'
                                }),
                                dropdownIndicator: (provided, state) => ({
                                    ...provided,
                                    transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                    transition: 'transform 0.3s ease, color 0.3s ease',
                                    color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-text-tertiary)',
                                    '&:hover': {
                                        color: state.selectProps.menuIsOpen ? 'var(--nx-text)' : 'var(--nx-text-tertiary)'
                                    }
                                }),
                                option: (provided, state) => ({
                                    ...provided,
                                    backgroundColor: state.isSelected 
                                        ? 'var(--nx-primary)' 
                                        : state.isFocused 
                                            ? 'var(--nx-surface-hover)' 
                                            : 'transparent',
                                    color: state.isSelected ? 'var(--nx-primary-fg)' : 'var(--nx-text)',
                                    cursor: 'pointer',
                                    ':active': {
                                        backgroundColor: state.isSelected ? 'var(--nx-primary)' : 'var(--nx-bg-muted)'
                                    }
                                }),
                                menu: (provided, state) => ({
                                    ...provided,
                                    zIndex: 9999,
                                    border: '1px solid var(--nx-border) !important',
                                    boxShadow: 'var(--nx-shadow-dropdown) !important',
                                    marginTop: '4px',
                                    overflow: 'hidden',
                                    '&:hover': {
                                        border: '1px solid var(--nx-border) !important'
                                    }
                                }),
                                menuList: (provided) => ({
                                    ...provided,
                                    padding: '4px'
                                })
                            }}
                        />
                    </>
                );

            default:
                return (
                    <input 
                        id="nxt_text_input"
                        name="nxt_text_input"
                        type="text"
                        className="nxt-conditional-input"
                        value={Array.isArray(condition.value) ? condition.value[0] || '' : condition.value || ''}
                        onChange={(e) => updateCondition(group.id, condition.id, 'value', e.target.value)}
                        placeholder={field.placeholder || __('Enter value...', 'nexter-extension')}
                    />
                );
        }
    };

    return (
        <div className="nxt-smart-conditional-logic nxt-code-mb-2">
            <div className="nxt-code-snippet-common-box">
                <div className={"nxt-code-condition-login-inner"+(!enabled ? ' nxt-off-data' : '')}>
                    <h3 className="nxt-code-sec-head nxt-common-info-title nxt-align-item-center">
                        {__('Conditions', 'nexter-extension')}
                        <Tooltip className="nxp-px-8" content={__('Create advanced conditional logic using the same powerful conditions from Include/Exclude rules to control when your code snippet should run.', 'nexter-extension')} />
                    </h3>
                    <NxSwitch checked={ !! enabled } onChange={ ( v ) => handleEnable( v ) } label={ __( 'Use conditional logic', 'nexter-extension' ) } />
                </div>
                

                {/* Single Toggle Control */}

                {enabled && (
                    <div className="nxt-code-sec-inner" style={{ marginTop: '10px 24px' }}>
                        {/* Condition Groups with AND/OR Logic */}
                        {conditionGroups.map((group, groupIndex) => (
                            <React.Fragment key={group.id}>
                                <div className="nxt-conditional-group-wrapper">
                                    {group.conditions.map((condition, conditionIndex) => (
                                        <React.Fragment key={condition.id}>
                                            <div className="nxt-conditional-row">
                                                
                                                {/* Operator Selection */}
                                                <CustomOperatorDropdown
                                                    value={condition.operator}
                                                    operators={operators}
                                                    onChange={(value) => updateCondition(group.id, condition.id, 'operator', value)}
                                                    groupId={group.id}
                                                    allowedOperators={allFields[condition.field]?.operators || []}
                                                />
                                                {/* Custom Field Selection Dropdown */}
                                                <div className="nxt-conditional-field-dropdown">
                                                    <button 
                                                        className={`nxt-conditional-dropdown-button ${showFieldDropdown === `${group.id}-${condition.id}` ? 'active' : ''}`}
                                                        onClick={() => handleConditionFieldClick(group.id, condition.id)}
                                                    >
                                                        <span>{allFields[condition.field]?.label || condition.field}</span>
                                                        <svg className={`nxt-dropdown-arrow ${showFieldDropdown === `${group.id}-${condition.id}` ? 'rotated' : ''}`} height="20" width="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.516 7.548c0.436-0.446 1.043-0.481 1.576 0l3.908 3.747 3.908-3.747c0.533-0.481 1.141-0.446 1.574 0 0.436 0.445 0.408 1.197 0 1.615-0.406 0.418-4.695 4.502-4.695 4.502-0.217 0.223-0.502 0.335-0.787 0.335s-0.57-0.112-0.789-0.335c0 0-4.287-4.084-4.695-4.502s-0.436-1.17 0-1.615z"></path></svg>
                                                    </button>
                                                </div>

                                                {/* Value Input */}
                                                <div className="nxt-conditional-value-wrapper">
                                                    {renderValueInput(condition, group)}
                                                </div>

                                                {/* Add AND Condition Button */}
                                                <div className="nxt-conditional-add-wrapper">
                                                    <NxButton size="sm" icon={ <NxIcon.plus size={ 16 } /> } onClick={ () => addCondition( group.id ) }>{ __( 'And', 'nexter-extension' ) }</NxButton>
                                                </div>
                                                {/* Remove Condition Button */}
                                                <button type="button" className="nx-iconbtn nx-iconbtn--sm nxt-conditional-remove-btn" onClick={ () => removeCondition( group.id, condition.id ) } aria-label={ __( 'Remove condition', 'nexter-extension' ) }><NxIcon.trash size={ 16 } /></button>
                                            </div>

                                            {/* Custom Dropdown with Tabs - Appears right below this specific condition */}
                                            {showFieldDropdown === `${group.id}-${condition.id}` && (
                                                <div 
                                                    className="nxt-conditional-dropdown-panel"
                                                    onMouseDown={(e) => {
                                                        // Prevent click outside handler from triggering
                                                        e.stopPropagation();
                                                    }}
                                                    onClick={(e) => {
                                                        // Prevent clicks inside dropdown from bubbling up
                                                        e.stopPropagation();
                                                    }}
                                                >
                                                    <div className="nxt-conditional-tab-nav">
                                                        {Object.entries(conditionTabs).map(([key, tab]) => {
                                                            const isActive = getActiveTabForGroup(group.id) === key;
                                                            return (
                                                                <button 
                                                                    key={`tab-${key}-${group.id}`}
                                                                    className={`nxt-conditional-tab-btn ${isActive ? 'active' : ''}`}
                                                                    onMouseDown={(e) => {
                                                                        // Prevent mousedown from triggering click outside
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                    }}
                                                                    onClick={(e) => {
                                                                        e.preventDefault();
                                                                        e.stopPropagation();
                                                                        setActiveTabForGroup(group.id, key);
                                                                    }}
                                                                    type="button"
                                                                >
                                                                    {tab.label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>

                                                    <div className="nxt-conditional-tab-content" key={`tab-content-${group.id}-${getActiveTabForGroup(group.id)}`}>
                                                        {renderTabContent(group.id, condition.id)}
                                                    </div>
                                                </div>
                                            )}
                                        </React.Fragment>
                                    ))}

                                </div>

                                {/* OR separator between groups */}
                                {groupIndex < conditionGroups.length - 1 && (
                                    <div className="nxt-conditional-separator">
                                        <span className="nxt-conditional-or-label">{__('OR', 'nexter-extension')}</span>
                                    </div>
                                )}
                            </React.Fragment>
                        ))}

                        {/* Add New Group Button */}
                        <div className="nxt-conditional-add-group-wrapper">
                            <NxButton icon={ <NxIcon.plus size={ 18 } /> } onClick={ addGroup }>{ __( 'Add an OR group', 'nexter-extension' ) }</NxButton>
                        </div>
                    </div>
                )}
            </div>
            
            {/* eCommerce Plugin Required Popup - matches the Location picker's
                install-prompt (edit_snippet.jsx) rather than the old puzzle-icon,
                single-button Modal this used to render. */}
            <NxConfirm
                open={ showECommercePopup }
                tone="info"
                title={ sprintf( /* translators: %s: plugin name */ __( '%s is not installed', 'nexter-extension' ), missingECommercePlugin ) }
                body={ sprintf( /* translators: %s: plugin name */ __( 'This condition needs %s. Install and activate it, then come back to pick it.', 'nexter-extension' ), missingECommercePlugin ) }
                confirmLabel={ __( 'Install plugin', 'nexter-extension' ) }
                cancelLabel={ __( 'Not now', 'nexter-extension' ) }
                onConfirm={ () => {
                    window.open( `${ window.location.origin }/wp-admin/plugin-install.php?tab=search&s=${ encodeURIComponent( missingECommercePlugin ) }`, '_blank' );
                    setShowECommercePopup( false );
                } }
                onCancel={ () => setShowECommercePopup( false ) }
            />
        </div>
    );
};

export default React.memo(SmartConditionalLogic); 