import { useSettingsStore } from '../store/useSettingsStore';

interface ResolvedAIConfig {
  enabled: boolean;
  provider: 'gemini' | 'openrouter' | 'groq' | 'local';
  apiKey: string;
  model: string;
  baseUrl: string;
}

const responseCache = new Map<string, string>();

function resolveConfig(overrideCfg?: unknown): ResolvedAIConfig {
  const storeState = (useSettingsStore.getState?.() ?? {}) as unknown as Record<string, unknown>;
  const raw =
    (overrideCfg && typeof overrideCfg === 'object' && Object.keys(overrideCfg as object).length > 0
      ? (overrideCfg as Record<string, unknown>)
      : undefined) ??
    (storeState.aiConfig as Record<string, unknown> | undefined) ??
    (storeState.aiSettings as Record<string, unknown> | undefined) ??
    (storeState.ai as Record<string, unknown> | undefined) ??
    {};

  const providerRaw = String(raw.provider ?? 'gemini').toLowerCase();
  const provider: ResolvedAIConfig['provider'] =
    providerRaw === 'openrouter' || providerRaw === 'groq' || providerRaw === 'local'
      ? providerRaw
      : 'gemini';

  const keysMap = (raw.apiKeys as Record<string, string> | undefined) ?? {};
  const apiKey = String(keysMap[provider] ?? raw.apiKey ?? '').trim();

  const modelsMap = (raw.models as Record<string, string> | undefined) ?? {};
  const defaultModel =
    provider === 'gemini'
      ? 'gemini-2.5-flash'
      : provider === 'openrouter'
      ? 'meta-llama/llama-3.3-70b-instruct:free'
      : provider === 'groq'
      ? 'llama-3.3-70b-versatile'
      : 'llama3.2';

  const model = String(modelsMap[provider] ?? raw.model ?? defaultModel).trim();
  const baseUrl = String(
    raw.baseUrl ??
      (provider === 'openrouter'
        ? 'https://openrouter.ai/api/v1'
        : provider === 'groq'
        ? 'https://api.groq.com/openai/v1'
        : 'http://localhost:11434/v1')
  );

  return {
    enabled: raw.enabled !== false,
    provider,
    apiKey,
    model,
    baseUrl,
  };
}

export async function requestAIText(
  systemPrompt: string,
  userPrompt: string,
  overrideCfg?: unknown
): Promise<string> {
  const cfg = resolveConfig(overrideCfg);

  if (!cfg.enabled) {
    throw new Error('ระบบ Hybrid AI ถูกปิดอยู่ (เปิดสวิตช์ได้ในเมนู ตัวช่วย & AI)');
  }
  if (cfg.provider !== 'local' && !cfg.apiKey) {
    throw new Error('ยังไม่ได้ใส่ API Key ในเมนู ตัวช่วย & AI มุมขวาบน');
  }

  const cacheKey = `${cfg.provider}:${cfg.model}:${userPrompt}`;
  const cached = responseCache.get(cacheKey);
  if (cached) return cached;

  let output = '';

  if (cfg.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.model
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
        },
      }),
    });

    if (!resp.ok) {
      const errBody = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      const msg =
        ((errBody.error as Record<string, unknown> | undefined)?.message as string | undefined) ??
        `HTTP ${resp.status}`;
      throw new Error(msg);
    }

    const data = (await resp.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    output = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text ?? '')
      .join('\n')
      .trim();
  } else {
    const cleanBase = cfg.baseUrl.replace(/\/+$/, '');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const resp = await fetch(`${cleanBase}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.4,
        max_tokens: 700,
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} จากผู้ให้บริการ AI`);
    }

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    output = (data.choices?.[0]?.message?.content ?? '').trim();
  }

  if (!output) {
    throw new Error('AI ตอบกลับเป็นข้อความว่าง กรุณากดลองใหม่อีกครั้ง');
  }

  responseCache.set(cacheKey, output);
  return output;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function askPokerCoachAI(spotContext: Record<string, unknown>): Promise<string> {
  const heroCards = Array.isArray(spotContext.heroCards) ? spotContext.heroCards : [];
  if (heroCards.length === 0) {
    return 'กรุณากดปุ่มสีเขียว "แจกไพ่เริ่มเกม (Deal New Hand)" เพื่อให้คุณได้รับไพ่ในมือก่อนกดถาม AI Coach ครับ';
  }

  const sys =
    'คุณคือโปรโค้ชโป๊กเกอร์ Texas Holdem มืออาชีพ อธิบายให้ผู้เล่นไทยเข้าใจง่าย กระชับ ชัดเจน ไม่เกิน 4-5 บรรทัด เน้นเหตุผลของตำแหน่ง เปอร์เซ็นต์ชนะ (Equity) เทียบกับ Pot Odds และบอกชัดๆ ว่าควร FOLD, CHECK/CALL หรือ RAISE เพราะอะไร';
  const usr = `วิเคราะห์สถานการณ์นี้ให้หน่อย:\n${JSON.stringify(spotContext)}`;
  return requestAIText(sys, usr);
}

export async function reviewLeaksAI(
  payload: unknown,
  cfg?: unknown
): Promise<Record<string, unknown> | null> {
  const sys =
    'คุณคือโค้ชวิเคราะห์สถิติโป๊กเกอร์ ตอบเป็น JSON เท่านั้นในรูปแบบ {"overallGrade":"B+","summaryTH":"...","topLeaks":["จุดรั่ว 1","จุดรั่ว 2"],"recommendedLessonTH":"..."}';
  const text = await requestAIText(sys, JSON.stringify(payload), cfg);
  return extractJsonObject(text);
}

export async function generateQuizAI(
  input: unknown,
  cfg?: unknown
): Promise<Record<string, unknown> | null> {
  const sys =
    'สร้างโจทย์ฝึกโป๊กเกอร์ 1 ข้อ ตอบเป็น JSON เท่านั้นในรูปแบบ {"questionTH":"...","heroCards":["As","Kh"],"boardCards":["Qh","Jd","2c"],"potBB":12,"callBB":4,"correctAction":"call","explanationTH":"..."} โดย correctAction ต้องเป็น "fold", "call" หรือ "raise" เท่านั้น';
  const text = await requestAIText(sys, JSON.stringify(input), cfg);
  return extractJsonObject(text);
}
