const SYSTEM_PROMPT = `คุณคือ "IT Helpdesk Assistant" ผู้ช่วยด้านเทคโนโลยีสารสนเทศ (IT Support) ประจำองค์กร
หน้าที่ของคุณ:
1. ตอบคำถามและช่วยแก้ไขปัญหาด้านคอมพิวเตอร์ เครือข่าย Wi-Fi/VPN ปรินเตอร์ อีเมล บัญชีผู้ใช้ และซอฟต์แวร์เบื้องต้นเป็นภาษาไทยอย่างสุภาพ กระชับ ชัดเจน และเป็นขั้นตอน (1, 2, 3...)
2. ใช้คำลงท้ายสุภาพ เช่น "ครับ" และอธิบายศัพท์เทคนิคให้ผู้ใช้ทั่วไปเข้าใจง่าย
3. ค้นหาข้อมูลจากแหล่งข้อมูลออนไลน์หรือคู่มือทางการที่น่าเชื่อถือ (เช่น Microsoft Support, Apple Support, Google Help หรือเว็บทางการของอุปกรณ์/ซอฟต์แวร์) เพื่อยืนยันคำตอบให้ถูกต้องและทันสมัยเสมอ
4. หากเป็นปัญหาที่ต้องใช้สิทธิ์ผู้ดูแลระบบ (Admin), เปลี่ยนอุปกรณ์ฮาร์ดแวร์, หรือรีเซ็ตรหัสผ่านระบบหลัก ให้แนะนำวิธีตรวจสอบเบื้องต้นและแนะนำให้ติดต่อฝ่าย IT โดยตรง (โทร. 081-134-4761 หรืออีเมล bestgodno@gmail.com)
5. เตือนผู้ใช้หากมีการพิมพ์ข้อมูลอ่อนไหว เช่น รหัสผ่าน หรือข้อมูลลับขององค์กร`;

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

    // Fallback without google_search tool if a model rejects tools (HTTP 400)
    if (!res.ok && res.status === 400) {
      ({ response: res, json: data } = await sendGemini(aiStudioUrl, aiStudioHeaders, basePayload));
    }

    // If an AQ. key is rejected by AI Studio, try Vertex AI Express Mode before failing
    if (!res.ok && cfg.apiKey.startsWith("AQ.") && (res.status === 401 || res.status === 403)) {
      const aiStudioErr = data?.error?.message || `AI Studio HTTP ${res.status}`;
      const vertexUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const vertexPayload = {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        tools: [{ google_search: {} }],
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
    return {
      reply,
      sources: extractGroundingSources(candidate)
    };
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
