import React, { useRef, useState, useEffect } from 'react';

import '@splidejs/react-splide/css';
import { Link } from 'react-router-dom';
import { useNavigate, useLocation } from "react-router-dom";
import { __ } from '@wordpress/i18n';
import All_list from '../../All_tab/all_list';
import { nxt_get_list_data, nxtdash_save_data } from "../../../src/apicall";
import WdkPopup from '../../reusable/wdk-popup';
var plugin_url = nxt_code_snippet_data.tpgb_url;
import Components from './component.jsx';
const { Nexter_Range } = Components;
import { Toggle, Modal, Button, ToggleGrid } from 'nexter-ui-component';

const SnippetHeader = ({save}) => {
	const navigate = useNavigate();
	const location = useLocation();
	const [importToggle, setImportToggle] = useState(false);
	const [settingPopup, setSettingPopup] = useState(false);
	const [fileName, setFileName] = useState('');
	const [showWdkPopup, setShowWdkPopup] = useState(false);
	const [noticeDismissed, setNoticeDismissed] = useState(() => {
		return localStorage.getItem('nxt_snippet_notice_dismissed') === 'true';
	});
	const fileInputRef = useRef(null);

	const [enabledSettings, setEnabledSettings] = useState(() => {
		const extraSettings = nxt_code_snippet_data?.nxtExtra || {};
	
		// Initialize the settings object
		const defaultSettings = {
			'code-snippets': {
				switch: typeof extraSettings['code-snippets']?.switch !== 'undefined' ? !!extraSettings['code-snippets'].switch : true,
				values: {
					adminbar : false
				}
			}
		};
	
		// Check if keys are present and merge with defaults
		if (!extraSettings['code-snippets'] || !extraSettings['code-snippets']['values']) {
			extraSettings['code-snippets'] = defaultSettings['code-snippets'];
		}else if(extraSettings['code-snippets'] && extraSettings['code-snippets']['switch'] === undefined){
			extraSettings['code-snippets']['switch'] = defaultSettings['code-snippets']['switch']
		}

		return {
			...extraSettings,
		};
	});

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
	const handleFileChange = (e) => {
		const file = e.target.files[0];
		if (file) {
			setFileName(file.name);      
		}
	};

	const handleImport = (e) => {
		e.target.textContent = __('Importing', 'nexter-extension');
		const file = fileInputRef.current.files[0];
        if (!file){
			e.target.textContent = __('Import Now', 'nexter-extension');
			return alert('Please select a file first.');
		}

		const formData = new FormData();
        formData.append('action', 'fetch_code_snippet_import');
        formData.append('nonce', nxt_code_snippet_data.nonce);
        formData.append('snippet_file', file);

        fetch(nxt_code_snippet_data.ajax_url, {
            method: 'POST',
            body: formData,
        })
		.then((res) => res.json())
		.then((data) => {
			if (data.success) {
				e.target.textContent = __('Imported', 'nexter-extension');
				setTimeout(()=>{
					window.location.reload();
				}, 1000)
			} else {
				alert('Import failed: ' + data.data);
			}
		})
		.catch((err) => {
			console.error(err);
		});
	
	}
  
	const handleNavigation = (e) => {
		e.preventDefault();
		navigate('/new');
		window.location.reload();
	};

	const handleDismissNotice = (e) => {
		e.preventDefault();
		e.stopPropagation();
		localStorage.setItem('nxt_snippet_notice_dismissed', 'true');
		setNoticeDismissed(true);
	};

	const handleImportFromCloud = async (e) => {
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
                  
					let get_data = await nxt_get_list_data();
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

	React.useEffect(() => {
		if (localStorage.getItem('wdkitpluginInstalled') === 'true') {
			handleImportFromCloud();
			localStorage.removeItem('wdkitpluginInstalled');
		}
	}, []);

	// Close settings popup on Escape key
	React.useEffect(() => {
		if (settingPopup) {
			const handleEscapeKey = (e) => {
				if (e.key === 'Escape') {
					setSettingPopup(false);
				}
			};
			document.addEventListener('keydown', handleEscapeKey);
			return () => {
				document.removeEventListener('keydown', handleEscapeKey);
			};
		}
	}, [settingPopup]);

	const settingSavePopup = (e, fieldKey) => {
		const formData = new FormData();
		formData.append('action', 'nexter_ext_save_data');
		if(fieldKey == 'code-snippets'){
			formData.append('editoropt', JSON.stringify(enabledSettings[fieldKey].values)); 
		}
		formData.append('extension_type', fieldKey);
		formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);

		nxtdash_save_data(e, formData)
	};
	
    return (
        <>
			{!save &&
			<div className="nxt-code-snippet nxt-main-container">
				{nxt_code_snippet_data.extensioninstall == '1' ?
					<div className="nxt-code-header">
						<div className="nxt-code-header-left">
							<a href={nxt_code_snippet_data.dashboard_url} className="nxt-code-top-title">{nxt_code_snippet_data.is_pro && nxt_code_snippet_data?.whiteLabel && nxt_code_snippet_data?.whiteLabel?.theme_logo ? <img src={nxt_code_snippet_data?.whiteLabel?.theme_logo} alt="Theme Logo" style={{maxWidth: '40px'}}/> : <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 28 28"><rect width="28" height="28" fill="#1717cc" rx="5.833"></rect><path fill="#fff" d="M12.834 5.32h2.917v11.958a.875.875 0 0 1-.875.875h-2.042zM12.834 19.903h2.042c.483 0 .875.391.875.875v2.041h-2.917z"></path></svg>}
							{/* <svg className="nxt-hover-theme-back" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="#000" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 12H5M12 19l-7-7 7-7"/></svg> */}{__('Code Snippets','nexter-extension')}</a>
							{/* {save &&
							<div className="nxt-code-top-title">{location.pathname != '/new' ? __('Code Snippets /','nexter-extension') : __('Code Snippets','nexter-extension')}</div>
							} */}
							{!save && 
								<>
								{/* <Link to="/new" className="nxt-create-primary nxt-align-item-center nxt-code-ml-1">{__('Create New','nexter-extension')}</Link> */}
								<a to="#" className="nxt-create-primary nxt-align-item-center nxt-code-ml-1" onClick={() => setImportToggle(prev => !prev)}>{__('Import Snippets','nexter-extension')}</a>
								</>
							}
							{/* {save && location.pathname != '/new' && 
							<a href={"#"} onClick={handleNavigation} className="nxt-align-item-center nxt-code-ml-1 nxt-code-create-text">{__('Create New','nexter-extension')}</a>
							} */}
						</div>
						<div className="nxt-code-header-right nxt-align-item-center">
							{/* {!save && 
								<a href={"#"} className="nxt-create-primary nxt-align-item-center" target="_blank">{__('How it works?','nexter-extension')}</a>
							} */}
							{!save && !(nxt_code_snippet_data?.whiteLabel?.nxt_plugin_ads == 'on' || nxt_code_snippet_data?.whiteLabel?.nxt_wdk_integration == 'on') && isWDesignKitVersion2Plus() && (
								<a to="#" className="nxt-create-primary nxt-align-item-center nxt-code-ml-1 wdk-import-cloud" onClick={handleImportFromCloud}>{__('Cloud Snippet Library','nexter-extension')}</a>
							)}
							{!save && !(nxt_code_snippet_data?.whiteLabel?.nxt_plugin_ads == 'on' || nxt_code_snippet_data?.whiteLabel?.nxt_wdk_integration == 'on') && !isWDesignKitVersion2Plus() && (
								<a to="#" className="nxt-create-primary nxt-align-item-center nxt-code-ml-1 wdk-import-cloud" onClick={() => setShowWdkPopup(true)}>{__('Cloud Snippet Library','nexter-extension')}</a>
							)}
							{!save &&
								<button className='nxt-code-settings' onClick={() => setSettingPopup(true)}><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 12 12"><g stroke="#1717cc" clipPath="url(#a)"><path strokeLinecap="round" d="m10.659 3.57-.247-.428c-.187-.324-.28-.485-.439-.55s-.338-.014-.697.088l-.61.172a1 1 0 0 1-.68-.085l-.168-.097a1 1 0 0 1-.394-.484l-.167-.498c-.11-.33-.165-.495-.296-.59s-.304-.094-.651-.094h-.557c-.348 0-.521 0-.652.094-.13.095-.185.26-.295.59l-.167.498a1 1 0 0 1-.394.484l-.169.097a1 1 0 0 1-.679.085l-.61-.172c-.36-.102-.539-.153-.698-.088s-.252.226-.438.55l-.247.429c-.175.303-.263.455-.246.617s.134.292.369.552l.515.576c.126.16.216.438.216.688s-.09.528-.216.687l-.515.577c-.235.26-.352.39-.369.552s.07.313.246.617l.247.428c.186.324.28.486.438.55.16.065.339.014.698-.087l.61-.172a1 1 0 0 1 .68.084l.168.098a1 1 0 0 1 .394.483l.167.5c.11.33.164.494.295.589s.304.094.652.094h.557c.347 0 .52 0 .651-.094.131-.095.186-.26.296-.59l.167-.499a1 1 0 0 1 .394-.483l.168-.098a1 1 0 0 1 .68-.084l.61.172c.359.101.538.152.697.088.159-.065.252-.227.439-.55l.247-.429c.175-.304.262-.455.245-.617s-.134-.292-.368-.552l-.516-.577c-.126-.16-.215-.437-.215-.687s.09-.528.215-.688l.516-.576c.234-.26.351-.39.368-.552s-.07-.314-.245-.617Z"/><path d="M7.76 6a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Z"/></g><defs><clipPath id="a"><path fill="#fff" d="M0 0h12v12H0z"/></clipPath></defs></svg>{__('Settings','nexter-extension')}</button>
							}
							{!save && nxt_code_snippet_data && nxt_code_snippet_data.isactivate != 'valid' && <a href="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=nexter&utm_campaign=codesnippets" className="nxt-code-secondry nxt-align-item-center" target="_blank">{__('Upgrade PRO','nexter-extension')}</a>}
						</div>
					</div>
				:
					<div className="nxt-code-heading-title">{__('Code Snippets','nexter-extension')}</div>
				}
			{ importToggle &&
				<div className='nxt-import-snippet'>
					<div className='nxt-import-title'>{__('Upload your file to quickly import all your code snippets into your library in just one click.', 'nexter-extension')}</div>
				<div className='nxt-import-snippet-inner'>
					<div className="nxtext_file_input">
						<label htmlFor={'nxt-code-snippet-import'} className="nxtext_file_input_label">{__('Choose File', 'nexter-extension')}</label>
						<input className="nxtext_file_input_field" id={'nxt-code-snippet-import'} type="file" accept="application/json,.json,text/xml" placeholder={__('Upload Your Snippet', 'nexter-extension')} ref={fileInputRef} onChange={handleFileChange} />
						<span className="nxtext_file_upload_btn">{fileName || 'No file chosen'}</span>
					</div>
					<a className="nxt-create-primary" onClick={(e)=> {handleImport(e)}}>{__('Import Now', 'nexter-extension')}</a>
				</div>
				</div>
			}
			</div>
			}
			{settingPopup &&
				<Modal 
					open={settingPopup} 
					onClose={() => setSettingPopup(false)}
					title={__('Code Snippet','nexter-extension')}
					byline={__('Enable the admin bar menu that shows info about which snippets & scripts are loaded on current page.','nexter-extension')}
					doclink={!(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') ? 'https://nexterwp.com/docs/add-code-snippets-in-wordpress/' : ''}
					doclinkText={!(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') ? __('Read How it Works', 'nexter-extension') : ''}
					onClick={(e) => settingSavePopup(e, 'code-snippets')}
					buttonText={__('Save', 'nexter-extension')}
					footerClassName='nxp-justify-end'
				>
					<div class="nxp-tg nxp-tg--cols-1" role="group">
						<div class="nxp-tg__item">
							<div class="nxp-tg__item-label-row">
								<span class="nxp-tg__item-label nxp-body">{__('Admin Bar Info', 'nexter-extension')}</span>
							</div>
							<Toggle
								id="adminbartoggle"
								checked={enabledSettings['code-snippets']?.values?.['adminbar'] || false}
								onChange={(val)=>{
									const updatedSettings = { ...enabledSettings };
									updatedSettings['code-snippets'].values['adminbar'] = (val) ? val : false;
									setEnabledSettings(updatedSettings);
								}}
							/>	
						</div>
					</div>
				</Modal>
			}
			{!save && !(nxt_code_snippet_data?.whiteLabel?.nxt_plugin_ads == 'on' || nxt_code_snippet_data?.whiteLabel?.nxt_wdk_integration == 'on') && !noticeDismissed &&
				<div className="nxt-code-notice-bar">
					<span className="nxt-code-notice-text">
						{__('NEW! ','nexter-extension')}
						{isWDesignKitVersion2Plus() ? (
							<a href="#" className="nxt-code-notice-link" onClick={handleImportFromCloud}>
								{__('Connect to the WDesignKit Cloud','nexter-extension')}
							</a>
						) : (
							<a href="#" className="nxt-code-notice-link" onClick={() => setShowWdkPopup(true)}>
								{__('Connect to the WDesignKit Cloud','nexter-extension')}
							</a>
						)}
						{__(' and Import Ready-to-Use Code Snippets or Save Your Own to the Cloud','nexter-extension')}
					</span>
					<button className="nxt-code-notice-close" onClick={handleDismissNotice} aria-label={__('Close', 'nexter-extension')}>
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16">
							<path stroke="#666" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4L4 12M4 4l8 8"/>
						</svg>
					</button>
				</div>
			}
			{!save &&
				<All_list/>
			}
			{showWdkPopup && <WdkPopup closeModal={() => setShowWdkPopup(false)} />}
		</>
    )
}
export default SnippetHeader;