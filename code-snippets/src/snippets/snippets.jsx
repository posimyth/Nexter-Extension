import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Link } from 'react-router-dom';
import Create_new from '../create-new/create-new';
import { __ } from '@wordpress/i18n';

const ITEMS_PER_PAGE = 10;

// Move helper functions outside component to prevent recreation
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

const isWDesignKitActive = () => {
  return nxtext_ajax_object?.dashData?.wdkPlugin || false;
};

const isWDesignKitVersion2Plus = () => {
  const version = nxtext_ajax_object?.dashData?.wdkVersion || '1.0.0';
  return isWDesignKitActive() && versionCompare(version, '2.0.0') >= 0;
};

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
    return result.success || false;
  } catch (error) {
    return false;
  }
};

const Snippets = (props) => {
  
  const [codeList, setCodeList] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSnippets, setSelectedSnippets] = useState(new Set());
  const selectAllCheckboxRef = useRef(null);
  const [bulkAction, setBulkAction] = useState('');
  const bulkStateRef = useRef(null);
  const codeListRef = useRef(codeList);
  
  // Keep ref in sync with state
  useEffect(() => {
    codeListRef.current = codeList;
  }, [codeList]);
  
  useEffect(() => {
    const newList = props.codeList || [];
    setCodeList(newList);
    codeListRef.current = newList;
    setCurrentPage(1);
    setSelectedSnippets(new Set());
  }, [props.codeList]);

  // Memoize codeList IDs for comparison
  const codeListIds = useMemo(() => 
    codeList.map(item => String(item.id)).sort().join(','), 
    [codeList]
  );

  // Clean up selections for items that no longer exist in the list
  useEffect(() => {
    if (selectedSnippets.size === 0) return;
    
    const validIds = new Set(codeListRef.current.map(item => String(item.id)));
    setSelectedSnippets(prev => {
      // Check if any selected IDs are invalid
      let hasInvalid = false;
      for (const id of prev) {
        if (!validIds.has(id)) {
          hasInvalid = true;
          break;
        }
      }
      
      if (!hasInvalid) return prev;
      
      const cleaned = new Set();
      for (const id of prev) {
        if (validIds.has(id)) {
          cleaned.add(id);
        }
      }
      return cleaned;
    });
  }, [codeListIds, selectedSnippets.size]);

  // Memoize pagination calculations
  const { totalItems, totalPages, paginatedList } = useMemo(() => {
    const total = codeList.length;
    const pages = Math.ceil(total / ITEMS_PER_PAGE);
    const paginated = codeList.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
    return { totalItems: total, totalPages: pages, paginatedList: paginated };
  }, [codeList, currentPage]);

  // Memoize WDesignKit version check
  const wDesignKitVersion2Plus = useMemo(() => isWDesignKitVersion2Plus(), []);

  // Memoize selection state calculations
  const { isAllSelected, isIndeterminate } = useMemo(() => {
    if (paginatedList.length === 0) {
      return { isAllSelected: false, isIndeterminate: false };
    }
    
    const allSelected = paginatedList.every(item => selectedSnippets.has(String(item.id)));
    const someSelected = paginatedList.some(item => selectedSnippets.has(String(item.id)));
    
    return {
      isAllSelected: allSelected,
      isIndeterminate: someSelected && !allSelected
    };
  }, [paginatedList, selectedSnippets]);

  // Handle select all checkbox - memoized
  const handleSelectAll = useCallback((e) => {
    const isChecked = e.target.checked;
    if (isChecked) {
      const currentPageIds = new Set(paginatedList.map(item => String(item.id)));
      setSelectedSnippets(prev => new Set([...prev, ...currentPageIds]));
    } else {
      const currentPageIds = paginatedList.map(item => String(item.id));
      setSelectedSnippets(prev => {
        const newSet = new Set(prev);
        currentPageIds.forEach(id => newSet.delete(id));
        return newSet;
      });
    }
  }, [paginatedList]);

  // Handle individual checkbox change - memoized
  const handleIndividualCheckbox = useCallback((e, snippetId) => {
    const isChecked = e.target.checked;
    const id = String(snippetId);
    
    setSelectedSnippets(prev => {
      const newSet = new Set(prev);
      if (isChecked) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      return newSet;
    });
  }, []);

  // Update indeterminate state of select all checkbox
  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  // Get all selected snippet IDs as array (useful for bulk operations) - memoized
  const getSelectedSnippetIds = useCallback(() => {
    return Array.from(selectedSnippets).map(id => id);
  }, [selectedSnippets]);

  // Memoize selected snippets array for comparison
  const selectedSnippetsArray = useMemo(() => 
    Array.from(selectedSnippets).sort().join(','), 
    [selectedSnippets]
  );

  const handleDelete = useCallback((e, snippetId = '') => {
    e.preventDefault();

    const confirmDelete = window.confirm(__('Are you sure you want to delete this snippet?', 'nexter-extension'));

    if (confirmDelete) {
      e.target.textContent = __('Trashing', 'nexter-extension');
      fetch(nxt_code_snippet_data.ajax_url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          action: 'fetch_code_snippet_delete',
          nonce: nxt_code_snippet_data.nonce,
          post_id: snippetId,
        }),
      })
        .then(response => response.json())
        .then(data => {
          if (data.success) {
            setMessage(data.data);
            setCodeList(prevList => {
              const updatedList = prevList.filter(snippet => snippet.id !== snippetId);
              window.codeList = updatedList;
              codeListRef.current = updatedList;
              return updatedList;
            });
            // Remove deleted snippet from selected set
            setSelectedSnippets(prev => {
              const newSet = new Set(prev);
              newSet.delete(String(snippetId));
              return newSet;
            });
          } else {
            console.error('Error deleting code snippet');
          }
          e.target.textContent = __('Trash', 'nexter-extension');
          setLoading(false);
        })
        .catch(error => {
          console.error('Error:', error);
          setLoading(false);
        });
    }
  }, []);

  const handleExport = useCallback((e, snippetId = '') => {
    e.preventDefault();
    const originalText = e.target.textContent;
    e.target.textContent = __('Exporting', 'nexter-extension');
    const url = `${nxt_code_snippet_data.ajax_url}?action=fetch_code_snippet_export&nonce=${nxt_code_snippet_data.nonce}&post_id=${snippetId}`;
    window.location.href = url;
    setTimeout(() => {
      e.target.textContent = originalText || __('Export Template', 'nexter-extension');
    }, 1000);
  }, []);

  const handleSaveToCloud = useCallback(async (e, snippetId = '') => {
    e.preventDefault();
    if (!snippetId) {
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
          iframe.src = `${wdesignkitUrl}#/save_snippets?snippet_id=${snippetId}`;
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
  }, []);

  const handleCheckboxChange = useCallback((e, snippetId = '') => {
    e.preventDefault();
    const checkbox = e.target;
    const loadingElement = checkbox.nextElementSibling;
    
    if (!snippetId || !loadingElement) return;
    
    loadingElement.classList.add('check-loading');
    fetch(nxt_code_snippet_data.ajax_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        action: 'fetch_code_snippet_status',
        nonce: nxt_code_snippet_data.nonce,
        post_id: snippetId,
      }),
    })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          setCodeList(prevList => {
            const updatedList = prevList.map(snippet => 
              snippet.id === snippetId 
                ? { ...snippet, status: data.data.status }
                : snippet
            );
            window.codeList = updatedList;
            codeListRef.current = updatedList;
            return updatedList;
          });
        } else {
          console.error('Error updating status');
        }
        loadingElement.classList.remove('check-loading');
      })
      .catch(error => {
        console.error('Error:', error);
        loadingElement.classList.remove('check-loading');
      });
  }, []);

  // Reset select all when page changes
  useEffect(() => {
    // Optionally clear selections on page change, or keep them
    // Uncomment the line below if you want to clear selections on page change
    // setSelectedSnippets(new Set());
  }, [currentPage]);

  // Auto-hide message after 5 seconds
  useEffect(() => {
    /* if (message) {
      const timer = setTimeout(() => {
        setMessage('');
      }, 5000);
      return () => clearTimeout(timer);
    } */
  }, [message]);

  // Bulk activate snippets - optimized
  const handleBulkActivate = useCallback(async (snippetIds) => {
    try {
      setLoading(true);
      // Filter to only activate snippets that are currently inactive
      const snippetsToActivate = codeListRef.current.filter(
        snippet => snippetIds.includes(snippet.id) && 
        (snippet.status == 0 || snippet.status == false || !snippet.status)
      );

      if (snippetsToActivate.length === 0) {
        setMessage(__('No inactive snippets to activate.', 'nexter-extension'));
        setLoading(false);
        return;
      }

      const promises = snippetsToActivate.map(snippet =>
        fetch(nxt_code_snippet_data.ajax_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            action: 'fetch_code_snippet_status',
            nonce: nxt_code_snippet_data.nonce,
            post_id: snippet.id,
          }),
        }).then(response => response.json())
      );

      const results = await Promise.all(promises);
      const successCount = results.filter(r => r.success).length;

      if (successCount > 0) {
        // Create a map for faster lookup
        const resultMap = new Map();
        results.forEach((result, idx) => {
          if (result.success) {
            resultMap.set(snippetsToActivate[idx].id, result.data.status);
          }
        });
        
        // Update local state with new statuses from API
        setCodeList(prevList => {
          const updatedList = prevList.map(snippet => {
            const newStatus = resultMap.get(snippet.id);
            return newStatus !== undefined ? { ...snippet, status: newStatus } : snippet;
          });
          window.codeList = updatedList;
          codeListRef.current = updatedList;
          return updatedList;
        });
        setMessage(__('Snippets activated successfully.', 'nexter-extension'));
        setSelectedSnippets(new Set());
      }
    } catch (error) {
      console.error('Error activating snippets:', error);
      setMessage(__('Error activating snippets.', 'nexter-extension'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Bulk deactivate snippets - optimized
  const handleBulkDeactivate = useCallback(async (snippetIds) => {
    try {
      setLoading(true);
      // Filter to only deactivate snippets that are currently active
      const snippetsToDeactivate = codeListRef.current.filter(
        snippet => snippetIds.includes(snippet.id) && 
        (snippet.status == 1 || snippet.status == true)
      );

      if (snippetsToDeactivate.length === 0) {
        setMessage(__('No active snippets to deactivate.', 'nexter-extension'));
        setLoading(false);
        return;
      }

      const promises = snippetsToDeactivate.map(snippet =>
        fetch(nxt_code_snippet_data.ajax_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            action: 'fetch_code_snippet_status',
            nonce: nxt_code_snippet_data.nonce,
            post_id: snippet.id,
          }),
        }).then(response => response.json())
      );

      const results = await Promise.all(promises);
      const successCount = results.filter(r => r.success).length;

      if (successCount > 0) {
        // Create a map for faster lookup
        const resultMap = new Map();
        results.forEach((result, idx) => {
          if (result.success) {
            resultMap.set(snippetsToDeactivate[idx].id, result.data.status);
          }
        });
        
        // Update local state with new statuses from API
        setCodeList(prevList => {
          const updatedList = prevList.map(snippet => {
            const newStatus = resultMap.get(snippet.id);
            return newStatus !== undefined ? { ...snippet, status: newStatus } : snippet;
          });
          window.codeList = updatedList;
          codeListRef.current = updatedList;
          return updatedList;
        });
        setMessage(__('Snippets deactivated successfully.', 'nexter-extension'));
        setSelectedSnippets(new Set());
      }
    } catch (error) {
      console.error('Error deactivating snippets:', error);
      setMessage(__('Error deactivating snippets.', 'nexter-extension'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Bulk export snippets - optimized
  const handleBulkExport = useCallback((snippetIds) => {
    if (snippetIds.length === 0) return;
    
    // Build URL with post_id as array for multiple IDs or single value for one
    const postIdParam = snippetIds.length > 1 
      ? `post_id[]=${snippetIds.join('&post_id[]=')}`
      : `post_id=${snippetIds[0]}`;
    
    const url = `${nxt_code_snippet_data.ajax_url}?action=fetch_code_snippet_export&nonce=${nxt_code_snippet_data.nonce}&${postIdParam}`;
    window.open(url, '_blank');
    
    setMessage(__('Exporting snippets...', 'nexter-extension'));
    // Clear selections after export
    setTimeout(() => {
      setSelectedSnippets(new Set());
    }, 500);
  }, []);

  // Bulk trash snippets - optimized
  const handleBulkTrash = useCallback(async (snippetIds) => {
    const confirmDelete = window.confirm(
      __('Are you sure you want to move the selected snippets to trash?', 'nexter-extension')
    );

    if (!confirmDelete) return;

    try {
      setLoading(true);
      const promises = snippetIds.map(id =>
        fetch(nxt_code_snippet_data.ajax_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            action: 'fetch_code_snippet_delete',
            nonce: nxt_code_snippet_data.nonce,
            post_id: id,
          }),
        }).then(response => response.json())
      );

      const results = await Promise.all(promises);
      const successCount = results.filter(r => r.success).length;

      if (successCount > 0) {
        // Use Set for faster lookup
        const deletedIdsSet = new Set(snippetIds);
        setCodeList(prevList => {
          const updatedList = prevList.filter(snippet => !deletedIdsSet.has(snippet.id));
          window.codeList = updatedList;
          codeListRef.current = updatedList;
          return updatedList;
        });
        setSelectedSnippets(new Set());
        setMessage(__('Snippets moved to trash successfully.', 'nexter-extension'));
      }
    } catch (error) {
      console.error('Error trashing snippets:', error);
      setMessage(__('Error moving snippets to trash.', 'nexter-extension'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle bulk actions - optimized
  const handleBulkAction = useCallback(async () => {
    const selectedIds = getSelectedSnippetIds();
    
    if (selectedIds.length === 0) {
      alert(__('Please select at least one snippet.', 'nexter-extension'));
      return;
    }

    if (!bulkAction) {
      alert(__('Please select a bulk action.', 'nexter-extension'));
      return;
    }

    switch (bulkAction) {
      case 'activate':
        await handleBulkActivate(selectedIds);
        break;
      case 'deactivate':
        await handleBulkDeactivate(selectedIds);
        break;
      case 'export':
        handleBulkExport(selectedIds);
        break;
      case 'trash':
        await handleBulkTrash(selectedIds);
        break;
      default:
        break;
    }

    // Reset bulk action dropdown
    setBulkAction('');
  }, [getSelectedSnippetIds, bulkAction, handleBulkActivate, handleBulkDeactivate, handleBulkExport, handleBulkTrash]);

  // Store latest values in ref to avoid recreating callback
  useEffect(() => {
    bulkStateRef.current = {
      message,
      setMessage,
      bulkAction,
      setBulkAction,
      selectedSnippets,
      handleBulkAction
    };
  }, [message, bulkAction, selectedSnippets, handleBulkAction]);

  // Expose state and handlers to parent via callback
  useEffect(() => {
    if (props.onBulkStateChange && bulkStateRef.current) {
      props.onBulkStateChange(bulkStateRef.current);
    }
  }, [message, bulkAction, selectedSnippetsArray, props.onBulkStateChange]);

  // Memoize pagination handlers
  const handlePrevPage = useCallback(() => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  }, []);

  const handleNextPage = useCallback(() => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const handlePageClick = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  // Memoize pagination component
  const paginationComponent = useMemo(() => {
    if (totalPages <= 1) return null;
  
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageClick(i)}
          className={`nxt-pagination-btn ${currentPage === i ? 'active' : ''}`}
        >
          {i}
        </button>
      );
    }
  
    return (
      <div className="nxt-pagination">
        <button
          onClick={handlePrevPage}
          disabled={currentPage === 1}
          className="nxt-pagination-btn"
        >
          &laquo; Prev
        </button>
        {pages}
        <button
          onClick={handleNextPage}
          disabled={currentPage === totalPages}
          className="nxt-pagination-btn"
        >
          Next &raquo;
        </button>
      </div>
    );
  }, [totalPages, currentPage, handlePrevPage, handleNextPage, handlePageClick]);
  


  return (
    <>
      {paginatedList.length > 0 ? (
        <>
          <div className="nxt-code-content">
            {/* Header */}
            <div className="nxt-code-snp-top nxt-flex">
              <div className="nxt-code-label nxt-item-col-4">
                  <input 
                    id={`cs-select-all`} 
                    type="checkbox" 
                    checked={isAllSelected}
                    ref={selectAllCheckboxRef}
                    onChange={handleSelectAll}
                  />
                  <label htmlFor={`cs-select-all`}></label>
              </div>
              <div className="nxt-code-label nxt-item-col-10">{__('Status', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-custom-check-select">{__('Title', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-col-gap-18">{__('Description', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-code-ml-1">{__('Type', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-col-gap-18">{__('Tags', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-item-col-15">{__('Last Update', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-item-col-8">{__('Priority', 'nexter-extension')}</div>
              
            </div>

            {/* Body */}
            <div className="nxt-code-snp-row nxt-width">
              {paginatedList.map((item, index) => (
                <div className={`nxt-code-item-w nxt-code-flex nxt-snippet-${item.id}`} key={item.id}>
                  <div className="nxt-item-col-4">
                    <div className="nxt-code-custom-checkbox">
                      <input 
                        id={`cs-select-${item.id}`} 
                        type="checkbox" 
                        name="code_snippet[]" 
                        value={item.id}
                        checked={selectedSnippets.has(String(item.id))}
                        onChange={(e) => handleIndividualCheckbox(e, item.id)}
                      />
                      <label htmlFor={`cs-select-${item.id}`}></label>
                    </div>
                  </div>
                  <div className="nxt-item-col-10">
                    <label className="switch">
                      <input
                        type="checkbox"
                        id={`status-${item.id}`}
                        name={`status-${item.id}`}
                        className="custom-switcher"
                        checked={Boolean(item.status)}
                        onChange={(e) => handleCheckboxChange(e, item.id)}
                      />
                      <span className="nxt-code-slider"></span>
                    </label>
                  </div>
                  <div className="nxt-code-item nxt-code-m-0">
                    <div className="nxt-code-table-name">
                      <div className="nxt-flex-coumn">
                        <Link to={`/edit/${item.id}`} className="nxt-code-create-text">{item.name}</Link>
                        <div className="nxt-code-wrap-group nxt-code-mt-1 nxt-code-group-wrapper">
                          <Link to={`/edit/${item.id}`} className="nxt-code-action-link">{__('Edit', 'nexter-extension')}</Link>
                          <a href="#" onClick={(e) => handleExport(e, item.id)} className="nxt-code-action-link">{__('Export Template', 'nexter-extension')}</a>
                          <Link to="#" onClick={(e) => handleDelete(e, item.id)} className="nxt-code-action-link" style={{ color: 'red' }}>{__('Trash', 'nexter-extension')}</Link>
                          {!(nxt_code_snippet_data?.whiteLabel?.nxt_plugin_ads == 'on') && wDesignKitVersion2Plus && (
                            <Link to="#" onClick={(e) => handleSaveToCloud(e, item.id)} className="nxt-code-action-link">{__('Save to Cloud', 'nexter-extension')}</Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="nxt-code-item nxt-code-m-0 nxt-code-table-desc">{item.description || ''}</p>
                  <div className="nxt-code-item nxt-code-ml-1">
                    <div className="nxt-code-type">
                      {item.type === 'php' &&
                        (<><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18"><path fill="#5c6eb3" d="M18 9A9.002 9.002 0 0 1 .317 11.377 9 9 0 1 1 18 9"/><path fill="#f0f0f1" d="M4.577 6.267H1.262l-.945 5.11a9 9 0 0 0 .882 2.115h.308l.366-1.979h1.821c2.218 0 2.814-1.991 2.957-2.969a2.03 2.03 0 0 0-2.074-2.277m.48 2.442c-.08.554-.49 1.683-1.747 1.683H2.08l.55-2.974H3.88c1.22 0 1.258.737 1.176 1.291M17.648 6.498a2.2 2.2 0 0 0-1.006-.231h-3.314l-1.335 7.225h1.58l.366-1.979h1.821c.986 0 1.652-.395 2.099-.918a9.06 9.06 0 0 0-.211-4.097m-.525 2.211c-.08.554-.49 1.683-1.748 1.683h-1.23l.55-2.974h1.252c1.22 0 1.257.737 1.176 1.291M10.872 6.29h-1.92l.36-1.949H7.74l-1.335 7.225h1.573l.768-4.154h1.006c.668 0 1.12.143 1.025.763s-.643 3.362-.643 3.362h1.597s.62-3.052.716-3.91c.095-.86-.692-1.336-1.574-1.336"/></svg><span>{ __('PHP', 'nexter-extension') }</span></>)
                      }
                      {item.type === 'htmlmixed' && (
                          <><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill="#f16529" d="m14.539 6.375.17-1.914H5.29l.5 5.84h6.52l-.233 2.5-2.1.574-2.087-.58-.141-1.526H5.888l.237 3.041 3.856 1.094h.04v-.011l3.825-1.083.529-5.95H7.518l-.16-1.985zM2.5 1.25h15l-1.364 15.729L9.98 18.75l-6.115-1.771z"/></svg><span>{ __('HTML', 'nexter-extension') }</span></>
                      )}
                      {item.type === 'css' && (
                          <><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><g clipPath="url(#aaa)"><path fill="#264de4" d="M17.507 1.26 16.1 17l-6.316 1.751-6.299-1.749L2.083 1.26z"/><path fill="#fff" d="m5.3 8.389.173 1.93h4.321V8.39zM9.794 4.479H4.952l.175 1.93h4.667zM9.794 15.41v-2.008l-.008.002-2.15-.58-.138-1.54H5.559l.27 3.031 3.956 1.098z"/><path fill="#fff" d="m12.166 10.318-.225 2.504-2.153.581v2.009l3.958-1.097.03-.326.453-5.084.047-.518.349-3.908H9.788v1.93h2.72l-.175 1.978H9.788v1.93z"/></g><defs><clipPath id="aaa"><path fill="#fff" d="M2.083 1.25H17.51v17.5H2.083z"/></clipPath></defs></svg><span>{ __('CSS', 'nexter-extension') }</span></>
                      )}
                      {item.type === 'javascript' && (
                          <><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill="#f7df1e" d="M1 2.667C1 1.747 1.746 1 2.667 1h14.666C18.253 1 19 1.746 19 2.667v14.666c0 .92-.746 1.667-1.667 1.667H2.667C1.747 19 1 18.254 1 17.333zM6.378 15.65c-.368.222-.52.698-.243 1.026.455.537 1.144.914 2.135.914 1.5 0 2.53-.8 2.53-2.55v-4.93a.85.85 0 0 0-1.7 0V15c0 .86-.35 1.08-.9 1.08a.9.9 0 0 1-.582-.19c-.37-.289-.838-.481-1.24-.24m6.009-.182c-.38.22-.53.709-.24 1.038.569.645 1.444 1.084 2.653 1.084 1.6 0 2.8-.83 2.8-2.36 0-1.41-.81-2.04-2.25-2.66l-.42-.18c-.73-.31-1.04-.52-1.04-1.02 0-.41.31-.73.81-.73.201 0 .374.037.528.118.403.21.885.397 1.264.146.342-.227.46-.694.177-.99-.506-.529-1.153-.744-1.969-.744-1.51 0-2.48.96-2.48 2.23 0 1.38.81 2.03 2.03 2.55l.42.18c.78.34 1.24.55 1.24 1.13 0 .48-.45.83-1.15.83-.494 0-.864-.152-1.159-.402-.344-.292-.824-.446-1.214-.22"/><path fill="#000" d="M9.95 9.26c.47 0 .85.38.85.85v4.93c0 1.75-1.03 2.55-2.53 2.55-.991 0-1.68-.377-2.135-.914-.278-.328-.125-.804.243-1.026.402-.241.87-.049 1.24.24.152.118.336.19.582.19.55 0 .9-.22.9-1.08v-4.89c0-.47.38-.85.85-.85M14.7 9.17c.816 0 1.463.215 1.969.743.284.297.165.764-.177.99-.379.252-.861.066-1.264-.145a1.1 1.1 0 0 0-.528-.118c-.5 0-.81.32-.81.73 0 .5.31.71 1.04 1.02l.42.18c1.44.62 2.25 1.25 2.25 2.66 0 1.53-1.2 2.36-2.8 2.36-1.209 0-2.084-.439-2.652-1.084-.29-.33-.14-.818.239-1.038.39-.226.87-.072 1.214.22.295.25.665.402 1.159.402.7 0 1.15-.35 1.15-.83 0-.58-.46-.79-1.24-1.13l-.42-.18c-1.22-.52-2.03-1.17-2.03-2.55 0-1.27.97-2.23 2.48-2.23"/></svg><span>{ __('JS', 'nexter-extension') }</span></>
                      )}
                    </div>
                  </div>
                  <div className="nxt-code-item nxt-code-wrap-group">
                    {item.tags && item.tags.slice(0, 6).map((tag, tagIdx) => (
                      <div className="nxt-code-tag" key={tagIdx}>{tag}</div>
                    ))}
                  </div>
                  <div className="nxt-code-item nxt-code-common-text">{item.last_updated || ''}</div>
                  <div className="nxt-code-item nxt-code-common-text nxt-code-ml-8">{ item.priority ? item.priority : '-'}</div>
                  
                </div>
              ))}
            </div>

            {/* Footer header (again) */}
            {/* <div className="nxt-code-snp-top snp-bottom nxt-flex">
              <div className="nxt-code-label nxt-item-col-10">{__('Status', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-custom-check-select">{__('Title', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-col-gap-18">{__('Description', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-code-ml-1">{__('Type', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-col-gap-18">{__('Tags', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-item-col-15">{__('Last Update', 'nexter-extension')}</div>
              <div className="nxt-code-label nxt-item-col-8">{__('Priority', 'nexter-extension')}</div>
              
            </div> */}
          </div>

          {/* Pagination */}
          {paginationComponent}
        </>
      ) : (
        <Create_new activeType={props?.activeType || 'php'} />
      )}
    </>
  );
};

export default Snippets;
