import './wdk-popup.css';
import { __ } from '@wordpress/i18n';
import { useState, useEffect } from 'react';
const {
    Button
} = wp.components;


const WdkPopup = (props) => {
    const [activeIndex, setActiveIndex] = useState(0);

    const wdinstallCall = async (e) => {
        // One request per click; a double click must not start a second install.
        const btn = e?.target;
        if (btn?.dataset?.nxtBusy) { return; }
        const btnLabel = btn?.innerHTML;
        if (btn) { btn.dataset.nxtBusy = '1'; }
        const formData = new FormData();
        formData.append('action', 'nexter_ext_plugin_install');
        formData.append('nexter_nonce', nexter_admin_config.ajax_nonce);
        formData.append('slug', 'wdesignkit');
        
        if(nxtext_ajax_object?.dashData?.wdkactive){
            e.target.innerHTML = __('Activating WDesignKit', 'nexter-extension');
        }else{
            e.target.innerHTML = __('Installing WDesignKit', 'nexter-extension');
        }

        try {
            const response = await fetch(nexter_admin_config.ajaxurl, {
                method: 'POST',
                body: formData,
            });
    
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            };
    
            const data = await response.json().catch(() => null);

            if (!data || data.success === false || data.Success === false) {
                if (btn) { delete btn.dataset.nxtBusy; btn.innerHTML = btnLabel; }
                window.alert(data?.data?.content || __('Could not install the plugin. Please install it manually from WordPress.org.', 'nexter-extension'));
                return;
            }
            if (data) {
                setTimeout(() => {
                    // e.target.innerHTML = __('Save to Cloud', 'nexter-extension');
                    props.closeModal();
                }, 2000);
                localStorage.setItem('wdkitpluginInstalled', 'true');
                window.location.reload();
            }
        } catch (error) {
            if (btn) { delete btn.dataset.nxtBusy; btn.innerHTML = btnLabel; }
            console.error('Error in Cache :', error);
        }
    }

    const wdkit_poup_accordian = [
        { question: __('Why Do I Need to Install WDesignKit Plugin?', 'nexter-extension'), answer: __('The Nexter Extension’s Code Snippets feature lets you write and manage your own custom code, but with WDesignKit, you also get access to a library of ready-made snippets. We have kept it as a separate plugin so your custom code stays safe and organized. It works seamlessly with Nexter and won’t affect performance. The best part? It comes completely free with Nexter, giving you more power out of the box.', 'nexter-extension') },
        { question: __('Do I Have to Pay for Snippets?', 'nexter-extension'), answer: __('Not at all! All WDesignKit snippets are 100% free for Nexter users. You can instantly explore, import, and customize pre-built snippets, without paying anything extra.', 'nexter-extension') },
    ];

    const WdkAccordian = (index) => {
        setActiveIndex(activeIndex === index ? null : index);

    };

    // Close popup on Escape key
    useEffect(() => {
        const handleEscapeKey = (e) => {
            if (e.key === 'Escape') {
                props.closeModal();
            }
        };
        document.addEventListener('keydown', handleEscapeKey);
        return () => {
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [props]);

    const checkSVG = <svg xmlns="http://www.w3.org/2000/svg" width="11" height="12" fill="none" viewBox="0 0 11 10"><path fill="#020202" d="M5.5 0a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm1.767 3.47L4.875 5.868 3.712 4.705a.417.417 0 0 0-.59.59L4.58 6.753a.417.417 0 0 0 .59 0l2.687-2.695a.417.417 0 0 0-.59-.588Z"/></svg>;

    return (
        <div className="nxt-cs-overlay" onClick={props.closeModal}>
            <div className="nxt-cs-btn-main-container" onClick={(e) => e.stopPropagation()} >
                <div className="nxt-cs-btn-middel-sections">
                    <Button onClick={props.closeModal} className={'nxt-cs-btn-close-btn'}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path fill="gray" d="M15.393 3.725a.625.625 0 1 1 .883.884L10.885 10l5.391 5.392.044.047a.625.625 0 0 1-.88.88l-.047-.044L10 10.884 4.61 16.275a.625.625 0 0 1-.884-.883L9.117 10 3.726 4.609a.625.625 0 1 1 .884-.884L10 9.116l5.392-5.391Z"/></svg>
                    </Button>
                    <div className="nxt-cs-btn-text-top"> {__('Import Pre-Made Code Snippets for Nexter Extension', 'nexter-extension')} </div>
                    <div className="nxt-cs-btn-cb-data">
                        <div className="nxt-cs-btn-cs-checkbox">
                            <span className="nxt-cs-btn-cs-checkbox-content">
                                {checkSVG}
                                <p className="nxt-cs-btn-cs-label">
                                    {__('Add functionalities instantly without writing code from scratch', 'nexter-extension')}
                                </p>
                            </span>
                            <span className="nxt-cs-btn-cs-checkbox-content">
                                {checkSVG}
                                <p className="nxt-cs-btn-cs-label">
                                    {__('Fully editable to match your needs', 'nexter-extension')}
                                </p>
                            </span>
                        </div>
                        <div className="nxt-cs-btn-cs-checkbox">
                            <span className="nxt-cs-btn-cs-checkbox-content">
                                {checkSVG}
                                <p className="nxt-cs-btn-cs-label">
                                    {__('Save time with ready-to-use snippets', 'nexter-extension')}
                                </p>
                            </span>
                            <span className="nxt-cs-btn-cs-checkbox-content">
                                {checkSVG}
                                <p className="nxt-cs-btn-cs-label">
                                    {__('Explore multiple use cases and conditions', 'nexter-extension')}
                                </p>
                            </span>
                        </div>
                    </div>
                    <div className="nxt-cs-btn-cs-enable">
                        <span className="nxt-cs-btn-enable-text">
                            <Button className='nxt-cs-btn-pink-btn nxt-cs-btn-install' onClick={(e) => wdinstallCall(e)}>
                                {nxtext_ajax_object?.dashData?.wdkactive ? __('Activate WDesignKit', 'nexter-extension') : __('Install WDesignKit', 'nexter-extension')}
                            </Button>
                            <div className="nxt-cs-btn-publish-loader">
                                <div className="nxt-cs-btn-loader-circle"></div>
                            </div>
                        </span>
                         {/* <a className='nxt-learn-more' href='https://wdesignkit.com/?utm_source=wpbackend&utm_medium=banner&utm_campaign=nextersettings' target='_blank' rel="noopener noreferrer">{__('Design from Scratch', 'nexter-extension')}</a> */}
                    </div>
                </div>
                <div className="nxt-popup-accordion">
                    {wdkit_poup_accordian.map((item, index) => (
                        <div key={index} className="nxt-accordion-item">
                            <div className={`nxt-accordio-content ${activeIndex === index ? "nxt-content-opan" : ""}`} onClick={() => WdkAccordian(index)}>
                                <div className="nxt-accd-qui">{item.question}</div>
                                <div>
                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        {activeIndex !== index && (<path d="M10 4.16675V15.8334" stroke="#020202" strokeWidth="1.66667" strokeLinecap="round" strokeLinejoin="round" />)}
                                        <path d="M4.16797 10H15.8346" stroke="#020202" strokeWidth="1.66667" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                            </div>
                            <div className={`nxt-accd-ans ${activeIndex === index ? "opan-accordion" : ""}`}>{item.answer}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default WdkPopup;