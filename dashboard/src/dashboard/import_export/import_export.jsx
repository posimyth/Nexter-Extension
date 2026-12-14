import { useState, useRef } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import ProNotice from '../pro-model/pro-notice'
import { Alert, FilePick } from '../../components/nx-controls';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import { NxIcon } from '../../components/nx-ui-icons';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import { iconFor } from '../../components/nx-icons';
var activateTheme = nxtext_ajax_object?.dashData?.nexterThemeActive || false;

var import_export_list = [];

// White-label brand name for user-facing copy (falls back to "Nexter" on non-white-labeled sites).
const nxtIeBrand = ( nxtext_ajax_object?.dashData?.whiteLabelData?.brandname ) || 'Nexter';

// Always push 'extension-import-export'
if(nxtext_ajax_object?.dashData?.extensioninstall){
if (activateTheme) {
    import_export_list.push({
        key: 'customizer-import-export',
        name: __('Import/Export Theme Customizer', 'nexter-extension'),
        crd_desc: sprintf( /* translators: %s: brand name */ __('Easily import or export %s Theme Customizer settings to use across different sites.', 'nexter-extension'), nxtIeBrand ),
        popDesc: sprintf( /* translators: %s: brand name */ __('Easily import or export %s Theme Customizer settings to use across different sites.', 'nexter-extension'), nxtIeBrand ),
        read_link: "https://nexterwp.com/docs/import-export-nexter-theme-customizer-settings/",
        formField: { key: 'customizer-import-export', label: __('Import/Export Theme Customizer', 'nexter-extension') },
    });
}
    import_export_list.push({
        key: 'extension-import-export',
        name: __('Import/Export Extension Settings', 'nexter-extension'),
        crd_desc: sprintf( /* translators: %s: brand name */ __('Easily import or export %s Extension settings to use across different sites.', 'nexter-extension'), nxtIeBrand ),
        popDesc: sprintf( /* translators: %s: brand name */ __('Easily import or export %s Extension settings to use across different sites.', 'nexter-extension'), nxtIeBrand ),
        read_link: "https://nexterwp.com/docs/import-export-nexter-extension-settings/",
        formField: { key: 'extension-import-export', label: __('Import/Export Extension Settings', 'nexter-extension') },
        isPro : true,
    });
}
/* What differs between the two transfer panels. */
const TRANSFER = {
    'customizer-import-export': {
        exportLabel: __('Export Customizer Settings', 'nexter-extension'),
        importLabel: __('Import Customizer Settings', 'nexter-extension'),
        exportAction: 'nxt_customizer_export_action',
        exportValue: 'nxt_export_cust',
        exportNonce: 'nexter_export_cust_nonce',
        importType: 'nxt_import_cust',
    },
    'extension-import-export': {
        exportLabel: __('Export Extension Settings', 'nexter-extension'),
        importLabel: __('Import Extension Settings', 'nexter-extension'),
        exportAction: 'nxt_extension_export_action',
        exportValue: 'nxt_export_ext',
        exportNonce: 'nexter_export_ext_nonce',
        importType: 'nxt_import_ext',
    },
};

const CodeOptions = () => {

    const [customizerFile, setcustomizerFile] = useState(null);
    const [fileName, setFileName] = useState('--Choose File--');

    const [extType, setExtType] = useState('');
    const [isPopupVisible, setIsPopupVisible] = useState(false);
    const [isPopupProVisible, setIsPopupProVisible] = useState(false);
    const [popupData, setPopupData] = useState(null);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [isProcess, setProcess] = useState('');
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setcustomizerFile(file)
        setFileName(file ? file.name : '--Choose File--');
    };

    const nxtImportData = (e, type) => {
        e.preventDefault();

        if (!type || !customizerFile) {
            setMessage(__('Please select a file to import.', 'nexter-extension'));
            setIsError(true);
            return;
        }

        const formData = new FormData();
        if(type==='nxt_import_ext'){
            formData.append('action', 'nxt_import_extension_data');
            formData.append('nexter_import_ext_nonce', nxtext_ajax_object?.ajax_nonce); // nonce field
        }else{
            formData.append('action', 'nxt_import_customizer_data');
            formData.append('nexter_import_cust_nonce', nxtext_ajax_object?.ajax_nonce); // nonce field
        }
        formData.append('nxt_import_file', customizerFile);
        

        setMessage('');
        setIsError(false);
        setProcess('Importing')
        fetch(nxtext_ajax_object?.ajax_url, {
            method: 'POST',
            body: formData,
        })
        .then(res => res.json())
        .then(response => {
            if (response.success) {
                setMessage(response.data || __('Import successful!', 'nexter-extension'));
                setIsError(false);
                setcustomizerFile(null); // optional: reset file input
                setFileName('--Choose File--');
                if (fileInputRef.current) fileInputRef.current.value = '';
                setProcess('Imported')
                setTimeout(() => {
                    setMessage('');
                    setProcess('Import')
                }, 2500);
            } else {
                setMessage(response.data || __('Import failed.', 'nexter-extension'));
                setIsError(true);
                setProcess('Import')
            }
        })
        .catch(() => {
            setMessage(__('An error occurred during import.', 'nexter-extension'));
            setIsError(true);
            setProcess('Import')
        });
    };
   
    const handleOpenPopup = (data) => {
        setcustomizerFile(null);
        setFileName('--Choose File--');
        setMessage('');
        setIsError(false);
        setProcess('');
        setExtType(data.key)
        setPopupData(data);
        setIsPopupVisible(true);
    };

    const handleClosePopup = () => {
        setIsPopupVisible(false);
        setPopupData(null);
    };


    /* One transfer panel: export as a download, import as a file and a
       button. Both act at once, so the panel has no Save. */
    const renderTransfer = (t) => t && (
        <div className="nxt_panel_stack">
            <NxPanelGroup title={__('Export', 'nexter-extension')}>
                <NxPanelRow
                    label={t.exportLabel}
                    description={__('Downloads a .json file you can import on another site.', 'nexter-extension')}
                    control={
                        <form method="post">
                            <input type="hidden" name={t.exportAction} value={t.exportValue} />
                            <input type="hidden" id={t.exportNonce} name={t.exportNonce} value={nxtext_ajax_object?.ajax_nonce} />
                            <button type="submit" className="nx-btn nx-btn--secondary nx-btn--sm">
                                <NxIcon.download size={16} />
                                {__('Export', 'nexter-extension')}
                            </button>
                        </form>
                    }
                />
            </NxPanelGroup>
            <NxPanelGroup title={__('Import', 'nexter-extension')}>
                <form onSubmit={(e) => nxtImportData(e, t.importType)} encType="multipart/form-data">
                    <NxPanelRow
                        label={t.importLabel}
                        description={__('Replaces the current settings with the ones in the file.', 'nexter-extension')}
                        stacked
                    >
                        <input
                            type="file"
                            id="nxt-import-file"
                            name="nxt_import_file"
                            accept=".json,application/json"
                            hidden
                            onChange={(e) => handleFileChange(e)}
                            ref={fileInputRef}
                        />
                        <FilePick
                            id="nxt-import-file-pick"
                            filename={customizerFile ? fileName : ''}
                            placeholder={__('Choose a .json file', 'nexter-extension')}
                            onPick={() => fileInputRef.current && fileInputRef.current.click()}
                        />
                        <button
                            type="submit"
                            className={'nx-btn nx-btn--primary nx-btn--sm nxt_block_btn' + (isProcess === 'Importing' ? ' nx-btn--loading' : '')}
                            disabled={!customizerFile || isProcess === 'Importing'}
                        >
                            {isProcess === 'Importing'
                                ? __('Importing…', 'nexter-extension')
                                : isProcess === 'Imported' ? __('Imported', 'nexter-extension') : __('Import', 'nexter-extension')}
                        </button>
                    </NxPanelRow>
                </form>
            </NxPanelGroup>
            {message && <Alert variant={isError ? 'error' : 'success'}>{message}</Alert>}
        </div>
    );

    return (
        <NxPage title={ __( 'Import/Export Data', 'nexter-extension' ) }>
            <NxFeatureGrid>
                {import_export_list.map((item) => (
                    <NxFeatureCard
                        key={item.key}
                        icon={iconFor(item.key)}
                        title={item.name}
                        description={item.crd_desc}
                        isEnabled={true}
                        /* Nothing here is switched on or off - each card is a
                           way in to a transfer, so the switch is left out. */
                        hideSwitch
                        onSettingsClick={() => { if (!nxtext_ajax_object.pro && item.isPro) { setIsPopupProVisible(prev => !prev)}else{ handleOpenPopup(item) } }}
                        docsHref={(item.read_link && !((nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on')) ? item.read_link : ''}
                        docsLabel={__('Read Docs', 'nexter-extension')}
                        badge={__( "NEW", 'nexter-extension' )}
                        planLabel={!nxtext_ajax_object.pro && item.isPro ? __('PRO', 'nexter-extension') : ''}
                    />
                ))
                }
            </NxFeatureGrid>
            {isPopupVisible &&
                <Modal
                    open={isPopupVisible}
                    title={popupData.name}
                    byline={popupData.popDesc}
                    onClose={handleClosePopup}
                    footer={
                        <NxPanelFooter
                            docHref={((nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') ? '' : popupData.read_link}
                            docLabel={__('Read How it Works', 'nexter-extension')}
                        />
                    }
                >
                    {renderTransfer(TRANSFER[popupData.key])}
                </Modal>
            }
            {isPopupProVisible &&
                <ProNotice isPopupVisible={isPopupProVisible} setIsPopupVisible={setIsPopupProVisible} />
            }
        </NxPage>
    )
}


export default CodeOptions;