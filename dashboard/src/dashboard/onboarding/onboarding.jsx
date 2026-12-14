import React, { Fragment, useState, useEffect } from 'react';
import { __, sprintf } from "@wordpress/i18n";
import { nxtInstallCall, appendFormData, nxtdash_fetch_api } from '../../apicall';
import { Wkit_template_Skeleton } from './../templates/skeleton.js';
import { useNavigate } from 'react-router-dom';
import { nxtdash_save_data } from '../../apicall';
import { Container, Button, IconBox, FeatureList, Accordion, CopyInput } from 'nexter-ui-component';
import { Badge, Checkbox, Input, Spinner, Toggle, Tooltip } from '../../components/nx-controls';

const EnableTemplate = ({ onBoardingStep, setOnBoardingStep, reload }) => {
    const [templates, setTemplates] = useState(nxtext_ajax_object.dashData?.wdTemplates ?? []);
    const [isFetching, setIsFetching] = useState(false);
    const [isTemplatesEnabled, setIsTemplatesEnabled] = useState(nxtext_ajax_object.dashData.wdadded);

    const Navigate = useNavigate();
    useEffect(() => {
        const fetchTemplates = async () => {
            setIsFetching(true);
            
            try {
                var api_body = {
                    ParPage: 9,
                    CurrentPage: 1,
                    builder_req: 1002,
                    temp_type_req: 'websitekit',
                    freepro_req: 'all'
                };

                var wdk_api = nxtext_ajax_object.dashData.nxt_wdkit_url;
                var api_url = wdk_api + 'api/front/getfilterbrowsetemplates';
                var nonce = nxtext_ajax_object.ajax_nonce;
                var ajax_url = nxtext_ajax_object.ajax_url;

                let form = new FormData();
                form.append('action', 'nexter_temp_api_call');
                form.append('nexter_nonce', nonce);
                form.append('method', 'POST');
                form.append('api_url', api_url);
                form.append('url_body', JSON.stringify(api_body));

                var response = await fetch(ajax_url, {
                    method: 'POST',
                    body: form
                });
                
                var data = await response.json();
                
                if (data.HTTP_CODE === 200 && data.posts) {
                    nxtext_ajax_object.dashData.wdTemplates = data.posts;
                    setTemplates(data.posts);
                    setTimeout(() => {
                        setIsFetching(false);
                    }, 800);
                } else {
                    setIsFetching(false);
                }
            } catch (error) {
                console.error('Error fetching templates:', error);
                setIsFetching(false);
            }
        };

        if (templates.length === 0 && !isFetching) {
            fetchTemplates();
        }
    }, [templates.length, isFetching]);

    useEffect(() => {
        if ((nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro) && nxtext_ajax_object.dashData.whiteLabel?.nxt_template_tab == 'on') {
            Navigate('/');
        }
    }, [nxtext_ajax_object.dashData.whiteLabel?.nxt_template_tab]);


    return (
        <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full nxp-p-32">
            <h2 className="nxp-subheading">{__('Get 1000+ Pre-Designed WordPress Websites & Templates', 'nexter-extension')}</h2>

            <div className="nxp-section-cover nxp-p-24 nxp-overflow-y-auto nxp-w-full" style={{ maxHeight: '80vh' }}>
                <Container containerType="grid" cols={{ lg: 4, md: 2, sm: 1 }} gap="xl" className="nxp-w-full">
                    {templates.length > 0 ? templates.map((template) => (
                        <div
                            key={template.id || template.post_url}
                            role="button"
                            tabIndex={0}
                            className="nxp-flex nxp-flex-col nxp-gap-12 nxp-border nxp-rounded-md nxp-p-12 nxp-cursor-pointer nxp-border-hover-brand nxp-w-full"
                            onClick={() => window.open(template.post_url, '_blank')}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    window.open(template.post_url, '_blank');
                                }
                            }}
                        >
                            <div className="nxp-h-auto nxp-overflow-hidden nxp-relative nxp-rounded-sm nxp-w-full" style={{ background: '#F5F5F5', lineHeight: 0 }}>
                                <img
                                    className="nxp-object-cover-center nxp-w-full nxp-h-full nxp-rounded-sm"
                                    src={template.image_url}
                                    draggable={false}
                                    alt={template.title}
                                />
                            </div>
                            <h4 className="nxp-m-0 nxp-subheading">{template.title}</h4>
                        </div>
                    )) : <Wkit_template_Skeleton count={8} />}
                </Container>
            </div>

            <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center">
                <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep - 1) }}>
                    {__('Back', 'nexter-extension')}
                </Button>
                <Container containerType="flex" direction="row" align="center" gap="lg">
                    <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep + 1) }}>
                        {__('Skip', 'nexter-extension')}
                    </Button>
                    {!isTemplatesEnabled ? (
                        <Button variant="primary" onClick={(e) => nxtInstallCall(e, reload, 'wdesignkit', setIsTemplatesEnabled)}>
                            {__('Enable Templates', 'nexter-extension')}
                        </Button>
                    ) : (
                        <Button variant="primary" onClick={() => { setOnBoardingStep(onBoardingStep + 1) }}>
                            {__('Continue', 'nexter-extension')}
                        </Button>
                    )}
                </Container>
            </div>
        </div>
    );
}

const Onboarding = ({ setIsPopupVisible, onComplete = () => { } } , setIsPopupType, isPopupType, setIsOnboardingVisible) => {

    const [onBoardingStep, setOnBoardingStep] = useState(() => {
        const savedStep = localStorage.getItem('onBoardingStep');
        return savedStep ? parseInt(savedStep) : 1;
    });

    const [nextstep, setNextstep] = useState(() => {
        const savedNextStep = localStorage.getItem('onBoardingNextStep');
        return savedNextStep || null;
    });

    useEffect(() => {
        localStorage.setItem('onBoardingStep', onBoardingStep.toString());
        localStorage.setItem('onBoardingNextStep', nextstep);
    }, [onBoardingStep, nextstep]);

    const [categoryToggles, setCategoryToggles] = useState({});
    const [selectedBlocks, setSelectedBlocks] = useState(() => {
        const enableBlock = nxtext_ajax_object.dashData.enableBlock || [];
        const blockList = nxtext_ajax_object.dashData.blockList || {};

        const initialSelectedBlocks = {};
        Object.entries(blockList).forEach(([slug, data]) => {
            if (data && data.label) {
                initialSelectedBlocks[data.label] = enableBlock.includes(slug);
            }
        });

        return initialSelectedBlocks;
    });
    const [setupStarted, setSetupStarted] = useState(false);

    const [currentStep, setCurrentStep] = useState(0);
    const [stepsComplete, setStepsComplete] = useState([false, false, false]);
    const [reload, setReload] = useState(false);
    const [isButtonDisabled, setIsButtonDisabled] = useState(false);
    const [isChecked, setIsChecked] = useState(false);
    const [loading, setLoading] = useState(false);
    // '' fallback, never undefined: an undefined initial value makes React treat the email input as
    // uncontrolled and then warn (and lose the value) when the first keystroke makes it controlled.
    const [userEmail, setUserEmail] = useState(nxtext_ajax_object?.dashData?.userData?.userEmail || '');
    // Newsletter subscribe status for the onboarding step: 'idle' | 'invalid' | 'sending' | 'done'.
    // Nothing reaches the mailing list until Subscribe is pressed — see the note in stay_updated().
    // Declared here, not inside stay_updated(): that function is called conditionally per step, so a
    // hook inside it would change hook order between renders.
    const [subscribeState, setSubscribeState] = useState('idle');

    useEffect(() => {
        const shouldTrigger = sessionStorage.getItem('triggerOnComplete');
        if (shouldTrigger === 'yes') {
            sessionStorage.removeItem('triggerOnComplete');
            onComplete();
        }
    }, [onComplete]);

    const data_save = async () => {

        const blocks_used = nxtext_ajax_object.dashData.enableBlock;

        const tpgbonData = {
            tpgb_onboarding : isChecked,
            blocks_used: blocks_used,
        };

        let form = new FormData();
        const formData = {
            action: 'nxt_boarding_store',
            boardingData: JSON.stringify(tpgbonData),
            security: nxtext_ajax_object.ajax_nonce,
        };
        appendFormData(form, formData);

        try {
            const response = await nxtdash_fetch_api(form);
            const data = await response

            console.log('Response from server:', data);

            if (data && data.onBoarding) {
                sessionStorage.setItem('triggerOnComplete', 'yes');
                
                if(nxtext_ajax_object.dashData.showSidebar === true){
                    sessionStorage.setItem('showSidebar', true);
                }

                window.location.reload();
            }

        } catch (error) {
            console.error('Error scanning unused blocks:', error);
        }
    };
    const nav_array = () => {
        if ('' === nextstep || 'nxt_blocks' === nextstep) {
            const steps = [
                { step_number: 1, step_name: __('Select Mode', 'nexter-extension') },
                { step_number: 2, step_name: __('Select Blocks', 'nexter-extension') },
                { step_number: 3, step_name: __('Enable Template', 'nexter-extension') },
                { step_number: 4, step_name: __('Theme Builder', 'nexter-extension') },
            ];

            if (!nxtext_ajax_object.tpgb_pro) {
                steps.push({ step_number: 5, step_name: __('Special Offer', 'nexter-extension') });
            }

            steps.push(
                { step_number: 6, step_name: __('Stay Updated', 'nexter-extension') },
                { step_number: 7, step_name: __('Confirmation', 'nexter-extension') },
            );

            return steps;
        }else if ('import_web' === nextstep) {
            return [
                { step_number: 1, step_name: __('Select Mode', 'nexter-extension') },
                { step_number: 2, step_name: __('Select Template', 'nexter-extension') },
            ];
        }
    };

    const loading_animation = () => {
        setSetupStarted(true);

        // Step 1
        setCurrentStep(1);

        // Step 1 complete -> Step 2
        setTimeout(() => {
            setStepsComplete(prev => [true, false, false]);
            setCurrentStep(2);

            // Step 2 complete -> Step 3
            setTimeout(() => {
                setStepsComplete(prev => [true, true, false]);
                setCurrentStep(3);

                // Final Step complete
                setTimeout(() => {
                    setStepsComplete(prev => [true, true, true]);
                    setCurrentStep(0);
                }, 1500);

            }, 2000);

        }, 1500);
    };

    const select_mode = () => {

        const handleSelect = async (e) => {
            loading_animation();
            setOnBoardingStep(onBoardingStep + 1);
            if ('import_web' === nextstep) {
                if (nxtext_ajax_object.dashData.wdadded) {
                    await  data_save();

                    if(nxtext_ajax_object.tpgb_pro){
                        window.location.href ='?page=wdesign-kit#/browse?builder=1002&plugin=[1007,1008]&free_pro=pro';
                    }else{
                        window.location.href ='?page=wdesign-kit#/browse?builder=1002&plugin=[1007]&free_pro=free';
                    }
                } else {
                    nxtInstallCall(e, reload, 'wdesignkit');
                }
            }
        };

        const handleSelection = (selection) => {
            localStorage.setItem('onBoardingNextStep', selection);
            setNextstep(selection);
        };

        const getStartCardClass = (isSelected) => [
            'nxp-flex-1',
            'nxp-w-full',
            'nxp-text-center',
            'nxp-items-center',
            'nxp-cursor-pointer',
            isSelected ? 'nxp-border-brand' : 'nxp-border-hover-brand',
        ].join(' ');

        const importWebIcon = (
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="none" aria-hidden="true" viewBox="0 0 40 40"><rect width="39.385" height="39.385" x=".308" y=".308" fill="#f5f7fe" rx="3.264"/><rect width="39.385" height="39.385" x=".308" y=".308" stroke="#e2e9ff" rx="3.264"/><path fill="#1717cc" d="M12.5 12a.5.5 0 0 0-.5.5v3h16v-3a.5.5 0 0 0-.5-.5zm3 5.5H12v10a.5.5 0 0 0 .5.5h3zm2 10.5V17.5H28v10a.5.5 0 0 1-.5.5zm-1 2h-4a2.5 2.5 0 0 1-2.5-2.5v-15a2.5 2.5 0 0 1 2.5-2.5h15a2.5 2.5 0 0 1 2.5 2.5v15a2.5 2.5 0 0 1-2.5 2.5z"/></svg>
        );

        const blocksIcon = (
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="none" aria-hidden="true" viewBox="0 0 40 40"><rect width="39.385" height="39.385" x=".308" y=".308" fill="#f5f7fe" rx="3.264"/><rect width="39.385" height="39.385" x=".308" y=".308" stroke="#e2e9ff" rx="3.264"/><path fill="#1717cc" d="M12 10a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2zm0 2h5v5h-5zm0 9a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2zm0 2h5v5h-5zm9-11a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zm7 0h-5v5h5zm-5 9a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2zm0 2h5v5h-5z"/></svg>
        );

        return (
            <div className="nxp-flex-center nxp-flex-col nxp-gap-32 nxp-relative nxp-w-max">
                <svg xmlns="http://www.w3.org/2000/svg" width="104" height="32" fill="none"><path fill="#1717CC" fill-rule="evenodd" d="M53.676 19.997c.273-.128.41-.304.41-.531V0h3.5v19.533c0 1.094-.666 1.96-1.996 2.596l-.627.299.627.298c1.331.64 1.997 1.504 1.997 2.593v6.593h-3.511v-6.508c0-.241-.137-.427-.41-.555L51.46 24l-2.207.849c-.272.128-.409.314-.409.555v6.507H45.34v-6.594c0-1.09.666-1.955 1.996-2.593l.627-.299-.627-.298c-1.33-.638-1.996-1.503-1.996-2.597V0l3.495.013V19.48c0 .228.135.408.41.532l2.215.84 2.217-.855ZM18.813.09l5.22 11.249V.089h3.499V32h-3.498l-.007-14.946L18.813 5.81V32h-3.498V.09h3.498Zm42.615 2.724 4.213-.002V32h3.488l.014-29.188h4.206V.09H61.432l-.004 2.724Zm41.63 20.2c0 1.333-.739 2.247-2.217 2.745 1.481.509 2.23 1.433 2.238 2.768v3.455h-3.501l.016-3.539a1.522 1.522 0 0 0-.123-.592l-.015-.026a1.131 1.131 0 0 0-.54-.508l-.036-.016a1.541 1.541 0 0 0-.133-.055 1.717 1.717 0 0 0-.468-.113l-.006-.001-.007-.002a.207.207 0 0 0-.05-.008H94.65v4.86h-3.5V.066h8.419c1.037 0 1.599.298 2.353.885.754.588 1.135 1.293 1.135 2.116v19.947Zm-3.61.691a.994.994 0 0 0 .122-.457l.004-19.798a.54.54 0 0 0-.246-.456.933.933 0 0 0-.573-.182h-4.109v21.585h3.423c.382.01.757-.11 1.062-.341a1 1 0 0 0 .317-.35ZM31.38 31.997h10.113V29.27h-6.605v-5.466h4.68v-2.726h-4.68V2.811h6.605V.086H31.38v31.911Zm52.425-29.18-6.61-.003V.09h10.117V32H77.196v-2.724H83.8V12.673h-4.677V9.945h4.68V2.818ZM6.17 28.17l-.017 3.632H.92v-5.046h3.786a.19.19 0 0 1 .053.01.226.226 0 0 0 .033.007c.162.017.321.057.473.117.048.016.095.037.14.056l.003.002.01.006.009.004.018.011c.247.11.45.3.572.54l.013.022.004.007a1.067 1.067 0 0 1 .086.258c.032.122.05.248.05.374Zm-.017-5.57V1.362a.585.585 0 0 0-.258-.49.984.984 0 0 0-.61-.197H.92v23.154h3.638c.408.014.808-.115 1.131-.364.313-.247.465-.534.465-.865Z" clip-rule="evenodd" /></svg>
                <h2 className="nxp-py-20 nxp-subheading">{__('How would you like to start?', 'nexter-extension')}</h2>

                <div className="nxp-flex-center nxp-rounded-lg nxp-gap-20 nxp-relative nxp-section-cover">
                    <div
                        role="button"
                        tabIndex={0}
                        className="nxp-flex-1"
                        onClick={() => { handleSelection('import_web') }}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                handleSelection('import_web');
                            }
                        }}
                    >
                        <IconBox
                            className={"nxp-relative " + getStartCardClass('import_web' === nextstep)}
                            topline={
                                <Tooltip
                                    content={__('This will install the WDesignKit Plugin, which enables you to import WordPress Website Templates & Sections.', 'nexter-extension')}
                                    className='nxp-absolute'
                                    style={{top: '10px', right:'10px'}}
                                />
                            }
                            icon={importWebIcon}
                            title={__('Import Ready Made Website', 'nexter-extension')}
                            description={__('Get a Full Website Ready Under 60 seconds', 'nexter-extension')}
                            style={{maxWidth: '280px'}}
                        />
                    </div>

                    <div
                        role="button"
                        tabIndex={0}
                        className="nxp-flex-1"
                        onClick={() => { handleSelection('nxt_blocks') }}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                handleSelection('nxt_blocks');
                            }
                        }}
                    >
                        <IconBox
                            className={getStartCardClass('nxt_blocks' === nextstep)}
                            topline={
                                <span className='nxp-hidden' />
                            }
                            icon={blocksIcon}
                            title={__('Use WordPress Blocks', 'nexter-extension')}
                            description={__('Create your design with our highly customisable Blocks', 'nexter-extension')}
                            style={{maxWidth: '280px'}}
                        />
                    </div>
                </div>

                <Button variant="primary" onClick={handleSelect} disabled={!nextstep}>
                    {__('Continue', 'nexter-extension')}
                </Button>
            </div>
        )
    }

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsPopupVisible(false);
            }
        };

        const handleOutsideClick = (event) => {
            if (!event.target.closest('.nxt_whitlabel_popup.nxt_blist')) {
                setIsPopupVisible(false);
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, [setIsPopupVisible]);

    useEffect(() => {
        const blockCate = ['Essential', 'Creative', 'Tabbed', 'Social', 'Advanced', 'Listing', 'Builder', 'Extras'];
        const blockList = nxtext_ajax_object.dashData.blockList || {};
        const blockListValue = Object.values(blockList);
    
        const initialToggles = blockCate.reduce((acc, category) => {
            const eligibleBlocks = blockListValue.filter(
                block => block?.block_cate === category && (block.tag !== 'pro' || nxtext_ajax_object.tpgb_pro)
            );
            acc[category] = eligibleBlocks.length > 0 && eligibleBlocks.every(block => selectedBlocks[block.label]);
            return acc;
        }, {});
    
        setCategoryToggles(initialToggles);
    }, []);

    const select_blockCate = () => {

        const blockCate = ['Essential', 'Creative', 'Tabbed', 'Social', 'Advanced', 'Listing', 'Builder', 'Extras'];

        let blockList = nxtext_ajax_object.dashData.blockList || {};
        let blockListValue = Object.values(blockList);

        const categorizedBlocks = {};
        blockCate.forEach(cate => {
            categorizedBlocks[cate] = blockListValue.filter(item => item?.block_cate === cate);
        });

        const handleSaveBlock = async (e) => {
            const allSelectedBlocks = Object.entries(blockList).filter(([slug, data]) => {
            // Exclude if pro is disabled and block has pro tag
            if (!nxtext_ajax_object.tpgb_pro && data.tag === 'pro') {
                return false;
            }
            return selectedBlocks[data.label];
        }).map(([slug]) => slug);

            const tpBlocks = allSelectedBlocks.filter(slug => slug.startsWith('tp-'));

            nxtext_ajax_object.dashData.enableBlock = tpBlocks;

            await nxtdash_save_data(e, {
                action: 'tpgb_blocks_opts_save',
                'submit-key': 'Save',
                'enable_normal_blocks': JSON.stringify(tpBlocks),
                'tp_extra_option': JSON.stringify([]),
                'nonce_tpgb_normal_blocks_opts': nxtext_ajax_object.ajax_nonce || nxtext_ajax_object.nonce,
            });

            setTimeout(() => {
                setOnBoardingStep(onBoardingStep + 1);
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }, 1000);
        };

        const WDKActivation = () => {
            setTimeout(async() => {
                localStorage.removeItem('onBoardingStep');
                localStorage.removeItem('onBoardingNextStep');
                await data_save();
                if(nxtext_ajax_object.tpgb_pro){
                    window.location.href = '?page=wdesign-kit#/browse?builder=1002&plugin=[1007,1008]&free_pro=pro';
                }else{
                    window.location.href = '?page=wdesign-kit#/browse?builder=1002&plugin=[1007]&free_pro=free';
                }
            }, 5000);
        };

        const handleToggleChange = (cate) => {
            const newToggleState = !categoryToggles[cate];
            setCategoryToggles(prev => ({
                ...prev,
                [cate]: newToggleState
            }));

            const updatedSelectedBlocks = { ...selectedBlocks };
            if (!newToggleState) {
                categorizedBlocks[cate]?.forEach(block => {
                    updatedSelectedBlocks[block.label] = false;
                });
            }
            else {
                categorizedBlocks[cate]?.forEach(block => {
                    if (block.tag !== 'pro' || nxtext_ajax_object.tpgb_pro) {
                        updatedSelectedBlocks[block.label] = true;
                    }
                });
            }

            setSelectedBlocks(updatedSelectedBlocks);
        };

        	
        const updateCategoryToggle = (category, updatedBlocks) => {
            const blocksInCategory = categorizedBlocks[category] || [];
            const eligibleBlocks = blocksInCategory.filter(block =>
                block.tag !== 'pro' || nxtext_ajax_object.tpgb_pro
            );
            const allSelected = eligibleBlocks.length > 0 && eligibleBlocks.every(block =>
                updatedBlocks[block.label]
            );
            setCategoryToggles(prev => ({
                ...prev,
                [category]: allSelected
            }));
        };
        const findBlockCategory = (blockLabel) => {
            return Object.keys(categorizedBlocks).find(category =>
                categorizedBlocks[category]?.some(block => block.label === blockLabel)
            );
        };

        const getSetupStepStatus = (index) => {
            if (stepsComplete[index]) return 'completed';
            if (currentStep === index + 1) return 'current';
            return 'default';
        };

        const setupStepCheckIcon = (status) => {
            if (status === 'current') {
                return <Spinner size="sm" />;
            }

            const fill = status === 'completed' ? '#14C38E' : '#D9D9D9';

            return (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
                    <path fill={fill} d="M6.95 9.35 5.338 7.738a.711.711 0 0 0-.526-.207.711.711 0 0 0-.525.207.711.711 0 0 0-.206.524c0 .213.069.388.206.525l2.138 2.138a.72.72 0 0 0 .525.225.72.72 0 0 0 .525-.225l4.238-4.238a.711.711 0 0 0 .206-.525.711.711 0 0 0-.207-.524.711.711 0 0 0-.524-.207.711.711 0 0 0-.526.207L6.95 9.35ZM8 15.5a7.3 7.3 0 0 1-2.925-.591 7.585 7.585 0 0 1-2.381-1.603 7.558 7.558 0 0 1-1.603-2.381A7.32 7.32 0 0 1 .5 8c0-1.037.197-2.012.591-2.925a7.591 7.591 0 0 1 1.603-2.381A7.563 7.563 0 0 1 5.075 1.09 7.306 7.306 0 0 1 8 .5c1.037 0 2.011.197 2.925.591a7.563 7.563 0 0 1 2.381 1.603 7.602 7.602 0 0 1 1.604 2.381A7.26 7.26 0 0 1 15.5 8a7.354 7.354 0 0 1-.591 2.925 7.524 7.524 0 0 1-1.603 2.381 7.619 7.619 0 0 1-2.381 1.604A7.266 7.266 0 0 1 8 15.5Z" />
                </svg>
            );
        };

        const getSetupStepPillClass = (status) => [
            'nxp-flex nxp-items-center nxp-gap-12 nxp-border nxp-rounded-md nxp-p-8 nxp-px-16 nxp-bg-default nxp-w-fit',
            status === 'current' ? 'nxp-border-brand nxp-text-primary' : '',
            status === 'completed' ? 'nxp-text-success' : '',
            status === 'default' ? 'nxp-text-muted' : '',
        ].filter(Boolean).join(' ');

        const setupSteps = [
            __('Enabling Website Templates', 'nexter-extension'),
            __('Installing WDesignKit', 'nexter-extension'),
            __('WDesignKit Activated', 'nexter-extension'),
        ];

        const renderBlockLabel = (cb_data, isPro) => {
            const modifiedUrl = cb_data?.demoUrl?.replace('nextersettings', 'nexterOnboarding') || '#';

            return (
                <span className="nxp-flex nxp-items-center nxp-gap-8">
                    <Button variant="link" target="_blank" rel="noopener noreferrer" href={modifiedUrl} className="nxp-text-hover nxp-title-label nxp-weight-regular">
                        {cb_data.label}
                    </Button>
                    {isPro && <Badge variant="error" className="nxp-bg-secondary nxp-rounded-xs nxp-text-white">{__('Pro', 'nexter-extension')}</Badge>}
                </span>
            );
        };

        const renderBlockItem = (cb_data) => {
            const isPro = cb_data?.tag === 'pro';
            const isProActive = nxtext_ajax_object.tpgb_pro;
            const isLocked = isPro && !isProActive;
            return (
                <Checkbox
                    key={cb_data.label}
                    lock={isLocked}
                    onLockClick={() => setIsPopupVisible(true)}
                    checked={!!selectedBlocks[cb_data.label]}
                    onChange={(checked) => {
                        const updatedBlocks = {
                            ...selectedBlocks,
                            [cb_data.label]: checked,
                        };

                        setSelectedBlocks(updatedBlocks);

                        const blockCategory = findBlockCategory(cb_data.label);
                        if (blockCategory) {
                            updateCategoryToggle(blockCategory, updatedBlocks);
                        }
                    }}
                    label={renderBlockLabel(cb_data, isPro)}
                />
            );
        };

        return (
            <>
                {'nxt_blocks' === nextstep &&
                    <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full nxp-p-32">
                        <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full">
                            <h2 className="nxp-subheading nxp-m-auto">{__('Select the Blocks You Want to Use', 'nexter-extension')}</h2>

                            <div className="nxp-section-cover nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full nxp-p-24 nxp-overflow-y-auto" style={{ maxHeight: '80vh' }}>
                                {blockCate.map((cate, cateIndex) => (
                                    <div
                                        key={cate}
                                        className={[
                                            'nxp-flex nxp-flex-col nxp-gap-20 nxp-w-full',
                                            cateIndex < blockCate.length - 1 ? 'nxp-border-b nxp-pb-20' : '',
                                        ].filter(Boolean).join(' ')}
                                    >
                                        <div className={`nxp-flex nxp-items-center nxp-justify-between nxp-w-full ${cateIndex === 0 ? '' : 'nxp-pt-20'}`}>
                                            <span className="nxp-subheading">{cate}</span>
                                            <Toggle
                                                checked={categoryToggles[cate]}
                                                onChange={() => handleToggleChange(cate)}
                                            />
                                        </div>
                                        <Container containerType="grid" cols={{ lg: 4, md: 2, sm: 1 }} gap="lg" className=" nxp-w-full">
                                            {categorizedBlocks[cate]?.map((cb_data) => renderBlockItem(cb_data))}
                                        </Container>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center">
                            <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep - 1) }}>
                                {__('Back', 'nexter-extension')}
                            </Button>
                            <Button variant="primary" onClick={handleSaveBlock}>
                                {__('Continue', 'nexter-extension')}
                            </Button>
                        </div>
                    </div>
                }

                {'import_web' === nextstep &&
                    <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full nxp-p-32">
                        <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-w-full">
                            <h2 className="nxp-subheading nxp-text-center">{__('Setting Up for Website Templates', 'nexter-extension')}</h2>
                            <div className="nxp-flex nxp-flex-col nxp-flex-center nxp-items-center nxp-gap-32 nxp-w-full">
                                <div className="nxp-section-cover nxp-flex nxp-flex-col nxp-flex-center nxp-items-center nxp-gap-32 nxp-relative nxp-pt-20 nxp-px-24">
                                    {setupSteps.map((label, index) => {
                                        const status = getSetupStepStatus(index);

                                        return (
                                            <div key={label} className="nxp-flex nxp-items-center nxp-relative nxp-z-10 nxp-bg-default">
                                                <div className={getSetupStepPillClass(status)}>
                                                    {setupStepCheckIcon(status)}
                                                    <span>{label}</span>
                                                    {index === 2 && currentStep === 3 && WDKActivation()}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                }
            </>

        )
    }

    const theme_builder = () => {

        const themeAccordionItems = [
            {
                id: 'why-theme-builder',
                title: __('Why Do I Need a Theme Builder?', 'nexter-extension'),
                content: (
                    <span
                        dangerouslySetInnerHTML={{
                            __html: __('Our Theme Builder gives you the capability to customize the <strong>Header, Footer, Single, and Archive Pages</strong> using Nexter’s <strong>dynamic blocks</strong>.<br><br>You don’t need to rely on the <strong>limited controls of the customizer</strong> like other themes. This makes the <strong>Nexter ecosystem truly limitless</strong>, allowing you to create every element with blocks.', 'nexter-extension'),
                        }}
                    />
                ),
            },
            {
                id: 'any-theme',
                title: __('Will this work with any WordPress theme?', 'nexter-extension'),
                content: (
                    <span
                        dangerouslySetInnerHTML={{
                            __html: __('Yes, the Nexter Extension works with <strong> any WordPress theme</strong>. That said, we <strong> highly recommend using it with the Nexter theme</strong> — it’s the <strong> lightest theme available</strong>, under <strong> 10KB</strong>, built with <strong> pure vanilla JavaScript and no jQuery</strong>. This ensures your website stays lightning fast and optimized. But don’t worry, you’re free to use any theme you like!', 'nexter-extension'),
                        }}
                    />
                ),
            },
            {
                id: 'break-site',
                title: __('Will it break my current website?', 'nexter-extension'),
                content: (
                    <span
                        dangerouslySetInnerHTML={{
                            __html: __('Not at all! The Theme Builder is designed to <strong> integrate smoothly with your existing site</strong>. It won’t interfere with your current layout or content. You can activate and use it gradually, applying changes only when you’re ready.', 'nexter-extension'),
                        }}
                    />
                ),
            },
        ];

        const CheckIcon = () => (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
                <path fill="#1717CC" d="M6.95 9.35 5.338 7.738a.711.711 0 0 0-.526-.207.711.711 0 0 0-.525.207.711.711 0 0 0-.206.524c0 .213.069.388.206.525l2.138 2.138a.72.72 0 0 0 .525.225.72.72 0 0 0 .525-.225l4.238-4.238a.711.711 0 0 0 .206-.525.711.711 0 0 0-.207-.524.711.711 0 0 0-.524-.207.711.711 0 0 0-.526.207L6.95 9.35ZM8 15.5a7.3 7.3 0 0 1-2.925-.591 7.585 7.585 0 0 1-2.381-1.603 7.558 7.558 0 0 1-1.603-2.381A7.32 7.32 0 0 1 .5 8c0-1.037.197-2.012.591-2.925a7.591 7.591 0 0 1 1.603-2.381A7.563 7.563 0 0 1 5.075 1.09 7.306 7.306 0 0 1 8 .5c1.037 0 2.011.197 2.925.591a7.563 7.563 0 0 1 2.381 1.603 7.602 7.602 0 0 1 1.604 2.381A7.26 7.26 0 0 1 15.5 8a7.354 7.354 0 0 1-.591 2.925 7.524 7.524 0 0 1-1.603 2.381 7.619 7.619 0 0 1-2.381 1.604A7.266 7.266 0 0 1 8 15.5Z" />
            </svg>
        );

        const featureItems = [
            __('Free WordPress Header & Footer Builder', 'nexter-extension'),
            __('Free Single, Archive & 404 Page Builder', 'nexter-extension'),
            __('Pre-Made Theme Builder Section Templates', 'nexter-extension'),
            __('100% Customisable with Blocks', 'nexter-extension'),
        ];

        const theme_data = () => {
            return (

                <div className="nxp-flex nxp-flex-center nxp-flex-col nxp-gap-10">
                    <div className="nxp-flex-center nxp-flex-col nxp-subheading">
                        <span>{__('Get Free Theme Builder for', 'nexter-extension')}</span>
                        <span>{__('WordPress with Nexter Extension', 'nexter-extension')}</span>
                    </div>
                    <FeatureList
                        items={featureItems}
                        layout="horizontal"
                        align="center"
                        icon={<CheckIcon />}
                        className="nxp-w-full nxp-gap-12 nxp-mt-16"
                    />
                    <Accordion items={themeAccordionItems} className="nxp-w-full nxp-mt-16" />
                </div>

            );
        };

        const handleNxtExtension = (e) => {

            nxtInstallCall(e, true,"nexter-extension");

            setTimeout(() => {
                { !nxtext_ajax_object.tpgb_pro ? setOnBoardingStep(onBoardingStep + 1) : setOnBoardingStep(onBoardingStep + 2) };

                setIsButtonDisabled(true);
            }, 1000);
        }

        return (
            <div className="nxp-relative nxp-p-20" style={{maxWidth: '65%'}}>
                <div className="nxp-flex nxp-flex-col nxp-gap-20">
                    <div className="nxp-section-cover nxp-w-full">
                        {theme_data()}
                    </div>
                    <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center">
                        <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep - 1) }}>
                            {__('Back', 'nexter-extension')}
                        </Button>
                        <Container containerType="flex" direction="row" align="center" gap="lg">
                            <Button variant="underline" onClick={() => { !nxtext_ajax_object.tpgb_pro ? setOnBoardingStep(onBoardingStep + 1) : setOnBoardingStep(onBoardingStep + 2) }}>
                                {__('Skip', 'nexter-extension')}
                            </Button>
                            {!(isButtonDisabled || nxtext_ajax_object.dashData.nexterext) && (
                                <Button variant="primary" disabled={isButtonDisabled} onClick={handleNxtExtension}>
                                    {__('Enable Theme Builder', 'nexter-extension')}
                                </Button>
                            )}
                        </Container>
                    </div>
                </div>
            </div>
        )
    }

    const special_offer = () => {
        const plugin_url = nxtext_ajax_object.tpgb_url;

        const spoffer_widlist = [
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-1.png',
                wid_name: __('Popup/Offcanvas Builder', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-2.png',
                wid_name: __('Display Conditions', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-3.png',
                wid_name: __('Mega Menus', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-4.png',
                wid_name: __('Login/Registration Form', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-5.png',
                wid_name: __('Dynamic Content', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-6.png',
                wid_name: __('Custom Loop Skin', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-7.png',
                wid_name: __('Posts/ CPT & Product Listing', 'nexter-extension'),
            },
            {
                img_url: plugin_url + 'assets/images/onboarding-frame-8.png',
                wid_name: __('Image & Video Gallery / Carousels', 'nexter-extension'),
            },
        ];

        const offerFeatureItems = [
            __('Performance Optimized', 'nexter-extension'),
            __('120+ AI-Powered WordPress Blocks', 'nexter-extension'),
            __('100% Whitelabel Plugin', 'nexter-extension'),
        ];

        const BlueCheckIcon = () => (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
                <path fill="#1717CC" d="M2.6 2.96c-2.949 2.98-2.933 7.804.048 10.753 2.98 2.949 7.804 2.933 10.753-.048 2.948-2.98 2.933-7.804-.048-10.753C10.373-.036 5.549-.02 2.6 2.96Zm9.102 3.894-4.134 4.183a.91.91 0 0 1-1.282 0l-.16-.16-.481-.481-1.346-1.33a.91.91 0 0 1 0-1.282.91.91 0 0 1 1.282 0l1.346 1.33 3.493-3.526a.91.91 0 0 1 1.282 0 .89.89 0 0 1 0 1.266Z" />
            </svg>
        );

        return (
            <div className="nxp-flex nxp-flex-col nxp-gap-40 nxp-w-full nxp-p-32">
                <Container containerType="flex" direction="row" justify="between" align="start" gap="lg" wrap="wrap" className="nxp-w-full">
                    <Container containerType="flex" direction="column" gap="lg" align="start" className="nxp-w-full" style={{ flex: '1 1 320px', maxWidth: '50%' }}>
                        <div className="nxp-flex nxp-items-center nxp-gap-8 nxp-p-4 nxp-rounded-xs nxp-w-fit" style={{ background: '#1ECB2B', color: '#fff' }}>
                            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                <path d="M13.1633 2.45227L7.55321 0.108488C7.41077 0.048985 7.16868 0 7.01441 0C6.85919 0 6.61848 0.048985 6.47502 0.108488L0.865186 2.45227C0.341867 2.66878 0 3.18148 0 3.72348C0 11.2851 5.52831 15 7.00973 15C8.50576 15 14.0253 11.2441 14.0253 3.72348C14.0253 3.18148 13.6834 2.66878 13.1633 2.45227ZM9.81771 5.85925C9.81771 6.02129 9.76217 6.18416 9.6488 6.31687L6.84374 9.59817C6.64741 9.82903 6.38736 9.81731 6.31139 9.81731C6.12602 9.81731 5.94702 9.74316 5.81553 9.61132L4.413 8.20505C4.2748 8.09463 4.20759 7.91299 4.20759 7.70791C4.20759 7.3332 4.50855 7.00477 4.90886 7.00477C5.08829 7.00477 5.26767 7.07345 5.40471 7.21076L6.27223 8.0806L8.58436 5.37529C8.72342 5.21322 8.9198 5.1303 9.11733 5.1303C9.65409 5.15612 9.81771 5.64245 9.81771 5.85925Z" fill="white" />
                            </svg>
                            <span className="nxp-text-sm">{__('30 days Money-Back Guarantee', 'nexter-extension')}</span>
                        </div>

                        <h2 className="nxp-subheading nxp-text-left nxp-border-b nxp-pb-16 nxp-w-full">
                            {__('Get access to 120+ AI-Powered WordPress Blocks at FLAT 20% OFF', 'nexter-extension')}
                        </h2>

                        <CopyInput
                            value="FIRST20"
                            label={__('USE CODE:', 'nexter-extension')}
                            copyText={__('Copy', 'nexter-extension')}
                            copiedText={__('Copied', 'nexter-extension')}
                        />

                        <Container containerType="flex" direction="row" align="center" gap="xl" wrap="wrap" className="nxp-mb-24">
                            <Button
                                href="https://nexterwp.com/pricing/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nexterOnboarding"
                                target="_blank"
                                rel="noopener noreferrer"
                                variant="destructive"
                                className="nxp-text-hover-white"
                            >
                                {__('Upgrade Now', 'nexter-extension')}
                            </Button>
                            <Button
                                href="https://nexterwp.com/wordpress-blocks/?utm_source=wpbackend&utm_medium=blocks&utm_campaign=nexterOnboarding"
                                target="_blank"
                                rel="noopener noreferrer"
                                variant="underline"
                            >
                                {__('View all Block', 'nexter-extension')}
                            </Button>
                        </Container>
                    </Container>

                    <FeatureList
                        items={offerFeatureItems}
                        layout="vertical"
                        icon={<BlueCheckIcon />}
                        className="nxp-w-full nxp-border-l nxp-p-32"
                        style={{ flex: '1 1 280px'}}
                    />
                </Container>

                <div className="nxp-section-cover nxp-p-24 nxp-w-full">
                    <Container containerType="grid" cols={{ sm: 1, md: 2, lg: 4 }} gap="xl" className="nxp-w-full">
                        {spoffer_widlist.map((data, index) => (
                            <div key={index} className="nxp-flex nxp-flex-col nxp-gap-12 nxp-items-center nxp-w-full">
                                <div className="nxp-overflow-hidden nxp-rounded-md nxp-w-full" style={{ lineHeight: 0 }}>
                                    <img
                                        className="nxp-object-cover-center nxp-w-full"
                                        src={data.img_url}
                                        alt={data.wid_name}
                                        draggable={false}
                                    />
                                </div>
                                <span className="nxp-subheading nxp-text-center">{data.wid_name}</span>
                            </div>
                        ))}
                    </Container>
                </div>

                <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center nxp-mt-20">
                    <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep - 1) }}>
                        {__('Back', 'nexter-extension')}
                    </Button>
                    <Button variant="primary" onClick={() => { setOnBoardingStep(onBoardingStep + 1) }}>
                        {__('Continue', 'nexter-extension')}
                    </Button>
                </div>
            </div>
        );
    }
    
    const stay_updated = () => {

        /*
         * Which product the diagnostics checkbox below is asking about.
         *
         * Nexter Blocks ships this same bundle and its PHP does not send productName, so it falls
         * back to the Nexter Blocks wording — the same arrangement shareText uses in
         * confirmation_all(). The label used to hardcode "Nexter Extension", so the Nexter Blocks
         * wizard asked users to help make a plugin they had not installed faster.
         */
        const productName = nxtext_ajax_object?.dashData?.productName
            || __('Nexter Blocks', 'nexter-extension');

        /*
         * The newsletter signup stays, but subscribing is its own explicit action.
         *
         * The email field is prefilled with the admin address, and the only button on this step used
         * to be "Next" — so simply continuing the setup wizard POSTed that address to the mailing
         * list, with no subscribe control anywhere. Pressing Subscribe is now the only thing that
         * sends it; "Next" advances the wizard and sends nothing to the list.
         *
         * This is a button rather than a second checkbox because the diagnostics checkbox below is
         * load-bearing twice over (it drives both the shared consent option and Nexter Blocks'
         * tpgb_onboarding flag), and two stacked checkboxes for two unrelated purposes invite the
         * bundled-consent reading we are trying to avoid.
         */
        const handleSubscribe = async () => {

            if ( ! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( userEmail ) ) {
                setSubscribeState('invalid');
                return;
            }

            setSubscribeState('sending');

            // Address goes in the body, not the query string — see the note on the same call in
            // dashboard_inner_main.jsx. In the URL it ended up in store.posimyth.com's access logs.
            const welcomeEmailUrl = 'https://store.posimyth.com/?fluentcrm=1&route=contact&hash=30275c78-0cf5-42f1-adb0-32901bb25b90';

            try {
                await fetch(welcomeEmailUrl, {
                    method: 'POST',
                    body: new URLSearchParams({ email: userEmail }),
                    mode: 'no-cors',
                });
                // no-cors returns an opaque response, so this confirms the request left the browser,
                // not that FluentCRM accepted it. No better signal is available from here.
                setSubscribeState('done');
            } catch (error) {
                console.error('Error during subscription:', error);
                setSubscribeState('idle');
            }
        };

        const handleContinue = async () => {

            // Persist the diagnostics opt-in to the shared Nexter consent option. Opt-in only:
            // unchecked saves 0 (nothing is sent), checked saves 1 and fires the first ping.
            try {
                const consentForm = new FormData();
                consentForm.append('action', 'nxt_set_share_analytics');
                consentForm.append('security', nxtext_ajax_object.ajax_nonce);
                consentForm.append('enabled', isChecked ? '1' : '0');
                await fetch(nxtext_ajax_object.ajax_url, { method: 'POST', body: consentForm });
            } catch (error) {
                console.error('Consent save failed:', error);
            }

            setOnBoardingStep(onBoardingStep + 1)
        };

        return (

            <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-p-32">
                <h2 className="nxp-subheading nxp-text-center">
                    {__('Get Exclusive WordPress Tips, Tricks and Resources Delivered Straight to Your Inbox!', 'nexter-extension')}
                </h2>

                <div className="nxp-section-cover nxp-flex nxp-flex-col nxp-gap-16 nxp-w-full nxp-p-24">
                    <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-start nxp-gap-12">
                        <p className="nxp-m-0 nxp-text-sm nxp-text-muted">
                            {__('Join 500K+ Agency Owners, Marketers and WordPress Users.', 'nexter-extension')}
                        </p>
                        <div className="nxp-flex nxp-items-center nxp-gap-8 nxp-shrink-0">
                            <svg width="17" height="19" viewBox="0 0 17 19" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                <path d="M15.9552 2.9486L9.15521 0.130446C8.98255 0.0588995 8.68913 0 8.50212 0C8.31399 0 8.02223 0.0588995 7.84833 0.130446L1.04869 2.9486C0.414375 3.20893 0 3.8254 0 4.4771C0 13.5692 6.70083 18.036 8.49646 18.036C10.3098 18.036 17 13.5199 17 4.4771C17 3.8254 16.5856 3.20893 15.9552 2.9486ZM11.9 7.04515C11.9 7.23999 11.8327 7.43582 11.6953 7.5954L8.29526 11.5408C8.05729 11.8184 7.74208 11.8043 7.65 11.8043C7.42532 11.8043 7.20835 11.7152 7.04898 11.5566L5.34898 9.86574C5.18146 9.73297 5.1 9.51456 5.1 9.26797C5.1 8.81742 5.46479 8.42253 5.95 8.42253C6.16749 8.42253 6.38492 8.5051 6.55102 8.67021L7.60254 9.7161L10.4051 6.46324C10.5736 6.26836 10.8116 6.16867 11.0511 6.16867C11.7017 6.1997 11.9 6.78447 11.9 7.04515Z" fill="#1ECB2B" />
                            </svg>
                            <span className="nxp-text-sm nxp-text-success nxp-whitespace-nowrap" style={{ textTransform: 'uppercase' }}>
                                {__('NO SPAM GUARANTEE', 'nexter-extension')}
                            </span>
                        </div>
                    </div>

                    <div className="nxp-flex nxp-w-full nxp-gap-8 nxp-items-start">
                        <div className="nxp-flex nxp-flex-col nxp-gap-4 nxp-w-full">
                            <Input
                                type="email"
                                value={userEmail}
                                onChange={(e) => {
                                    setUserEmail(e.target.value);
                                    // Editing the address clears a stale "Subscribed"/"invalid" state, so the
                                    // button never claims a result that belongs to a different address.
                                    if ( subscribeState !== 'idle' ) {
                                        setSubscribeState('idle');
                                    }
                                }}
                                className="nxp-w-full"
                            />
                            {subscribeState === 'invalid' && (
                                <span className="nxp-text-sm nxp-text-error">
                                    {__('Enter a valid email address to subscribe.', 'nexter-extension')}
                                </span>
                            )}
                        </div>
                        <Button
                            variant="outline"
                            className="nxp-shrink-0"
                            disabled={subscribeState === 'sending' || subscribeState === 'done'}
                            onClick={handleSubscribe}
                            size='lg'
                        >
                            {subscribeState === 'done' && __('Subscribed', 'nexter-extension')}
                            {subscribeState === 'sending' && __('Subscribing…', 'nexter-extension')}
                            {(subscribeState === 'idle' || subscribeState === 'invalid') && __('Subscribe', 'nexter-extension')}
                        </Button>
                    </div>

                    <div className="nxp-flex nxp-flex-col nxp-gap-4">
                        <Checkbox
                            checked={isChecked}
                            onChange={setIsChecked}
                            label={sprintf(
                                /*
                                 * Kept byte-identical to the PHP declaration of this same string in
                                 * posimyth-sdk/class-posimyth-consent-notice.php: make-pot merges the two
                                 * into one msgid and warns when their translator comments disagree.
                                 *
                                 * Deliberately names no product. This bundle ships in Nexter Blocks too,
                                 * where %s resolves to "Nexter Blocks", so "e.g. Nexter Extension" told
                                 * those translators the wrong thing.
                                 */
                                /* translators: %s: product name */
                                __('Help make %s faster and more stable. Share basic, non-sensitive info so we can catch conflicts and ship fixes quicker — no personal data, ever.', 'nexter-extension'),
                                productName
                            )}
                        />
                        <a
                            href={nxtext_ajax_object?.dashData?.shareAnalyticsDocsOnboarding || 'https://nexterwp.com/docs/data-sharing/?utm_source=wpbackend&utm_medium=admin&utm_campaign=datasharingonboarding'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="nxp-text-sm"
                        >
                            {__("See what's shared", 'nexter-extension')} &rarr;
                        </a>
                    </div>
                </div>

                <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center">
                    <Button variant="underline" onClick={() => { !nxtext_ajax_object.tpgb_pro ? setOnBoardingStep(onBoardingStep - 1) : setOnBoardingStep(onBoardingStep - 2) }}>
                        {__('Back', 'nexter-extension')}
                    </Button>
                    <Button variant="primary" onClick={handleContinue}>
                        {__('Next', 'nexter-extension')}
                    </Button>
                </div>
            </div>
        )
    }

    const confirmation_all = () => {
        // '' fallback: this used to read the key blind, and Nexter Extension's PHP did not send it —
        // so the composed tweet literally contained the word "undefined" where the URL belonged.
        const site_url = nxtext_ajax_object?.dashData?.userData?.siteUrl || '';

        /*
         * The share wording belongs to the hosting product. This bundle also ships inside Nexter
         * Blocks, whose PHP does not send dashData.shareText, so the original Nexter Blocks line
         * stays as the fallback — but inside Nexter Extension the wizard was asking users to tweet
         * "I just installed Nexter Blocks", which is simply not what they installed.
         */
        const shareText = nxtext_ajax_object?.dashData?.shareText
            || __('I just installed Nexter Blocks - @nexterwp It comes with 120+ AI-Powered WordPress Blocks, which replace multiple plugins for me, without compromising on my website performance. Excited to use it.', 'nexter-extension');

        const twitterShareText = `${shareText}\n\n${site_url}\n\n#WordPress`;

        const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterShareText)}`;

        const handleClick = () => {
            setLoading(true);
            data_save();

            setTimeout(() => {
                setLoading(false);
            }, 5000);
        };
        
        return (
            <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-p-32 nxp-items-center">
                <div className="nxp-flex nxp-flex-col nxp-items-center nxp-gap-12">
                    <svg width="42" height="42" viewBox="0 0 42 42" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <path fillRule="evenodd" clipRule="evenodd" d="M12.6064 4.87406C14.7141 3.81396 16.644 3.27365 19.1829 3.03428C19.744 2.97956 21.3248 2.99324 22.0229 3.05479C24.2675 3.25997 26.1562 3.80028 28.1819 4.79882C30.1049 5.74949 31.583 6.82326 33.0475 8.34159C34.382 9.7163 35.3332 11.0636 36.1818 12.7735C38.2964 17.0207 38.577 21.8766 36.9688 26.4042C36.6471 27.3139 35.8533 28.9553 35.3606 29.7282C34.0193 31.8347 32.1647 33.736 30.098 35.1175C29.1947 35.7194 27.4291 36.6085 26.4026 36.971C23.063 38.1542 19.6277 38.3183 16.206 37.4566C14.8989 37.1283 14.0709 36.8205 12.7843 36.1913C10.9434 35.2885 9.63636 34.3515 8.12397 32.8469C6.60474 31.3217 5.68089 30.0359 4.74335 28.1209C3.90846 26.4316 3.37467 24.6671 3.08725 22.6495C2.97092 21.8424 2.97092 19.1477 3.08725 18.3407C3.44995 15.8101 4.33959 13.2864 5.56455 11.3304C7.25486 8.622 9.82797 6.26244 12.6064 4.87406ZM22.0358 19.8617C24.7807 17.1026 27.1032 14.8198 27.1956 14.7801C27.4397 14.6809 27.9676 14.7404 28.1721 14.8926C28.5746 15.1904 28.733 15.6668 28.5878 16.1101C28.535 16.2755 27.0175 17.837 23.0256 21.8401C18.1495 26.7232 17.5029 27.3451 17.2786 27.3848C17.1609 27.4069 17.0683 27.4261 16.9763 27.4236C16.5989 27.4132 16.2317 27.0364 14.184 24.983C12.1313 22.9245 11.7587 22.5552 11.7502 22.1776C11.7481 22.0867 11.7671 21.9953 11.7889 21.8798C11.8483 21.5556 12.2442 21.1586 12.5675 21.099C13.1481 20.9865 13.1613 20.9932 15.1737 23.0046L17.0344 24.8705L22.0358 19.8617Z" fill="#14C38E" />
                    </svg>

                    <h2 className="nxp-subheading nxp-text-center">{__('Setup Completed Successfully.', 'nexter-extension')}</h2>
                </div>

                <div className="nxp-section-cover nxp-flex nxp-flex-col nxp-gap-16 nxp-w-full nxp-p-32">
                    <div className="nxp-bg-subtle nxp-border nxp-rounded-md nxp-p-20">
                        <p className="nxp-m-0 nxp-text-sm">
                            {/* The preview must show exactly what the share button will post. */}
                            {shareText}
                        </p>
                    </div>

                    <Container containerType="flex" direction="row" align="center" justify="center" className="nxp-w-full">
                        <Button
                            href={twitterShareUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="primary"
                            className="nxp-gap-8"
                            style={{ background: '#14171a' }}
                        >
                            {__('Post on', 'nexter-extension')}
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g clipPath="url(#clip0_659_32813)"><path d="M9.49 6.775 15.317 0h-1.382l-5.06 5.883L4.834 0H.172l6.112 8.895L.172 16h1.381l5.344-6.212L11.166 16h4.662l-6.34-9.225h.001zM7.597 8.974l-.62-.886L2.051 1.04h2.122L8.15 6.728l.618.886 5.17 7.393h-2.122L7.598 8.974z" fill="white" /></g><defs><clipPath id="clip0_659_32813"><rect width="16" height="16" fill="white" /></clipPath></defs></svg>
                        </Button>
                    </Container>
                </div>

                <div className="nxp-flex nxp-w-full nxp-justify-between nxp-items-center">
                    <Button variant="underline" onClick={() => { setOnBoardingStep(onBoardingStep - 1) }}>
                        {__('Back', 'nexter-extension')}
                    </Button>
                    <Button variant="primary" loading={loading} onClick={handleClick}>
                        {__('Start Using', 'nexter-extension')}
                    </Button>
                </div>
            </div>
        );

    };

    const handleOnboarding = () => {

        switch (onBoardingStep) {
            case 1: return select_mode();
            case 2: return select_blockCate();
            case 3: return <EnableTemplate onBoardingStep={onBoardingStep} setOnBoardingStep={setOnBoardingStep} reload={reload} />;
            case 4: return theme_builder();
            case 5: return (<>{!nxtext_ajax_object.tpgb_pro &&
                special_offer()
            }
            </>);
            case 6: return stay_updated();
            case 7: return confirmation_all();
            default: return null;
        }
    }

     const closeOnboarding = () => {
        data_save();
    };

    const getStepStatus = (stepNumber) => {
        if (stepNumber < onBoardingStep) return 'completed';
        if (stepNumber === onBoardingStep) return 'active';
        return 'upcoming';
    };

    const stepCheckIcon = (status) => {
        const fill = status === 'completed'
            ? '#14C38E'
            : status === 'active'
                ? 'var(--nxp-brand)'
                : '#D9D9D9';

        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 16 16" aria-hidden="true">
                <path fill={fill} d="M6.95 9.35 5.338 7.738a.711.711 0 0 0-.526-.207.711.711 0 0 0-.525.207.711.711 0 0 0-.206.524c0 .213.069.388.206.525l2.138 2.138a.72.72 0 0 0 .525.225.72.72 0 0 0 .525-.225l4.238-4.238a.711.711 0 0 0 .206-.525.711.711 0 0 0-.207-.524.711.711 0 0 0-.524-.207.711.711 0 0 0-.526.207L6.95 9.35ZM8 15.5a7.3 7.3 0 0 1-2.925-.591 7.585 7.585 0 0 1-2.381-1.603 7.558 7.558 0 0 1-1.603-2.381A7.32 7.32 0 0 1 .5 8c0-1.037.197-2.012.591-2.925a7.591 7.591 0 0 1 1.603-2.381A7.563 7.563 0 0 1 5.075 1.09 7.306 7.306 0 0 1 8 .5c1.037 0 2.011.197 2.925.591a7.563 7.563 0 0 1 2.381 1.603 7.602 7.602 0 0 1 1.604 2.381A7.26 7.26 0 0 1 15.5 8a7.354 7.354 0 0 1-.591 2.925 7.524 7.524 0 0 1-1.603 2.381 7.619 7.619 0 0 1-2.381 1.604A7.266 7.266 0 0 1 8 15.5Z" />
            </svg>
        );
    };

    const steps = nav_array() || [];

    return (
        <div className='nxp-relative'>
            <span className="nxp-absolute nxp-cursor-pointer nxp-flex nxp-gap-6 nxp-items-center nxp-text-sm nxp-z-10"  onClick={closeOnboarding} style={{top: '20px', right: '20px'}}>
                <span> { __( 'Skip Setup' , 'nexter-extension' ) } </span>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 20 20"><path stroke="var(--nxp-color-text-muted)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.667" d="M15 5 5 15M5 5l10 10" /></svg>
            </span>
            <div className="nxp-flex nxp-flex-col nxp-gap-32 nxp-relative nxp-w-full" style={{minHeight: '100vh'}}>

                {/* ----------Steps Design Start---------- */}

                <div className="nxp-flex-wrap nxp-flex-center nxp-pt-20 nxp-gap-10">
                    {steps.map((data, index) => {
                        const status = getStepStatus(data.step_number);

                        return (
                            <div key={data.step_number} className="nxp-flex nxp-items-center nxp-gap-10">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={data.step_number > onBoardingStep}
                                    className={[
                                        status === 'active' ? 'nxp-border-brand nxp-text-primary' : '',
                                    ].filter(Boolean).join(' ')}
                                    onClick={() => {
                                        if (data.step_number <= onBoardingStep) {
                                            setOnBoardingStep(data.step_number);
                                        }
                                    }}
                                >
                                    {stepCheckIcon(status)}
                                    {data.step_name}
                                </Button>

                                {index !== steps.length - 1 && (
                                    <span className="nxp-lh-0 nxp-text-faint" aria-hidden="true">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="8" height="14" fill="none" viewBox="0 0 8 14"><path fill="currentColor" d="M7.707 6.293a1 1 0 0 1 0 1.414L2.05 13.364A1 1 0 1 1 .636 11.95L5.586 7 .636 2.05A1 1 0 0 1 2.05.636l5.657 5.657Z" /></svg>
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* ----------Steps Design Completed---------- */}

                <div className="nxp-flex-center nxp-flex-col nxp-gap-32 nxp-relative nxp-w-full">
                    {handleOnboarding()}
                </div>

            </div>
        </div>
    );
}
export default Onboarding;