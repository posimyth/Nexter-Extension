import React, { useState, useEffect, useRef, useMemo } from 'react';
import './blocks.scss';
import { nxtdash_fetch_api, appendFormData, nxtdash_save_data } from '../../apicall';
import NosearchHtml from '../nosearch/nosearch'
import { __, sprintf } from '@wordpress/i18n';
import { NxToasts, useNxToasts } from '../../components/nx-toast';
import { NxTabs } from '../../components/nx-form';
import { NxFeatureGrid } from '../../components/nx-page';
import NxSwitch from '../../components/nx-switch';
import { nxtInstallCall } from '../../apicall';
import { Container, Button, Typography, FeatureList } from 'nexter-ui-component';
import { Separator, Toggle } from '../../components/nx-controls';
import { BLOCK_ICONS } from './blockIcons';

const plugin_url = nxtext_ajax_object.nxtex_url || nxtext_ajax_object.tpgb_url;

// block.tag is one of free / freemium / pro. __() only extracts literals, and the badge is
// already uppercased by text-transform on .nxt_block_sm_tag.
const blockTagLabel = ( tag ) => {
	switch ( tag ) {
		case 'free':
			return __( 'Free', 'nexter-extension' );
		case 'freemium':
			return __( 'Freemium', 'nexter-extension' );
		case 'pro':
			return __( 'Pro', 'nexter-extension' );
		default:
			return tag;
	}
};
/* The design system's switch: a hidden checkbox driving a 42x24 track, its
   default size. Replaces the package Toggle so every switch on the page is the
   same control as the showroom's. */
/* Tier reads as a tone: free is neutral, freemium warns that parts are paid,
   pro is the brand. */
const TIER_TONE = {
	free: '',
	freemium: ' nx-badge--warning',
	pro: ' nx-badge--primary',
};

const blockCate = [__('Essential', 'nexter-extension'), __('Creative', 'nexter-extension'), __('Tabbed', 'nexter-extension'), __('Social', 'nexter-extension'), __('Advanced', 'nexter-extension'), __('Listing', 'nexter-extension'), __('Builder', 'nexter-extension'), __('Extras', 'nexter-extension'), __('WDesignKit', 'nexter-extension'), __('WooCommerce', 'nexter-extension')];

const Blocks = ({ isPopupVisible, setIsPopupVisible, setIsAfterWDKPopupVisible, setIsWDKPopupVisible, setSelectedWUnique, setwdBlockID, isAfterWDKPopupVisible, props, CustomSuccessToast = () => { }, setIsPopupType, isPopupType }) => {
    const [filterTag, setfilterTag] = useState('All');
    const ALL_CATES = 'All';
    const [filterCate, setfilterCate] = useState(ALL_CATES);
    const [searchBlock, setsearchBlock] = useState('');

    const [blockStates, setBlockStates] = useState(() => {
        const initialState = {};
        if (nxtext_ajax_object.dashData && nxtext_ajax_object.dashData.blockList) {
            Object.keys(nxtext_ajax_object.dashData.blockList).forEach((block) => {
                initialState[block] = nxtext_ajax_object.dashData.enableBlock.includes(block);
            });
        }
        return initialState;
    });

    const [unusedBlocksCount, setUnusedBlocksCount] = useState(null);
    /* The two long actions used to report progress by assigning innerHTML on
       the clicked button, which React then overwrote on its next render. They
       are state now, so the label is part of the render like everything else. */
    const [isScanning, setIsScanning] = useState(false);
    const [isDisablingUnused, setIsDisablingUnused] = useState(false);
    const [usageData, setUsageData] = useState({});
    const [WshowPopup, WsetShowPopup] = useState(false);
    const [wdkloader, setwdkloader] = useState(false);
    const [update_wdk, setupdate_wdk] = useState(false);
    const [wdk_filtered_widget, setwdk_filtered_widget] = useState([]);
    const openProPopup = () => setIsPopupVisible(true);
    const openWDKPopup = () => setIsWDKPopupVisible(true);
    const [toggleUpdate, setToggleUpdate] = useState(false);
    const [tpgbinstall, setTpgbinstall] = useState(nxtext_ajax_object?.dashData?.tpgbinstall || false);
    const handleTagClick = (tag) => {
        setfilterTag(tag);
    };

    let wdadded = nxtext_ajax_object.dashData.wdadded;


    /* The design system's tab bar is a single 2px rule that slides between
       tabs, so its width and offset have to be measured from the selected tab
       rather than declared. Re-measured when the selection moves and when the
       counts change, since a count changes a tab's width. */
    const toasts = useNxToasts();


    /* The licence filter is a trigger plus the design system's .nx-menu. A
       native select cannot be used: the browser draws its option list itself
       and no CSS reaches inside it. */
    const [tierOpen, setTierOpen] = useState(false);
    const tierRef = useRef(null);

    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const updatedState = {};

        const timeoutId = setTimeout(() => {
            if (nxtext_ajax_object.dashData && nxtext_ajax_object.dashData.blockList) {
                Object.keys(nxtext_ajax_object.dashData.blockList).forEach((blockId) => {
                    const block = nxtext_ajax_object.dashData.blockList[blockId];

                    if (!((nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1")) && block.tag === 'pro') {
                        updatedState[blockId] = false;
                    } else {
                        updatedState[blockId] = nxtext_ajax_object.dashData.enableBlock.includes(blockId);
                    }
                });
            }
            setBlockStates(updatedState);
            setIsLoading(false);
        }, 0);

        return () => clearTimeout(timeoutId);

    }, [nxtext_ajax_object.dashData.enableBlock, nxtext_ajax_object.dashData.blockList, nxtext_ajax_object.pro, nxtext_ajax_object.tpgb_pro]);


    /* The rail scopes the grid rather than scrolling to a section, so selecting
       a category is just a state change. Reset the scroll so a long category
       does not leave the next one opening half way down. */
    const handleCategoryClick = (category) => {
        setfilterCate(category);
        window.scrollTo({ top: 0 });
    };

    const handleSearchChange = (val) => {
        setsearchBlock(val);
    };

    const allEnabled = useMemo(() => {
        if (!blockStates || Object.keys(blockStates).length === 0) {
            return false;
        }
        
        if (!((nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1"))) {
            return Object.keys(blockStates)
                .filter(blockId => {
                    const blockData = nxtext_ajax_object.dashData.blockList[blockId];
                    const isFree = blockData.tag.includes('free');
                    const isNotWDesignKit = blockData?.block_cate !== 'WDesignKit';
                    return isFree && isNotWDesignKit;
                })
                .every(blockId => blockStates[blockId] === true);
        }
        
        return Object.keys(blockStates)
            .filter(blockId => {
                const blockData = nxtext_ajax_object.dashData.blockList[blockId];
                return blockData?.block_cate !== 'WDesignKit';
            })
            .every(blockId => blockStates[blockId] === true);
    }, [blockStates]);

    const saveBlockStates = async (e, updatedStates) => {
        const updatedBlockStates = Object.keys(updatedStates).reduce((acc, blockId) => {
            if (updatedStates[blockId]) {
                acc.push(blockId);
            }
            return acc;
        }, []);

        const currentEnabledBlocks = Object.keys(updatedStates).filter(blockId => updatedStates[blockId]);

        const enabledPlusBlocks = currentEnabledBlocks.filter(blockId =>
            nxtext_ajax_object.dashData.blockList[blockId].block_cate === 'Extras'
        );

        const enabledextStates = enabledPlusBlocks.reduce((obj, blockId) => {
            obj[blockId] = true;
            return obj;
        }, {});

        // The switches before this change, put back if the server does not take the save.
        const previousStates = blockStates;

        const saved = await nxtdash_save_data(e, {
            action: 'tpgb_blocks_opts_save',
            'submit-key': 'Save',
            'enable_normal_blocks': JSON.stringify(updatedBlockStates),
            'tp_extra_option': JSON.stringify(Object.keys(enabledextStates)),
            'nonce_tpgb_normal_blocks_opts': nxtext_ajax_object.tpgb_nonce || nxtext_ajax_object.ajax_nonce,
        });

        if (!saved) {
            setBlockStates(previousStates);
            toasts.push({ tone: 'error', title: __('Could not save. Your changes were not applied.', 'nexter-extension') });
            return;
        }

        // After save completes, update the local state
        setBlockStates((prevStates) => ({
            ...prevStates,
            ...updatedBlockStates.reduce((acc, blockId) => {
                acc[blockId] = true; // Mark these blocks as enabled
                return acc;
            }, {}),
        }));

        toasts.push({ tone: 'success', title: __('Successfully saved', 'nexter-extension') });
    };

    const handleToggleAll = async (checked) => {
        const newState = checked;
        const updatedBlockStates = {};

        if ( ! ( (nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1") ) && nxtext_ajax_object.dashData.blockList) {
            Object.keys(nxtext_ajax_object.dashData.blockList).forEach((blockId) => {
                const blockData = nxtext_ajax_object.dashData.blockList[blockId];
                const isFree = blockData.tag.includes('free');
                const isWDesignKit = blockData?.block_cate === 'WDesignKit';
                
                if (isFree && !isWDesignKit) {
                    updatedBlockStates[blockId] = newState;
                } else {
                    updatedBlockStates[blockId] = false; 
                }
            });
        } else {
            Object.keys(blockStates).forEach((blockId) => {
                const blockData = nxtext_ajax_object.dashData.blockList[blockId];
                const isWDesignKit = blockData?.block_cate === 'WDesignKit';
                
                if (!isWDesignKit) {
                    updatedBlockStates[blockId] = newState;
                } else {
                    updatedBlockStates[blockId] = false; 
                }
            });
        }

        setBlockStates(updatedBlockStates);
        await saveBlockStates(null, updatedBlockStates);
    };

    const handleToggleBlock = async (blockId, checked) => {
        const block = nxtext_ajax_object.dashData.blockList[blockId];
        if (!((nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1")) && block.tag === 'pro') {
            return;
        }

        const updatedStates = {
            ...blockStates,
            [blockId]: checked,
        };
        setBlockStates(updatedStates);
        await saveBlockStates(null, updatedStates);
    };

    const handleScanUnusedBlocks = async (e) => {
        let form = new FormData();
        const formData = {
            action: 'tpgb_is_block_used_not',
            nonce: nxtext_ajax_object.tpgb_nonce || nxtext_ajax_object.ajax_nonce,
            default_block: false
        };
        appendFormData(form, formData);
        setIsScanning(true);
        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response

            if (data) {
                const blockList = nxtext_ajax_object?.dashData?.blockList || {};
                const isProActive = !!nxtext_ajax_object?.pro; // true = Pro active

                let finalData = data;

                if (!isProActive) {
                    finalData = Object.entries(data)
                        .filter(([blockSlug]) => {
                            const tag = blockList[blockSlug]?.tag;
                            return tag === "free" || tag === "freemium";
                        })
                        .reduce((acc, [key, value]) => {
                            acc[key] = value;
                            return acc;
                        }, {});
                }
    
                setUsageData(finalData);

                const unusedBlocks = Object.values(finalData).filter(usedTimes => usedTimes == 0).length;
                setUnusedBlocksCount(unusedBlocks);
            }

        } catch (error) {
            console.error('Error scanning unused blocks:', error);
        } finally {
            setIsScanning(false);
        }
    };

    /* The button holds both states, so turning it off just drops the scan -
       the usage marks disappear from the cards with it. */
    const handleToggleScan = (e) => {
        if (unusedBlocksCount !== null) {
            setUnusedBlocksCount(null);
            setUsageData({});
            return;
        }
        handleScanUnusedBlocks(e);
    };

    const handledisableUnused = async (e) => {
        let form = new FormData();
        const formData = {
            action: 'tpgb_unused_disable_block',
            nonce: nxtext_ajax_object.tpgb_nonce || nxtext_ajax_object.ajax_nonce,
            blocks: JSON.stringify(usageData),
            default_block: false
        };
        appendFormData(form, formData);
        setIsDisablingUnused(true);
        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response

            if (data) {
                let activeCount = 0;
                // Run this only if Free version is activated
                activeCount = Object.values(usageData).filter(v => v === 1).length;
                
                nxtext_ajax_object.dashData.avtiveBlock = activeCount;
                window.location.reload();
            }

        } catch (error) {
            console.error('Error scanning unused blocks:', error);
            setIsDisablingUnused(false);
        }
    };

    /* Decorative - the block's name sits right beside it - so the tile is
       aria-hidden either way. Extras are page-level behaviours and WDesignKit
       widgets are remote, so neither registers an editor icon; those fall back
       to the initial rather than an empty square. */
    const iconFor = (blockId, label, cate) => {
        const svg = BLOCK_ICONS[blockId];
        if (svg) {
            return (
                <span
                    className="nxt_block_icon"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: svg }}
                />
            );
        }
        if ('WDesignKit' === cate) {
            /* The WDesignKit "W", taken from the product's own logo, in the tile colour. */
            return (
                <span className="nxt_block_icon nxt_block_icon--wdk" aria-hidden="true">
                    <svg viewBox="5 11 40 28" fill="currentColor" focusable="false"><path d="M44.1668 23.424L31.9408 37.3053L25.0002 31.1922L18.0594 37.3053L5.8335 23.424L12.7742 17.311L20.3836 25.9392V12.6943H29.6168V25.9392L37.2262 17.311L41.6516 21.1951L44.1668 23.424Z" /></svg>
                </span>
            );
        }
        return (
            <span className="nxt_block_icon is-fallback" aria-hidden="true">
                {(label || '?').trim().charAt(0).toUpperCase()}
            </span>
        );
    };

    useEffect(() => {
        if (! tierOpen) return undefined;

        const onPointer = (e) => {
            if (tierRef.current && ! tierRef.current.contains(e.target)) setTierOpen(false);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setTierOpen(false);
        };
        document.addEventListener('mousedown', onPointer);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointer);
            document.removeEventListener('keydown', onKey);
        };
    }, [tierOpen]);

    const filterBlocks = (block) => {
        const tagMatch = filterTag === 'All' || block.tag === filterTag;
        const searchMatch = block.label.toLowerCase().includes(searchBlock.toLowerCase());
        const keywordMatch = block.keyword ? block.keyword.some(keyword => keyword.toLowerCase().includes(searchBlock.toLowerCase())) : false;
        return tagMatch && (searchMatch || keywordMatch);

    };

    const getCategoryCounts = (category) => {
        const filteredBlocks = Object.keys(nxtext_ajax_object.dashData.blockList).filter(blockId => {
            const block = nxtext_ajax_object.dashData.blockList[blockId];
            const tagMatch = filterTag === 'All' || block.tag === filterTag;
            const searchMatch = block.label.toLowerCase().includes(searchBlock.toLowerCase());

            return block.block_cate === category && tagMatch && searchMatch;
        });

        const totalBlocks = filteredBlocks.length;

        const activeBlocks = filteredBlocks.reduce((actcount, blockId) => {
            const block = nxtext_ajax_object.dashData.blockList[blockId];
            if (category === "WDesignKit") {
                return actcount + (block.w_type && block.w_type === "Publish" ? 1 : 0);
            } else {
                return actcount + (blockStates[blockId] ? 1 : 0);
            }
        }, 0);

        return { totalBlocks, activeBlocks };
    };

    const proModel = () => {
        setIsPopupVisible(true)
        setIsPopupType('blocks')
    }



    const hasResults = blockCate.some((category) => {
        return (nxtext_ajax_object?.dashData?.blockList) ? Object.keys(nxtext_ajax_object.dashData.blockList)
            .some(blockId => filterBlocks(nxtext_ajax_object.dashData.blockList[blockId]) && nxtext_ajax_object.dashData.blockList[blockId].block_cate === category) : false;
    });

    /* A search has to escape the rail: a term only matching WooCommerce would
       look like "no results" while Essential is selected. So searching widens
       the view to every category that has a hit, and the rail switches from
       "pick one" to a tally of where the hits are. */
    const isSearching = searchBlock.trim() !== '';

    const categoryTotals = useMemo(() => {
        const list = nxtext_ajax_object?.dashData?.blockList || {};
        return blockCate.reduce((acc, category) => {
            acc[category] = Object.keys(list).filter(
                (blockId) => list[blockId].block_cate === category && filterBlocks(list[blockId])
            ).length;
            return acc;
        }, {});
    }, [filterTag, searchBlock, toggleUpdate]);

    const allBlocksCount = blockCate.reduce((n, c) => n + (categoryTotals[c] || 0), 0);

    /* One list drives both the trigger's label and the menu, so they cannot
       drift apart. */
    const tierOptions = [
        { id: 'All', label: __('All', 'nexter-extension') },
        { id: 'free', label: __('Free', 'nexter-extension') },
        { id: 'freemium', label: __('Freemium', 'nexter-extension') },
        { id: 'pro', label: __('Pro', 'nexter-extension') },
    ];
    const currentTier = tierOptions.find((t) => t.id === filterTag) || tierOptions[0];

    const categoryTabs = [
        { id: ALL_CATES, label: __('All', 'nexter-extension'), count: allBlocksCount },
        ...blockCate.map((category) => ({
            id: category,
            label: __(category, 'nexter-extension'),
            count: categoryTotals[category] || 0,
        })),
    ];

    const visibleCategories = (isSearching || filterCate === ALL_CATES)
        ? blockCate.filter((category) => categoryTotals[category] > 0)
        : [filterCate];

    let downloadSVG = <svg xmlns="http://www.w3.org/2000/svg" width="13" height="12" fill="none"><path fill="#19191B" d="M6.791.036a.695.695 0 0 0-.201.136c-.188.187-.176-.054-.176 3.386V6.62l-.474-.474c-.506-.504-.596-.567-.79-.57a.542.542 0 0 0-.418.176.537.537 0 0 0-.124.657c.028.063.312.363.894.943.764.76.87.855 1.005.919.312.145.655.147.974.01.124-.057.236-.158 1.005-.92.634-.628.877-.886.91-.961a.647.647 0 0 0 .007-.46.62.62 0 0 0-.539-.363c-.211.002-.29.058-.802.57l-.476.473V3.558c0-3.44.012-3.199-.176-3.386a.584.584 0 0 0-.619-.136Z" /><path fill="#19191B" d="M1.374 5.452a.615.615 0 0 0-.343.36c-.035.107-.04.173-.025.454a5.942 5.942 0 0 0 1.003 3.067 6.35 6.35 0 0 0 1.825 1.766 6.015 6.015 0 0 0 5.409.469 5.849 5.849 0 0 0 2.059-1.398 5.912 5.912 0 0 0 1.693-3.909c.016-.394-.014-.518-.17-.673a.575.575 0 0 0-.82 0c-.129.13-.169.258-.185.622a4.724 4.724 0 0 1-.157 1.031 4.848 4.848 0 0 1-3.522 3.447 4.832 4.832 0 0 1-5.82-3.503 5.537 5.537 0 0 1-.152-1.107c0-.218-.054-.368-.176-.49a.584.584 0 0 0-.62-.136Z" /></svg>;

    const Handle_widget = (status, id, name) => {
        const wd_type = status ? 'Publish' : 'Draft';

        let blockList = nxtext_ajax_object.dashData.blockList || {};
        Object.keys(blockList).forEach(widgetKey => {
            const widget = blockList[widgetKey];
            if (widget?.block_cate === "WDesignKit" && widget.uniqueId === id) {
                blockList[widgetKey].w_type = wd_type;
            }
        });
        nxtext_ajax_object.dashData.blockList = blockList;
        setToggleUpdate(prev => !prev);

        if (wd_type === "Publish" || wd_type === "Draft") {
            toasts.push({ tone: 'success', title: __('Successfully saved', 'nexter-extension') });
        }

        setTimeout(async () => {
            let form = new FormData();
            const formData = {
                action: 'nxt_wdk_widget_ajax_call',
                type: 'wdk_update_widget',
                p_type: wd_type,
                w_unique: id,
                w_name: name
            };
            appendFormData(form, formData);

            try {
                const response = await nxtdash_fetch_api(form);
                if (!response.success) {
                    console.error("API Error:", response);
                    blockList = nxtext_ajax_object.dashData.blockList || {};
                    Object.keys(blockList).forEach(widgetKey => {
                        const widget = blockList[widgetKey];
                        if (widget?.block_cate === "WDesignKit" && widget.uniqueId === id) {
                            blockList[widgetKey].w_type = status ? 'Draft' : 'Publish';
                        }
                    });
                    nxtext_ajax_object.dashData.blockList = blockList;
                }
            } catch (error) {
                console.error("API Call Failed:", error);
            }
        }, 1000);
    };


    const features = [
        __("1000+ Ready-to-Import templates & sections", 'nexter-extension'),
        __("No coding required – perfect for beginners & pros", 'nexter-extension'),
        __("Built on WordPress Core Block Editor (no extra builder needed)", 'nexter-extension'),
        __("jQuery-free with smart CSS & JS loading for speed", 'nexter-extension'),
        __("Lightweight yet powerful – design without compromise", 'nexter-extension'),
    ];

    return (
        <>
        <div className='nxp-flex nxp-flex-col nxp-gap-20 nxt_page'>
            <div className="nxt_page_head">
            <div className="nxp-section-cover nxp-flex-between nxt_page_titlebar">
                <h3 className='nxp-subheading'>{__('Blocks', 'nexter-extension')}</h3>
                {tpgbinstall &&
                    <Container containerType="flex" direction="row" gap="10" align="center">
                        <span className='nxp-title-label'>{__('Disable All', 'nexter-extension')}</span>
                        <NxSwitch label={__('Enable or disable all blocks', 'nexter-extension')} checked={allEnabled} onChange={(checked) => handleToggleAll(checked)} />
                        <span className='nxp-title-label'>{__('Enable All', 'nexter-extension')}</span>
                    </Container>
                }
            </div>

            {tpgbinstall &&
            <>

                {/* Tabs at the left, the row's controls at the right, sharing one
                    rule: the tab list gives up its own border so the row can carry
                    it the full width instead of stopping where the tabs stop. */}
                <div className="nxt_blocks_bar">
                    <div className="nxt_blocks_bar_ctrls">
                        {/* the design system's icon input: .nx-inputwrap positions the
                            leading icon and .nx-input makes room for it */}
                        <div className="nx-inputwrap nxt_search">
                            <span className="nx-inputwrap__icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path d="M17 17L21 21" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                                    <path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                                </svg>
                            </span>
                            <input
                                type="search"
                                className="nx-input"
                                value={searchBlock}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                placeholder={__('Search blocks…', 'nexter-extension')}
                                aria-label={__('Search blocks', 'nexter-extension')}
                            />
                        </div>

                        <div className="nxt_tier" ref={tierRef}>
                            <button
                                type="button"
                                className="nx-select nxt_tier_select"
                                aria-haspopup="listbox"
                                aria-expanded={tierOpen}
                                aria-label={__('Filter blocks by licence', 'nexter-extension')}
                                onClick={() => setTierOpen((open) => ! open)}
                            >
                                {currentTier.label}
                            </button>

                            {tierOpen &&
                                <div className="nx-menu nxt_tier_menu" role="listbox">
                                    {tierOptions.map((tier) => (
                                        <button
                                            key={tier.id}
                                            type="button"
                                            role="option"
                                            aria-selected={filterTag === tier.id}
                                            className="nx-menu__item"
                                            onClick={() => { handleTagClick(tier.id); setTierOpen(false); }}
                                        >
                                            {tier.label}
                                            {filterTag === tier.id &&
                                                <svg className="nxt_tier_check" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                                    <path d="M4.25 13.5L8.75 18L19.75 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                                                </svg>
                                            }
                                        </button>
                                    ))}
                                </div>
                            }
                        </div>

                        {/* One control with two states rather than a button that
                            turns into a different button: off it offers the scan,
                            on it carries the result and gives it back. */}
                        <div className="nxt_scan">
                            {unusedBlocksCount !== null &&
                                <span className="nx-badge nx-badge--sm nx-badge--danger nxt_scan__count">
                                    {sprintf(
                                        /* translators: %d: number of unused blocks found */
                                        __('%d unused', 'nexter-extension'),
                                        unusedBlocksCount
                                    )}
                                </span>
                            }

                            <button
                                type="button"
                                className={'nx-btn nx-btn--secondary nx-btn--sm nxt_scan__btn' + (unusedBlocksCount !== null ? ' is-on' : '')}
                                onClick={handleToggleScan}
                                disabled={isScanning}
                                aria-pressed={unusedBlocksCount !== null}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="17" fill="none" viewBox="0 0 16 17" aria-hidden="true"><path d="M1.5 6a.5.5 0 0 0 .5-.5V3a.5.5 0 0 1 .5-.5h2.75a.5.5 0 1 0 0-1H2.5A1.5 1.5 0 0 0 1 3v2.5a.5.5 0 0 0 .5.5Zm12-4.5h-2.75a.5.5 0 0 0 0 1h2.75a.5.5 0 0 1 .5.5v2.5a.5.5 0 0 0 1 0V3a1.5 1.5 0 0 0-1.5-1.5Zm1 9.5a.5.5 0 0 0-.5.5V14a.5.5 0 0 1-.5.5h-2.75a.5.5 0 0 0 0 1h2.75A1.5 1.5 0 0 0 15 14v-2.5a.5.5 0 0 0-.5-.5Zm-9.25 3.5H2.5A.5.5 0 0 1 2 14v-2.5a.5.5 0 0 0-1 0V14a1.5 1.5 0 0 0 1.5 1.5h2.75a.5.5 0 0 0 0-1ZM14.5 8h-13a.5.5 0 1 0 0 1h13a.5.5 0 0 0 0-1Z" fill="currentColor" /></svg>
                                {isScanning
                                    ? __('Scanning…', 'nexter-extension')
                                    : __('Scan unused', 'nexter-extension')}
                            </button>

                            {/* Kept, because clearing the scan is not the same as
                                acting on it - this is the only way to disable them
                                in bulk. It appears only once there is a result. */}
                            {unusedBlocksCount > 0 &&
                                <button
                                    type="button"
                                    className="nx-btn nx-btn--secondary nx-btn--sm nxt_scan__disable"
                                    onClick={handledisableUnused}
                                    disabled={isDisablingUnused}
                                >
                                    {isDisablingUnused
                                        ? __('Disabling…', 'nexter-extension')
                                        : __('Disable unused', 'nexter-extension')}
                                </button>
                            }
                        </div>
                    </div>

                    <NxTabs
                        variant="pill"
                        className="nxt_cate_tabs"
                        ariaLabel={__('Block categories', 'nexter-extension')}
                        options={categoryTabs.map((tab) => ({ value: tab.id, label: tab.label }))}
                        value={filterCate}
                        onChange={handleCategoryClick}
                    />
                </div>
            </>
            }
            </div>

            {tpgbinstall &&
            <div className="nxt_page_body">
                {!hasResults &&
                    <NosearchHtml />
                }
            <div className={'nxp-flex nxp-flex-col nxp-gap-20 nxp-relative nxp-w-full'}>
                
                {visibleCategories.map((category, index) => {
                    const filteredBlocks = (nxtext_ajax_object?.dashData?.blockList) ? Object.keys(nxtext_ajax_object.dashData.blockList)
                        .filter(blockId => filterBlocks(nxtext_ajax_object.dashData.blockList[blockId]) && nxtext_ajax_object.dashData.blockList[blockId].block_cate === category) : [];

                    if (filteredBlocks.length === 0) {
                        return null;
                    }

                    return (
                        <div key={index} id={category.toLowerCase()} className='nxp-border-b nxp-flex nxp-flex-col nxp-gap-24 nxp-p-0 nxp-pb-20 nxp-relative nxp-w-full'>
                            <Container className="nxp-w-max" containerType="flex" direction="row" gap="md" align="center" justify="between">
                                <Typography as="h3" variant="h3" className="nxp-subheading nxp-weight-medium">{__(category, 'nexter-extension')}</Typography>
                                <span className="nx-badge nx-badge--outline">{getCategoryCounts(category).totalBlocks + __(' Total Blocks', 'nexter-extension')} • {getCategoryCounts(category).activeBlocks + __(' Active', 'nexter-extension')}</span>
                            </Container>
                            
                            {/* Four across: a block card carries no description, so it
                                is short enough for a narrower column, and three left
                                a lot of empty card. */}
                            <NxFeatureGrid cols={4} className={"nxp-relative "+(((nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1")) ? '' : 'nxt-block-pro')}>
                                {filteredBlocks.map((blockId, index) => {
                                    const block = nxtext_ajax_object.dashData.blockList[blockId];

                                    let w_unique, site_url, w_title, wdk_uniqueId, wdk_type = '';
                                    if (nxtext_ajax_object.dashData.blockList[blockId]['w_unique']) {
                                        w_unique = nxtext_ajax_object.dashData.blockList[blockId]['w_unique'];

                                        if (w_unique) {
                                            let path_name = window?.location?.pathname || '';
                                            site_url = `${window.location.origin}${path_name}?page=wdesign-kit#/theplus_popup?id=${w_unique}`;
                                        }

                                    }

                                    w_title = nxtext_ajax_object.dashData.blockList[blockId]['label'];
                                    wdk_uniqueId = nxtext_ajax_object.dashData.blockList[blockId]['uniqueId'];
                                    wdk_type = nxtext_ajax_object.dashData.blockList[blockId]['w_type'];

                                    const hasProLicense = (nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined) || (nxtext_ajax_object.tpgb_pro == "1");
                                    const isBlockProLocked = block.tag === 'pro' && !hasProLicense && category !== "WDesignKit";

                                    return (
                                        <div key={blockId} className={'nxp-relative nxt_card nxt_block_manage_box block-' + (category !== "WDesignKit" ? block.tag : '') + (category === "WDesignKit" ? " nxt_wdesign_block_list" : "")}>
                                            <div className="nxt_block_top">
                                            {iconFor(blockId, block.label, block.block_cate)}
                                            {/* Beside the icon rather than floating over the
                                                card's corner, where it overlapped the switch
                                                and read as a label for it. */}
                                            {unusedBlocksCount !== null && category !== 'Extras' && category !== 'WDesignKit' &&
                                                <span className={'nx-badge nx-badge--sm nx-badge--outline nxt_block_usage' + (usageData[blockId] === 0 ? ' is-unused' : '')}>
                                                    {usageData[blockId] === 0 ? __('Unused', 'nexter-extension') : __('Used', 'nexter-extension')}
                                                </span>
                                            }
                                            <Container containerType="flex" direction="row" gap="md" align="center" justify="center">
                                                {/* The guard wraps the whole choice: && binds tighter
                                                    than ?:, so leaving it unparenthesised meant a
                                                    WDesignKit row, or any row while loading, fell to
                                                    the NxSwitch branch and grew a toggle it never
                                                    used to have. */}
                                                {category !== 'WDesignKit' && !isLoading && (
                                                    isBlockProLocked ? (
                                                        <button
                                                            type="button"
                                                            className="nx-switch nxt_block_pro_trigger"
                                                            aria-label={sprintf(/* translators: %s: block name */ __('Unlock %s block', 'nexter-extension'), block.label)}
                                                            aria-haspopup="dialog"
                                                            onClick={proModel}
                                                        >
                                                            <span className="nx-switch__track" aria-hidden="true" />
                                                        </button>
                                                    ) : (
                                                        <NxSwitch
                                                            label={
                                                                /* translators: %s: block name */
                                                                sprintf(__('Enable %s block', 'nexter-extension'), block.label)
                                                            }
                                                            checked={blockStates[blockId]}
                                                            onChange={(checked) => handleToggleBlock(blockId, checked)}
                                                        />
                                                    )
                                                )}
                                                {category === "WDesignKit" &&
                                                    <>
                                                    {wdadded !== true ?
                                                        <Button variant="secondary" onClick={openWDKPopup} className="nxp-p-8">{downloadSVG}</Button>
                                                    :
                                                    <>
                                                    {wdk_type ? (
                                                        <>
                                                        <NxSwitch
                                                            label={
                                                                /* translators: %s: WDesignKit widget name */
                                                                sprintf(__('Publish %s', 'nexter-extension'), w_title || block.label)
                                                            }
                                                            checked={wdk_type === 'Publish'}
                                                            onChange={(checked) => Handle_widget(checked, wdk_uniqueId, w_title)}
                                                        />
                                                        </>
                                                    ) : (
                                                        <>
                                                        <Button variant="secondary" onClick={() => {
                                                            setSelectedWUnique(site_url);
                                                            WsetShowPopup('download');
                                                            setwdBlockID(wdk_uniqueId);
                                                            setwdkloader(true);
                                                            setIsAfterWDKPopupVisible(true);
                                                        }} className="nxp-p-8">{downloadSVG}</Button>
                                                        </>
                                                    )}
                                                    </>
                                                    }
                                                    </>
                                                }
                                            </Container>
                                            </div>

                                            <div className="nxt_block_meta">
                                                <span className='nxt_block_title'>
                                                    {block.label}
                                                    {block.pro && <span className="nx-badge nx-badge--sm nx-badge--primary">{__('New', 'nexter-extension')}</span>}
                                                </span>
                                                <span className={'nx-badge nx-badge--sm' + (TIER_TONE[block.tag] || '')}>{blockTagLabel(block.tag)}</span>
                                            </div>

                                            {(block.demoUrl || block.docUrl) && !(nxtext_ajax_object.dashData.whiteLabel?.nxt_help_link == 'on') &&
                                                <div className='nxt_block_actions'>
                                                    {block.demoUrl && <a className="nx-btn nx-btn--secondary nx-btn--sm" target="_blank" rel="noopener noreferrer" href={block.demoUrl}>{__('Live Demo', 'nexter-extension')}</a>}
                                                    {block.docUrl && <a className="nx-btn nx-btn--secondary nx-btn--sm" target="_blank" rel="noopener noreferrer" href={block.docUrl}>{__('Read Docs', 'nexter-extension')}</a>}
                                                </div>
                                            }

                                        </div>
                                    );
                                })}
                            </NxFeatureGrid>
                        </div>
                    );
                })}
            </div>
            </div>
            }
            {tpgbinstall ?
                <>
                <NxToasts items={toasts.items} dismiss={toasts.dismiss} />
                </>
                :
                <Container gap="xl" containerType="flex" direction="column" align="start" className="nxp-bg-default nxp-p-20 nxp-rounded-md">
                    <Container containerType="grid" cols={{ lg: 2, md: 1, sm: 1 }} gap="md" className="nxp-w-full">
                        <Container direction={'column'} containerType="flex" align="start" justify="center" gap="20">
                            <Typography as="span" className="nxp-body nxp-border nxp-px-16 nxp-py-8 nxp-rounded-full nxp-text-default">
                                {__('120+ AI-Powered WordPress Gutenberg Blocks', 'nexter-extension')}
                            </Typography>
                            <Typography as='h1' variant='h1' className='nxp-weight-medium'>
                                {__(
                                    'Unlock the Complete Potential of Nexter by Enabling Nexter Gutenberg Blocks',
                                    'nexter-extension'
                                )}
                            </Typography>
                            <Typography as="p" className='nxp-title-label nxp-weight-regular nxp-text-muted'>
                                {__(
                                    'Build professional, fast, and beautiful WordPress sites without relying on heavy page builders. Nexter Blocks work natively with Gutenberg, giving you everything you need while keeping your site lightweight and performance-focused.',
                                    'nexter-extension'
                                )}
                            </Typography>
                            <Container className="nxp-sm-flex-col" direction={'row'} containerType="flex" align="start" justify="start" gap="lg">
                                <button type="button" className="nx-btn nx-btn--primary" onClick={(e) => nxtInstallCall(e, true,"the-plus-addons-for-block-editor")} style={{width: '200px'}}>{nxtext_ajax_object?.dashData?.tpgbactivate ? __('Activate Nexter Blocks', 'nexter-extension') : __('Install Nexter Blocks Free', 'nexter-extension')}</button>
                                <Button variant='secondary' className="nxt_banner_secondary" href={'https://nexterwp.com/nexter-blocks/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings'} rel="noopener noreferrer" target="_blank">
                                    {__('Explore All Features ', 'nexter-extension')}
                                </Button>
                            </Container>
                            <Separator className='nxp-mb-12 nxp-mt-12' />
                            <FeatureList
                                items={features}
                                textClassName="nxp-title-label nxp-weight-regular"
                                iconTextGap="10px"
                            />
                        </Container>
                        <img
                            src={plugin_url + "assets/images/install-nexter-blocks.png"}
                            alt={__('Nexter Blocks', 'nexter-extension')}
                            className='nxp-w-full nxp-relative'
                            style={{ right: '-20px', marginBottom: '-20px'}}
                        />
                    </Container>
                </Container>
            }
        
        </div>
        </>
    );
};

export default Blocks;