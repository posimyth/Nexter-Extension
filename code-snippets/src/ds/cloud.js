/**
 * WDesignKit cloud: browse the snippet library, or save one snippet to it.
 *
 * Moved out of the old header and table unchanged - both open WDesignKit in
 * an iframe modal and talk to it over postMessage. A snippet downloaded from
 * the library refreshes the list through the "triggerhookChanged" event.
 */
/* global nxtext_ajax_object, nexter_admin_config */
import { __ } from '@wordpress/i18n';
import { nxt_get_list_data } from '../apicall';

const versionCompare = ( v1, v2 ) => {
	const normalize = ( v ) => v.replace( /^[^\d]+/, '' ).replace( /[^\d.]/g, '' );
	const n1 = normalize( v1 ).split( '.' );
	const n2 = normalize( v2 ).split( '.' );
	for ( let i = 0; i < Math.max( n1.length, n2.length ); i++ ) {
		const a = parseInt( n1[ i ] || 0, 10 );
		const b = parseInt( n2[ i ] || 0, 10 );
		if ( a > b ) return 1;
		if ( a < b ) return -1;
	}
	return 0;
};

export const isWDesignKitActive = () => nxtext_ajax_object?.dashData?.wdkPlugin || false;

export const isWDesignKitVersion2Plus = () => {
	const version = nxtext_ajax_object?.dashData?.wdkVersion || '1.0.0';
	return isWDesignKitActive() && versionCompare( version, '2.0.0' ) >= 0;
};

/* White label can hide every WDesignKit entry point. */
export const cloudHidden = () => {
	const wl = window.nxt_code_snippet_data?.whiteLabel || {};
	return 'on' === wl.nxt_plugin_ads || 'on' === wl.nxt_wdk_integration;
};

export const enableCodeSnippetSetting = async () => {
	try {
		const formData = new FormData();
		formData.append( 'action', 'nexter_enable_code_snippet' );
		formData.append( 'nexter_nonce', nexter_admin_config.ajax_nonce );
		const response = await fetch( nexter_admin_config.ajaxurl, { method: 'POST', body: formData } );
		const result = await response.json();
		return result.success || false;
	} catch ( error ) {
		return false;
	}
};

export const openCloudLibrary = async (e) => {
		if(e){
			e.preventDefault();
		}

		// Enable code snippet setting before opening WDesignKit modal
		await enableCodeSnippetSetting();

		// Create iframe for WDesignKit integration
		const createWDesignKitIframe = () => {
			try {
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
				
				// Set iframe source for browse snippets
				let wdesignkitUrl = nxtext_ajax_object?.dashData?.wdkitUrl || '';
				
				// If WDesignKit URL is not available in AJAX object, construct it from admin URL
				if (!wdesignkitUrl) {
					const adminUrl = nxtext_ajax_object?.adminUrl || window.location.origin + '/wp-admin/';
					wdesignkitUrl = adminUrl + 'admin.php?page=wdesign-kit';
				}
				
				if (wdesignkitUrl) {
					iframe.src = `${wdesignkitUrl}#/browse_snippets`;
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

				// Flag to track if snippet was downloaded
				let snippetDownloaded = false;

				// Function to properly close modal and cleanup
				function closeModal() {
					modalContainer.classList.remove("wkit-open");
					
					// Check if a snippet was downloaded
					if (snippetDownloaded) {
						fetchData();
						snippetDownloaded = false; // Reset flag
					}
					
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
				async function fetchData() {
                  
					await nxt_get_list_data();
				  	window.triggerhook = Math.floor(Math.random() * 100) + 1;
					window.dispatchEvent(new Event("triggerhookChanged"));
                }
				// Add message listener for iframe communication
				const handleMessage = function(event) {
					if (event.data && event.data.action === 'closeWDesignKitModal') {
						closeModal();
						window.removeEventListener('message', handleMessage);
					} else if (event.data && event.data.action === 'snippetDownloaded') {
						// Set flag when snippet is downloaded
						snippetDownloaded = true;
					}
				};
				window.addEventListener('message', handleMessage);

				// Add iframe load event listener
				iframe.onload = function() {
					try {
						const iframeWin = iframe.contentWindow;
                        if (iframeWin) {
							iframeWin.wdkit_save_snippet = ['browse'];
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

export const openSaveToCloud = async (e, snippetId = '') => {
    // Row menu passes null instead of an event.
    e?.preventDefault?.();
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
  };
