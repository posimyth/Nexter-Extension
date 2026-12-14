import React, { useEffect, useState, useCallback, useMemo } from "react";
import Snippets from "../snippets/snippets";
import { __ } from '@wordpress/i18n';
import '../style/global.scss';
import { nxt_get_list_data } from "../../../code-snippets/src/apicall";
import Install_Ext from "../install-ext/install-ext";
import { Link } from 'react-router-dom';
import { toast, ToastContainer, Slide } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Move tab configuration outside component to prevent recreation
const TAB_CONFIG = {
    all: __('All Snippets', 'nexter-extension'),
    php: __('Functions', 'nexter-extension'),
    htmlmixed: __('Content', 'nexter-extension'),
    css: __('Styles', 'nexter-extension'),
    javascript: __('Scripts', 'nexter-extension')
};

const All_list = () => {
    const [activeTab, setActiveTab] = useState('all');
    const [loading, setLoading] = useState(true);
    const [codeList, setCodeList] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [bulkState, setBulkState] = useState(null);

    const handleTabClick = useCallback((tab) => {
        setActiveTab(tab);
    }, []);
    
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const get_data = await nxt_get_list_data();
                if (get_data) setCodeList(get_data);
            } catch (error) {
                console.error("Error:", error);
            } finally {
                setLoading(false);
            }
        };

        if(nxt_code_snippet_data.extensioninstall == '1'){
            // Run first time on mount
            fetchData();
        } else {
            setLoading(false);
        }
        
        // Run again whenever triggerhook changes
        const handler = () => {
            fetchData();
        };

        window.addEventListener("triggerhookChanged", handler);
        return () => window.removeEventListener("triggerhookChanged", handler);
    }, []);

    // Memoize lowercase search query to avoid repeated conversions
    const searchQueryLower = useMemo(() => searchQuery.toLowerCase(), [searchQuery]);

    // Memoize filtered snippets to avoid recalculation on every render
    const filteredSnippets = useMemo(() => {
        if (!codeList.length) return [];
        
        return codeList.filter((snippet) => {
            // 1. TAB FILTER
            const matchTab = activeTab === "all" || snippet.type === activeTab;
            if (!matchTab) return false;

            // 2. SEARCH FILTER - only if search query exists
            if (!searchQueryLower) return true;
            
            const nameMatch = snippet.name?.toLowerCase().includes(searchQueryLower);
            const descMatch = snippet.description?.toLowerCase().includes(searchQueryLower);
            const tagsMatch = snippet.tags?.some(tag => tag.toLowerCase().includes(searchQueryLower));
            
            return nameMatch || descMatch || tagsMatch;
        });
    }, [codeList, activeTab, searchQueryLower]);

    // Stable callback for bulk state changes
    const handleBulkStateChange = useCallback((state) => {
        setBulkState(state);
    }, []);

    // Optimize search input handler
    const handleSearchChange = useCallback((e) => {
        setSearchQuery(e.target.value.toLowerCase());
    }, []);

    // Show toast notification when bulkState message changes
    useEffect(() => {
        if (bulkState?.message) {
            const msgLower = bulkState.message.toLowerCase();
            if (msgLower.includes('error') || msgLower.includes('failed')) {
                toast.error(bulkState.message);
            } else if (msgLower.includes('successfully') || msgLower.includes('success')) {
                toast.success(bulkState.message);
            } else {
                toast.info(bulkState.message);
            }
            // Clear message after showing toast
            if (bulkState?.setMessage) {
                bulkState.setMessage('');
            }
        }
    }, [bulkState?.message]);

    const getApplyButtonStyle = useCallback((isDisabled) => ({
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.5 : 1,
    }), []);
    
    return (
        <>
            {/* Bulk Actions */}
            {bulkState && (
                <div className="nxt-bulk-actions">
                    <select
                        value={bulkState.bulkAction || ''}
                        onChange={(e) => bulkState.setBulkAction(e.target.value)}
                    >
                        <option value="">{__('Bulk actions', 'nexter-extension')}</option>
                        <option value="activate">{__('Activate', 'nexter-extension')}</option>
                        <option value="deactivate">{__('Deactivate', 'nexter-extension')}</option>
                        <option value="export">{__('Export', 'nexter-extension')}</option>
                        <option value="trash">{__('Move to Trash', 'nexter-extension')}</option>
                    </select>
                    <button
                        onClick={bulkState.handleBulkAction}
                    >
                        {__('Apply', 'nexter-extension')}
                    </button>
                    {bulkState.selectedSnippets.size > 0 && (
                        <span className="nxt-bulk-actions-count">
                            {bulkState.selectedSnippets.size} {__('item(s) selected', 'nexter-extension')}
                        </span>
                    )}
                </div>
            )}

            <div className="nxt-code-tab-wrapper">
            {!loading &&
                <div className="nxt-code-head-wrap">
                {nxt_code_snippet_data.extensioninstall == '1' && codeList.length ? // && filteredSnippets.length
                    <div className="nxt-code-tab-group nxt-code-flex">
                        {Object.entries(TAB_CONFIG).map(([value, label]) => (
                            <div
                                key={value}
                                className={`nxt-code-tab-item ${activeTab === value ? 'active' : ''}`}
                                onClick={() => handleTabClick(value)}
                            >
                                {label}
                                {value === 'php' && (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18"><path fill={activeTab === 'php' ? "#fff" : "#5c6eb3"} d="M18 9A9.002 9.002 0 0 1 .317 11.377 9 9 0 1 1 18 9"/><path fill={activeTab === 'php' ? "#1717cc" : "#f0f0f1"} d="M4.577 6.267H1.262l-.945 5.11a9 9 0 0 0 .882 2.115h.308l.366-1.979h1.821c2.218 0 2.814-1.991 2.957-2.969a2.03 2.03 0 0 0-2.074-2.277m.48 2.442c-.08.554-.49 1.683-1.747 1.683H2.08l.55-2.974H3.88c1.22 0 1.258.737 1.176 1.291M17.648 6.498a2.2 2.2 0 0 0-1.006-.231h-3.314l-1.335 7.225h1.58l.366-1.979h1.821c.986 0 1.652-.395 2.099-.918a9.06 9.06 0 0 0-.211-4.097m-.525 2.211c-.08.554-.49 1.683-1.748 1.683h-1.23l.55-2.974h1.252c1.22 0 1.257.737 1.176 1.291M10.872 6.29h-1.92l.36-1.949H7.74l-1.335 7.225h1.573l.768-4.154h1.006c.668 0 1.12.143 1.025.763s-.643 3.362-.643 3.362h1.597s.62-3.052.716-3.91c.095-.86-.692-1.336-1.574-1.336"/></svg>
                                )}
                                {value === 'htmlmixed' && (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill={activeTab === 'htmlmixed' ? "#fff" : "#f16529"} d="m14.539 6.375.17-1.914H5.29l.5 5.84h6.52l-.233 2.5-2.1.574-2.087-.58-.141-1.526H5.888l.237 3.041 3.856 1.094h.04v-.011l3.825-1.083.529-5.95H7.518l-.16-1.985zM2.5 1.25h15l-1.364 15.729L9.98 18.75l-6.115-1.771z"/></svg>
                                )}
                                {value === 'css' && (
                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <g clipPath="url(#clip0_2541_5934)">
                                    <path d="M17.5066 1.25977L16.1014 17.001L9.78527 18.752L3.48648 17.0034L2.08282 1.25977H17.5066Z" fill={activeTab === 'css' ? "#fff" : "#264DE4"}/>
                                    <path d="M5.30042 8.38867L5.47348 10.3195H9.79445V8.38867H5.30042Z" fill={activeTab === 'css' ? "#1717cc" : "white"}/>
                                    <path d="M9.79373 4.47852H9.78706H4.95197L5.12749 6.40943H9.79373V4.47852Z" fill={activeTab === 'css' ? "#1717cc" : "white"}/>
                                    <path d="M9.79408 15.4105V13.4016L9.78562 13.4038L7.63517 12.8232L7.4977 11.2832H6.45275H5.55939L5.82991 14.315L9.7852 15.413L9.79408 15.4105Z" fill={activeTab === 'css' ? "#1717cc" : "white"}/>
                                    <path d="M12.1656 10.3176L11.9415 12.8218L9.7879 13.4031V15.4119L13.7463 14.3148L13.7754 13.9886L14.2291 8.9052L14.2762 8.3867L14.6248 4.47852H9.7879V6.40943H12.5087L12.333 8.3867H9.7879V10.3176H12.1656Z" fill={activeTab === 'css' ? "#1717cc" : "white"}/>
                                    </g>
                                    <defs>
                                    <clipPath id="clip0_2541_5934">
                                    <rect width="15.4271" height="17.5" fill={activeTab === 'css' ? "#1717cc" : "white"} transform="translate(2.08301 1.25)"/>
                                    </clipPath>
                                    </defs>
                                    </svg>
                                )}
                                {value === 'javascript' && (
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill={activeTab === 'javascript' ? "#fff" : "#f7df1e"} d="M1 2.667C1 1.747 1.746 1 2.667 1h14.666C18.253 1 19 1.746 19 2.667v14.666c0 .92-.746 1.667-1.667 1.667H2.667C1.747 19 1 18.254 1 17.333zM6.378 15.65c-.368.222-.52.698-.243 1.026.455.537 1.144.914 2.135.914 1.5 0 2.53-.8 2.53-2.55v-4.93a.85.85 0 0 0-1.7 0V15c0 .86-.35 1.08-.9 1.08a.9.9 0 0 1-.582-.19c-.37-.289-.838-.481-1.24-.24m6.009-.182c-.38.22-.53.709-.24 1.038.569.645 1.444 1.084 2.653 1.084 1.6 0 2.8-.83 2.8-2.36 0-1.41-.81-2.04-2.25-2.66l-.42-.18c-.73-.31-1.04-.52-1.04-1.02 0-.41.31-.73.81-.73.201 0 .374.037.528.118.403.21.885.397 1.264.146.342-.227.46-.694.177-.99-.506-.529-1.153-.744-1.969-.744-1.51 0-2.48.96-2.48 2.23 0 1.38.81 2.03 2.03 2.55l.42.18c.78.34 1.24.55 1.24 1.13 0 .48-.45.83-1.15.83-.494 0-.864-.152-1.159-.402-.344-.292-.824-.446-1.214-.22"/><path fill={activeTab === 'javascript' ? "#1717cc" : "#000"} d="M9.95 9.26c.47 0 .85.38.85.85v4.93c0 1.75-1.03 2.55-2.53 2.55-.991 0-1.68-.377-2.135-.914-.278-.328-.125-.804.243-1.026.402-.241.87-.049 1.24.24.152.118.336.19.582.19.55 0 .9-.22.9-1.08v-4.89c0-.47.38-.85.85-.85M14.7 9.17c.816 0 1.463.215 1.969.743.284.297.165.764-.177.99-.379.252-.861.066-1.264-.145a1.1 1.1 0 0 0-.528-.118c-.5 0-.81.32-.81.73 0 .5.31.71 1.04 1.02l.42.18c1.44.62 2.25 1.25 2.25 2.66 0 1.53-1.2 2.36-2.8 2.36-1.209 0-2.084-.439-2.652-1.084-.29-.33-.14-.818.239-1.038.39-.226.87-.072 1.214.22.295.25.665.402 1.159.402.7 0 1.15-.35 1.15-.83 0-.58-.46-.79-1.24-1.13l-.42-.18c-1.22-.52-2.03-1.17-2.03-2.55 0-1.27.97-2.23 2.48-2.23"/></svg>
                                )}
                            </div>
                        ))}
                    </div>
                    :
                    <div className="nxt-code-heading">{__('Code Snippet', 'nexter-extension')}</div>
                }
                    <div className="nxt-code-right-side">
                        <div className="nxt-search-filter-wrap">
                            <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 11 11"><path stroke="#666" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.219" d="M10.36 10.36 7.545 7.545m0 0a4.063 4.063 0 1 0-5.746-5.746 4.063 4.063 0 0 0 5.746 5.746"/></svg>
                            <input 
                                type="text" 
                                placeholder={__('Search','nexter-extension')} 
                                id="nxt-code-search" 
                                value={searchQuery} 
                                onChange={handleSearchChange} 
                            />
                        </div>
                        <Link to="new" state={{ type: activeTab }} className="nxt-add-new-code"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16"><path stroke="#f0f0f1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.333" d="M8 3.332v9.333M3.333 8h9.333"/></svg>{__('Add New Snippet','nexter-extension')}</Link>
                    </div>
                </div>
            }
            {loading ? (
                <div className="snippet-loader">
                    <svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" stroke="#1717CC" viewBox="0 0 38 38"><g fill="none" fillRule="evenodd" strokeWidth="2" transform="translate(1 1)"><circle cx="18" cy="18" r="18" strokeOpacity=".3"/><path d="M36 18c0-9.94-8.06-18-18-18"><animateTransform attributeName="transform" dur="1s" from="0 18 18" repeatCount="indefinite" to="360 18 18" type="rotate"/></path></g></svg>
                </div>
                ) : (
                nxt_code_snippet_data.extensioninstall == '1' ? 
                    <Snippets 
                        activeType={activeTab} 
                        codeList={filteredSnippets}
                        onBulkStateChange={handleBulkStateChange}
                    />
                : 
                    <Install_Ext />
                )
            }
            </div>
            <ToastContainer
                position="bottom-right"
                autoClose={3000}
                limit={1}
                hideProgressBar={true}
                newestOnTop={false}
                closeButton={true}
                closeOnClick={true}
                rtl={false}
                pauseOnFocusLoss
                draggable={false}
                pauseOnHover
                transition={Slide}
                theme="light"
                className='nxt-code-snippet-toast'
            />
        </>
    );
};

export default All_list;