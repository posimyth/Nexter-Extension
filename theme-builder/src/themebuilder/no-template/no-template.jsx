import './no-template.scss'
import { __ } from '@wordpress/i18n';
import { nxtInstallCall } from "../../apicall";
const NoTemplate = ( { menuActive, menuActiveLabel } ) => {

    const handleNewClick = (e, type='') => {
        const builder = new window.NexterBuilder();
        let action = 'action=nexter_ext_temp_popup&nexter_nonce=' + nexter_theme_builder_config.ajax_nonce;
        builder.nxtBuilderCommon(action, true, type);
    }
    return (
        <div className="nxt-temp-not-found">
            <svg xmlns="http://www.w3.org/2000/svg" width="110" height="110" fill="none" viewBox="0 0 110 110"><path fill="#666" d="M72.344 20.456c8.485 1.366 19.99.863 26.75 5.537 6.759 4.602 8.629 14.382 6.831 23.155-1.725 8.773-7.19 16.467-11.505 25.168-4.386 8.7-7.766 18.409-14.454 20.781-6.687 2.445-16.754-2.444-27.685-.934s-22.723 9.42-31.927 8.413C11.22 101.641 4.606 91.79 3.599 81.579 2.52 71.368 6.907 60.725 9.496 51.665c2.588-9.133 3.307-16.755 6.83-22.724 3.524-5.968 9.852-10.283 16.468-12.656 6.544-2.373 13.447-2.876 19.56-1.582 6.183 1.367 11.505 4.459 19.99 5.753" opacity=".1"/><path fill="#fff" stroke="#1a1a1a" d="m67.189 22.037 17.06 4.45c5.407 5.68 8.462 11.007 9.782 18.462L81.7 92.223a6.943 6.943 0 0 1-8.47 4.966L22.384 83.928l16.98-65.109a3.91 3.91 0 0 1 4.768-2.795L59.384 20z"/><path fill="#1a1a1a" d="M73.36 97.559 21.408 84.108A7.53 7.53 0 0 1 16.1 79c-.63-2.08 1.263-4.047 3.366-3.499l49.3 12.859a1.84 1.84 0 0 1 1.317 2.245c-.835 3.203-.054 5.746 3.148 6.583zM94.47 44.77c.063.372-.396.6-.654.327a8.78 8.78 0 0 0-5.101-2.643 8.68 8.68 0 0 0-5.42 1.035.829.829 0 0 1-1.237-.731c.059-4.212-.48-8.477.46-12.567.32-1.384.819-2.753 1.666-3.895a.346.346 0 0 1 .512-.047c5.316 4.9 8.601 11.518 9.774 18.521M73.304 67.089l-2.92 3.425 16.176 13.79 2.92-3.426z"/><path fill="#1a1a1a" d="M58.361 76.12c10.39 0 18.814-8.423 18.814-18.814s-8.423-18.814-18.814-18.814-18.814 8.424-18.814 18.814S47.97 76.121 58.36 76.121"/><path fill="#fff" stroke="#1a1a1a" d="M58.36 72.358c8.313 0 15.052-6.739 15.052-15.052s-6.739-15.05-15.052-15.05-15.05 6.738-15.05 15.05 6.738 15.052 15.051 15.052"/><path fill="#1717cc" stroke="#1717cc" d="m82.255 80.255 2.603-3.053a1.583 1.583 0 0 1 2.23-.178l10.797 9.205a3.59 3.59 0 0 1 .403 5.059 3.59 3.59 0 0 1-5.058.402l-10.797-9.205a1.583 1.583 0 0 1-.178-2.23Z"/><path stroke="#1717cc" d="M64.19 51.192 52.228 63.156m11.962 0L52.228 51.192M33.747 8.895c.609.722 1.507 1.824 4.183 5.281m1.897-7.51c.18.854.429 2.136 1.105 6.066M30 14.867c.95.31 2.371.81 6.714 2.5"/></svg>

            <h3 className="nxt-temp-md-h">{__('No Templates Found', 'nexter-extension')}</h3>
            <span className="nxt-temp-sm-txt">{__('Looks like you don’t have any templates yet. Would you like to create one now?', 'nexter-extension')}</span>
            {nexter_theme_builder_config.extensioninstall != '1' ? 
                ( <button className='nxt-temp-create-button' onClick={(e) => nxtInstallCall(e,true, "nexter-extension")}>{nexter_theme_builder_config?.extensionactivate ? __('Activate Nexter Extension', 'nexter-extension') : __('Install Nexter Extension', 'nexter-extension')}</button> )
                :
                <button className='nxt-temp-create-button' onClick={(e) => handleNewClick(e, menuActive!= 'all' ? menuActive : '')}>{__('Create ', 'nexter-extension') + menuActiveLabel}</button>
            }
        </div>
    )
}

export default NoTemplate;