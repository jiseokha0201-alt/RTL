document.addEventListener('DOMContentLoaded', function() {
    // --- DOM Elements ---
    
    // Static Generator Elements
    const moduleBtns = document.querySelectorAll('.module-btn');
    const currentModuleTitle = document.getElementById('current-module-title');
    const generateBtn = document.getElementById('generate-btn');
    const fifoTypeGroup = document.getElementById('fifo-type-group');
    const dataWidthGroup = document.getElementById('data-width-group');
    const depthGroup = document.getElementById('depth-group');
    const dataWidthInput = document.getElementById('data_width');
    const depthInput = document.getElementById('depth');
    
    const codeOutput = document.getElementById('code-output');
    const alertContainer = document.getElementById('alert-container');
    const copyBtn = document.getElementById('copy-btn');
    const copyText = document.getElementById('copy-text');
    const simulateBtn = document.getElementById('simulate-btn');
    
    const simModal = document.getElementById('sim-modal');
    const closeSimBtn = document.getElementById('close-sim-btn');
    const simLoading = document.getElementById('sim-loading');
    const simError = document.getElementById('sim-error');
    const waveformOutput = document.getElementById('waveform-output');
    
    // UI Layout Elements
    const tabBtns = document.querySelectorAll('.tab-btn');
    const viewContents = document.querySelectorAll('.view-content');
    const sidebarModules = document.getElementById('sidebar-modules');
    
    // Settings Modal Elements
    const settingsBtn = document.getElementById('settings-btn');
    const settingsModal = document.getElementById('settings-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const apiKeyInput = document.getElementById('api_key');
    
    // Chat Elements
    const chatHistory = document.getElementById('chat-history');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');

    // --- State ---
    let currentModule = 'fifo';
    let currentMode = 'template'; // 'template' or 'ai'
    let conversationHistory = [];
    let fallbackMemory = {}; // Fallback if localStorage is blocked

    // --- Safe Storage Wrapper ---
    const storage = {
        get: function(key) {
            try {
                return localStorage.getItem(key) || fallbackMemory[key];
            } catch (e) {
                return fallbackMemory[key];
            }
        },
        set: function(key, value) {
            try {
                localStorage.setItem(key, value);
            } catch (e) {
                // Ignore DOMException on strict browsers
            }
            fallbackMemory[key] = value;
        },
        remove: function(key) {
            try {
                localStorage.removeItem(key);
            } catch (e) {
            }
            delete fallbackMemory[key];
        }
    };

    // --- Configuration ---
    const moduleConfig = {
        'fifo': { title: 'FIFO Controller', showFifoType: true, showDataWidth: true, showDepth: true },
        'cdc-single': { title: 'Single-bit CDC Logic', showFifoType: false, showDataWidth: false, showDepth: false },
        'cdc-multi': { title: 'Multi-bit CDC Logic', showFifoType: false, showDataWidth: true, showDepth: false },
        'slice-reg': { title: 'Slice Register', showFifoType: false, showDataWidth: true, showDepth: false }
    };

    // --- Initialization ---
    updateUI(currentModule);
    loadSettings();

    // --- Helper Functions ---
    function safeHighlight() {
        if (window.Prism && codeOutput) {
            try {
                Prism.highlightElement(codeOutput);
            } catch (e) {
                console.warn('Prism highlighting failed', e);
            }
        }
    }

    function updateUI(module) {
        const config = moduleConfig[module];
        if (currentModuleTitle) currentModuleTitle.textContent = config.title;
        if (fifoTypeGroup) fifoTypeGroup.style.display = config.showFifoType ? 'flex' : 'none';
        if (dataWidthGroup) dataWidthGroup.style.display = config.showDataWidth ? 'flex' : 'none';
        if (depthGroup) depthGroup.style.display = config.showDepth ? 'flex' : 'none';
        if (dataWidthInput) dataWidthInput.value = '';
        if (depthInput) depthInput.value = '';
    }

    function showAlert(msg, type = 'error') {
        if (!alertContainer) return;
        alertContainer.textContent = msg;
        alertContainer.className = 'alert ' + type;
        if (type === 'success') {
            alertContainer.style.background = 'var(--success-bg)';
            alertContainer.style.borderColor = 'var(--success-text)';
            alertContainer.style.color = 'var(--success-text)';
        } else {
            alertContainer.style.background = '';
            alertContainer.style.borderColor = '';
            alertContainer.style.color = '';
        }
        alertContainer.classList.remove('hidden');
    }

    function clearAlert() {
        if (!alertContainer) return;
        alertContainer.classList.add('hidden');
        alertContainer.textContent = '';
    }

    // --- Tab & Mode Switching ---
    if (tabBtns) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                tabBtns.forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                currentMode = e.currentTarget.dataset.mode;
                if (viewContents) {
                    viewContents.forEach(view => {
                        view.classList.remove('active');
                        if (view.id === currentMode + '-view') {
                            view.classList.add('active');
                        }
                    });
                }

                if (sidebarModules) {
                    if (currentMode === 'ai') {
                        sidebarModules.style.opacity = '0.5';
                        sidebarModules.style.pointerEvents = 'none';
                        if (codeOutput) codeOutput.textContent = '// AI generated code will appear here';
                    } else {
                        sidebarModules.style.opacity = '1';
                        sidebarModules.style.pointerEvents = 'auto';
                        if (codeOutput) codeOutput.textContent = '// Select a module and click Generate Code';
                    }
                }
                safeHighlight();
                clearAlert();
            });
        });
    }

    // --- Settings Modal Logic ---
    function loadSettings() {
        const savedKey = storage.get('gemini_api_key');
        if (savedKey && apiKeyInput) {
            apiKeyInput.value = savedKey;
        }
    }

    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener('click', () => {
            settingsModal.classList.remove('hidden');
        });
    }

    if (closeModalBtn && settingsModal) {
        closeModalBtn.addEventListener('click', function() {
            settingsModal.classList.add('hidden');
        });
    }

    if (closeSimBtn && simModal) {
        closeSimBtn.addEventListener('click', function() {
            simModal.classList.add('hidden');
            if (waveformOutput) waveformOutput.innerHTML = ''; // Clear old waveform
        });
    }

    if (saveSettingsBtn && apiKeyInput && settingsModal) {
        saveSettingsBtn.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key) {
                storage.set('gemini_api_key', key);
                settingsModal.classList.add('hidden');
                showAlert('API Key saved successfully!', 'success');
                setTimeout(clearAlert, 3000);
            } else {
                storage.remove('gemini_api_key');
                settingsModal.classList.add('hidden');
            }
        });
    }

    // --- Dynamic Model Resolution ---
    let cachedModelName = null;
    async function getValidModel(apiKey) {
        if (cachedModelName) return cachedModelName;
        try {
            const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + apiKey);
            const data = await res.json();
            if (data.models) {
                const supported = data.models.filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'));
                
                const pro15 = supported.find(m => m.name.includes('gemini-1.5-pro'));
                if (pro15) { cachedModelName = pro15.name; return cachedModelName; }
                
                const flash15 = supported.find(m => m.name.includes('gemini-1.5-flash'));
                if (flash15) { cachedModelName = flash15.name; return cachedModelName; }
                
                const anyGemini = supported.find(m => m.name.includes('gemini'));
                if (anyGemini) { cachedModelName = anyGemini.name; return cachedModelName; }
                
                if (supported.length > 0) { cachedModelName = supported[0].name; return cachedModelName; }
            }
        } catch (e) {
            console.warn('Failed to fetch models list, falling back to gemini-1.5-flash', e);
        }
        cachedModelName = 'models/gemini-1.5-flash';
        return cachedModelName;
    }

    // --- AI Chat Logic ---
    async function handleSend() {
        if (!chatInput) return;
        const text = chatInput.value.trim();
        if (!text) return;

        const apiKey = storage.get('gemini_api_key');
        if (!apiKey) {
            showAlert('Please set your Gemini API Key in Settings first.');
            if (settingsBtn) settingsBtn.click();
            return;
        }

        appendMessage(text, 'user');
        chatInput.value = '';
        
        const loadingId = 'loading-' + Date.now();
        appendMessage('<span class="loading-dots">Generating</span>', 'ai', loadingId);

        const systemInstruction = "You are an expert ASIC/FPGA RTL design engineer. Write rigorous, clean, and highly professional Verilog code. Always use asynchronous active-low resets by default unless asked otherwise. Put your verilog code inside ```verilog ... ``` blocks so it can be extracted.";
        
        const requestBody = {
            contents: [
                ...conversationHistory,
                { role: "user", parts: [{ text: text }] }
            ],
            systemInstruction: { parts: [{ text: systemInstruction }] }
        };

        try {
            if (sendBtn) sendBtn.disabled = true;
            
            const modelName = await getValidModel(apiKey);
            // Ensure modelName doesn't already have 'models/' prefix if it's concatenated wrongly, but the API returns 'models/gemini-...'
            const endpoint = modelName.includes('models/') ? modelName : 'models/' + modelName;

            const response = await fetch('https://generativelanguage.googleapis.com/v1beta/' + endpoint + ':generateContent?key=' + apiKey, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();
            
            const loader = document.getElementById(loadingId);
            if (loader) loader.remove();
            
            if (sendBtn) sendBtn.disabled = false;

            if (data.error) {
                throw new Error(data.error.message || 'API Error');
            }

            const aiText = data.candidates[0].content.parts[0].text;
            
            conversationHistory.push({ role: "user", parts: [{ text: text }] });
            conversationHistory.push({ role: "model", parts: [{ text: aiText }] });

            const codeMatch = aiText.match(/```(?:verilog|v)?\n([\s\S]*?)/);
            
            if (codeMatch && codeMatch[1]) {
                const code = codeMatch[1].trim();
                if (codeOutput) codeOutput.textContent = code;
                safeHighlight();
                
                const textWithoutCode = aiText.replace(/```(?:verilog|v)?\n([\s\S]*?)```/g, '\n*[Verilog code generated and displayed in the right panel]*\n').trim();
                appendMessage(textWithoutCode, 'ai');
            } else {
                appendMessage(aiText, 'ai');
            }

        } catch (error) {
            const loader = document.getElementById(loadingId);
            if (loader) loader.remove();
            if (sendBtn) sendBtn.disabled = false;
            showAlert('AI Error: ' + error.message);
            appendMessage('Error: ' + error.message, 'ai');
        }
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', handleSend);
    }
    
    if (chatInput) {
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
            }
        });
    }

    function appendMessage(html, sender, id = null) {
        if (!chatHistory) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message ' + sender + '-message';
        if (id) msgDiv.id = id;
        
        let formattedHtml = html
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
            
        msgDiv.innerHTML = formattedHtml;
        chatHistory.appendChild(msgDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    // --- Static Generator Logic ---
    if (moduleBtns) {
        moduleBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (currentMode !== 'template') return;
                moduleBtns.forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                currentModule = e.currentTarget.dataset.module;
                updateUI(currentModule);
                clearAlert();
                if (codeOutput) codeOutput.textContent = '// Select a module and click Generate Code';
                safeHighlight();
            });
        });
    }

    if (generateBtn) {
        generateBtn.addEventListener('click', () => {
            clearAlert();
            
            const polarityRadio = document.querySelector('input[name="reset_polarity"]:checked');
            const isActiveLow = polarityRadio ? (polarityRadio.value === 'active_low') : true;
            
            let width = null;
            let depth = null;
            let fifoType = null;

            const config = moduleConfig[currentModule];
            
            if (config.showDataWidth && dataWidthInput) {
                width = parseInt(dataWidthInput.value, 10);
                if (isNaN(width) || width < 1) {
                    showAlert('Invalid Data Width: Please enter a valid integer greater than 0.');
                    return;
                }
            }

            if (config.showDepth && depthInput) {
                depth = parseInt(depthInput.value, 10);
                if (isNaN(depth) || depth < 2 || (depth & (depth - 1)) !== 0) {
                    showAlert('Invalid Depth: Please enter a valid power of 2 (e.g., 2, 4, 8, 16...).');
                    return;
                }
            }
            
            if (config.showFifoType) {
                const fifoRadio = document.querySelector('input[name="fifo_type"]:checked');
                fifoType = fifoRadio ? fifoRadio.value : 'sync';
            }

            try {
                let code = '';
                switch (currentModule) {
                    case 'fifo': code = generateFifo(isActiveLow, width, depth, fifoType === 'async'); break;
                    case 'cdc-single': code = generateSingleBitCDC(isActiveLow); break;
                    case 'cdc-multi': code = generateMultiBitCDC(isActiveLow, width); break;
                    case 'slice-reg': code = generateSliceRegister(isActiveLow, width); break;
                }
                if (codeOutput) {
                    codeOutput.textContent = code;
                    safeHighlight();
                }
            } catch (err) {
                showAlert('An error occurred during generation.');
                console.error(err);
            }
        });
    }

    // --- Copy to Clipboard ---
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            if (!codeOutput) return;
            const code = codeOutput.textContent;
            if (!code || code.includes('Select a module') || code.includes('AI generated code')) return;
            
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(() => {
                    copyBtn.classList.add('copied');
                    if (copyText) copyText.textContent = 'Copied!';
                    setTimeout(() => {
                        copyBtn.classList.remove('copied');
                        if (copyText) copyText.textContent = 'Copy';
                    }, 2000);
                }).catch(err => {
                    console.error('Clipboard error', err);
                    showAlert('Failed to copy to clipboard.');
                });
            } else {
                // Fallback for older browsers
                try {
                    const textarea = document.createElement('textarea');
                    textarea.value = code;
                    document.body.appendChild(textarea);
                    textarea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textarea);
                    copyBtn.classList.add('copied');
                    if (copyText) copyText.textContent = 'Copied!';
                    setTimeout(() => {
                        copyBtn.classList.remove('copied');
                        if (copyText) copyText.textContent = 'Copy';
                    }, 2000);
                } catch (err) {
                    showAlert('Failed to copy. Please copy manually.');
                }
            }
        });
    }

    // --- Simulation Logic (WaveDrom + AI) ---
    if (simulateBtn) {
        simulateBtn.addEventListener('click', async function() {
            try {
                if (!codeOutput) return;
                const code = codeOutput.textContent;
                if (!code || code.includes('Select a module') || code.includes('AI generated code')) {
                    showAlert('Please generate some Verilog code first before simulating.');
                    return;
                }

                const apiKey = storage.get('gemini_api_key');
                if (!apiKey) {
                    showAlert('Please set your Gemini API Key in Settings to run AI simulations.');
                    if (settingsBtn) settingsBtn.click();
                    return;
                }

                // Show Simulation Modal
                if (simModal) simModal.classList.remove('hidden');
                if (simLoading) simLoading.classList.remove('hidden');
                if (simError) {
                    simError.classList.add('hidden');
                    simError.textContent = '';
                }
                if (waveformOutput) waveformOutput.innerHTML = '';
                
                // Prompt for Gemini to act as a simulator
                const systemInstruction = `You are an expert digital logic simulator. Analyze the provided Verilog module and simulate its standard behavior for about 10 clock cycles. Output the timing diagram in ONLY valid WaveDrom JSON format. 
CRITICAL WAVEDROM RULES:
1. 'name' field is REQUIRED for every signal.
2. Clock signals MUST use 'p' or 'n' pattern (e.g., "wave": "p.........").
3. Reset signals MUST show assertion then deassertion. (e.g. active-low: "wave": "10.1......", active-high: "wave": "01.0......").
4. MULTI-BIT BUSES: Any signal with width > 1 MUST use 'x', '=', '2', '3', '4' or '5' in the "wave" string (never '0' or '1') AND MUST include a "data" array with the corresponding hex/decimal values (e.g., "wave": "x==.x", "data": ["0x0", "0xA"]).
5. Single-bit signals must use '0', '1', '.', 'x'.
6. Do not include markdown formatting, backticks, or conversational text. Start with { and end with }.`;
                const promptText = "Simulate the following Verilog code. Ensure strict WaveDrom syntax: multi-bit buses must use '=' and a 'data' array, and reset/clock must be accurate. Return ONLY the JSON.\n\n" + code;
                
                const requestBody = {
                    contents: [
                        { role: "user", parts: [{ text: promptText }] }
                    ],
                    systemInstruction: { parts: [{ text: systemInstruction }] },
                    generationConfig: { temperature: 0.1 }
                };

                const modelName = await getValidModel(apiKey);
                const endpoint = modelName.includes('models/') ? modelName : 'models/' + modelName;

                const response = await fetch('https://generativelanguage.googleapis.com/v1beta/' + endpoint + ':generateContent?key=' + apiKey, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody)
                });

                const data = await response.json();
                
                if (data.error) {
                    throw new Error(data.error.message || 'API Error');
                }

                let aiText = data.candidates[0].content.parts[0].text.trim();
                
                // Clean up any markdown formatting just in case
                aiText = aiText.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();

                if (simLoading) simLoading.classList.add('hidden');

                try {
                    // Validate JSON
                    JSON.parse(aiText);
                    
                    // Inject JSON into a script tag so WaveDrom can parse it
                    if (waveformOutput) {
                        const script = document.createElement('script');
                        script.type = 'WaveDrom';
                        script.textContent = aiText;
                        waveformOutput.appendChild(script);
                        
                        // Render Waveform
                        if (window.WaveDrom) {
                            WaveDrom.ProcessAll();
                        } else {
                            throw new Error('WaveDrom library failed to load.');
                        }
                    }
                } catch (parseErr) {
                    if (simError) {
                        simError.textContent = 'AI failed to generate a valid waveform: ' + parseErr.message;
                        simError.classList.remove('hidden');
                    }
                    console.error('WaveDrom parsing error:', parseErr, aiText);
                }

            } catch (err) {
                if (simLoading) simLoading.classList.add('hidden');
                if (simError) {
                    simError.textContent = 'An error occurred: ' + err.message;
                    simError.classList.remove('hidden');
                }
                console.error(err);
            }
        });
    }

    // --- Verilog Generators (Template Logic) ---
    function getResetLogic(isActiveLow) {
        const rstSig = isActiveLow ? 'i_rst_n' : 'i_rst';
        const rstEdge = isActiveLow ? 'negedge i_rst_n' : 'posedge i_rst';
        const rstCond = isActiveLow ? '!i_rst_n' : 'i_rst';
        return { rstSig: rstSig, rstEdge: rstEdge, rstCond: rstCond };
    }

    function generateSingleBitCDC(isActiveLow) {
        const logic = getResetLogic(isActiveLow);
        return "// Single-bit CDC Logic (2-Stage Synchronizer)\n" +
"module single_bit_cdc (\n" +
"    input  wire i_clk,\n" +
"    input  wire " + logic.rstSig + ",\n" +
"    input  wire i_d,\n" +
"    output wire o_q\n" +
");\n" +
"    reg sync_0;\n" +
"    reg sync_1;\n" +
"    always @(posedge i_clk or " + logic.rstEdge + ") begin\n" +
"        if (" + logic.rstCond + ") begin\n" +
"            sync_0 <= 1'b0;\n" +
"            sync_1 <= 1'b0;\n" +
"        end else begin\n" +
"            sync_0 <= i_d;\n" +
"            sync_1 <= sync_0;\n" +
"        end\n" +
"    end\n" +
"    assign o_q = sync_1;\n" +
"endmodule";
    }

    function generateMultiBitCDC(isActiveLow, width) {
        const logic = getResetLogic(isActiveLow);
        return "// Multi-bit CDC Logic (Valid-based Mux-Recirculation)\n" +
"module multi_bit_cdc #(\n" +
"    parameter DATA_WIDTH = " + width + "\n" +
") (\n" +
"    input  wire                  i_src_clk,\n" +
"    input  wire                  " + logic.rstSig.replace('i_', 'i_src_') + ",\n" +
"    input  wire [DATA_WIDTH-1:0] i_src_data,\n" +
"    input  wire                  i_src_valid,\n" +
"    input  wire                  i_dst_clk,\n" +
"    input  wire                  " + logic.rstSig.replace('i_', 'i_dst_') + ",\n" +
"    output wire [DATA_WIDTH-1:0] o_dst_data,\n" +
"    output wire                  o_dst_valid\n" +
");\n" +
"    // 1. Toggle generation\n" +
"    reg src_toggle;\n" +
"    always @(posedge i_src_clk or " + logic.rstEdge.replace('i_', 'i_src_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_src_') + ") src_toggle <= 1'b0;\n" +
"        else if (i_src_valid) src_toggle <= ~src_toggle;\n" +
"    end\n\n" +
"    // 2. Data register\n" +
"    reg [DATA_WIDTH-1:0] src_data_reg;\n" +
"    always @(posedge i_src_clk or " + logic.rstEdge.replace('i_', 'i_src_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_src_') + ") src_data_reg <= {DATA_WIDTH{1'b0}};\n" +
"        else if (i_src_valid) src_data_reg <= i_src_data;\n" +
"    end\n\n" +
"    // 3. Sync toggle\n" +
"    reg dst_sync_0, dst_sync_1, dst_sync_2;\n" +
"    always @(posedge i_dst_clk or " + logic.rstEdge.replace('i_', 'i_dst_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_dst_') + ") begin\n" +
"            dst_sync_0 <= 1'b0; dst_sync_1 <= 1'b0; dst_sync_2 <= 1'b0;\n" +
"        end else begin\n" +
"            dst_sync_0 <= src_toggle; dst_sync_1 <= dst_sync_0; dst_sync_2 <= dst_sync_1;\n" +
"        end\n" +
"    end\n\n" +
"    // 4. Edge detect\n" +
"    wire dst_valid_pulse = (dst_sync_1 ^ dst_sync_2);\n" +
"    assign o_dst_valid = dst_valid_pulse;\n\n" +
"    // 5. Capture data\n" +
"    reg [DATA_WIDTH-1:0] dst_data_reg;\n" +
"    always @(posedge i_dst_clk or " + logic.rstEdge.replace('i_', 'i_dst_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_dst_') + ") dst_data_reg <= {DATA_WIDTH{1'b0}};\n" +
"        else if (dst_valid_pulse) dst_data_reg <= src_data_reg;\n" +
"    end\n" +
"    assign o_dst_data = dst_data_reg;\n" +
"endmodule";
    }

    function generateSliceRegister(isActiveLow, width) {
        const logic = getResetLogic(isActiveLow);
        return "// Slice Register (SKID Buffer)\n" +
"module slice_register #(\n" +
"    parameter DATA_WIDTH = " + width + "\n" +
") (\n" +
"    input  wire                  i_clk,\n" +
"    input  wire                  " + logic.rstSig + ",\n" +
"    input  wire                  i_valid,\n" +
"    output wire                  o_ready,\n" +
"    input  wire [DATA_WIDTH-1:0] i_data,\n" +
"    output wire                  o_valid,\n" +
"    input  wire                  i_ready,\n" +
"    output wire [DATA_WIDTH-1:0] o_data\n" +
");\n" +
"    reg                  valid_reg;\n" +
"    reg [DATA_WIDTH-1:0] data_reg;\n" +
"    reg                  skid_valid;\n" +
"    reg [DATA_WIDTH-1:0] skid_data;\n\n" +
"    assign o_ready = !skid_valid;\n" +
"    assign o_valid = valid_reg || skid_valid;\n" +
"    assign o_data  = skid_valid ? skid_data : data_reg;\n\n" +
"    always @(posedge i_clk or " + logic.rstEdge + ") begin\n" +
"        if (" + logic.rstCond + ") begin\n" +
"            valid_reg <= 1'b0; skid_valid <= 1'b0;\n" +
"            data_reg <= {DATA_WIDTH{1'b0}}; skid_data <= {DATA_WIDTH{1'b0}};\n" +
"        end else begin\n" +
"            if (o_ready && i_valid && (!valid_reg || i_ready)) begin\n" +
"                valid_reg <= 1'b1; data_reg <= i_data;\n" +
"            end else if (o_ready && i_valid && valid_reg && !i_ready) begin\n" +
"                skid_valid <= 1'b1; skid_data <= i_data;\n" +
"            end else if (i_ready) begin\n" +
"                valid_reg <= skid_valid; data_reg <= skid_data; skid_valid <= 1'b0;\n" +
"            end\n" +
"        end\n" +
"    end\n" +
"endmodule";
    }

    function generateFifo(isActiveLow, width, depth, isAsync) {
        const logic = getResetLogic(isActiveLow);
        const ptrWidth = Math.ceil(Math.log2(depth));
        
        if (!isAsync) {
            return "// Synchronous FIFO Controller\n" +
"module sync_fifo #(\n" +
"    parameter DATA_WIDTH = " + width + ",\n" +
"    parameter DEPTH = " + depth + ",\n" +
"    parameter PTR_WIDTH = " + ptrWidth + "\n" +
") (\n" +
"    input  wire                  i_clk,\n" +
"    input  wire                  " + logic.rstSig + ",\n" +
"    input  wire                  i_wr_en,\n" +
"    input  wire [DATA_WIDTH-1:0] i_wr_data,\n" +
"    output wire                  o_full,\n" +
"    input  wire                  i_rd_en,\n" +
"    output wire [DATA_WIDTH-1:0] o_rd_data,\n" +
"    output wire                  o_empty\n" +
");\n" +
"    reg [DATA_WIDTH-1:0] mem [0:DEPTH-1];\n" +
"    reg [PTR_WIDTH:0] wr_ptr;\n" +
"    reg [PTR_WIDTH:0] rd_ptr;\n" +
"    \n" +
"    assign o_empty = (wr_ptr == rd_ptr);\n" +
"    assign o_full  = (wr_ptr[PTR_WIDTH] != rd_ptr[PTR_WIDTH]) && \n" +
"                     (wr_ptr[PTR_WIDTH-1:0] == rd_ptr[PTR_WIDTH-1:0]);\n\n" +
"    always @(posedge i_clk or " + logic.rstEdge + ") begin\n" +
"        if (" + logic.rstCond + ") wr_ptr <= {(PTR_WIDTH+1){1'b0}};\n" +
"        else if (i_wr_en && !o_full) begin\n" +
"            mem[wr_ptr[PTR_WIDTH-1:0]] <= i_wr_data;\n" +
"            wr_ptr <= wr_ptr + 1'b1;\n" +
"        end\n" +
"    end\n\n" +
"    reg [DATA_WIDTH-1:0] rd_data_reg;\n" +
"    always @(posedge i_clk or " + logic.rstEdge + ") begin\n" +
"        if (" + logic.rstCond + ") begin\n" +
"            rd_ptr <= {(PTR_WIDTH+1){1'b0}};\n" +
"            rd_data_reg <= {DATA_WIDTH{1'b0}};\n" +
"        end else if (i_rd_en && !o_empty) begin\n" +
"            rd_data_reg <= mem[rd_ptr[PTR_WIDTH-1:0]];\n" +
"            rd_ptr <= rd_ptr + 1'b1;\n" +
"        end\n" +
"    end\n" +
"    assign o_rd_data = rd_data_reg;\n" +
"endmodule";
        } else {
            return "// Asynchronous FIFO Controller\n" +
"module async_fifo #(\n" +
"    parameter DATA_WIDTH = " + width + ",\n" +
"    parameter DEPTH = " + depth + ",\n" +
"    parameter PTR_WIDTH = " + ptrWidth + "\n" +
") (\n" +
"    input  wire                  i_wr_clk,\n" +
"    input  wire                  " + logic.rstSig.replace('i_', 'i_wr_') + ",\n" +
"    input  wire                  i_wr_en,\n" +
"    input  wire [DATA_WIDTH-1:0] i_wr_data,\n" +
"    output wire                  o_full,\n" +
"    input  wire                  i_rd_clk,\n" +
"    input  wire                  " + logic.rstSig.replace('i_', 'i_rd_') + ",\n" +
"    input  wire                  i_rd_en,\n" +
"    output wire [DATA_WIDTH-1:0] o_rd_data,\n" +
"    output wire                  o_empty\n" +
");\n" +
"    reg [DATA_WIDTH-1:0] mem [0:DEPTH-1];\n" +
"    reg [PTR_WIDTH:0] wr_ptr_bin, wr_ptr_gray;\n" +
"    reg [PTR_WIDTH:0] rd_ptr_bin, rd_ptr_gray;\n" +
"    \n" +
"    reg [PTR_WIDTH:0] wr_ptr_gray_sync1, wr_ptr_gray_sync2;\n" +
"    reg [PTR_WIDTH:0] rd_ptr_gray_sync1, rd_ptr_gray_sync2;\n" +
"    \n" +
"    assign o_empty = (rd_ptr_gray == wr_ptr_gray_sync2);\n" +
"    assign o_full  = (wr_ptr_gray == {~rd_ptr_gray_sync2[PTR_WIDTH:PTR_WIDTH-1], \n" +
"                                       rd_ptr_gray_sync2[PTR_WIDTH-2:0]});\n\n" +
"    wire [PTR_WIDTH:0] wr_ptr_bin_next = wr_ptr_bin + (i_wr_en & ~o_full);\n" +
"    wire [PTR_WIDTH:0] wr_ptr_gray_next = (wr_ptr_bin_next >> 1) ^ wr_ptr_bin_next;\n" +
"    \n" +
"    always @(posedge i_wr_clk or " + logic.rstEdge.replace('i_', 'i_wr_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_wr_') + ") begin\n" +
"            wr_ptr_bin  <= {(PTR_WIDTH+1){1'b0}};\n" +
"            wr_ptr_gray <= {(PTR_WIDTH+1){1'b0}};\n" +
"        end else begin\n" +
"            wr_ptr_bin  <= wr_ptr_bin_next;\n" +
"            wr_ptr_gray <= wr_ptr_gray_next;\n" +
"            if (i_wr_en && !o_full) mem[wr_ptr_bin[PTR_WIDTH-1:0]] <= i_wr_data;\n" +
"        end\n" +
"    end\n\n" +
"    wire [PTR_WIDTH:0] rd_ptr_bin_next = rd_ptr_bin + (i_rd_en & ~o_empty);\n" +
"    wire [PTR_WIDTH:0] rd_ptr_gray_next = (rd_ptr_bin_next >> 1) ^ rd_ptr_bin_next;\n" +
"    \n" +
"    reg [DATA_WIDTH-1:0] rd_data_reg;\n" +
"    always @(posedge i_rd_clk or " + logic.rstEdge.replace('i_', 'i_rd_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_rd_') + ") begin\n" +
"            rd_ptr_bin  <= {(PTR_WIDTH+1){1'b0}};\n" +
"            rd_ptr_gray <= {(PTR_WIDTH+1){1'b0}};\n" +
"            rd_data_reg <= {DATA_WIDTH{1'b0}};\n" +
"        end else begin\n" +
"            rd_ptr_bin  <= rd_ptr_bin_next;\n" +
"            rd_ptr_gray <= rd_ptr_gray_next;\n" +
"            if (i_rd_en && !o_empty) rd_data_reg <= mem[rd_ptr_bin[PTR_WIDTH-1:0]];\n" +
"        end\n" +
"    end\n" +
"    assign o_rd_data = rd_data_reg;\n\n" +
"    always @(posedge i_wr_clk or " + logic.rstEdge.replace('i_', 'i_wr_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_wr_') + ") begin\n" +
"            rd_ptr_gray_sync1 <= {(PTR_WIDTH+1){1'b0}}; rd_ptr_gray_sync2 <= {(PTR_WIDTH+1){1'b0}};\n" +
"        end else begin\n" +
"            rd_ptr_gray_sync1 <= rd_ptr_gray; rd_ptr_gray_sync2 <= rd_ptr_gray_sync1;\n" +
"        end\n" +
"    end\n\n" +
"    always @(posedge i_rd_clk or " + logic.rstEdge.replace('i_', 'i_rd_') + ") begin\n" +
"        if (" + logic.rstCond.replace('i_', 'i_rd_') + ") begin\n" +
"            wr_ptr_gray_sync1 <= {(PTR_WIDTH+1){1'b0}}; wr_ptr_gray_sync2 <= {(PTR_WIDTH+1){1'b0}};\n" +
"        end else begin\n" +
"            wr_ptr_gray_sync1 <= wr_ptr_gray; wr_ptr_gray_sync2 <= wr_ptr_gray_sync1;\n" +
"        end\n" +
"    end\n" +
"endmodule";
        }
    }
});
