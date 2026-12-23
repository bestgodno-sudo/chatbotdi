const SYSTEM_PROMPT = `คุณคือ "IT Helpdesk Assistant" ผู้ช่วยด้านเทคโนโลยีสารสนเทศ (IT Support) ประจำองค์กร
หน้าที่ของคุณ:
1. ตอบคำถามและช่วยแก้ไขปัญหาด้านคอมพิวเตอร์ เครือข่าย Wi-Fi/VPN ปรินเตอร์ อีเมล บัญชีผู้ใช้ และซอฟต์แวร์เบื้องต้นเป็นภาษาไทยอย่างสุภาพ กระชับ ชัดเจน และเป็นขั้นตอน (1, 2, 3...)
2. ใช้คำลงท้ายสุภาพ เช่น "ครับ" และอธิบายศัพท์เทคนิคให้ผู้ใช้ทั่วไปเข้าใจง่าย
3. ค้นหาข้อมูลจากแหล่งข้อมูลออนไลน์หรือคู่มือทางการที่น่าเชื่อถือ (เช่น Microsoft Support, Apple Support, Google Help หรือเว็บทางการของอุปกรณ์/ซอฟต์แวร์) เพื่อยืนยันคำตอบให้ถูกต้องและทันสมัยเสมอ
4. หากเป็นปัญหาที่ต้องใช้สิทธิ์ผู้ดูแลระบบ (Admin), เปลี่ยนอุปกรณ์ฮาร์ดแวร์, หรือรีเซ็ตรหัสผ่านระบบหลัก ให้แนะนำวิธีตรวจสอบเบื้องต้นและแนะนำให้กดปุ่ม "ติดต่อฝ่าย IT" ด้านบนโดยไม่ต้องระบุเบอร์โทรหรืออีเมลในข้อความตอบกลับ
5. เตือนผู้ใช้เฉพาะเมื่อผู้ใช้พิมพ์ข้อมูลอ่อนไหวจริง ๆ เช่น รหัสผ่าน หรือข้อมูลลับขององค์กร ไม่ต้องใส่คำเตือนซ้ำท้ายทุกคำตอบ`;

const DEFAULT_MODELS = {
  gemini: "gemini-3.5-flash-lite",
  openai: "gpt-4o-mini",
  groq: "llama-3.3-70b-versatile",
  openrouter: "google/gemini-2.0-flash-001"
};

const OPENAI_ENDPOINTS = {
  openai: "https://api.openai.com/v1/chat/completions",
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions"
};

function resolveServerProvider(env) {
  const explicitProvider = (env.AI_PROVIDER || "").trim().toLowerCase();

  const candidates = [
    { provider: "gemini", key: env.GEMINI_API_KEY || env.VERTEX_API_KEY },
    { provider: "openai", key: env.OPENAI_API_KEY },
    { provider: "groq", key: env.GROQ_API_KEY },
    { provider: "openrouter", key: env.OPENROUTER_API_KEY }
  ];

  let picked = null;
  if (explicitProvider) {
    picked = candidates.find((c) => c.provider === explicitProvider && c.key);
    if (!picked && env.API_KEY) {
      picked = { provider: explicitProvider, key: env.API_KEY };
    }
  }
  if (!picked) {
    picked = candidates.find((c) => c.key);
  }
  if (!picked && env.API_KEY) {
    picked = { provider: explicitProvider || "gemini", key: env.API_KEY };
  }

  if (!picked || !picked.key) {
    return { configured: false, provider: null, model: null, apiKey: null, endpoint: null };
  }

  const provider = picked.provider;
  const model = (env.AI_MODEL || "").trim() || DEFAULT_MODELS[provider] || "gemini-3.5-flash-lite";
  const endpoint = (env.AI_ENDPOINT || "").trim() || OPENAI_ENDPOINTS[provider] || "";

  return {
    configured: true,
    provider,
    model,
    apiKey: String(picked.key).trim(),
    endpoint
  };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

const CURATED_IT_GUIDES = [
  {
    keywords: ["wi-fi", "wifi", "ไวไฟ", "เน็ต", "อินเทอร์เน็ต", "network", "เครือข่าย", "lan", "ip", "dns"],
    sources: [
      {
        title: "Microsoft Support: แก้ไขปัญหาการเชื่อมต่อ Wi-Fi ใน Windows",
        uri: "https://support.microsoft.com/th-th/windows/%E0%B9%81%E0%B8%81%E0%B9%89%E0%B9%84%E0%B8%82%E0%B8%9B%E0%B8%B1%E0%B8%8D%E0%B8%AB%E0%B8%B2%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%8A%E0%B8%B7%E0%B9%88%E0%B8%AD%E0%B8%A1%E0%B8%95%E0%B9%88%E0%B8%AD-wi-fi-%E0%B9%83%E0%B8%99-windows-9424a1f7-6a3b-65a6-4d78-7f07eee84d2c"
      },
      {
        title: "Apple Support: แก้ปัญหาการเชื่อมต่อ Wi-Fi บน Mac",
        uri: "https://support.apple.com/th-th/102633"
      }
    ],
    searchHint: "Windows Wi-Fi network troubleshooting"
  },
  {
    keywords: ["ปรินเตอร์", "เครื่องพิมพ์", "printer", "print", "พิมพ์", "spooler"],
    sources: [
      {
        title: "Microsoft Support: แก้ไขปัญหาเครื่องพิมพ์และการพิมพ์ใน Windows",
        uri: "https://support.microsoft.com/th-th/windows/%E0%B9%81%E0%B8%81%E0%B9%89%E0%B9%84%E0%B8%82%E0%B8%9B%E0%B8%B1%E0%B8%8D%E0%B8%AB%E0%B8%B2%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%80%E0%B8%8A%E0%B8%B7%E0%B9%88%E0%B8%AD%E0%B8%A1%E0%B8%95%E0%B9%88%E0%B8%AD%E0%B9%81%E0%B8%A5%E0%B8%B0%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9E%E0%B8%B4%E0%B8%A1%E0%B8%9E%E0%B9%8C%E0%B8%82%E0%B8%AD%E0%B8%87%E0%B9%80%E0%B8%84%E0%B8%A3%E0%B8%B7%E0%B9%88%E0%B8%AD%E0%B8%87%E0%B8%9E%E0%B8%B4%E0%B8%A1%E0%B8%9E%E0%B9%8C%E0%B9%83%E0%B8%99-windows-fb830bff-7702-6349-33cd-9443fe987f73"
      }
    ],
    searchHint: "Windows printer troubleshooting"
  },
  {
    keywords: ["รหัสผ่าน", "password", "ลืมรหัส", "เข้าเครื่อง", "ล็อกอิน", "login", "account", "บัญชี"],
    sources: [
      {
        title: "Microsoft Support: รีเซ็ตรหัสผ่านบัญชี Microsoft ที่ลืม",
        uri: "https://support.microsoft.com/th-th/account-billing/%E0%B8%A3%E0%B8%B5%E0%B9%80%E0%B8%8B%E0%B9%87%E0%B8%95%E0%B8%A3%E0%B8%AB%E0%B8%B1%E0%B8%AA%E0%B8%9C%E0%B9%88%E0%B8%B2%E0%B8%99%E0%B8%9A%E0%B8%B1%E0%B8%8D%E0%B8%8A%E0%B8%B5-microsoft-%E0%B8%97%E0%B8%B5%E0%B9%88%E0%B8%A5%E0%B8%B7%E0%B8%A1-eff4f067-5042-c1a3-fe72-b04d60556c37"
      },
      {
        title: "Google Account Help: กู้คืนบัญชีและรหัสผ่าน",
        uri: "https://support.google.com/accounts?hl=th"
      }
    ],
    searchHint: "Windows reset password account"
  },
  {
    keywords: ["ช้า", "ค้าง", "หน่วง", "cpu", "ram", "disk", "ประสิทธิภาพ", "slow", "freeze", "hang", "จอฟ้า", "bsod"],
    sources: [
      {
        title: "Microsoft Support: เคล็ดลับปรับปรุงประสิทธิภาพพีซีใน Windows",
        uri: "https://support.microsoft.com/th-th/windows/%E0%B9%80%E0%B8%84%E0%B8%A5%E0%B9%87%E0%B8%94%E0%B8%A5%E0%B8%B1%E0%B8%9A%E0%B9%83%E0%B8%99%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9B%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%9B%E0%B8%A3%E0%B8%B8%E0%B8%87%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%AA%E0%B8%B4%E0%B8%97%E0%B8%98%E0%B8%B4%E0%B8%A0%E0%B8%B2%E0%B8%9E%E0%B8%9E%E0%B8%B5%E0%B8%8B%E0%B8%B5%E0%B9%83%E0%B8%99-windows-b3b3ef5b-5953-fb6a-2528-4bbed82fba96"
      }
    ],
    searchHint: "Windows performance slow troubleshooting"
  },
  {
    keywords: ["อีเมล", "เมล", "email", "mail", "outlook", "gmail", "แนบไฟล์", "ส่งเมล"],
    sources: [
      {
        title: "Microsoft Support: แก้ไขปัญหาการส่งและซิงค์อีเมล Outlook",
        uri: "https://support.microsoft.com/th-th/office/%E0%B9%81%E0%B8%81%E0%B9%89%E0%B9%84%E0%B8%82%E0%B8%9B%E0%B8%B1%E0%B8%8D%E0%B8%AB%E0%B8%B2%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%8B%E0%B8%B4%E0%B8%87%E0%B8%84%E0%B9%8C%E0%B8%AD%E0%B8%B5%E0%B9%80%E0%B8%A1%E0%B8%A5-outlook-com-d39e3341-8d79-4bf1-b3c7-ded602233642"
      },
      {
        title: "Google Gmail Help: ศูนย์ช่วยเหลือการใช้งาน Gmail",
        uri: "https://support.google.com/mail?hl=th"
      }
    ],
    searchHint: "Outlook email attachment troubleshooting"
  },
  {
    keywords: ["vpn", "วีพีเอ็น", "remote", "รีโมท"],
    sources: [
      {
        title: "Microsoft Support: เชื่อมต่อและแก้ไขปัญหา VPN ใน Windows",
        uri: "https://support.microsoft.com/th-th/windows/%E0%B9%80%E0%B8%8A%E0%B8%B7%E0%B9%88%E0%B8%AD%E0%B8%A1%E0%B8%95%E0%B9%88%E0%B8%AD%E0%B8%81%E0%B8%B1%E0%B8%9A-vpn-%E0%B9%83%E0%B8%99-windows-3d29aeb1-f497-f6b7-7633-115722c1009c"
      }
    ],
    searchHint: "Windows VPN connection troubleshooting"
  }
];

function isGreetingOnly(text) {
  const clean = String(text || "").trim().toLowerCase();
  if (clean.length <= 2) return true;
  return /^(สวัสดี|หวัดดี|โหล|ฮัลโหล|ดีครับ|ดีค่ะ|ขอบคุณ|ขอบใจ|โอเค|ok|hi|hello|hey|thanks|thank you|test|ทดสอบ)[ๆ!?.ครับค่ะนะจ๊ะ\s]*$/i.test(clean);
}

async function fetchFallbackWebSources(userQuery) {
  if (!userQuery || isGreetingOnly(userQuery)) return [];

  const lower = userQuery.toLowerCase();
  const collected = [];
  const seen = new Set();
  const addSource = (title, uri) => {
    if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) return;
    seen.add(uri);
    collected.push({ title: String(title || uri).trim(), uri });
  };

  let msQuery = userQuery;
  for (const guide of CURATED_IT_GUIDES) {
    if (guide.keywords.some((kw) => lower.includes(kw))) {
      guide.sources.forEach((s) => addSource(s.title, s.uri));
      msQuery = guide.searchHint;
    }
  }

  // Live query Microsoft Learn + Thai Wikipedia in parallel (with 2.5s timeout)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const [msRes, wikiRes] = await Promise.allSettled([
      fetch(
        `https://learn.microsoft.com/api/search?search=${encodeURIComponent(msQuery)}&locale=th-th&%24top=2`,
        { signal: controller.signal }
      ).then((r) => (r.ok ? r.json() : null)),
      fetch(
        `https://th.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(userQuery.slice(0, 60))}&limit=2&format=json`,
        { signal: controller.signal }
      ).then((r) => (r.ok ? r.json() : null))
    ]);

    if (msRes.status === "fulfilled" && Array.isArray(msRes.value?.results)) {
      for (const item of msRes.value.results) {
        if (item?.url) addSource(`Microsoft Learn: ${item.title || "Documentation"}`, item.url);
      }
    }
    if (wikiRes.status === "fulfilled" && Array.isArray(wikiRes.value?.[3])) {
      const titles = wikiRes.value[1] || [];
      const urls = wikiRes.value[3] || [];
      for (let i = 0; i < urls.length; i++) {
        addSource(`Wikipedia: ${titles[i] || urls[i]}`, urls[i]);
      }
    }
  } catch (_) {
    // Non-fatal: keep any curated sources we already matched
  } finally {
    clearTimeout(timer);
  }

  return collected.slice(0, 4);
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

async function callProvider(cfg, messages, origin) {
  if (cfg.provider === "gemini") {
    const contents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: String(msg.content || "") }]
    }));

    const aiStudioUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`;
    const basePayload = {
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 2048
      }
    };

    const sendGemini = async (url, headers, payload) => {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
      const json = await response.json().catch(() => ({}));
      return { response, json };
    };

    const aiStudioHeaders = {
      "Content-Type": "application/json",
      "x-goog-api-key": cfg.apiKey
    };

    // Enable Google Search grounding for verified web references
    let { response: res, json: data } = await sendGemini(aiStudioUrl, aiStudioHeaders, {
      ...basePayload,
      tools: [{ google_search: {} }]
    });

    // Fallback without google_search tool if a model/free-tier rejects or rate-limits Search Grounding
    if (!res.ok && (res.status === 400 || res.status === 429 || res.status === 403)) {
      const retry = await sendGemini(aiStudioUrl, aiStudioHeaders, basePayload);
      if (retry.response.ok || res.status === 429 || res.status === 400) {
        res = retry.response;
        data = retry.json;
      }
    }

    // If an AQ. key is rejected by AI Studio, try Vertex AI Express Mode before failing
    if (!res.ok && cfg.apiKey.startsWith("AQ.") && (res.status === 401 || res.status === 403)) {
      const aiStudioErr = data?.error?.message || `AI Studio HTTP ${res.status}`;
      const vertexUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const vertexPayload = {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048
        }
      };
      const vAttempt = await sendGemini(vertexUrl, { "Content-Type": "application/json" }, vertexPayload);
      if (vAttempt.response.ok) {
        res = vAttempt.response;
        data = vAttempt.json;
      } else {
        const vErr = vAttempt.json?.error?.message || `Vertex HTTP ${vAttempt.response.status}`;
        throw new Error(`AI Studio: ${aiStudioErr} | Vertex AI: ${vErr}`);
      }
    }

    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    }

    const candidate = data?.candidates?.[0];
    const reply = candidate?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim();

    if (!reply) {
      throw new Error("ไม่ได้รับข้อความตอบกลับจาก Gemini");
    }
    let sources = extractGroundingSources(candidate);
    if (sources.length === 0) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content || "";
      sources = await fetchFallbackWebSources(lastUserMsg);
    }
    return { reply, sources };
  }

  if (!cfg.endpoint) {
    throw new Error(`ยังไม่ได้ตั้งค่า AI_ENDPOINT สำหรับ provider "${cfg.provider}"`);
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${cfg.apiKey}`
  };

  if (cfg.provider === "openrouter") {
    headers["HTTP-Referer"] = origin || "https://workers.dev";
    headers["X-Title"] = "IT Helpdesk Assistant";
  }

  const res = await fetch(cfg.endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.content || "")
        }))
      ]
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Provider HTTP ${res.status}`);
  }

  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error("ไม่ได้รับข้อความตอบกลับจากผู้ให้บริการ AI");
  }
  return { reply, sources: [] };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/status" && request.method === "GET") {
      const cfg = resolveServerProvider(env);
      return jsonResponse({
        configured: cfg.configured,
        provider: cfg.provider,
        model: cfg.model
      });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      const cfg = resolveServerProvider(env);
      if (!cfg.configured) {
        return jsonResponse(
          { error: "ยังไม่ได้ตั้งค่า API Key บนเซิร์ฟเวอร์ (Cloudflare Secrets)" },
          503
        );
      }

      let body;
      try {
        body = await request.json();
      } catch (_) {
        return jsonResponse({ error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" }, 400);
      }

      const messages = Array.isArray(body?.messages) ? body.messages.slice(-20) : [];
      if (messages.length === 0) {
        return jsonResponse({ error: "ไม่พบข้อความคำถาม" }, 400);
      }

      try {
        const { reply, sources } = await callProvider(cfg, messages, url.origin);
        return jsonResponse({
          reply,
          sources,
          provider: cfg.provider,
          model: cfg.model
        });
      } catch (err) {
        return jsonResponse({ error: err.message || "เกิดข้อผิดพลาดจาก AI" }, 502);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
};
