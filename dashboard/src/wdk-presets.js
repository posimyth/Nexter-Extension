import React, { useEffect, useState } from 'react';
import { __ } from '@wordpress/i18n';
const { select } = wp.data;
import { createRoot } from 'react-dom/client';

const {
	Button,
	Modal
} = wp.components;

const { Fragment } = wp.element;

const wdinstallCall = async (e) => {
	
    const formData = new FormData();
    formData.append('action', 'nexter_ext_plugin_install');
    formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
    formData.append('slug', 'wdesignkit');
    if(nxtext_ajax_object?.dashData?.wdkactive){
		e.target.innerHTML = __('Activating WDesignKit…', 'nexter-extension');
	}else{
		e.target.innerHTML = __('Installing WDesignKit…', 'nexter-extension');
	}
	
	try {
		const response = await fetch(nxtext_ajax_object.ajax_url, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        };

		const data = await response;

		if (data) {
			setTimeout(() => {
				e.target.innerHTML = __('Import Templates', 'nexter-extension');
			}, 2000);
			//window.location.hash = window.location.hash + '?wdesignkit=open';
			window.location.reload();
		}
	} catch (error) {
		console.error('Error in Cache :', error);
	}
}

const PresetsButton = ({ presetKey }) => {
    const [isOpen, setIsOpen] = useState(false);

    const checkIfContentIsEmpty = () => {
        const blockContent = select('core/editor').getEditedPostContent();
        return !blockContent || blockContent.trim() === '';
    };

    useEffect(() => {
        let wdkinstall = nxtext_ajax_object.dashData.wdkPlugin || false
        if (checkIfContentIsEmpty() && wdkinstall==false) {
           setIsOpen(true);
        }
    }, []);

    return (
        <Fragment>
            {isOpen && (
                <Modal title="" onRequestClose={() => setIsOpen(false)}>
                    <div id="nxt-preset-btn-wrap" className="nxt-theme-preset-btn-main-container">
						<div className="nxt-theme-preset-btn-middel-sections">
							<div className="nxt-theme-preset-btn-close-btn" >
								<Button variant="secondary" onClick={() => setIsOpen(false)}>
									<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
										<path fillRule="evenodd" clipRule="evenodd" d="M13.7071 1.70711C14.0976 1.31658 14.0976 0.683417 13.7071 0.292893C13.3166 -0.0976311 12.6834 -0.0976311 12.2929 0.292893L7 5.58579L1.70711 0.292893C1.31658 -0.0976311 0.683417 -0.0976311 0.292893 0.292893C-0.0976311 0.683417 -0.0976311 1.31658 0.292893 1.70711L5.58579 7L0.292893 12.2929C-0.0976311 12.6834 -0.0976311 13.3166 0.292893 13.7071C0.683417 14.0976 1.31658 14.0976 1.70711 13.7071L7 8.41421L12.2929 13.7071C12.6834 14.0976 13.3166 14.0976 13.7071 13.7071C14.0976 13.3166 14.0976 12.6834 13.7071 12.2929L8.41421 7L13.7071 1.70711Z" fill="white" fillOpacity="0.8"/>
									</svg>
								</Button> 
							</div>
							<div className="nxt-theme-preset-btn-text-top">{ __('Import Pre-Designed Widgets Styles for Nexter Blocks', 'nexter-extension') }</div>
							<div className="nxt-theme-preset-btn-text-bottom"></div>
							<div className="nxt-theme-preset-btn-cb-data">
								<div className="nxt-theme-preset-btn-preset-checkbox">
									<span className="nxt-theme-preset-btn-preset-checkbox-content">
										<svg width="15" height="15" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 0C2.24311 0 0 2.24311 0 5C0 7.75689 2.24311 10 5 10C7.75689 10 10 7.75689 10 5C10 2.24311 7.75689 0 5 0ZM7.79449 3.68421L4.599 6.85464C4.41103 7.04261 4.11028 7.05514 3.90977 6.86717L2.21804 5.32581C2.01754 5.13784 2.00501 4.82456 2.18045 4.62406C2.36842 4.42356 2.6817 4.41103 2.88221 4.599L4.22306 5.82707L7.0802 2.96992C7.2807 2.76942 7.59398 2.76942 7.79449 2.96992C7.99499 3.17043 7.99499 3.48371 7.79449 3.68421Z" fill="white" /></svg>
										<p className="nxt-theme-preset-btn-preset-label">
											{__('Design Quickly without starting from Scratch', 'nexter-extension')}
										</p>
								</span>
								<span className="nxt-theme-preset-btn-preset-checkbox-content">
										<svg width="15" height="15" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 0C2.24311 0 0 2.24311 0 5C0 7.75689 2.24311 10 5 10C7.75689 10 10 7.75689 10 5C10 2.24311 7.75689 0 5 0ZM7.79449 3.68421L4.599 6.85464C4.41103 7.04261 4.11028 7.05514 3.90977 6.86717L2.21804 5.32581C2.01754 5.13784 2.00501 4.82456 2.18045 4.62406C2.36842 4.42356 2.6817 4.41103 2.88221 4.599L4.22306 5.82707L7.0802 2.96992C7.2807 2.76942 7.59398 2.76942 7.79449 2.96992C7.99499 3.17043 7.99499 3.48371 7.79449 3.68421Z" fill="white" /></svg>
										<p className="nxt-theme-preset-btn-preset-label">{__('Fully Customizable for Any Style', 'nexter-extension')}
										</p>
									</span>
								</div>
								<div className="nxt-theme-preset-btn-preset-checkbox">
									<span className="nxt-theme-preset-btn-preset-checkbox-content">
										<svg width="15" height="15" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 0C2.24311 0 0 2.24311 0 5C0 7.75689 2.24311 10 5 10C7.75689 10 10 7.75689 10 5C10 2.24311 7.75689 0 5 0ZM7.79449 3.68421L4.599 6.85464C4.41103 7.04261 4.11028 7.05514 3.90977 6.86717L2.21804 5.32581C2.01754 5.13784 2.00501 4.82456 2.18045 4.62406C2.36842 4.42356 2.6817 4.41103 2.88221 4.599L4.22306 5.82707L7.0802 2.96992C7.2807 2.76942 7.59398 2.76942 7.79449 2.96992C7.99499 3.17043 7.99499 3.48371 7.79449 3.68421Z" fill="white" /></svg>
											<p className="nxt-theme-preset-btn-preset-label">											
												{__('Time-Saving and Efficient Workflow', 'nexter-extension')}
											</p>
									</span>
									<span className="nxt-theme-preset-btn-preset-checkbox-content">
										<svg width="15" height="15" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 0C2.24311 0 0 2.24311 0 5C0 7.75689 2.24311 10 5 10C7.75689 10 10 7.75689 10 5C10 2.24311 7.75689 0 5 0ZM7.79449 3.68421L4.599 6.85464C4.41103 7.04261 4.11028 7.05514 3.90977 6.86717L2.21804 5.32581C2.01754 5.13784 2.00501 4.82456 2.18045 4.62406C2.36842 4.42356 2.6817 4.41103 2.88221 4.599L4.22306 5.82707L7.0802 2.96992C7.2807 2.76942 7.59398 2.76942 7.79449 2.96992C7.99499 3.17043 7.99499 3.48371 7.79449 3.68421Z" fill="white" /> </svg>
										<p className="nxt-theme-preset-btn-preset-label">
											{__('Explore Versatile Layout Options', 'nexter-extension')}
										</p>
									</span>
								</div>
							</div>
							<div className="nxt-theme-preset-btn-preset-enable">
								<div className="nxt-theme-preset-btn-pink-btn nxt-theme-preset-btn-install">
									<span className="nxt-preset-btn-enable-text">
										<Button variant="secondary" className='nxt-theme-preset-btn-enable-preset' onClick={wdinstallCall}>
											{__('Enable Presets', 'nexter-extension')}
										</Button>
									</span>
									<div className="nxt-theme-preset-btn-publish-loader">
										<div className="nxt-theme-preset-btn-loader-circle"></div>
									</div>
								</div>
							</div>
						</div>
						<div className="nxt-theme-preset-btn-image-sections"></div>
					</div>
                </Modal>
            )}
        </Fragment>
    );
};
(function( window, wp ) {
    // Check whitelabel condition once before subscribing
    const whiteLabel = nxtext_ajax_object?.dashData?.whiteLabel || {};
    const shouldShow = (nxtext_ajax_object?.dashData?.tpgbinstall || nxtext_ajax_object?.dashData?.extensioninstall) && !((nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && whiteLabel?.nxt_wdk_integration == 'on');
    
    // Only subscribe if we should show the popup
    if (shouldShow) {
        return;
    }

    let popupCreated = false;
    
    wp.data.subscribe(function () {
        // Early return if popup already created
        if (popupCreated) {
            return;
        }
        
        setTimeout(() => {
            const headerToolBar = document.querySelector("#nxt-wdk-preset");
            if(!headerToolBar && !popupCreated){
                popupCreated = true;
                openModalPopup();
            }
        }, 20);
    });

    function openModalPopup() {
        const modalContainer = document.createElement('div');
        modalContainer.id = "nxt-wdk-preset";
        document.body.appendChild(modalContainer);

        const root = createRoot(modalContainer);
        root.render(<PresetsButton />);
    }
})(window, wp);