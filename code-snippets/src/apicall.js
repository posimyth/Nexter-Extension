// Fetch Data From AJAX
export const nxtdash_fetch_api = async (args) => {
    if (args) {
        try {
            const response = await fetch(nxt_code_snippet_data.ajax_url, {
                method: 'POST',
                body: args
            });

            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            return error.message;
        }
    } else {
        return false;
    }
}

// Form Append Data
export const appendFormData = (form, data) => {
    for (const key in data) {
        if (data.hasOwnProperty(key)) {
            form.append(key, data[key]);
        }
    }
};

// Save Data 
export const nxtdash_save_data = async (e,args) => {
	e.target.innerHTML = 'Saving...'

	try {
		const response = await nxtdash_fetch_api(args),
        data = await response;
    
        if (data && data.success) {
           e.target.innerHTML = 'Done';
            setTimeout(() => {
                e.target.innerHTML = 'Save';
            }, 2000);
        }
	  
	} catch (error) {
		console.error('Error In Save Data :', error);
	}
}

export const nxt_get_list_data = async () => {
    try {
        const response = await fetch(nxt_code_snippet_data.ajax_url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                action: 'fetch_code_snippet_list',
                nonce: nxt_code_snippet_data?.nonce,
            }),
        });

        const data = await response.json();

        if (data.success) {
            window.codeList = data.data;
            return data.data;
        } else {
            throw new Error("Failed to fetch code snippets");
        }
    } catch (error) {
        console.error("Fetch Error:", error);
        return null;
    }
};

export const nxtInstallCall = async (e, reload = true, slug="") => {
    let ajxData = new FormData(),
        formData = {};

    Object.assign(formData, {
        action: 'nexter_ext_plugin_install',
        slug : slug,
        nexter_nonce: nxt_code_snippet_data.ajax_nonce,
    });
    appendFormData(ajxData, formData);
    if(slug=='nexter-extension'){
        e.target.innerHTML = 'Installing Nexter Extension';
    }
    try {
        const response = await nxtdash_fetch_api(ajxData);
        const data = await response;

        if (data) {
            setTimeout(() => {
                if(slug=='nexter-extension'){
                    e.target.innerHTML = 'Activate Extension';
                }
            }, 2000);
            if(slug=='nexter-extension'){
                nxt_code_snippet_data.extensioninstall = data.Success;
            }
            
            if(reload){
                window.location.reload();
            }
            
        }
    } catch (error) {
        console.error('Error in Cache :', error);
    }
}