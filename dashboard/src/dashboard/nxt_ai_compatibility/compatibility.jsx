import { useState, useEffect } from "react";
import "./compatibility.scss";
import { __ } from "@wordpress/i18n";
import { nxtdash_save_data } from "../../apicall";
import { ToastContainer, toast, Slide } from "react-toastify";
import { Dropdown, Segmented, Spinner, Textarea } from '../../components/nx-controls';
import NxSwitch from '../../components/nx-switch';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import Modal from '../../components/nx-modal-panel';
import NxPage, { NxFeatureGrid } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';

var nexterCustLink = nxtext_ajax_object?.dashData?.adminUrl || "";

const aiStroke = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const aiSvg = ( children ) => (
	<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">{children}</svg>
);

/* A key for the credentials card; a speech mark for the one that sets tone. */
const AI_ICONS = {
	'ai-integration-key': aiSvg(<><circle cx="8" cy="12" r="3.5" {...aiStroke} /><path d="M11.5 12H20M17 12v3M14 12v2" {...aiStroke} /></>),
	'ai-Context-key': aiSvg(<><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5v-7Z" {...aiStroke} /></>),
};

var Theme_cstm_crds = [
	{
		key: "ai-integration-key",
		name: __("Manage API Keys", 'nexter-extension'),
		crd_desc: __(
			"Manage, update, or view your API keys for connected AI providers.",
			"nexter-extension"
		),
		popDesc: __(
			"Configure your AI provider settings including API keys, model selection, and token limits for text and image generation.",
			"nexter-extension"
		),
		read_link: "https://nexterwp.com/help/nexter-extras/ai-integration/?utm_source=nexter-addons&utm_medium=dashboard&utm_campaign=settings",
		cust_link: nexterCustLink + "admin.php?page=nxt_code_snippets",
		doclink: "https://nexterwp.com/help/nexter-extras/ai-integration/?utm_source=nexter-addons&utm_medium=dashboard&utm_campaign=settings",
		formField: {
			key: "ai-integration-key",
			label: __("AI Settings", 'nexter-extension'),
		},
	},
	{
		key: "ai-Context-key",
		name: __("Custom Context", 'nexter-extension'),
		crd_desc: __(
			"Set the writing style, tone, and site-specific instructions. This context will be applied to all AI prompts to deliver more accurate and brand-aligned output.",
			"nexter-extension"
		),
		popDesc: __(
			"Define your business context and targeted audience to help AI generate more relevant and personalized content.",
			"nexter-extension"
		),
		read_link: "https://nexterwp.com/help/nexter-extras/ai-integration/?utm_source=nexter-addons&utm_medium=dashboard&utm_campaign=settings",
		cust_link: nexterCustLink + "admin.php?page=nxt_code_snippets",
		doclink: "https://nexterwp.com/help/nexter-extras/ai-integration/?utm_source=nexter-addons&utm_medium=dashboard&utm_campaign=settings",
		formField: {
			key: "ai-Context-key",
			label: __("AI Context Settings", 'nexter-extension'),
		},
	},
];

const isPro = String(nxtext_ajax_object?.dashData?.extensioninstall ? nxtext_ajax_object?.tpgb_pro : nxtext_ajax_object?.pro).trim() === '1';

const AI_Compatibility = ({ isProPopupVisible, setIsProPopupVisible }) => {
	const [enabledSettings, setEnabledSettings] = useState(() => {
		const extraSettings = nxtext_ajax_object?.dashData?.extOption || {};
		const aiSettings = extraSettings.nxtAiSettings || {};

		const defaultSettings = {
			"ai-integration-key": {
				switch:
					aiSettings.aiIntegrationEnabled !== undefined
						? Boolean(aiSettings.aiIntegrationEnabled)
						: true, // âœ… Already defaults to true
				values: {
					nxtAiModel: aiSettings.nxtAiModel || "chatgpt",
					chatgpt: {
						apiKey: aiSettings.chatgptApiKey || "",
						textMaxTokens: aiSettings.chatgptTextMaxTokens || 4096,
						enableText:
							aiSettings.chatgptEnableText !== undefined
								? Boolean(aiSettings.chatgptEnableText)
								: true, // âœ… Default to true
						enableImage:
							aiSettings.chatgptEnableImage !== undefined
								? Boolean(aiSettings.chatgptEnableImage) && Boolean(isPro)
								: Boolean(isPro),
						isKeyVerified: Boolean(aiSettings.chatgptKeyVerified),
						selectedTextModel: aiSettings.chatgptSelectedTextModel || "gpt-4o", // âœ… ADD THIS
					},
					gemini: {
						apiKey: aiSettings.geminiApiKey || "",
						textMaxTokens: aiSettings.geminiTextMaxTokens || 4096,
						imageMaxTokens: aiSettings.geminiImageMaxTokens || 2048,
						enableText:
							aiSettings.geminiEnableText !== undefined
								? Boolean(aiSettings.geminiEnableText)
								: true, // âœ… Default to true
						enableImage:
							aiSettings.geminiEnableImage !== undefined
								? Boolean(aiSettings.geminiEnableImage) && Boolean(isPro)
								: Boolean(isPro),
						isKeyVerified: Boolean(aiSettings.geminiKeyVerified),
						selectedTextModel:
							aiSettings.geminiSelectedTextModel || "gemini-2.0-flash",
					},
				},
			},
			"ai-Context-key": {
				switch: true,
				values: {
					businessContext: aiSettings.businessContext || "",
					targetedAudience: aiSettings.targetedAudience || "",
				},
			},
		};

		return defaultSettings;
	});

	const [extType, setExtType] = useState("");
	const [isPopupVisible, setIsPopupVisible] = useState(false);
	const [popupData, setPopupData] = useState(null);
	const [selectedModel, setSelectedModel] = useState("chatgpt");
	const [isValidatingKeys, setIsValidatingKeys] = useState(false);
	const [verifiedModel, setVerifiedModel] = useState(null);
	const [keyValidationResults, setKeyValidationResults] = useState({
		chatgpt: null,
		gemini: null,
	});

	const CustomSuccessToast = ({ message = "Successfully Saved" }) => (
		<div className="nxt_success_toast">
			<span className="nxt_success_icon_cover">
				<span className="nxt_success_check_icon">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="18"
						height="18"
						fill="none"
						viewBox="0 0 18 18"
					>
						<g clipPath="url(#a)">
							<path
								fill="#0BAA60"
								d="M8.194.022a9.163 9.163 0 0 0-4.758 1.894c-.687.529-1.578 1.522-2.093 2.332-.222.348-.655 1.236-.81 1.658a10.94 10.94 0 0 0-.451 1.758c-.11.686-.11 1.99 0 2.676.158.972.409 1.754.835 2.623.465.948.948 1.62 1.723 2.399.779.774 1.452 1.257 2.4 1.722.87.426 1.652.676 2.625.834.687.11 1.99.11 2.678 0a8.894 8.894 0 0 0 2.625-.834c.948-.465 1.621-.948 2.4-1.723.775-.778 1.258-1.45 1.723-2.398.31-.63.465-1.042.634-1.676.222-.845.275-1.306.275-2.285 0-.98-.053-1.44-.275-2.286a8.07 8.07 0 0 0-.634-1.676c-.465-.947-.948-1.62-1.723-2.398-.779-.775-1.452-1.257-2.4-1.722a8.761 8.761 0 0 0-2.607-.828c-.518-.08-1.674-.12-2.167-.07Z"
							/>
							<path
								fill="#fff"
								d="M13.722 5.135c.176.056.447.32.521.514a.98.98 0 0 1-.021.722c-.113.229-5.913 5.983-6.174 6.127a.844.844 0 0 1-.803-.003c-.148-.077-2.819-2.469-3.274-2.93a.87.87 0 0 1-.264-.651c.007-.532.398-.891.927-.856.127.01.282.042.342.077.095.046 1.874 1.648 2.452 2.201l.166.162 2.635-2.63c1.449-1.444 2.682-2.652 2.746-2.684.243-.123.461-.137.747-.049Z"
							/>
						</g>
						<defs>
							<clipPath id="a">
								<path fill="#fff" d="M0 18h18V0H0z" />
							</clipPath>
						</defs>
					</svg>
				</span>
				<span className="nxt_success_text">
					{__(message, 'nexter-extension')}
				</span>
			</span>
			<span
				className="nxt_success_close_icon_cover"
				onClick={() => toast.dismiss()}
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="16"
					height="16"
					fill="none"
					viewBox="0 0 20 20"
				>
					<path
						fill="#000"
						d="m11.474 10 3.977 3.977-1.473 1.473L10 11.473 6.023 15.45 4.55 13.977 8.527 10 4.55 6.022 6.023 4.55 10 8.527l3.978-3.978 1.473 1.473L11.474 10Z"
					/>
				</svg>
			</span>
		</div>
	);

	const CustomWarnToast = ({
		message = "Please enable AI Integration first",
	}) => (
		<div className="nxt_success_toast">
			<span className="nxt_success_icon_cover">
				<span className="nxt_success_check_icon">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						fill="none"
						viewBox="0 0 24 24"
					>
						<path
							fill="#e17100"
							d="M12 2.098a2.8 2.8 0 0 1 2.296 1.196l.098.151.002.004 8.47 14.14.007.012a2.8 2.8 0 0 1-2.395 4.199H3.521a2.8 2.8 0 0 1-2.394-4.2l.007-.011 8.47-14.14.001-.004A2.8 2.8 0 0 1 12 2.098m0 1.6a1.2 1.2 0 0 0-1.026.577L2.512 18.4A1.203 1.203 0 0 0 3.538 20.2h16.923a1.202 1.202 0 0 0 1.028-1.795l-8.464-14.13-.088-.127a1.2 1.2 0 0 0-.937-.45m.009 12.452a.85.85 0 1 1 0 1.7h-.01a.85.85 0 1 1 0-1.7zm-.01-7.95a.8.8 0 0 1 .8.8v4a.8.8 0 1 1-1.6 0V9a.8.8 0 0 1 .8-.8"
						/>
					</svg>
				</span>
				<span className="nxt_success_text">
					{__(message, 'nexter-extension')}
				</span>
			</span>
			<span
				className="nxt_success_close_icon_cover"
				onClick={() => toast.dismiss()}
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="16"
					height="16"
					fill="none"
					viewBox="0 0 20 20"
				>
					<path
						fill="#000"
						d="m11.474 10 3.977 3.977-1.473 1.473L10 11.473 6.023 15.45 4.55 13.977 8.527 10 4.55 6.022 6.023 4.55 10 8.527l3.978-3.978 1.473 1.473L11.474 10Z"
					/>
				</svg>
			</span>
		</div>
	);

	const CustomErrorToast = ({ message = "Failed to save toggle state" }) => (
		<div className="nxt_success_toast">
			<span className="nxt_success_icon_cover">
				<span className="nxt_success_check_icon">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						fill="none"
						viewBox="0 0 24 24"
					>
						<path
							fill="#fc4032"
							d="M11.999 1.2c5.965 0 10.8 4.835 10.8 10.8s-4.835 10.8-10.8 10.8-10.8-4.835-10.8-10.8S6.034 1.2 12 1.2m0 1.6a9.2 9.2 0 1 0 0 18.4 9.2 9.2 0 0 0 0-18.4m.01 12.35a.85.85 0 1 1 0 1.7h-.01a.85.85 0 1 1 0-1.7zm-.01-7.95a.8.8 0 0 1 .8.8v4a.8.8 0 1 1-1.6 0V8a.8.8 0 0 1 .8-.8"
						/>
					</svg>
				</span>
				<span className="nxt_success_text">
					{__(message, 'nexter-extension')}
				</span>
			</span>
			<span
				className="nxt_success_close_icon_cover"
				onClick={() => toast.dismiss()}
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="16"
					height="16"
					fill="none"
					viewBox="0 0 20 20"
				>
					<path
						fill="#000"
						d="m11.474 10 3.977 3.977-1.473 1.473L10 11.473 6.023 15.45 4.55 13.977 8.527 10 4.55 6.022 6.023 4.55 10 8.527l3.978-3.978 1.473 1.473L11.474 10Z"
					/>
				</svg>
			</span>
		</div>
	);

	const handleOpenPopup = (data) => {
		// For ai-integration-key, check if toggle is enabled
		if (
			data.key === "ai-integration-key" &&
			!enabledSettings[data.key]?.switch
		) {
			toast.warning(__("Please enable AI Integration first.", "nexter-extension"));
			return;
		}

		setExtType(data.key);
		setPopupData(data);

		// Set the currently selected model from settings only for AI Integration
		if (data.key === "ai-integration-key") {
			const currentModel =
				enabledSettings["ai-integration-key"]?.values?.nxtAiModel || "chatgpt";
			setSelectedModel(currentModel);
		}

		setIsPopupVisible(true);
	};

	const handleClosePopup = () => {
		// 1ï¸âƒ£ Always close PRO popup first
		if (isProPopupVisible) {
			setIsProPopupVisible(false);
			return;
		}

		// 2ï¸âƒ£ Then close normal popup
		if (isPopupVisible) {
			setIsPopupVisible(false);
			setPopupData(null);
		}
	};

	const handleCheckboxChange = async (e, key, opt) => {
		const isChecked = e.target.checked;

		// Update local state first
		const updateSwitch = { ...enabledSettings };
		if (!updateSwitch[key]) {
			updateSwitch[key] = { switch: false, values: {} };
		}
		updateSwitch[key]["switch"] = isChecked;
		setEnabledSettings(updateSwitch);

		// Save to backend
		try {
			const aiIntegrationSettings = updateSwitch["ai-integration-key"].values;
			const chatgptSettings = aiIntegrationSettings.chatgpt;
			const geminiSettings = aiIntegrationSettings.gemini;
			const contextData = updateSwitch["ai-Context-key"].values;

			// âœ… MERGE with existing extOption data to preserve other settings
			const existingData = nxtext_ajax_object?.dashData?.extOption || {};

			const dataToSend = {
				action: "tpgb_connection_data_save",
				"submit-key": "Save",
				tpgb_connection_data: JSON.stringify({
					...existingData,
					nxtAiSettings: {
						aiIntegrationEnabled: isChecked,
						nxtAiModel: aiIntegrationSettings.nxtAiModel || "chatgpt",
						chatgptApiKey: chatgptSettings.apiKey,
						chatgptTextMaxTokens: chatgptSettings.textMaxTokens,
						chatgptEnableText: chatgptSettings.enableText,
						chatgptEnableImage: chatgptSettings.enableImage,
						chatgptKeyVerified: chatgptSettings.isKeyVerified,
						geminiApiKey: geminiSettings.apiKey,
						geminiTextMaxTokens: geminiSettings.textMaxTokens,
						geminiImageMaxTokens: geminiSettings.imageMaxTokens,
						geminiEnableText: geminiSettings.enableText,
						geminiEnableImage: geminiSettings.enableImage,
						geminiKeyVerified: geminiSettings.isKeyVerified,
						businessContext: contextData.businessContext,
						targetedAudience: contextData.targetedAudience,
						chatgptSelectedTextModel: chatgptSettings.selectedTextModel, // âœ… ADD THIS
						geminiSelectedTextModel: geminiSettings.selectedTextModel, // âœ… ADD THIS
					},
				}),
				nonce_tpgb_connection_data: nxtext_ajax_object.ajax_nonce,
			};

			await nxtdash_save_data(e, dataToSend);

			// Update global object with nested structure
			if (!nxtext_ajax_object.dashData.extOption) {
				nxtext_ajax_object.dashData.extOption = {};
			}
			if (!nxtext_ajax_object.dashData.extOption.nxtAiSettings) {
				nxtext_ajax_object.dashData.extOption.nxtAiSettings = {};
			}
			nxtext_ajax_object.dashData.extOption.nxtAiSettings.aiIntegrationEnabled =
				isChecked;

			toast(
				<CustomSuccessToast
					message={
						isChecked
							? "AI Integration enabled successfully!"
							: "AI Integration disabled successfully!"
					}
				/>,
				{
					position: "top-right",
					autoClose: 500,
					limit: 1,
					closeOnClick: true,
					closeButton: false,
					pauseOnHover: false,
					hideProgressBar: true,
					transition: Slide,
					className: "nxt-blocks-success-toast",
				},
			);
		} catch (error) {
			console.error("âŒ Toggle save error:", error);

			toast(<CustomErrorToast message="Failed to save toggle state" />, {
				icon: false,
				position: "top-right",
				autoClose: 800,
				limit: 1,
				closeOnClick: true,
				closeButton: false,
				pauseOnHover: false,
				hideProgressBar: true,
				transition: Slide,
				className: "nxt-blocks-success-toast",
			});

			// Revert state on error
			const revertSwitch = { ...enabledSettings };
			revertSwitch[key]["switch"] = !isChecked;
			setEnabledSettings(revertSwitch);
		}
	};

	const handleModelSelect = (model) => {
		setSelectedModel(model);
	};

	const TOKEN_LIMITS = {
		chatgpt: {
			text: { min: 0, max: 128000, recommended: 4096 },
			image: { min: 0, max: 4096, recommended: 1024 },
		},
		gemini: {
			text: { min: 0, max: 2097152, recommended: 8192 },
			image: { min: 0, max: 16384, recommended: 2048 },
		},
	};

	const handleFieldChange = (field, value) => {
		// âœ… NEW: Reset verification when API key changes
		if (field === "apiKey") {
			setKeyValidationResults((prev) => ({
				...prev,
				[selectedModel]: null,
			}));

			// Reset isKeyVerified
			setEnabledSettings((prev) => ({
				...prev,
				"ai-integration-key": {
					...prev["ai-integration-key"],
					values: {
						...prev["ai-integration-key"].values,
						[selectedModel]: {
							...prev["ai-integration-key"].values[selectedModel],
							apiKey: value,
							isKeyVerified: false, // Reset verification
						},
					},
				},
			}));
			return;
		}

		// Handle token fields with validation
		if (field === "textMaxTokens" || field === "imageMaxTokens") {
			let numValue = value === "" ? 0 : Number(value);

			if (isNaN(numValue)) {
				numValue = 0;
			} else {
				const tokenType = field === "textMaxTokens" ? "text" : "image";
				const limits = TOKEN_LIMITS[selectedModel][tokenType];

				if (numValue < limits.min) {
					numValue = limits.min;
					toast(
						<CustomWarnToast message={`Minimum value is ${limits.min}`} />,
						{
							icon: false,
							position: "top-right",
							autoClose: 800,
							limit: 1,
							closeOnClick: true,
							closeButton: false,
							pauseOnHover: false,
							hideProgressBar: true,
							transition: Slide,
							className: "nxt-blocks-success-toast",
						},
					);
				} else if (numValue > limits.max) {
					numValue = limits.max;
					toast(
						<CustomWarnToast
							message={`Max ${
								selectedModel === "chatgpt" ? "OpenAI" : "Gemini"
							} ${tokenType}: ${limits.max.toLocaleString()}`}
						/>,
						{
							icon: false,
							position: "top-right",
							autoClose: 800,
							limit: 1,
							closeOnClick: true,
							closeButton: false,
							pauseOnHover: false,
							hideProgressBar: true,
							transition: Slide,
							className: "nxt-blocks-success-toast",
						},
					);
				}
			}

			value = numValue;
		}

		const updatedSettings = {
			...enabledSettings,
			"ai-integration-key": {
				...enabledSettings["ai-integration-key"],
				values: {
					...enabledSettings["ai-integration-key"].values,
					[selectedModel]: {
						...enabledSettings["ai-integration-key"].values[selectedModel],
						[field]: value,
					},
				},
			},
		};
		setEnabledSettings(updatedSettings);
	};

	const handleContextFieldChange = (field, value) => {
		const updatedSettings = {
			...enabledSettings,
			"ai-Context-key": {
				...enabledSettings["ai-Context-key"],
				values: {
					...enabledSettings["ai-Context-key"].values,
					[field]: value,
				},
			},
		};
		setEnabledSettings(updatedSettings);
	};

	const handlePopupSave = async (e) => {
		if (popupData) {
			if (popupData.key === "ai-integration-key") {
				const updatedSettings = {
					...enabledSettings,
					"ai-integration-key": {
						...enabledSettings["ai-integration-key"],
						values: {
							...enabledSettings["ai-integration-key"].values,
							nxtAiModel: selectedModel,
						},
					},
				};

				setEnabledSettings(updatedSettings);

				const chatgptSettings =
					updatedSettings["ai-integration-key"].values.chatgpt;
				const geminiSettings =
					updatedSettings["ai-integration-key"].values.gemini;
				const contextData = enabledSettings["ai-Context-key"].values;

				// âœ… MERGE with existing extOption data to preserve other settings
				const existingData = nxtext_ajax_object?.dashData?.extOption || {};

				const dataToSend = {
					action: "tpgb_connection_data_save",
					"submit-key": "Save",
					tpgb_connection_data: JSON.stringify({
						...existingData, // ✅ Keep all existing settings

						// ✅ Nest all AI settings under nxtAiSettings
						nxtAiSettings: {
							aiIntegrationEnabled:
								updatedSettings["ai-integration-key"].switch,
							nxtAiModel: selectedModel,
							chatgptApiKey: chatgptSettings.apiKey,
							chatgptTextMaxTokens: chatgptSettings.textMaxTokens,
							chatgptEnableText: chatgptSettings.enableText,
							chatgptEnableImage: chatgptSettings.enableImage,
							chatgptKeyVerified: chatgptSettings.isKeyVerified,
							geminiApiKey: geminiSettings.apiKey,
							geminiTextMaxTokens: geminiSettings.textMaxTokens,
							geminiImageMaxTokens: geminiSettings.imageMaxTokens,
							geminiEnableText: geminiSettings.enableText,
							geminiEnableImage: geminiSettings.enableImage,
							geminiKeyVerified: geminiSettings.isKeyVerified,
							businessContext: contextData.businessContext,
							targetedAudience: contextData.targetedAudience,
							chatgptSelectedTextModel: chatgptSettings.selectedTextModel, // ✅ ADD THIS
							geminiSelectedTextModel: geminiSettings.selectedTextModel, // ✅ ADD THIS
						},
					}),
					nonce_tpgb_connection_data: nxtext_ajax_object.ajax_nonce,
				};

				nxtdash_save_data(e, dataToSend)
					.then((response) => {
						if (!nxtext_ajax_object.dashData.extOption) {
							nxtext_ajax_object.dashData.extOption = {};
						}
						if (!nxtext_ajax_object.dashData.extOption.nxtAiSettings) {
							nxtext_ajax_object.dashData.extOption.nxtAiSettings = {};
						}

						// Update nested global settings
						const aiSettings =
							nxtext_ajax_object.dashData.extOption.nxtAiSettings;
						aiSettings.aiIntegrationEnabled =
							updatedSettings["ai-integration-key"].switch;
						aiSettings.nxtAiModel = selectedModel;
						aiSettings.chatgptApiKey = chatgptSettings.apiKey;
						aiSettings.chatgptTextMaxTokens = chatgptSettings.textMaxTokens;
						aiSettings.chatgptEnableText = chatgptSettings.enableText;
						aiSettings.chatgptEnableImage = chatgptSettings.enableImage;
						aiSettings.chatgptKeyVerified = chatgptSettings.isKeyVerified;
						aiSettings.geminiApiKey = geminiSettings.apiKey;
						aiSettings.geminiTextMaxTokens = geminiSettings.textMaxTokens;
						aiSettings.geminiImageMaxTokens = geminiSettings.imageMaxTokens;
						aiSettings.geminiEnableText = geminiSettings.enableText;
						aiSettings.geminiEnableImage = geminiSettings.enableImage;
						aiSettings.geminiKeyVerified = geminiSettings.isKeyVerified;
						aiSettings.businessContext = contextData.businessContext;
						aiSettings.targetedAudience = contextData.targetedAudience;

						toast(
							<CustomSuccessToast
								message={`${
									selectedModel === "chatgpt" ? "ChatGPT" : "Gemini"
								} settings saved successfully!`}
							/>,
							{
								position: "top-right",
								autoClose: 500,
								limit: 1,
								closeOnClick: true,
								closeButton: false,
								pauseOnHover: false,
								hideProgressBar: true,
								transition: Slide,
								className: "nxt-blocks-success-toast",
							},
						);
						handleClosePopup();
					})
					.catch((error) => {
						console.error("Save error:", error);
						toast(<CustomErrorToast message="Failed to save AI settings" />, {
							icon: false,
							position: "top-right",
							autoClose: 800,
							limit: 1,
							closeOnClick: true,
							closeButton: false,
							pauseOnHover: false,
							hideProgressBar: true,
							transition: Slide,
							className: "nxt-blocks-success-toast",
						});
					});
			} else if (popupData.key === "ai-Context-key") {
				const contextSettings = enabledSettings["ai-Context-key"].values;

				if (!contextSettings.businessContext) {
					toast(<CustomErrorToast message="Please enter Business Context" />, {
						icon: false,
						position: "top-right",
						autoClose: 800,
						limit: 1,
						closeOnClick: true,
						closeButton: false,
						pauseOnHover: false,
						hideProgressBar: true,
						transition: Slide,
						className: "nxt-blocks-success-toast",
					});
					return;
				}

				if (!contextSettings.targetedAudience) {
					toast(<CustomWarnToast message="Please enter Targeted Audience" />, {
						icon: false,
						position: "top-right",
						autoClose: 800,
						limit: 1,
						closeOnClick: true,
						closeButton: false,
						pauseOnHover: false,
						hideProgressBar: true,
						transition: Slide,
						className: "nxt-blocks-success-toast",
					});
					return;
				}

				const aiIntegrationSettings =
					enabledSettings["ai-integration-key"].values;
				const chatgptSettings = aiIntegrationSettings.chatgpt;
				const geminiSettings = aiIntegrationSettings.gemini;

				// âœ… MERGE with existing extOption data to preserve other settings
				const existingData = nxtext_ajax_object?.dashData?.extOption || {};

				const dataToSend = {
					action: "tpgb_connection_data_save",
					"submit-key": "Save",
					tpgb_connection_data: JSON.stringify({
						...existingData, // âœ… Keep all existing settings

						// âœ… Nest all AI settings under nxtAiSettings
						nxtAiSettings: {
							aiIntegrationEnabled:
								enabledSettings["ai-integration-key"].switch,
							nxtAiModel: aiIntegrationSettings.nxtAiModel,
							chatgptApiKey: chatgptSettings.apiKey,
							chatgptTextMaxTokens: chatgptSettings.textMaxTokens,
							chatgptEnableText: chatgptSettings.enableText,
							chatgptEnableImage: chatgptSettings.enableImage,
							chatgptKeyVerified: chatgptSettings.isKeyVerified,
							geminiApiKey: geminiSettings.apiKey,
							geminiTextMaxTokens: geminiSettings.textMaxTokens,
							geminiImageMaxTokens: geminiSettings.imageMaxTokens,
							geminiEnableText: geminiSettings.enableText,
							geminiEnableImage: geminiSettings.enableImage,
							geminiKeyVerified: geminiSettings.isKeyVerified,
							businessContext: contextSettings.businessContext,
							targetedAudience: contextSettings.targetedAudience,
						},
					}),
					nonce_tpgb_connection_data: nxtext_ajax_object.ajax_nonce,
				};

				nxtdash_save_data(e, dataToSend)
					.then((response) => {
						if (!nxtext_ajax_object.dashData.extOption) {
							nxtext_ajax_object.dashData.extOption = {};
						}
						if (!nxtext_ajax_object.dashData.extOption.nxtAiSettings) {
							nxtext_ajax_object.dashData.extOption.nxtAiSettings = {};
						}

						const aiSettings =
							nxtext_ajax_object.dashData.extOption.nxtAiSettings;
						aiSettings.aiIntegrationEnabled =
							enabledSettings["ai-integration-key"].switch;
						aiSettings.businessContext = contextSettings.businessContext;
						aiSettings.targetedAudience = contextSettings.targetedAudience;

						toast(
							<CustomSuccessToast message="AI Context settings saved successfully!" />,
							{
								position: "top-right",
								autoClose: 500,
								limit: 1,
								closeOnClick: true,
								closeButton: false,
								pauseOnHover: false,
								hideProgressBar: true,
								transition: Slide,
								className: "nxt-blocks-success-toast",
							},
						);

						handleClosePopup();
					})
					.catch((error) => {
						console.error("Save error:", error);
						toast(
							<CustomErrorToast message="Failed to save AI Context settings" />,
							{
								icon: false,
								position: "top-right",
								autoClose: 800,
								limit: 1,
								closeOnClick: true,
								closeButton: false,
								pauseOnHover: false,
								hideProgressBar: true,
								transition: Slide,
								className: "nxt-blocks-success-toast",
							},
						);
					});
			}
		}
	};

	// Get current model settings for display
	const currentModelSettings = enabledSettings["ai-integration-key"]?.values?.[
		selectedModel
	] || {
		apiKey: "",
		textMaxTokens: 4096,
		imageMaxTokens: 2048,
		enableText: true,
		enableImage: true,
		isKeyVerified: false,
		selectedTextModel:
			selectedModel === "chatgpt" ? "gpt-4o" : "gemini-2.0-flash",
	};

	// Get AI Context settings
	const contextSettings = enabledSettings["ai-Context-key"]?.values || {
		businessContext: "",
		targetedAudience: "",
	};

	const popupContent = {
		"ai-integration-key": {
			title: __("API Key", "nexter-extension"),
			description: __("Enter your LLM API Keys to enable AI-powered content generation.", "nexter-extension"),
		},
		"ai-Context-key": {
			title: __( "Add Website Custom Context", "nexter-extension"),
			description: __("Set the writing style, tone, and site-specific instructions. This context will be applied to all AI prompts to deliver more accurate and brand-aligned output. ", "nexter-extension"),
		},
	};

	const isValidApiKeyFormat = (model, apiKey) => {
		if (!apiKey?.trim()) return false;

		const trimmedKey = apiKey.trim();

		if (model === "chatgpt") {
			// Old format: sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (51 chars)
			const oldFormat = /^sk-[A-Za-z0-9]{48}$/;
			// New format: sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (minimum 56 chars)
			const newFormat = /^sk-proj-[A-Za-z0-9_-]{48,}$/;

			// Remove the length check - it's too restrictive
			return oldFormat.test(trimmedKey) || newFormat.test(trimmedKey);
		} else if (model === "gemini") {
			// Old format: exactly 39 characters starting with AIza
			const oldFormat = /^AIza[A-Za-z0-9_-]{35}$/;
			// New format: starts with "AQ." followed by base64url characters (variable length)
			const newFormat = /^AQ\.[A-Za-z0-9_-]{20,}$/;

			return oldFormat.test(trimmedKey) || newFormat.test(trimmedKey);
		}

		return false;
	};
	const testApiKey = async (model, apiKey) => {
		if (!isValidApiKeyFormat(model, apiKey)) {
			setKeyValidationResults((prev) => ({
				...prev,
				[model]: "invalid",
			}));
			toast(
				<CustomErrorToast
					message={`Invalid ${
						model === "chatgpt" ? "OpenAI" : "Gemini"
					} API key format`}
				/>,
				{
					icon: false,
					position: "top-right",
					autoClose: 800,
					limit: 1,
					closeOnClick: true,
					closeButton: false,
					pauseOnHover: false,
					hideProgressBar: true,
					transition: Slide,
					className: "nxt-blocks-success-toast",
				},
			);
			return false;
		}

		setIsValidatingKeys(true);

		try {
			let response;

			if (model === "chatgpt") {
				response = await fetch("https://api.openai.com/v1/models", {
					method: "GET",
					headers: {
						Authorization: `Bearer ${apiKey}`,
						"Content-Type": "application/json",
					},
				});
			} else if (model === "gemini") {
				response = await fetch(
					"https://generativelanguage.googleapis.com/v1beta/models",
					{
						method: "GET",
						headers: {
							"Content-Type": "application/json",
							"x-goog-api-key": apiKey,
						},
					},
				);
			}

			if (response.ok) {
				setKeyValidationResults((prev) => ({
					...prev,
					[model]: "valid",
				}));

				// âœ… NEW: Update isKeyVerified in state
				setEnabledSettings((prev) => ({
					...prev,
					"ai-integration-key": {
						...prev["ai-integration-key"],
						values: {
							...prev["ai-integration-key"].values,
							[model]: {
								...prev["ai-integration-key"].values[model],
								isKeyVerified: true,
							},
						},
					},
				}));

				// Show "Verified" for 1 second
				setVerifiedModel(model);
				setTimeout(() => {
					setVerifiedModel(null);
				}, 1000);

				toast(
					<CustomSuccessToast
						message={`${
							model === "chatgpt" ? "OpenAI" : "Gemini"
						} API key is valid!`}
					/>,
					{
						position: "top-right",
						autoClose: 500,
						limit: 1,
						closeOnClick: true,
						closeButton: false,
						pauseOnHover: false,
						hideProgressBar: true,
						transition: Slide,
						className: "nxt-blocks-success-toast",
					},
				);
				return true;
			} else {
				const errorData = await response.json();
				setKeyValidationResults((prev) => ({
					...prev,
					[model]: "invalid",
				}));

				// âœ… NEW: Set isKeyVerified to false on error
				setEnabledSettings((prev) => ({
					...prev,
					"ai-integration-key": {
						...prev["ai-integration-key"],
						values: {
							...prev["ai-integration-key"].values,
							[model]: {
								...prev["ai-integration-key"].values[model],
								isKeyVerified: false,
							},
						},
					},
				}));

				// Show "Verified" for 1 second
				setVerifiedModel(model);
				setTimeout(() => {
					setVerifiedModel(null);
				}, 1000);

				toast(
					<CustomErrorToast
						message={
							// errorData?.error?.message ||
							// errorData?.error ||
							"Invalid API key"
						}
					/>,
					{
						icon: false,
						position: "top-right",
						autoClose: 800,
						limit: 1,
						closeOnClick: true,
						closeButton: false,
						pauseOnHover: false,
						hideProgressBar: true,
						transition: Slide,
						className: "nxt-blocks-success-toast",
					},
				);
				return false;
			}
		} catch (error) {
			console.error("API key validation error:", error);
			setKeyValidationResults((prev) => ({
				...prev,
				[model]: "invalid",
			}));

			// âœ… NEW: Set isKeyVerified to false on error
			setEnabledSettings((prev) => ({
				...prev,
				"ai-integration-key": {
					...prev["ai-integration-key"],
					values: {
						...prev["ai-integration-key"].values,
						[model]: {
							...prev["ai-integration-key"].values[model],
							isKeyVerified: false,
						},
					},
				},
			}));

			toast(
				<CustomErrorToast message="Failed to validate API key. Please check your connection." />,
				{
					icon: false,
					position: "top-right",
					autoClose: 800,
					limit: 1,
					closeOnClick: true,
					closeButton: false,
					pauseOnHover: false,
					hideProgressBar: true,
					transition: Slide,
					className: "nxt-blocks-success-toast",
				},
			);
			return false;
		} finally {
			setIsValidatingKeys(false);
		}
	};

	const handleValidateApiKey = (e) => {
		e.preventDefault(); // Prevent label's default behavior
		e.stopPropagation(); // Stop event from bubbling to label

		const apiKey = currentModelSettings.apiKey;
		if (!apiKey || apiKey.trim() === "") {
			toast(<CustomWarnToast message="Please enter an API key first" />, {
				icon: false,
				position: "top-right",
				autoClose: 800,
				limit: 1,
				closeOnClick: true,
				closeButton: false,
				pauseOnHover: false,
				hideProgressBar: true,
				transition: Slide,
				className: "nxt-blocks-success-toast",
			});
			return;
		}
		testApiKey(selectedModel, apiKey);
	};

	const handleRevokeApiKey = (e) => {
		e.preventDefault();
		e.stopPropagation();

		// Clear the API key
		handleFieldChange("apiKey", "");

		// Reset verification status
		setKeyValidationResults((prev) => ({
			...prev,
			[selectedModel]: null,
		}));

		// Update isKeyVerified to false
		setEnabledSettings((prev) => ({
			...prev,
			"ai-integration-key": {
				...prev["ai-integration-key"],
				values: {
					...prev["ai-integration-key"].values,
					[selectedModel]: {
						...prev["ai-integration-key"].values[selectedModel],
						isKeyVerified: false,
					},
				},
			},
		}));

		toast(
			<CustomSuccessToast
				message={`${
					selectedModel === "chatgpt" ? "OpenAI" : "Gemini"
				} API key revoked`}
			/>,
			{
				icon: false,
				position: "top-right",
				autoClose: 800,
				limit: 1,
				closeOnClick: true,
				closeButton: false,
				pauseOnHover: false,
				hideProgressBar: true,
				transition: Slide,
				className: "nxt-blocks-success-toast",
			},
		);
	};
	useEffect(() => {
		const handleEscapeKey = (event) => {
			if (event.key === "Escape") {
				handleClosePopup();
			}
		};

		// Attach listener if ANY popup is open
		if (isPopupVisible || isProPopupVisible) {
			document.addEventListener("keydown", handleEscapeKey);
		}

		return () => {
			document.removeEventListener("keydown", handleEscapeKey);
		};
	}, [isPopupVisible, isProPopupVisible]);

	const maskApiKey = (apiKey) => {
		if (!apiKey || apiKey.trim() === "") {
			return "";
		}

		const trimmedKey = apiKey.trim();

		// Show only last 4 characters
		if (trimmedKey.length <= 4) {
			return trimmedKey;
		}

		const visiblePart = trimmedKey.slice(-4);
		const maskedLength = trimmedKey.length - 4;
		const masked = "•".repeat(maskedLength);

		return masked + visiblePart;
	};
	const integrationSwitchOn = enabledSettings["ai-integration-key"]?.switch === true;

	const warnToast = (message) => toast(
		<CustomWarnToast message={message} />,
		{
			icon: false,
			position: "top-right",
			autoClose: 800,
			limit: 1,
			closeOnClick: true,
			closeButton: false,
			pauseOnHover: false,
			hideProgressBar: true,
			transition: Slide,
			className: "nxt-blocks-success-toast",
		},
	);

	const handleIntegrationFeatureToggle = (featureKey, val) => {
		if (!currentModelSettings.isKeyVerified) {
			warnToast(__("Please verify your API key first", "nexter-extension"));
			return;
		}
		if (featureKey === "enableImage" && !isPro) {
			setIsProPopupVisible(true);
			return;
		}
		handleFieldChange(featureKey, val);
	};

	const AI_MODELS = {
		chatgpt: [
			// âœ… GPT-5 Series (Latest Reasoning Models)
			{ value: "gpt-5.2", label: __( "GPT-5.2 (Latest)", "nexter-extension" ) },
			{ value: "gpt-5.1", label: __( "GPT-5.1", "nexter-extension" ) },
			{ value: "gpt-5-chat-latest", label: __( "GPT-5 Chat Latest", "nexter-extension" ) },
			{ value: "gpt-5", label: __( "GPT-5", "nexter-extension" ) },
			{ value: "gpt-5-mini", label: __( "GPT-5 Mini", "nexter-extension" ) },

			// âœ… GPT-4.1 Series (Most Recent Stable)
			{ value: "gpt-4.1", label: __( "GPT-4.1", "nexter-extension" ) },
			{ value: "gpt-4.1-mini", label: __( "GPT-4.1 Mini", "nexter-extension" ) },
			{ value: "gpt-4.1-nano", label: __( "GPT-4.1 Nano", "nexter-extension" ) },

			// âœ… GPT-4o Series (Omni Models - Multimodal)
			{ value: "gpt-4o", label: __( "GPT-4o", "nexter-extension" ) },
			{ value: "gpt-4o-mini", label: __( "GPT-4o Mini", "nexter-extension" ) },
			{ value: "chatgpt-4o-latest", label: __( "ChatGPT-4o Latest", "nexter-extension" ) },

			// âœ… GPT-4 Turbo Series
			{ value: "gpt-4-turbo", label: __( "GPT-4 Turbo", "nexter-extension" ) },
			{
				value: "gpt-4-turbo-2024-04-09",
				label: __( "GPT-4 Turbo (2024-04-09)", "nexter-extension" ),
			},

			// âœ… GPT-4 Classic
			{ value: "gpt-4", label: __( "GPT-4", "nexter-extension" ) },

			// âœ… GPT-3.5 Series (Budget-Friendly)
			{ value: "gpt-3.5-turbo", label: __( "GPT-3.5 Turbo", "nexter-extension" ) },
			{ value: "gpt-3.5-turbo-16k", label: __( "GPT-3.5 Turbo 16K", "nexter-extension" ) },

			// âœ… o-Series (Reasoning Models)
			{ value: "o1", label: __( "o1", "nexter-extension" ) },
			{ value: "o3", label: __( "o3", "nexter-extension" ) },
			{ value: "o3-mini", label: __( "o3 Mini", "nexter-extension" ) },
			{ value: "o4-mini", label: __( "o4 Mini", "nexter-extension" ) },
		],

		gemini: [
			// âœ… Gemini 3 Series (Latest - November 2025)
			{ value: "gemini-3-pro-preview", label: __( "Gemini 3 Pro", "nexter-extension" ) },
			{ value: "gemini-3-flash-preview", label: __( "Gemini 3 Flash", "nexter-extension" ) },

			// âœ… Gemini 2.5 Series (Current Production Models)
			{ value: "gemini-2.5-pro", label: __( "Gemini 2.5 Pro", "nexter-extension" ) },

			{ value: "gemini-2.5-flash", label: __( "Gemini 2.5 Flash", "nexter-extension" ) },

			{ value: "gemini-2.5-flash-lite", label: __( "Gemini 2.5 Flash-Lite", "nexter-extension" ) },

			// âœ… Gemini 2.0 Series
			{ value: "gemini-2.0-flash", label: __( "Gemini 2.0 Flash", "nexter-extension" ) },

			// âœ… Open Models
			{ value: "gemma-3-1b-it", label: __( "Gemma 3 1B (Open)", "nexter-extension" ) },
			{ value: "gemma-3-4b-it", label: __( "Gemma 3 4B (Open)", "nexter-extension" ) },
			{ value: "gemma-3-12b-it", label: __( "Gemma 3 12B (Open)", "nexter-extension" ) },
			{ value: "gemma-3-27b-it", label: __( "Gemma 3 27B (Open)", "nexter-extension" ) },
		],
	};

	const apiKeyLinks =
		selectedModel === "chatgpt"
			? {
					help: "https://help.openai.com/en/articles/4936850-where-do-i-find-my-openai-api-key",
					manage: "https://platform.openai.com/docs/api-reference/introduction",
					usage: "https://platform.openai.com/api-keys",
			  }
			: {
					help: "https://ai.google.dev/gemini-api/docs/api-key",
					manage: "https://ai.google.dev/gemini-api/docs",
					usage:
						"https://docs.cloud.google.com/vertex-ai/generative-ai/docs/start/api-keys?usertype=expressmode",
			  };

	const verifyButtonLabel = () => {
		if (isValidatingKeys) {
			return <Spinner size="sm" />;
		}
		if (currentModelSettings.isKeyVerified) {
			return __("Revoke", "nexter-extension");
		}
		if (verifiedModel === selectedModel) {
			return __("Verified", "nexter-extension");
		}
		return __("Verify", "nexter-extension");
	};

	const noNegative = (e) => {
		if (["-", "+", "e", "E"].includes(e.key)) {
			e.preventDefault();
		}
	};

	const renderProviderPanel = () => (
		<>
			<NxPanelGroup title={__("Provider", "nexter-extension")}>
				<NxPanelRow label={__("AI provider", "nexter-extension")} stacked>
					<Segmented
						className="nxt_seg_fill"
						options={[
							{ value: "chatgpt", label: __("OpenAI", "nexter-extension") },
							{ value: "gemini", label: __("Google Gemini", "nexter-extension") },
						]}
						value={selectedModel}
						onChange={handleModelSelect}
					/>
				</NxPanelRow>
				<NxPanelRow label={__("API Key", "nexter-extension")} htmlFor={`${selectedModel}_api_key`} stacked>
					<div className="nxt_inline_action">
						<input
							className="nx-input"
							id={`${selectedModel}_api_key`}
							autoComplete="off"
							spellCheck={false}
							value={
								currentModelSettings.isKeyVerified
									? maskApiKey(currentModelSettings.apiKey)
									: currentModelSettings.apiKey
							}
							placeholder={
								selectedModel === "chatgpt"
									? __("sk-proj-...", "nexter-extension")
									: __("AIza...", "nexter-extension")
							}
							onChange={(e) => handleFieldChange("apiKey", e.target.value)}
						/>
						<button
							type="button"
							className={"nx-btn nx-btn--sm " + (currentModelSettings.isKeyVerified ? "nx-btn--danger" : "nx-btn--primary")}
							onClick={currentModelSettings.isKeyVerified ? handleRevokeApiKey : handleValidateApiKey}
						>
							{verifyButtonLabel()}
						</button>
					</div>
					<div className="nxt_link_row">
						{!currentModelSettings.isKeyVerified && (
							<a className="nx-link" target="_blank" rel="noopener noreferrer" href={apiKeyLinks.help}>
								{__("How to get API Key?", "nexter-extension")}
							</a>
						)}
						{currentModelSettings.apiKey && currentModelSettings.isKeyVerified && (
							<>
								<a className="nx-link" target="_blank" rel="noopener noreferrer" href={apiKeyLinks.manage}>
									{__("Manage API Key", "nexter-extension")}
								</a>
								<a className="nx-link" target="_blank" rel="noopener noreferrer" href={apiKeyLinks.usage}>
									{__("Usage History", "nexter-extension")}
								</a>
							</>
						)}
					</div>
				</NxPanelRow>
			</NxPanelGroup>

			{/* Off until a key is verified - the switches say why rather than
			    vanishing. */}
			<NxPanelGroup title={__("Features", "nexter-extension")}>
				<NxPanelRow
					label={__("Text Generation", "nexter-extension")}
					description={selectedModel === "chatgpt"
						? __("Enable to allow OpenAI for text generation.", "nexter-extension")
						: __("Enable to allow Gemini for text generation.", "nexter-extension")}
					disabled={!currentModelSettings.isKeyVerified}
					control={
						<NxSwitch
							checked={!!currentModelSettings.enableText}
							disabled={!currentModelSettings.isKeyVerified}
							label={__("Text Generation", "nexter-extension")}
							onChange={(val) => handleIntegrationFeatureToggle("enableText", val)}
						/>
					}
				/>
				<NxPanelRow
					label={__("Image Generation", "nexter-extension")}
					description={selectedModel === "chatgpt"
						? __("Enable to allow OpenAI for image generation.", "nexter-extension")
						: __("Enable Gemini image generation", "nexter-extension")}
					disabled={!currentModelSettings.isKeyVerified || !isPro}
					control={!isPro
						? <span className="nx-badge nx-badge--sm nx-badge--primary">{__("PRO", "nexter-extension")}</span>
						: <NxSwitch
							checked={!!currentModelSettings.enableImage}
							disabled={!currentModelSettings.isKeyVerified}
							label={__("Image Generation", "nexter-extension")}
							onChange={(val) => handleIntegrationFeatureToggle("enableImage", val)}
						/>
					}
				/>
			</NxPanelGroup>

			{(currentModelSettings.enableText || (selectedModel === "gemini" && currentModelSettings.enableImage)) && (
				<NxPanelGroup title={__("Limits", "nexter-extension")}>
					{currentModelSettings.enableText && (
						<>
							<NxPanelRow
								label={__("Text Model", "nexter-extension")}
								description={__("Select which AI model to use for text generation", "nexter-extension")}
								stacked
							>
								<Dropdown
									options={AI_MODELS[selectedModel].map((model) => ({
										label: model.label,
										value: model.value,
									}))}
									value={currentModelSettings.selectedTextModel}
									onChange={(val) => handleFieldChange("selectedTextModel", val)}
									ariaLabel={__("Text Model", "nexter-extension")}
								/>
							</NxPanelRow>
							<NxPanelRow
								label={__("Max Text Tokens per Prompt", "nexter-extension")}
								description={__("Generation stops past this many tokens per prompt. 0 means no limit.", "nexter-extension")}
								htmlFor={`${selectedModel}_text_max_tokens`}
								control={
									<input
										type="number"
										className="nx-input nx-input--sm nxt_num"
										id={`${selectedModel}_text_max_tokens`}
										placeholder="4096"
										value={currentModelSettings.textMaxTokens}
										onChange={(e) => handleFieldChange("textMaxTokens", e.target.value)}
										onKeyDown={noNegative}
										min={TOKEN_LIMITS[selectedModel].text.min}
										max={TOKEN_LIMITS[selectedModel].text.max}
									/>
								}
							/>
						</>
					)}
					{selectedModel === "gemini" && currentModelSettings.enableImage && (
						<NxPanelRow
							label={__("Max Image Tokens per Prompt", "nexter-extension")}
							description={__("Generation stops past this many tokens per prompt. 0 means no limit.", "nexter-extension")}
							htmlFor="gemini_image_max_tokens"
							control={
								<input
									type="number"
									className="nx-input nx-input--sm nxt_num"
									id="gemini_image_max_tokens"
									placeholder="2048"
									value={currentModelSettings.imageMaxTokens}
									onChange={(e) => handleFieldChange("imageMaxTokens", e.target.value)}
									onKeyDown={noNegative}
									min={TOKEN_LIMITS.gemini.image.min}
									max={TOKEN_LIMITS.gemini.image.max}
								/>
							}
						/>
					)}
				</NxPanelGroup>
			)}
		</>
	);

	return (
		<>
			<NxPage narrow title={__("AI Integration", "nexter-extension")}>
				<NxFeatureGrid>
					{Theme_cstm_crds.map((item) => (
						<NxFeatureCard
							key={item.key}
							icon={AI_ICONS[item.key]}
							title={item.name}
							description={item.crd_desc}
							isEnabled={
								item.key === "ai-Context-key"
									? integrationSwitchOn
									: !!enabledSettings[item.key]?.switch
							}
							onChange={
								item.key === "ai-Context-key"
									? undefined
									: (e) => handleCheckboxChange(e, item.key, "extra")
							}
							onSettingsClick={() => handleOpenPopup(item)}
							docsHref={
								item.read_link &&
								!(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link === "on")
									? item.read_link
									: ""
							}
							docsLabel={__('Read Docs', 'nexter-extension')}
						/>
					))}
				</NxFeatureGrid>

				{isPopupVisible && popupData && (
					<Modal
						open={isPopupVisible}
						title={popupContent[popupData.key]?.title}
						byline={popupContent[popupData.key]?.description}
						onClose={handleClosePopup}
						className={extType ? `${extType}-popup` : ""}
						size="lg"
						footer={
							<NxPanelFooter
								docHref={popupData.doclink && popupData.doclink !== "#" && !(nxtext_ajax_object?.dashData?.whiteLabel?.nxt_help_link == 'on') ? popupData.doclink : ''}
								docLabel={__("Read How it Works", "nexter-extension")}
								onSave={handlePopupSave}
								saveLabel={__("Save", "nexter-extension")}
							/>
						}
					>
						{popupData.key === "ai-integration-key" && renderProviderPanel()}

						{popupData.key === "ai-Context-key" && (
							<NxPanelGroup>
								<NxPanelRow
									label={__("About Business", "nexter-extension")}
									description={__("Your offerings, positioning and what sets you apart. The AI writes to match it.", "nexter-extension")}
									htmlFor="business_context"
									stacked
								>
									<Textarea
										id="business_context"
										rows={4}
										value={contextSettings.businessContext}
										placeholder={__("Describe your business, industry, products/services...", "nexter-extension")}
										onChange={(e) => handleContextFieldChange("businessContext", e.target.value)}
									/>
								</NxPanelRow>
								<NxPanelRow
									label={__("About Target Audience", "nexter-extension")}
									description={__("Who you write for - their needs and goals - so tone and depth fit.", "nexter-extension")}
									htmlFor="targeted_audience"
									stacked
								>
									<Textarea
										id="targeted_audience"
										rows={4}
										value={contextSettings.targetedAudience}
										placeholder={__("Describe your target audience demographics, interests, pain points...", "nexter-extension")}
										onChange={(e) => handleContextFieldChange("targetedAudience", e.target.value)}
									/>
								</NxPanelRow>
							</NxPanelGroup>
						)}
					</Modal>
				)}

				<ToastContainer
					position="top-right"
					autoClose={500}
					limit={1}
					closeOnClick={true}
					closeButton={false}
					pauseOnHover={false}
					hideProgressBar={true}
					transition={Slide}
				/>
			</NxPage>
		</>
	);
};

export default AI_Compatibility;
