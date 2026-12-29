import React, { useState } from 'react';
import { nxtdash_fetch_api, appendFormData } from '../../apicall';
import { __ } from '@wordpress/i18n';
import { Container, Button, FileUpload } from 'nexter-ui-component';
import { Checkbox, Field, Input, Textarea } from '../../components/nx-controls';
import NxPage from '../../components/nx-page';
import NxUpsell from '../../components/nx-upsell';
import { NxTabs } from '../../components/nx-form';

const MIME_BY_EXT = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    avif: 'image/avif',
};

function mediaFileFromUrl(url, id = '') {
    const pathname = String(url).split('?')[0].split('#')[0];
    const name = decodeURIComponent(pathname.split('/').pop() || 'file');
    const ext = (name.includes('.') ? name.split('.').pop() : '').toLowerCase();
    return {
        url,
        id,
        name,
        type: MIME_BY_EXT[ext] || '',
    };
}

const Whitelabel = () => {
    const data = nxtext_ajax_object?.dashData?.whiteLabel || {};
    const [fields, setFields] = useState({
        brand_name: data?.brand_name || '',
        theme_name: data?.theme_name || '',
        theme_desc: data?.theme_desc || '',
        author_name: data?.author_name || '',
        author_uri: data?.author_uri || '',
        theme_logo: data?.theme_logo || '',
        theme_logo_id: data?.theme_logo_id || '',
        theme_screenshot: data?.theme_screenshot || '',
        theme_screenshot_id: data?.theme_screenshot_id || '',
        nxt_free_plugin_name: data?.nxt_free_plugin_name || '',
        nxt_pro_plugin_name: data?.nxt_pro_plugin_name || '',
        nxt_free_plugin_desc: data?.nxt_free_plugin_desc || '',
        nxt_pro_plugin_desc: data?.nxt_pro_plugin_desc || '',
        tpgb_plugin_name: data?.tpgb_plugin_name || '',
        tpgb_plugin_desc: data?.tpgb_plugin_desc || '',
        tpgb_author_name: data?.tpgb_author_name || '',
        tpgb_author_uri: data?.tpgb_author_uri || '',
        tpgb_plus_logo: data?.tpgb_plus_logo || '',
        tpgb_free_plugin_name: data?.tpgb_free_plugin_name || '',
        tpgb_free_plugin_desc: data?.tpgb_free_plugin_desc || '',
        tpgb_free_author_name: data?.tpgb_free_author_name || '',
        tpgb_free_author_uri: data?.tpgb_free_author_uri || '',
        tpgb_hidden_label: data?.tpgb_hidden_label || '',
        nxt_hidden_label: data?.nxt_hidden_label || '',
        nxt_help_link : data?.nxt_help_link || 'hidden',
        nxt_plugin_news : data?.nxt_plugin_news || 'hidden',
        nxt_plugin_ads : data?.nxt_plugin_ads || 'hidden',
        nxt_template_tab : data?.nxt_template_tab || 'hidden',
        nxt_licence_tab : data?.nxt_licence_tab || 'hidden',
        nxt_rollback_tab : data?.nxt_rollback_tab || 'hidden',
        nxt_wdk_integration : data?.nxt_wdk_integration || 'hidden',
    });

    const [activeTab, setActiveTab] = useState((nxtext_ajax_object?.dashData?.tpgbinstall ? 'blocks' :  (nxtext_ajax_object?.dashData?.extensioninstall ? 'extensions' : (nxtext_ajax_object?.dashData?.nexterThemeActive ? 'theme' : 'general'))));
    const [errors, setErrors] = useState({});

    const check_box = [
        { text: __('Hide all Help Links?' , 'nexter-extension'), key: 'nxt_help_link' },
        { text: __('Hide all Plugin Updates related News?', 'nexter-extension'), key: 'nxt_plugin_news' },
        { text: __('Hide Our Recommended plugin Ads?', 'nexter-extension'), key: 'nxt_plugin_ads' },
        { text: __('Hide Starter Templates Tab?', 'nexter-extension'), key: 'nxt_template_tab' },
        { text: __('Hide Licence Key Tab?', 'nexter-extension'), key: 'nxt_licence_tab' },
        { text: __('Hide Plugin RollBack Tab?', 'nexter-extension'), key: 'nxt_rollback_tab' },
        { text: __('Hide WDesignKit Integration for Templates, Presets, Code Snippets & Cloud Storage', 'nexter-extension'), key: 'nxt_wdk_integration' },
    ];

    const validateFields = () => {
        const newErrors = {};
        const maxLengths = {
            brand_name: 50,
            theme_name: 50,
            theme_desc: 250,
            author_name: 50,
            author_uri: 50,
            nxt_free_plugin_name: 50,
            nxt_pro_plugin_name: 50,
            nxt_free_plugin_desc: 150,
            nxt_pro_plugin_desc: 150,
            tpgb_free_plugin_name: 50,
            tpgb_free_plugin_desc: 150,
            tpgb_free_author_name: 50,
            tpgb_plugin_name: 50,
            tpgb_plugin_desc: 150,
            tpgb_author_name: 50,
            tpgb_author_uri: 50,
            tpgb_free_author_uri: 50
        };
        
        const validationMessages = {
            brand_name: __('Please keep the character under 50 characters', 'nexter-extension'),
            theme_name: __('Please keep the character under 50 characters', 'nexter-extension'),
            theme_desc: __('Please keep the character under 250 characters', 'nexter-extension'),
            author_name: __('Please keep the character under 50 characters', 'nexter-extension'),
            author_uri: __('Please enter a valid URL', 'nexter-extension'),
            nxt_free_plugin_name: __('Please keep the character 50 characters', 'nexter-extension'),
            nxt_pro_plugin_name: __('Please keep the character 50 characters', 'nexter-extension'),
            nxt_free_plugin_desc: __('Please keep the character under 150 characters', 'nexter-extension'),
            nxt_pro_plugin_desc: __('Please keep the character under 150 characters', 'nexter-extension'),
            tpgb_free_plugin_name: __('Please keep the character 50 characters', 'nexter-extension'),
            tpgb_free_plugin_desc: __('Please keep the character under 150 characters', 'nexter-extension'),
            tpgb_free_author_name: __('Please keep the character under 50 characters', 'nexter-extension'),
            tpgb_plugin_name: __('Please keep the character 50 characters', 'nexter-extension'),
            tpgb_plugin_desc: __('Please keep the character under 150 characters', 'nexter-extension'),
            tpgb_author_name: __('Please keep the character under 50 characters', 'nexter-extension'),
            tpgb_author_uri: __('Please enter a valid URL', 'nexter-extension'),
            tpgb_free_author_uri: __('Please enter a valid URL', 'nexter-extension'),
        };
    
        const urlRegex = /^(https?:\/\/)?[\w\-]+(\.[\w\-]+)+[/#?]?.*$/;
    
        Object.keys(maxLengths).forEach((key) => {
            if (fields[key].length > maxLengths[key] || 
               ((key === 'author_uri' || key === 'tpgb_author_uri' || key === 'tpgb_free_author_uri') && fields[key].trim() !== '' && !urlRegex.test(fields[key]))) {
                newErrors[key] = validationMessages[key];
            }
        });
    
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return false;
        }
    
        setErrors({});
        return true;
    };

    const handleFieldChange = (key, value) => {
        setFields((prevFields) => ({
                ...prevFields,
                [key]: value,
            }));
        };

    const handleUpdate = async (e) => {
        e.preventDefault();

        if (!validateFields()) return;

        e.target.innerHTML = __('Saving…', 'nexter-extension');

        // Initialize variables safely
        let formData = null;
        let tpgb_form = null;
        let theme_form = null;
        let response = null;
        let tpgb_response = null;
        let theme_response = null;
        let data = null;
        let tpgb_data = null;
        let theme_data = null;

        try {
            // ---- Nexter Form Data ----
            if (nxtext_ajax_object.tpgb_pro || nxtext_ajax_object.pro) {
                formData = new FormData();
                formData.append('action', 'nexter_ext_save_data');
                formData.append('extension_type', 'white-label');
                formData.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
                formData.append('wpWLSet', JSON.stringify(fields));

                response = await nxtdash_fetch_api(formData);
                data = await response;
            }

            if (nxtext_ajax_object?.dashData?.nexterThemeActive) {
                theme_form = new FormData();
                theme_form.append('action', 'nexter_theme_white_label_save');
                theme_form.append('nexter_nonce', nxtext_ajax_object.ajax_nonce);
                theme_form.append('options', JSON.stringify(fields));

                theme_response = await nxtdash_fetch_api(theme_form);
                theme_data = await theme_response;
            }

            // ---- TPG Blocks Form Data ----
            if (nxtext_ajax_object.tpgb_pro || nxtext_ajax_object.pro) {
                tpgb_form = new FormData();
                const tpgb_formData = {
                    action: 'tpgb_white_label_save',
                    'submit-key': 'Save',
                    fields: JSON.stringify(fields),
                    nonce_tpgb_white_label: nxtext_ajax_object.ajax_nonce,
                };
                appendFormData(tpgb_form, tpgb_formData);

                tpgb_response = await nxtdash_fetch_api(tpgb_form);
                tpgb_data = await tpgb_response;
            }

            // ---- Handle Results ----
            const success =
            (data && data.success) ||
            (theme_data && (theme_data.success || theme_data.success)) ||
            (tpgb_data && (tpgb_data.success || tpgb_data.Success));

            e.target.innerHTML = success ? __('Done', 'nexter-extension') : __('Save failed', 'nexter-extension');
            if (success) {
                setTimeout(() => (e.target.innerHTML = __('Save', 'nexter-extension')), 1000);
                window.location.reload();
            } else {
                setTimeout(() => (e.target.innerHTML = __('Save', 'nexter-extension')), 1500);
            }
        } catch (error) {
            e.target.innerHTML = __('Error', 'nexter-extension');
            setTimeout(() => (e.target.innerHTML = __('Save', 'nexter-extension')), 1500);
        }
    };

    var ext_fieldArr = [
        {
            key: 'nxt_free_plugin_name',
            label: __('Plugin Name (Free Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Plugin Name', 'nexter-extension'),
        },
        {
            key: 'nxt_pro_plugin_name',
            label: __('Plugin Name (Pro Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Plugin Name', 'nexter-extension'),
        },
        {
            key: 'nxt_free_plugin_desc',
            label: __('Plugin Description (Free Version)', 'nexter-extension'),
            field: 'textarea',
            placeholder: __('Enter Plugin Description', 'nexter-extension'),
        },
        {
            key: 'nxt_pro_plugin_desc',
            label: __('Plugin Description (Pro Version)', 'nexter-extension'),
            field: 'textarea',
            placeholder: __('Enter Plugin Description', 'nexter-extension'),
        },
        {
            key: 'author_name',
            label: __('Developer / Agency', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Developer Name', 'nexter-extension'),
        },
        {
            key: 'author_uri',
            label: __('Website URL (Pro Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Website URL', 'nexter-extension'),
        },
    ];

    var theme_fieldArr = [
        {
            key: 'theme_name',
            label: __('Theme Name', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Theme Name', 'nexter-extension'),
        },
        {
            key: 'theme_desc',
            label: __('Theme Description', 'nexter-extension'),
            field: 'textarea',
            placeholder: __('Enter Theme Description', 'nexter-extension'),
        },
        {
            key: 'author_name',
            label: __('Developer / Agency', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Developer Name', 'nexter-extension'),
        },
        {
            key: 'theme_screenshot',
            label: __('Theme Screenshot', 'nexter-extension'),
            field: 'file',
        },
    ];

    var general_fieldArr = [
        {
            key: 'brand_name',
            label: __('Brand Name', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Brand Name', 'nexter-extension'),
        },
        {
            key: 'theme_logo',
            label: __('Upload Logo / Icon', 'nexter-extension'),
            field: 'file',
        },
    ];

    var blocks_fieldArr = [
        {
            key: 'tpgb_plugin_name',
            label: __('Plugin Name (Pro Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Plugin Name', 'nexter-extension'),
        },
        {
            key: 'tpgb_plugin_desc',
            label: __('Plugin Description (Pro Version)', 'nexter-extension'),
            field: 'textarea',
            placeholder: __('Enter Plugin Description', 'nexter-extension'),
        },
        {
            key: 'tpgb_author_name',
            label: __('Developer / Agency (Pro Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Developer Name', 'nexter-extension'),
        },
        {
            key: 'tpgb_author_uri',
            label: __('Website URL (Pro Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Web URL', 'nexter-extension'),
        },
        /* {
            key: 'tpgb_plus_logo',
            label: __('Upload Logo / Icon', 'nexter-extension'),
            field: 'file',
        }, */
        {
            key: 'tpgb_free_plugin_name',
            label: __('Plugin Name (Free Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Plugin Name', 'nexter-extension'),
        },
        {
            key: 'tpgb_free_plugin_desc',
            label: __('Plugin Description (Free Version)', 'nexter-extension'),
            field: 'textarea',
            placeholder: __('Enter Plugin Description', 'nexter-extension'),
        },
        {
            key: 'tpgb_free_author_name',
            label: __('Developer / Agency (Free Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Developer Name', 'nexter-extension'),
        },
        {
            key: 'tpgb_free_author_uri',
            label: __('Website URL (Free Version)', 'nexter-extension'),
            field: 'text',
            placeholder: __('Enter Website URL', 'nexter-extension'),
        },
    ];

    const nxtreImg = (key) => {
        if (fields[key]) {
            let updatedSettings = { ...fields };
            updatedSettings[key] = '';
            updatedSettings[key+'_id'] = '';
            setFields(updatedSettings); 
        }
    };    

    /* The prompt over a tab the current plan does not cover. Blocks is sold
       separately from the Extension, so each names its own plan. */
    const upsell = (product) => (
        <NxUpsell
            title={__('White Label is a PRO feature', 'nexter-extension')}
            description={__('Replace the Nexter name, logo and links with your own, so the dashboard carries your brand for your clients.', 'nexter-extension')}
            plan={'blocks' === product
                ? __('Nexter Blocks PRO · Unlimited Sites', 'nexter-extension')
                : __('Nexter PRO · Unlimited Sites', 'nexter-extension')}
            features={[
                __('Your brand name, logo and links', 'nexter-extension'),
                __('Better Performance & Security', 'nexter-extension'),
                __('50+ Extension Feature', 'nexter-extension'),
            ]}
            ctaLabel={__('Upgrade Now', 'nexter-extension')}
            ctaHref="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nextersettings"
            ctaIcon={<img src={nxtext_ajax_object.nxtex_url + 'assets/svg/premium_icon.svg'} alt="" draggable={false} width={18} height={18} />}
            note={__("Use Code 'FIRST20' for FLAT 20%. (Offer applicable for 1st time only)", 'nexter-extension')}
        />
    );

    return (
        <NxPage
            narrow
            title={__('White Label', 'nexter-extension')}
            actions={
                <>
                    {!(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') &&
                        <a className="nx-link" target="_blank" rel="noopener noreferrer" href={'https://nexterwp.com/docs/white-label-nexter-with-your-brand-name/?utm_source=wpbackend&utm_medium=admin&utm_campaign=whitelabelpage'}>{__('Learn how it works', 'nexter-extension')}</a>
                    }
                    { ((nxtext_ajax_object.dashData.activePlan) || (nxtext_ajax_object.dashData.tpgb_activePlan)) &&
                        <button type="button" className="nx-btn nx-btn--primary nx-btn--sm" onClick={handleUpdate}>{__('Save settings', 'nexter-extension')}</button>
                    }
                </>
            }
            head={
                /* One tab per product being branded. The head, so it stays put
                   while a long form scrolls under it. */
                <div className="nxt_wl_tabs_row">
                    <NxTabs
                        variant="pill"
                        ariaLabel={__('Product to brand', 'nexter-extension')}
                        value={activeTab}
                        onChange={setActiveTab}
                        options={[
                            nxtext_ajax_object.dashData.nexterBlock && { value: 'blocks', label: 'Nexter Blocks' },
                            nxtext_ajax_object.dashData.extensioninstall && { value: 'extensions', label: 'Nexter Extensions' },
                            nxtext_ajax_object.dashData.nexterThemeActive && { value: 'theme', label: 'Nexter Theme' },
                            (nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && { value: 'general', label: 'General' },
                        ].filter(Boolean)}
                    />
                </div>
            }
        >
            {activeTab === 'blocks' &&
                <Container gap="xl" containerType="flex" direction="column" align="start" className="nxp-bg-default nxp-p-20 nxp-rounded-md nxp-relative">
                    <Container className="nxp-w-full" containerType="grid" cols={1} gap="20">
                        {blocks_fieldArr.map((objField) => (
                            <Container.Item colSpan={1} key={objField.key}>
                                <Field label={objField.label} htmlFor={objField.key} error={errors[objField.key]}>
                                    {objField.field === 'text' && <Input type="text" placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'textarea' && <Textarea placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'file' && <FileUpload accept="image/png, image/jpeg, image/gif, image/webp" onChange={(e) => {e[0] ? handleFieldChange(objField.key, e[0].url) : nxtreImg(objField.key);
                                        setTimeout(()=>{
                                            e[0] ? handleFieldChange(objField.key+'_id', e[0].id) : '';
                                        }, 1)}} error={errors[objField.key] ? errors[objField.key] : ''} value={fields[objField.key] ? [mediaFileFromUrl(fields[objField.key], fields[objField.key + '_id'])] : []} wpMedia={true} wpMediaTitle={__('Select Media', 'nexter-extension')} wpMediaButton={__('Use this media', 'nexter-extension')} wpMediaType="image" wpMediaText={__('Media Library', 'nexter-extension')} dropText={__('Drag and drop to upload your super awesome icon/logo', 'nexter-extension')} showPreview={true} />}
                                </Field>
                            </Container.Item>
                        ))}
                        <input type="hidden" name="tpgb_plus_logo" id="tpgb_plus_logo" value={ fields['tpgb_plus_logo'] }/>
                    </Container>
                    { !((nxtext_ajax_object.pro && nxtext_ajax_object.tpgb_pro == undefined && nxtext_ajax_object.dashData.activePlan) || (nxtext_ajax_object.tpgb_pro == "1" && nxtext_ajax_object?.dashData?.tpgb_activePlan)) && upsell( 'blocks' )}
                </Container>
            }

            {activeTab === 'extensions' &&
                <Container gap="xl" containerType="flex" direction="column" align="start" className="nxp-bg-default nxp-p-20 nxp-rounded-md nxp-relative">
                    <Container className="nxp-w-full" containerType="grid" cols={{ lg: 2, md: 1, sm: 1 }} gap="20" grid={2}>
                        {ext_fieldArr.map((objField) => (
                            <>
                            <Container.Item colSpan={objField.field === 'textarea' ? 'full' : 1} key={objField.key}>
                                <Field label={objField.label} htmlFor={objField.key} error={errors[objField.key]}>
                                    {objField.field === 'text' && <Input type="text" placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'textarea' && <Textarea placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                </Field>
                                </Container.Item>
                            </>
                        ))}
                    </Container>
                    { (!nxtext_ajax_object.dashData.activePlan && !nxtext_ajax_object?.dashData?.tpgb_activePlan) && upsell( 'extension' )}
                </Container>
            }

            {activeTab === 'theme' &&
                <Container gap="xl" containerType="flex" direction="column" align="start" className="nxp-bg-default nxp-p-20 nxp-rounded-md nxp-relative">
                    <Container className="nxp-w-full" containerType="grid" cols={1} gap="20">
                        {theme_fieldArr.map((objField) => (
                            <>
                                <Field key={objField.key} label={objField.label} htmlFor={objField.key} error={errors[objField.key]}>
                                    {objField.field === 'text' && <Input type="text" placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'file' && 
                                        <FileUpload
                                            accept="image/png, image/jpeg, image/gif, image/webp"
                                            onChange={(e) => {e[0] ? handleFieldChange(objField.key, e[0].url) : nxtreImg(objField.key);
                                                setTimeout(()=>{
                                                    e[0] ? handleFieldChange(objField.key+'_id', e[0].id) : '';
                                                }, 1)}}
                                            error={errors[objField.key] ? errors[objField.key] : ''}
                                            value={fields[objField.key] ? [mediaFileFromUrl(fields[objField.key], fields[objField.key + '_id'])] : []}
                                            wpMedia={true}
                                            wpMediaTitle={__('Select Media', 'nexter-extension')}
                                            wpMediaButton={__('Use this media', 'nexter-extension')}
                                            wpMediaType="image"
                                            wpMediaText={__('Media Library', 'nexter-extension')}
                                            dropText={__('Drag and drop to upload your super awesome icon/logo', 'nexter-extension')}
                                            showPreview={true}
                                        />
                                    }
                                    {objField.field === 'textarea' && <Textarea placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                </Field>
                            </>
                        ))}
                    </Container>
                    { (!nxtext_ajax_object.dashData.activePlan && !nxtext_ajax_object?.dashData?.tpgb_activePlan) && upsell( 'extension' )}
                </Container>
            }
            {activeTab === 'general' &&
                <Container gap="xl" containerType="flex" direction="column" align="start" className="nxp-bg-default nxp-p-20 nxp-rounded-md nxp-relative">
                    <Container className="nxp-w-full" containerType="grid" cols={1} gap="20">
                        {general_fieldArr.map((objField) => (
                            <>
                            <Container.Item colSpan={1} key={objField.key}>
                                <Field label={objField.label} id={objField.key} type={objField.field} placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]}>
                                    {objField.field === 'text' && <Input type="text" placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'textarea' && <Textarea placeholder={objField.placeholder} value={fields[objField.key]} onChange={(e) => handleFieldChange(objField.key, e.target.value)} error={errors[objField.key]} />}
                                    {objField.field === 'file' && 
                                        <FileUpload
                                            accept="image/png, image/jpeg, image/gif, image/webp"
                                            onChange={(e) => {e[0] ? handleFieldChange(objField.key, e[0].url) : nxtreImg(objField.key);
                                                setTimeout(()=>{
                                                    e[0] ? handleFieldChange(objField.key+'_id', e[0].id) : '';
                                                }, 1)}}
                                            error={errors[objField.key] ? errors[objField.key] : ''}
                                            value={fields[objField.key] ? [mediaFileFromUrl(fields[objField.key], fields[objField.key + '_id'])] : []}
                                            wpMedia={true}
                                            wpMediaTitle={__('Select Media', 'nexter-extension')}
                                            wpMediaButton={__('Use this media', 'nexter-extension')}
                                            wpMediaType="image"
                                            wpMediaText={__('Media Library', 'nexter-extension')}
                                            dropText={__('Drag and drop to upload your super awesome icon/logo', 'nexter-extension')}
                                            showPreview={true}
                                        />
                                    }
                                </Field>
                            </Container.Item>
                            </>
                        ))}
                    </Container>
                    <Container className="nxp-w-full" containerType="grid" cols={1} gap="20">
                        {check_box.length > 0 &&
                            check_box.map((ck_box, index) => {
                                return (
                                    <Checkbox
                                        checked={fields?.[ck_box.key] && fields?.[ck_box.key] == 'on' ? true : false}
                                        onChange={(e) => handleFieldChange(ck_box.key, e ? 'on' : 'hidden')}
                                        label={ck_box.text}
                                        id={ck_box.key}
                                    />
                                );
                            })
                        }
                        <Checkbox
                            checked={fields?.nxt_hidden_label == 'on' || fields.tpgb_hidden_label ? true : false}
                            onChange={(val) => {
                                if(val){
                                    handleFieldChange('nxt_hidden_label', 'on')
                                    handleFieldChange('tpgb_hidden_label', 'on')
                                }else{
                                    handleFieldChange('nxt_hidden_label', '')
                                    handleFieldChange('tpgb_hidden_label', '')
                                }
                            }}
                            label={<><b>{__('Enable Force Disable Options : ', 'nexter-extension')}</b>{__('If you enable this option, It will be completely hidden. If you want it back, You have to deactivate and activate the plugin to make it work again.', 'nexter-extension')}</>}
                            id="nxt_hidden_label"
                            value={'on'}
                        />
                    </Container>
                    { (!nxtext_ajax_object.dashData.activePlan && !nxtext_ajax_object?.dashData?.tpgb_activePlan) && upsell( 'extension' )}
                </Container>
            }
        </NxPage>
    );
};

export default Whitelabel;