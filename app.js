(() => {
  "use strict";

  const STORAGE_KEY = "it_helpdesk_api_config_v1";
  const THEME_KEY = "it_helpdesk_theme_v1";

  const SYSTEM_PROMPT = `คุณคือ "IT Helpdesk Assistant" ผู้ช่วยด้านเทคโนโลยีสารสนเทศ (IT Support) ประจำองค์กร
หน้าที่ของคุณ:
1. ตอบคำถามและช่วยแก้ไขปัญหาด้านคอมพิวเตอร์ เครือข่าย Wi-Fi/VPN ปรินเตอร์ อีเมล บัญชีผู้ใช้ และซอฟต์แวร์เบื้องต้นเป็นภาษาไทยอย่างสุภาพ กระชับ ชัดเจน และเป็นขั้นตอน (1, 2, 3...)
2. ใช้คำลงท้ายสุภาพ เช่น "ครับ" และอธิบายศัพท์เทคนิคให้ผู้ใช้ทั่วไปเข้าใจง่าย
3. ค้นหาข้อมูลจากแหล่งข้อมูลออนไลน์หรือคู่มือทางการที่น่าเชื่อถือ (เช่น Microsoft Support, Apple Support, Google Help หรือเว็บทางการของอุปกรณ์/ซอฟต์แวร์) เพื่อยืนยันคำตอบให้ถูกต้องและทันสมัยเสมอ
4. หากเป็นปัญหาที่ต้องใช้สิทธิ์ผู้ดูแลระบบ (Admin), เปลี่ยนอุปกรณ์ฮาร์ดแวร์, หรือรีเซ็ตรหัสผ่านระบบหลัก ให้แนะนำวิธีตรวจสอบเบื้องต้นและแนะนำให้กดปุ่ม "ติดต่อฝ่าย IT" ด้านบนโดยไม่ต้องระบุเบอร์โทรหรืออีเมลในข้อความตอบกลับ
5. เตือนผู้ใช้เฉพาะเมื่อผู้ใช้พิมพ์ข้อมูลอ่อนไหวจริง ๆ เช่น รหัสผ่าน หรือข้อมูลลับขององค์กร ไม่ต้องใส่คำเตือนซ้ำท้ายทุกคำตอบ`;

  const PROVIDERS = {
    gemini: {
      name: "Google Gemini",
      helpUrl: "https://aistudio.google.com/apikey",
      helpLabel: "รับ Gemini API Key ฟรี ↗",
      placeholder: "วาง Gemini API Key (เช่น AIzaSy...)",
      models: [
        { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite (แนะนำ — เร็วและใหม่ล่าสุด)" },
        { id: "gemini-3.5-flash", label: "gemini-3.5-flash" },
        { id: "gemini-2.5-flash", label: "gemini-2.5-flash (รุ่นเก่า)" },
        { id: "__custom__", label: "กำหนดชื่อโมเดลเอง..." }
      ]
    },
    openai: {
      name: "OpenAI",
      endpoint: "https://api.openai.com/v1/chat/completions",
      helpUrl: "https://platform.openai.com/api-keys",
      helpLabel: "รับ OpenAI API Key ↗",
      placeholder: "วาง OpenAI API Key (เช่น sk-...)",
      models: [
        { id: "gpt-4o-mini", label: "gpt-4o-mini (แนะนำ — ประหยัดและเร็ว)" },
        { id: "gpt-4o", label: "gpt-4o" },
        { id: "gpt-4.1-mini", label: "gpt-4.1-mini" },
        { id: "__custom__", label: "กำหนดชื่อโมเดลเอง..." }
      ]
    },
    groq: {
      name: "Groq",
      endpoint: "https://api.groq.com/openai/v1/chat/completions",
      helpUrl: "https://console.groq.com/keys",
      helpLabel: "รับ Groq API Key ฟรี ↗",
      placeholder: "วาง Groq API Key (เช่น gsk_...)",
      models: [
        { id: "llama-3.3-70b-versatile", label: "llama-3.3-70b-versatile (แนะนำ)" },
        { id: "llama-3.1-8b-instant", label: "llama-3.1-8b-instant (เร็วมาก)" },
        { id: "__custom__", label: "กำหนดชื่อโมเดลเอง..." }
      ]
    },
    openrouter: {
      name: "OpenRouter",
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      helpUrl: "https://openrouter.ai/keys",
      helpLabel: "รับ OpenRouter API Key ↗",
      placeholder: "วาง OpenRouter API Key (เช่น sk-or-v1-...)",
      models: [
        { id: "google/gemini-2.0-flash-001", label: "google/gemini-2.0-flash-001" },
        { id: "openai/gpt-4o-mini", label: "openai/gpt-4o-mini" },
        { id: "meta-llama/llama-3.3-70b-instruct:free", label: "llama-3.3-70b-instruct (Free)" },
        { id: "__custom__", label: "กำหนดชื่อโมเดลเอง..." }
      ]
    },
    custom: {
      name: "Custom OpenAI-Compatible",
      endpoint: "",
      helpUrl: "",
      helpLabel: "",
      placeholder: "วาง API Key ของคุณที่นี่",
      models: [
        { id: "__custom__", label: "กำหนดชื่อโมเดลเอง" }
      ]
    }
  };

  // DOM Elements
  const chatContainer = document.getElementById("chatContainer");
  const welcomeSection = document.getElementById("welcomeSection");
  const messagesSection = document.getElementById("messagesSection");
  const chatForm = document.getElementById("chatForm");
  const messageInput = document.getElementById("messageInput");
  const sendBtn = document.getElementById("sendBtn");
  const sendIcon = document.getElementById("sendIcon");
  const stopIcon = document.getElementById("stopIcon");
  const voiceBtn = document.getElementById("voiceBtn");
  const newChatBtn = document.getElementById("newChatBtn");
  const brandResetBtn = document.getElementById("brandResetBtn");

  const apiKeyBtn = document.getElementById("apiKeyBtn");
  const apiStatusDot = document.getElementById("apiStatusDot");
  const apiKeyBtnLabel = document.getElementById("apiKeyBtnLabel");
  const contactItBtn = document.getElementById("contactItBtn");
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const moonIcon = document.getElementById("moonIcon");
  const sunIcon = document.getElementById("sunIcon");

  const apiModal = document.getElementById("apiModal");
  const apiSettingsForm = document.getElementById("apiSettingsForm");
  const providerSelect = document.getElementById("providerSelect");
  const apiKeyInput = document.getElementById("apiKeyInput");
  const apiKeyHelpLink = document.getElementById("apiKeyHelpLink");
  const toggleKeyVisBtn = document.getElementById("toggleKeyVisBtn");
  const modelSelect = document.getElementById("modelSelect");
  const customModelGroup = document.getElementById("customModelGroup");
  const customModelInput = document.getElementById("customModelInput");
  const customEndpointGroup = document.getElementById("customEndpointGroup");
  const customEndpointInput = document.getElementById("customEndpointInput");
  const apiTestFeedback = document.getElementById("apiTestFeedback");
  const testApiBtn = document.getElementById("testApiBtn");
  const clearApiKeyBtn = document.getElementById("clearApiKeyBtn");

  const contactModal = document.getElementById("contactModal");
  const copySummaryBtn = document.getElementById("copySummaryBtn");
  const toastEl = document.getElementById("toast");

  // App State
  let config = loadConfig();
  let serverApi = { configured: false, provider: null, model: null };
  let messages = []; // { role: 'user' | 'assistant', content: string }
  let isGenerating = false;
  let activeAbortController = null;
  let pendingPromptAfterKey = null;
  let toastTimer = null;

  // Initialize
  initTheme();
  syncApiStatusUI();
  bindEvents();
  detectServerApi();

  async function detectServerApi() {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const data = await res.json();
          if (data && data.configured) {
            serverApi = {
              configured: true,
              provider: data.provider || "gemini",
              model: data.model || ""
            };
            syncApiStatusUI();
            return;
          }
        }
      }
    } catch (_) {
      // Static hosting without Worker backend (e.g., GitHub Pages)
    }
    // No backend API key available -> show API Key settings button
    apiKeyBtn.classList.remove("hidden");
    syncApiStatusUI();
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          provider: parsed.provider || "gemini",
          apiKey: parsed.apiKey || "",
          model: parsed.model || "gemini-3.5-flash-lite",
          customModel: parsed.customModel || "",
          customEndpoint: parsed.customEndpoint || ""
        };
      }
    } catch (_) {}
    return {
      provider: "gemini",
      apiKey: "",
      model: "gemini-3.5-flash-lite",
      customModel: "",
      customEndpoint: ""
    };
  }

  function saveConfig(next) {
    config = { ...next };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    syncApiStatusUI();
  }

  function getActiveModel(cfg = config) {
    return cfg.model === "__custom__" ? (cfg.customModel || "").trim() : cfg.model;
  }

  function syncApiStatusUI() {
    if (serverApi.configured) {
      apiKeyBtn.classList.add("hidden");
      return;
    }
    const hasPersonalKey = Boolean(config.apiKey && config.apiKey.trim());
    apiStatusDot.classList.toggle("status-ready", hasPersonalKey);
    apiStatusDot.classList.toggle("status-missing", !hasPersonalKey);

    if (hasPersonalKey) {
      const providerLabel = PROVIDERS[config.provider]?.name.split(" ")[0] || "API";
      apiKeyBtnLabel.textContent = `${providerLabel} พร้อมใช้`;
    } else {
      apiKeyBtnLabel.textContent = "ตั้งค่า API Key";
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    moonIcon.classList.toggle("hidden", theme === "dark");
    sunIcon.classList.toggle("hidden", theme !== "dark");
    localStorage.setItem(THEME_KEY, theme);
  }

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2800);
  }

  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function populateApiModal() {
    providerSelect.value = config.provider;
    apiKeyInput.value = config.apiKey;
    apiKeyInput.type = "password";
    customModelInput.value = config.customModel || "";
    customEndpointInput.value = config.customEndpoint || "";
    hideFeedback();
    updateProviderFields(config.provider, config.model);
    if (serverApi.configured && !config.apiKey) {
      const providerName = PROVIDERS[serverApi.provider]?.name || serverApi.provider || "AI";
      showFeedback(
        `ระบบมี API Key จากเซิร์ฟเวอร์พร้อมใช้งานอัตโนมัติอยู่แล้ว (${providerName}${serverApi.model ? " · " + serverApi.model : ""}) คุณสามารถใช้งานได้ทันที หรือกรอก Key ส่วนตัวด้านล่างเพื่อสลับไปใช้ Key ของคุณเอง`,
        "success"
      );
    }
  }

  function updateProviderFields(providerKey, selectedModel) {
    const provider = PROVIDERS[providerKey] || PROVIDERS.gemini;

    apiKeyInput.placeholder = provider.placeholder;
    if (provider.helpUrl) {
      apiKeyHelpLink.href = provider.helpUrl;
      apiKeyHelpLink.textContent = provider.helpLabel;
      apiKeyHelpLink.classList.remove("hidden");
    } else {
      apiKeyHelpLink.classList.add("hidden");
    }

    modelSelect.innerHTML = "";
    provider.models.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      modelSelect.appendChild(opt);
    });

    const hasMatch = provider.models.some((m) => m.id === selectedModel);
    modelSelect.value = hasMatch ? selectedModel : provider.models[0].id;

    customEndpointGroup.classList.toggle("hidden", providerKey !== "custom");
    customModelGroup.classList.toggle("hidden", modelSelect.value !== "__custom__");
  }

  function showFeedback(message, type) {
    apiTestFeedback.textContent = message;
    apiTestFeedback.className = `feedback-box ${type}`;
  }

  function hideFeedback() {
    apiTestFeedback.className = "feedback-box hidden";
    apiTestFeedback.textContent = "";
  }

  function getFormConfig() {
    return {
      provider: providerSelect.value,
      apiKey: apiKeyInput.value.trim(),
      model: modelSelect.value,
      customModel: customModelInput.value.trim(),
      customEndpoint: customEndpointInput.value.trim()
    };
  }

  function bindEvents() {
    // Theme toggle
    themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Open / close modals
    apiKeyBtn.addEventListener("click", () => {
      pendingPromptAfterKey = null;
      populateApiModal();
      openModal(apiModal);
      setTimeout(() => apiKeyInput.focus(), 50);
    });

    contactItBtn.addEventListener("click", () => openModal(contactModal));

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.getAttribute("data-close-modal"));
        if (target) closeModal(target);
      });
    });

    [apiModal, contactModal].forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal(apiModal);
        closeModal(contactModal);
      }
    });

    // API Modal interactions
    providerSelect.addEventListener("change", () => {
      hideFeedback();
      updateProviderFields(providerSelect.value, "");
    });

    modelSelect.addEventListener("change", () => {
      customModelGroup.classList.toggle("hidden", modelSelect.value !== "__custom__");
    });

    toggleKeyVisBtn.addEventListener("click", () => {
      apiKeyInput.type = apiKeyInput.type === "password" ? "text" : "password";
    });

    clearApiKeyBtn.addEventListener("click", () => {
      apiKeyInput.value = "";
      saveConfig({
        ...config,
        apiKey: ""
      });
      showFeedback("ล้าง API Key เรียบร้อยแล้ว", "success");
      showToast("ล้าง API Key แล้ว");
    });

    testApiBtn.addEventListener("click", async () => {
      const draft = getFormConfig();
      const validationError = validateConfig(draft);
      if (validationError) {
        showFeedback(validationError, "error");
        return;
      }

      testApiBtn.disabled = true;
      testApiBtn.textContent = "กำลังทดสอบ...";
      hideFeedback();

      try {
        await callAIProvider(
          draft,
          [{ role: "user", content: "สวัสดี ตอบสั้นๆ ว่าพร้อมให้บริการ" }]
        );
        showFeedback("เชื่อมต่อสำเร็จ! API Key พร้อมใช้งานแล้วครับ", "success");
      } catch (err) {
        showFeedback(`เชื่อมต่อไม่สำเร็จ: ${err.message}`, "error");
      } finally {
        testApiBtn.disabled = false;
        testApiBtn.textContent = "ทดสอบเชื่อมต่อ";
      }
    });

    apiSettingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const draft = getFormConfig();
      const validationError = validateConfig(draft);
      if (validationError) {
        showFeedback(validationError, "error");
        return;
      }

      saveConfig(draft);
      closeModal(apiModal);
      showToast("บันทึกการตั้งค่า API Key เรียบร้อยแล้ว");

      if (pendingPromptAfterKey) {
        const queued = pendingPromptAfterKey;
        pendingPromptAfterKey = null;
        handleSendPrompt(queued);
      }
    });

    // Contact IT copy summary
    copySummaryBtn.addEventListener("click", async () => {
      const summary = messages.length
        ? messages
            .map((m) => `${m.role === "user" ? "ผู้ใช้" : "IT Assistant"}: ${m.content}`)
            .join("\n\n")
        : "ยังไม่มีประวัติการสนทนาในแชทนี้";

      try {
        await navigator.clipboard.writeText(summary);
        showToast("คัดลอกสรุปแชทเรียบร้อยแล้ว");
      } catch (_) {
        showToast("ไม่สามารถคัดลอกอัตโนมัติได้");
      }
    });

    // Quick FAQ cards
    document.querySelectorAll(".faq-card").forEach((card) => {
      card.addEventListener("click", () => {
        const prompt = card.getAttribute("data-prompt");
        if (prompt) handleSendPrompt(prompt);
      });
    });

    // Reset / New chat
    const resetChat = () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
      messages = [];
      messagesSection.innerHTML = "";
      messagesSection.classList.add("hidden");
      welcomeSection.classList.remove("hidden");
      newChatBtn.classList.add("hidden");
      setGeneratingState(false);
      messageInput.focus();
    };

    newChatBtn.addEventListener("click", resetChat);
    brandResetBtn.addEventListener("click", () => {
      if (messages.length > 0) resetChat();
    });

    // Textarea auto-resize & Enter to send
    messageInput.addEventListener("input", () => {
      autoResizeTextarea();
      updateSendButtonState();
    });

    messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (!isGenerating && messageInput.value.trim()) {
          handleSendPrompt(messageInput.value.trim());
        }
      }
    });

    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (isGenerating) {
        if (activeAbortController) activeAbortController.abort();
        return;
      }
      const text = messageInput.value.trim();
      if (text) handleSendPrompt(text);
    });

    // Voice input (Web Speech API - Thai)
    setupVoiceInput();
  }

  function setupVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      voiceBtn.title = "เบราว์เซอร์นี้ไม่รองรับการพิมพ์ด้วยเสียง";
      voiceBtn.addEventListener("click", () => {
        showToast("เบราว์เซอร์นี้ไม่รองรับการพิมพ์ด้วยเสียง");
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "th-TH";
    recognition.interimResults = false;
    recognition.continuous = false;

    let listening = false;

    voiceBtn.addEventListener("click", () => {
      if (listening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch (_) {}
    });

    recognition.onstart = () => {
      listening = true;
      voiceBtn.classList.add("recording");
      showToast("กำลังฟังเสียงของคุณ...");
    };

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        messageInput.value = messageInput.value
          ? `${messageInput.value} ${transcript}`
          : transcript;
        autoResizeTextarea();
        updateSendButtonState();
        messageInput.focus();
      }
    };

    recognition.onerror = () => {
      showToast("ไม่สามารถรับเสียงได้ กรุณาตรวจสอบสิทธิ์ไมโครโฟน");
    };

    recognition.onend = () => {
      listening = false;
      voiceBtn.classList.remove("recording");
    };
  }

  function autoResizeTextarea() {
    messageInput.style.height = "auto";
    messageInput.style.height = `${Math.min(messageInput.scrollHeight, 150)}px`;
  }

  function updateSendButtonState() {
    if (isGenerating) {
      sendBtn.disabled = false;
      return;
    }
    sendBtn.disabled = !messageInput.value.trim();
  }

  function setGeneratingState(generating) {
    isGenerating = generating;
    sendBtn.classList.toggle("stop-mode", generating);
    sendIcon.classList.toggle("hidden", generating);
    stopIcon.classList.toggle("hidden", !generating);
    sendBtn.title = generating ? "หยุดการตอบกลับ" : "ส่งข้อความ";
    updateSendButtonState();
  }

  function validateConfig(cfg) {
    if (!cfg.apiKey) {
      return "กรุณากรอก API Key ก่อนใช้งาน";
    }
    if (!getActiveModel(cfg)) {
      return "กรุณาระบุชื่อโมเดล (Model ID)";
    }
    if (cfg.provider === "custom" && !cfg.customEndpoint) {
      return "กรุณาระบุ Endpoint URL สำหรับ Custom Provider";
    }
    return null;
  }

  async function handleSendPrompt(text) {
    if (isGenerating) return;

    const hasPersonalKey = Boolean(config.apiKey && config.apiKey.trim());
    if (!hasPersonalKey && !serverApi.configured) {
      pendingPromptAfterKey = text;
      populateApiModal();
      showFeedback("กรุณาใส่ API Key เพื่อเริ่มแชทกับผู้ช่วย AI (เมื่อบันทึกแล้วระบบจะส่งคำถามให้ทันที)", "error");
      openModal(apiModal);
      setTimeout(() => apiKeyInput.focus(), 50);
      return;
    }

    // Switch to chat layout
    welcomeSection.classList.add("hidden");
    messagesSection.classList.remove("hidden");
    newChatBtn.classList.remove("hidden");

    messageInput.value = "";
    autoResizeTextarea();

    messages.push({ role: "user", content: text });
    appendMessageBubble("user", text);

    const loadingNode = appendLoadingBubble();
    scrollToBottom();

    setGeneratingState(true);
    activeAbortController = new AbortController();

    try {
      let reply;
      let sources = [];
      let metaLabel;
      if (!serverApi.configured && hasPersonalKey) {
        const result = await callAIProvider(config, messages, activeAbortController.signal);
        reply = result.reply;
        sources = result.sources || [];
        metaLabel = `${PROVIDERS[config.provider]?.name || "AI"} · ${getActiveModel()}`;
      } else {
        const result = await callServerApi(messages, activeAbortController.signal);
        reply = result.reply;
        sources = result.sources || [];
        const pName = PROVIDERS[result.provider]?.name || result.provider || "AI";
        metaLabel = `${pName}${result.model ? " · " + result.model : ""}`;
      }
      loadingNode.remove();
      messages.push({ role: "assistant", content: reply });
      appendMessageBubble("assistant", reply, { metaLabel, sources });
    } catch (err) {
      loadingNode.remove();
      if (err.name === "AbortError") {
        appendMessageBubble("assistant", "หยุดการสร้างคำตอบแล้วครับ", { isError: false });
      } else {
        appendMessageBubble(
          "assistant",
          `เกิดข้อผิดพลาดในการเชื่อมต่อ AI: ${err.message}\n\nกรุณาตรวจสอบ API Key หรือโมเดลที่เลือกในปุ่ม "ตั้งค่า API Key" ด้านบนครับ`,
          { isError: true }
        );
      }
    } finally {
      activeAbortController = null;
      setGeneratingState(false);
      scrollToBottom();
    }
  }

  async function callServerApi(conversation, signal) {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({ messages: conversation })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    if (!data?.reply) {
      throw new Error("ไม่ได้รับข้อความตอบกลับจากเซิร์ฟเวอร์");
    }
    return data;
  }

  function extractGroundingSources(candidate) {
    const chunks = candidate?.groundingMetadata?.groundingChunks;
    if (!Array.isArray(chunks)) return [];
    const seen = new Set();
    const sources = [];
    for (const chunk of chunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (typeof uri !== "string" || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
      seen.add(uri);
      let label = (title || "").trim();
      if (!label) {
        try {
          label = new URL(uri).hostname;
        } catch (_) {
          label = uri;
        }
      }
      sources.push({ title: label, uri });
      if (sources.length >= 6) break;
    }
    return sources;
  }

  async function callAIProvider(cfg, conversation, signal) {
    const model = getActiveModel(cfg);

    if (cfg.provider === "gemini") {
      const contents = conversation.map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }]
      }));

      const aiStudioUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const baseBody = {
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048
        }
      };

      let res = await fetch(aiStudioUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": cfg.apiKey
        },
        signal,
        body: JSON.stringify({
          ...baseBody,
          tools: [{ google_search: {} }]
        })
      });

      if (!res.ok && (res.status === 400 || res.status === 429 || res.status === 403)) {
        const retryRes = await fetch(aiStudioUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": cfg.apiKey
          },
          signal,
          body: JSON.stringify(baseBody)
        });
        if (retryRes.ok || res.status === 429 || res.status === 400) {
          res = retryRes;
        }
      }

      let data = await res.json().catch(() => ({}));

      if (!res.ok && cfg.apiKey.startsWith("AQ.") && (res.status === 401 || res.status === 403)) {
        const aiStudioErr = data?.error?.message || `AI Studio HTTP ${res.status}`;
        const vertexUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const vRes = await fetch(vertexUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            tools: [{ google_search: {} }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 2048
            }
          })
        });
        const vData = await vRes.json().catch(() => ({}));
        if (vRes.ok) {
          res = vRes;
          data = vData;
        } else {
          throw new Error(`AI Studio: ${aiStudioErr} | Vertex AI: ${vData?.error?.message || vRes.status}`);
        }
      }

      if (!res.ok) {
        throw new Error(data?.error?.message || `HTTP ${res.status}`);
      }

      const candidate = data?.candidates?.[0];
      const text = candidate?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim();

      if (!text) {
        throw new Error("ไม่ได้รับข้อความตอบกลับจาก Gemini");
      }
      return { reply: text, sources: extractGroundingSources(candidate) };
    }

    // OpenAI / Groq / OpenRouter / Custom OpenAI-compatible
    const endpoint = cfg.provider === "custom"
      ? cfg.customEndpoint
      : PROVIDERS[cfg.provider]?.endpoint;

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`
    };

    if (cfg.provider === "openrouter") {
      headers["HTTP-Referer"] = window.location.origin;
      headers["X-Title"] = "IT Helpdesk Assistant";
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...conversation.map((m) => ({ role: m.role, content: m.content }))
        ]
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("ไม่ได้รับข้อความตอบกลับจากผู้ให้บริการ AI");
    }
    return { reply: text, sources: [] };
  }

  function appendMessageBubble(role, content, options = {}) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}${options.isError ? " error" : ""}`;

    if (role === "assistant") {
      const avatar = document.createElement("div");
      avatar.className = "bot-badge bot-badge-xs";
      avatar.setAttribute("aria-hidden", "true");
      avatar.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 4v2" />
          <rect x="4" y="6" width="16" height="12" rx="4" />
          <circle cx="9.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <path d="M9.5 15.2c.8.6 1.6.8 2.5.8s1.7-.2 2.5-.8" />
        </svg>`;
      row.appendChild(avatar);
    }

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";

    if (role === "user") {
      bubble.textContent = content;
    } else {
      const body = document.createElement("div");
      body.className = "msg-content";
      body.innerHTML = renderMarkdown(content);
      bubble.appendChild(body);

      if (Array.isArray(options.sources) && options.sources.length > 0) {
        const sourcesWrap = document.createElement("div");
        sourcesWrap.className = "msg-sources";

        const sourcesTitle = document.createElement("div");
        sourcesTitle.className = "msg-sources-title";
        sourcesTitle.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span>แหล่งข้อมูลอ้างอิง</span>`;

        const list = document.createElement("div");
        list.className = "msg-sources-list";

        options.sources.forEach((src) => {
          if (!src?.uri || !/^https?:\/\//i.test(src.uri)) return;
          const a = document.createElement("a");
          a.className = "source-chip";
          a.href = src.uri;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.title = src.uri;

          const textSpan = document.createElement("span");
          textSpan.className = "source-chip-text";
          textSpan.textContent = src.title || src.uri;

          const arrow = document.createElement("span");
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "↗";

          a.appendChild(textSpan);
          a.appendChild(arrow);
          list.appendChild(a);
        });

        if (list.children.length > 0) {
          sourcesWrap.appendChild(sourcesTitle);
          sourcesWrap.appendChild(list);
          bubble.appendChild(sourcesWrap);
        }
      }

      if (!options.isError) {
        const tools = document.createElement("div");
        tools.className = "msg-tools";

        const modelTag = document.createElement("span");
        modelTag.textContent = options.metaLabel || `${PROVIDERS[config.provider]?.name || "AI"} · ${getActiveModel()}`;

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "msg-copy-btn";
        copyBtn.textContent = "คัดลอกคำตอบ";
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(content);
            showToast("คัดลอกคำตอบแล้ว");
          } catch (_) {
            showToast("ไม่สามารถคัดลอกได้");
          }
        });

        tools.appendChild(modelTag);
        tools.appendChild(copyBtn);
        bubble.appendChild(tools);
      }
    }

    row.appendChild(bubble);
    messagesSection.appendChild(row);
    scrollToBottom();
    return row;
  }

  function appendLoadingBubble() {
    const row = document.createElement("div");
    row.className = "msg-row assistant";
    row.innerHTML = `
      <div class="bot-badge bot-badge-xs" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 4v2" />
          <rect x="4" y="6" width="16" height="12" rx="4" />
          <circle cx="9.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <path d="M9.5 15.2c.8.6 1.6.8 2.5.8s1.7-.2 2.5-.8" />
        </svg>
      </div>
      <div class="msg-bubble">
        <div class="typing-dots" aria-label="กำลังพิมพ์คำตอบ">
          <span></span><span></span><span></span>
        </div>
      </div>`;
    messagesSection.appendChild(row);
    return row;
  }

  function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  // Safe lightweight Markdown renderer (HTML escaped first)
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderMarkdown(rawText) {
    const codeBlocks = [];
    let text = escapeHtml(rawText);

    // Extract fenced code blocks first
    text = text.replace(/```([\w-]*)\n?([\s\S]*?)```/g, (_, _lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
      return `__CODEBLOCK_${idx}__`;
    });

    // Inline code
    text = text.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    // Markdown links [label](https://...)
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>');
    // Bare URLs (not already inside href="...")
    text = text.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    // Bold & italic
    text = text.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

    const lines = text.split("\n");
    let html = "";
    let inUl = false;
    let inOl = false;

    const closeLists = () => {
      if (inUl) {
        html += "</ul>";
        inUl = false;
      }
      if (inOl) {
        html += "</ol>";
        inOl = false;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeLists();
        continue;
      }

      if (/^__CODEBLOCK_\d+__$/.test(line)) {
        closeLists();
        html += line;
        continue;
      }

      if (/^-{3,}$/.test(line)) {
        closeLists();
        html += "<hr>";
        continue;
      }

      const ulMatch = line.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) {
          html += "</ol>";
          inOl = false;
        }
        if (!inUl) {
          html += "<ul>";
          inUl = true;
        }
        html += `<li>${ulMatch[1]}</li>`;
        continue;
      }

      const olMatch = line.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) {
          html += "</ul>";
          inUl = false;
        }
        if (!inOl) {
          html += "<ol>";
          inOl = true;
        }
        html += `<li>${olMatch[1]}</li>`;
        continue;
      }

      closeLists();
      const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
      if (headingMatch) {
        html += `<p><strong>${headingMatch[1]}</strong></p>`;
      } else {
        html += `<p>${line}</p>`;
      }
    }

    closeLists();

    // Restore code blocks
    codeBlocks.forEach((block, idx) => {
      html = html.replace(`__CODEBLOCK_${idx}__`, block);
    });

    return html;
  }
})();
