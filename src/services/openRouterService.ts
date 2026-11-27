// Path: POKER_ACADEMY/src/services/openRouterService.ts

import {
  AIProviderId,
  AI_PROVIDERS,
  ChatMessage,
  CoachPromptInput,
  DEFAULT_MODEL_BY_PROVIDER,
  LeakReviewPromptInput,
  QuizGeneratorPromptInput,
  QuizTopicKey,
  TableTalkPromptInput,
  buildCoachPrompt,
  buildLeakReviewPrompt,
  buildQuizGeneratorPrompt,
  buildSpotCacheKey,
  buildTableTalkPrompt,
  normalizeCardToCode,
} from './aiPrompts';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_CUSTOM_ENDPOINT = 'http://localhost:11434/v1/chat/completions';

const DEFAULT_TIMEOUT_MS = 8500;
const TABLE_TALK_COOLDOWN_MS = 9000;
const MAX_CACHE_ENTRIES = 120;

export type AISourceBadge = AIProviderId | 'cache' | 'offline_fallback';

export interface MultiProviderClientConfig {
  /** สวิตช์หลัก เปิด-ปิด AI ภายนอกทั้งหมด */
  enabled?: boolean;
  /** ค่ายหลักที่เลือกใช้งานปัจจุบัน (ค่าเริ่มต้น 'gemini' เพื่อใช้ฟรีได้ง่ายที่สุด) */
  provider?: AIProviderId;
  /** หากค่ายหลักโควตาเต็มหรือขัดข้อง ให้ลองสลับไปค่ายอื่นที่มี API Key อัตโนมัติ */
  autoFallbackProvider?: boolean;
  /** เก็บ API Key แยกตามค่าย ไม่ต้องคอยลบกรอกใหม่เวลาสลับค่าย */
  apiKeys?: Partial<Record<AIProviderId, string>>;
  /** เก็บชื่อโมเดลแยกตามค่าย */
  models?: Partial<Record<AIProviderId, string>>;
  /** URL สำหรับ Custom / Local Ollama */
  customEndpoint?: string;

  /** รองรับการส่งค่าเดี่ยวแบบเดิม (Backward-Compatible) */
  apiKey?: string;
  modelId?: string;
  model?: string;

  /** พารามิเตอร์ควบคุมการตอบกลับ */
  timeoutMs?: number;
  temperature?: number;
  maxTokens?: number;
  expectJson?: boolean;
}

// คงชื่อ Interface เดิมไว้ให้ไฟล์อื่นเรียกใช้ได้ทั้งสองชื่อ
export type OpenRouterClientConfig = MultiProviderClientConfig;

export interface ConnectionTestResult {
  ok: boolean;
  provider: AIProviderId;
  latencyMs: number;
  modelUsed: string;
  messageTH: string;
}

export interface AICoachInsight {
  headlineTH: string;
  mathBreakdownTH: string;
  tacticalReasonTH: string;
  nextStreetPlanTH: string;
  keyTermBadge: string;
  source: AISourceBadge;
  providerUsed?: AIProviderId;
  modelUsed?: string;
}

export interface AILeakItem {
  titleTH: string;
  severity: 'high' | 'medium' | 'low';
  evidenceTH: string;
  fixActionTH: string;
}

export interface AILeakReviewResult {
  playerStyleBadge: string;
  overallSummaryTH: string;
  topLeaks: AILeakItem[];
  recommendedAcademyModule: string;
  source: AISourceBadge;
  providerUsed?: AIProviderId;
  modelUsed?: string;
}

export interface BotTableTalkResult {
  text: string;
  mood: 'confident' | 'taunt' | 'surprised' | 'respect';
  source: AISourceBadge;
  providerUsed?: AIProviderId;
}

export interface VerifiedDynamicQuiz {
  id: string;
  topic: QuizTopicKey;
  variant: 'cash' | 'tournament' | 'short_deck';
  titleTH: string;
  scenarioTH: string;
  street: 'preflop' | 'flop' | 'turn' | 'river';
  position: string;
  villainPersona: string;
  heroCards: [string, string];
  boardCards: string[];
  potBB: number;
  callBB: number;
  heroStackBB: number;
  verifiedPotOddsPct: number;
  correctAction: 'fold' | 'call' | 'raise';
  explanationTH: string;
  source: AISourceBadge;
  providerUsed?: AIProviderId;
}

interface ResolvedProviderTarget {
  provider: AIProviderId;
  apiKey: string;
  modelId: string;
  customEndpoint: string;
}

const coachInsightCache = new Map<string, AICoachInsight>();
let lastTableTalkTimestamp = 0;

export function clearAICache(): void {
  coachInsightCache.clear();
}

function saveToCoachCache(key: string, value: AICoachInsight): void {
  if (coachInsightCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = coachInsightCache.keys().next().value;
    if (oldestKey) {
      coachInsightCache.delete(oldestKey);
    }
  }
  coachInsightCache.set(key, value);
}

/**
 * สกัด JSON อย่างปลอดภัย แม้โมเดลจะครอบ Markdown ```json หรือมีข้อความนำ/ตามติดมา
 */
export function extractSafeJSON<T>(rawText: string): T | null {
  if (!rawText || typeof rawText !== 'string') return null;

  const cleaned = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function getKeyForProvider(provider: AIProviderId, config?: MultiProviderClientConfig): string {
  if (!config) return '';
  const fromMap = config.apiKeys?.[provider]?.trim();
  if (fromMap) return fromMap;

  // กรณีส่ง apiKey เดี่ยวมา ให้จับคู่กับ provider ที่ระบุ (หรือตรวจจับจากรูปแบบขึ้นต้นของ Key)
  const singleKey = (config.apiKey ?? '').trim();
  if (!singleKey) return '';

  const activeProvider = config.provider ?? detectProviderFromKey(singleKey);
  return activeProvider === provider ? singleKey : '';
}

export function detectProviderFromKey(apiKey: string): AIProviderId {
  const trimmed = apiKey.trim();
  if (trimmed.startsWith('AIza')) return 'gemini';
  if (trimmed.startsWith('gsk_')) return 'groq';
  if (trimmed.startsWith('sk-or-')) return 'openrouter';
  return 'openrouter';
}

function getModelForProvider(provider: AIProviderId, config?: MultiProviderClientConfig): string {
  const fromMap = config?.models?.[provider]?.trim();
  if (fromMap) return fromMap;

  if ((config?.provider ?? 'openrouter') === provider) {
    const directModel = (config?.modelId ?? config?.model ?? '').trim();
    if (directModel) return directModel;
  }

  return DEFAULT_MODEL_BY_PROVIDER[provider];
}

function isProviderConfigured(provider: AIProviderId, config?: MultiProviderClientConfig): boolean {
  if (!config || config.enabled === false) return false;
  if (provider === 'custom') {
    const endpoint = (config.customEndpoint ?? '').trim();
    return endpoint.length > 0;
  }
  const key = getKeyForProvider(provider, config);
  return key.length >= 10;
}

/**
 * จัดลำดับค่ายที่จะเรียกใช้งาน: เริ่มจากค่ายที่ผู้ใช้เลือก หากเปิด autoFallbackProvider จะลองค่ายสำรองที่มี Key ถัดไปให้อัตโนมัติ
 */
function buildCandidateTargets(config?: MultiProviderClientConfig): ResolvedProviderTarget[] {
  if (!config || config.enabled === false) return [];

  const singleKey = (config.apiKey ?? '').trim();
  const primaryProvider: AIProviderId =
    config.provider ?? (singleKey ? detectProviderFromKey(singleKey) : 'gemini');

  const orderedProviders: AIProviderId[] = [primaryProvider];

  if (config.autoFallbackProvider !== false) {
    const fallbackOrder: AIProviderId[] = ['gemini', 'groq', 'openrouter', 'custom'];
    for (const candidate of fallbackOrder) {
      if (!orderedProviders.includes(candidate)) {
        orderedProviders.push(candidate);
      }
    }
  }

  const targets: ResolvedProviderTarget[] = [];
  for (const prov of orderedProviders) {
    if (isProviderConfigured(prov, { ...config, provider: config.provider ?? primaryProvider })) {
      targets.push({
        provider: prov,
        apiKey: getKeyForProvider(prov, { ...config, provider: config.provider ?? primaryProvider }),
        modelId: getModelForProvider(prov, { ...config, provider: config.provider ?? primaryProvider }),
        customEndpoint: (config.customEndpoint ?? DEFAULT_CUSTOM_ENDPOINT).trim() || DEFAULT_CUSTOM_ENDPOINT,
      });
    }
  }

  return targets;
}

/**
 * เรียกใช้งาน Google Gemini API โดยตรง (Google AI Studio Free Tier / Paid Tier)
 */
async function requestGeminiDirect(
  messages: ChatMessage[],
  target: ResolvedProviderTarget,
  config: MultiProviderClientConfig,
  signal: AbortSignal
): Promise<string> {
  const modelName = target.modelId.replace(/^models\//, '');
  const url = `${GEMINI_BASE_URL}/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(
    target.apiKey
  )}`;

  const systemMessages = messages.filter((m) => m.role === 'system').map((m) => m.content);
  const chatContents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  // เผื่อเพดาน Token สำหรับ Gemini 2.5 Flash ที่มีระบบคิดวิเคราะห์ภายใน (Thinking)
  const requestedTokens = config.maxTokens ?? 650;
  const safeMaxTokens = modelName.includes('2.5') ? Math.max(requestedTokens, 950) : requestedTokens;

  const generationConfig: Record<string, unknown> = {
    temperature: config.temperature ?? 0.45,
    maxOutputTokens: safeMaxTokens,
  };

  if (config.expectJson) {
    generationConfig.responseMimeType = 'application/json';
  }

  const payload: Record<string, unknown> = {
    contents:
      chatContents.length > 0
        ? chatContents
        : [{ role: 'user', parts: [{ text: 'Hello' }] }],
    generationConfig,
  };

  if (systemMessages.length > 0) {
    payload.systemInstruction = {
      parts: [{ text: systemMessages.join('\n\n') }],
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`GEMINI_HTTP_${response.status}: ${errBody.slice(0, 140)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('GEMINI_EMPTY_RESPONSE');
  }

  return text;
}

/**
 * เรียกใช้งาน API ตระกูล OpenAI-Compatible (OpenRouter, Groq Cloud, และ Local Ollama)
 */
async function requestOpenAICompatible(
  messages: ChatMessage[],
  target: ResolvedProviderTarget,
  config: MultiProviderClientConfig,
  signal: AbortSignal
): Promise<string> {
  const endpoint =
    target.provider === 'openrouter'
      ? OPENROUTER_ENDPOINT
      : target.provider === 'groq'
        ? GROQ_ENDPOINT
        : target.customEndpoint;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (target.apiKey) {
    headers.Authorization = `Bearer ${target.apiKey}`;
  }

  if (target.provider === 'openrouter') {
    const originHeader =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5173';
    headers['HTTP-Referer'] = originHeader;
    headers['X-Title'] = 'Adaptive Poker Academy & Roguelike Simulator';
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: target.modelId,
      messages,
      temperature: config.temperature ?? 0.45,
      max_tokens: config.maxTokens ?? 650,
    }),
    signal,
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`${target.provider.toUpperCase()}_HTTP_${response.status}: ${errBody.slice(0, 140)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data?.choices?.[0]?.message?.content?.trim() ?? '';
  if (!content) {
    throw new Error(`${target.provider.toUpperCase()}_EMPTY_RESPONSE`);
  }

  return content;
}

/**
 * ฟังก์ชันหลักสำหรับส่งคำขอไปยังค่าย AI ที่เลือก พร้อมระบบตัดเวลา (AbortController) และสลับค่ายสำรองอัตโนมัติ
 */
export async function callAIProvider(
  messages: ChatMessage[],
  config: MultiProviderClientConfig
): Promise<{ content: string; providerUsed: AIProviderId; modelUsed: string }> {
  const targets = buildCandidateTargets(config);
  if (targets.length === 0) {
    throw new Error('NO_ACTIVE_AI_PROVIDER');
  }

  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let lastError: unknown = null;

  for (const target of targets) {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const content =
        target.provider === 'gemini'
          ? await requestGeminiDirect(messages, target, config, controller.signal)
          : await requestOpenAICompatible(messages, target, config, controller.signal);

      return {
        content,
        providerUsed: target.provider,
        modelUsed: target.modelId,
      };
    } catch (err) {
      lastError = err;
      // หากเปิด autoFallbackProvider จะวนไปลองค่ายถัดไปในรายการอัตโนมัติ
    } finally {
      globalThis.clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('ALL_AI_PROVIDERS_FAILED');
}

/**
 * คงฟังก์ชันชื่อเดิมไว้เพื่อความเข้ากันได้ 100%
 */
export async function callOpenRouter(
  messages: ChatMessage[],
  config: OpenRouterClientConfig
): Promise<string> {
  const res = await callAIProvider(messages, config);
  return res.content;
}

/**
 * ทดสอบสัญญาณการเชื่อมต่อแยกตามค่าย (Gemini / OpenRouter / Groq / Custom)
 */
export async function testAIProviderConnection(params: {
  provider: AIProviderId;
  apiKey?: string;
  modelId?: string;
  customEndpoint?: string;
}): Promise<ConnectionTestResult> {
  const providerMeta = AI_PROVIDERS.find((p) => p.id === params.provider);
  const trimmedKey = (params.apiKey ?? '').trim();
  const modelUsed = (params.modelId ?? '').trim() || DEFAULT_MODEL_BY_PROVIDER[params.provider];

  if (providerMeta?.requiresApiKey && trimmedKey.length < 10) {
    return {
      ok: false,
      provider: params.provider,
      latencyMs: 0,
      modelUsed,
      messageTH: `กรุณากรอก API Key ของ ${providerMeta.name} ให้ครบถ้วนก่อนกดทดสอบ`,
    };
  }

  const start = performance.now();
  try {
    await callAIProvider(
      [
        {
          role: 'user',
          content: 'Reply with the word OK only.',
        },
      ],
      {
        enabled: true,
        provider: params.provider,
        autoFallbackProvider: false,
        apiKeys: { [params.provider]: trimmedKey },
        models: { [params.provider]: modelUsed },
        customEndpoint: params.customEndpoint,
        timeoutMs: 7500,
        maxTokens: 160,
        temperature: 0,
      }
    );

    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: true,
      provider: params.provider,
      latencyMs,
      modelUsed,
      messageTH: `เชื่อมต่อ ${providerMeta?.name ?? params.provider} สำเร็จ! (${modelUsed} ตอบใน ${latencyMs} ms)`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const errMsg = err instanceof Error ? err.message : 'Unknown error';
    return {
      ok: false,
      provider: params.provider,
      latencyMs,
      modelUsed,
      messageTH: `เชื่อมต่อไม่สำเร็จ (${errMsg}) ระบบจะใช้โค้ชออฟไลน์ในเครื่องแทนอัตโนมัติ`,
    };
  }
}

export async function testOpenRouterConnection(
  apiKey: string,
  modelId?: string
): Promise<ConnectionTestResult> {
  const detected = detectProviderFromKey(apiKey);
  return testAIProviderConnection({
    provider: detected,
    apiKey,
    modelId,
  });
}

/**
 * บทบาทที่ 1: Ask AI Coach — อธิบายเหตุผลเชิงลึกโดยยึดตัวเลขคณิตศาสตร์จากเอนจินหลัก 100%
 */
export async function askAICoach(
  input: CoachPromptInput,
  config?: MultiProviderClientConfig
): Promise<AICoachInsight> {
  const cacheKey = buildSpotCacheKey(input);
  const cached = coachInsightCache.get(cacheKey);
  if (cached) {
    return { ...cached, source: 'cache' };
  }

  if (buildCandidateTargets(config).length > 0) {
    try {
      const { content, providerUsed, modelUsed } = await callAIProvider(buildCoachPrompt(input), {
        ...config,
        temperature: 0.35,
        maxTokens: 600,
        expectJson: true,
      });

      const parsed = extractSafeJSON<Partial<AICoachInsight>>(content);
      if (parsed && parsed.headlineTH && parsed.tacticalReasonTH) {
        const result: AICoachInsight = {
          headlineTH: parsed.headlineTH,
          mathBreakdownTH:
            parsed.mathBreakdownTH ??
            `โอกาสชนะ (Win Equity) ${input.winEquity.toFixed(1)}% เทียบกับ Pot Odds ${input.potOdds.toFixed(1)}%`,
          tacticalReasonTH: parsed.tacticalReasonTH,
          nextStreetPlanTH:
            parsed.nextStreetPlanTH ??
            'ประเมินหน้าไพ่ใบถัดไปและขนาดเดิมพันของคู่แข่งก่อนตัดสินใจลงทุนเพิ่ม',
          keyTermBadge: parsed.keyTermBadge ?? (input.strategyTag || 'Math-Grounded Line'),
          source: providerUsed,
          providerUsed,
          modelUsed,
        };
        saveToCoachCache(cacheKey, result);
        return result;
      }
    } catch {
      // สลับไปใช้ Offline Fallback อัตโนมัติโดยไม่รบกวนจังหวะเล่น
    }
  }

  return buildOfflineCoachFallback(input);
}

function buildOfflineCoachFallback(input: CoachPromptInput): AICoachInsight {
  const actionUpper = input.recommendedAction.toUpperCase();
  const edge = input.winEquity - input.potOdds;
  const evText =
    input.expectedValue !== undefined
      ? ` (EV ${input.expectedValue >= 0 ? '+' : ''}${input.expectedValue.toFixed(2)})`
      : '';

  if (actionUpper.includes('RAISE') || actionUpper.includes('BET') || actionUpper.includes('ALL')) {
    return {
      headlineTH: `แนะนำให้รุกเกทับ (${actionUpper}) เพื่อรีดมูลค่าและชิงความได้เปรียบ`,
      mathBreakdownTH: `Win Equity ของคุณอยู่ที่ ${input.winEquity.toFixed(1)}% ซึ่งสูงกว่า Pot Odds (${input.potOdds.toFixed(1)}%) อยู่ถึง +${Math.max(0, edge).toFixed(1)}%${evText}`,
      tacticalReasonTH: `ในตำแหน่ง ${input.position ?? 'ปัจจุบัน'} หน้าไพ่ของคุณมีความได้เปรียบชัดเจน การเปิดเดิมพันเชิงรุก (Value Bet / Semi-Bluff) ช่วยกดดันคู่แข่งให้หมอบไพ่รองและขยายขนาดกองกลางเมื่อเราถือไพ่เหนือกว่า`,
      nextStreetPlanTH: `หากคู่แข่งเกทับสวนหนัก (Re-Raise) ให้ประเมินนิสัยคู่แข่งอีกครั้ง แต่หากคู่แข่งแค่ตามดู (Call) ให้เตรียมเดินเกมต่อเนื่องเมื่อไพ่ใบถัดไปไม่ทำให้บอร์ดอันตรายเกินไป`,
      keyTermBadge: input.strategyTag || 'Value & Initiative Raise',
      source: 'offline_fallback',
    };
  }

  if (actionUpper.includes('CALL') || actionUpper.includes('CHECK')) {
    return {
      headlineTH:
        input.callAmount === 0
          ? 'แนะนำให้เช็กดูเชิง (Check) เพื่อควบคุมขนาดกองกลาง (Pot Control)'
          : 'แนะนำให้ตามดูไพ่ (Call) เนื่องจากราคาหน้าตักคุ้มค่าทางคณิตศาสตร์',
      mathBreakdownTH:
        input.callAmount === 0
          ? `ไม่ต้องเสียชิปเพิ่ม (Pot Odds 0%) ขณะที่มีโอกาสชนะ (Win Equity) ${input.winEquity.toFixed(1)}%`
          : `โอกาสชนะของคุณ (${input.winEquity.toFixed(1)}%) เพียงพอเมื่อเทียบกับสัดส่วนราคาค่าดูไพ่ Pot Odds ที่ ${input.potOdds.toFixed(1)}%${evText}`,
      tacticalReasonTH: `ไพ่ชุดนี้มีมูลค่าพอจะเล่นต่อแต่ยังไม่เหมาะกับการขยายกองกลางให้ใหญ่เกินความจำเป็น การควบคุมขนาด Pot ช่วยลดความเสี่ยงเมื่อเจอกับไพ่ระดับท็อปของคู่แข่ง`,
      nextStreetPlanTH: `รอดูไพ่ใบถัดไปเพื่อประเมินว่าไพ่ของเราพัฒนาขึ้นหรือไม่ หากคู่แข่งยิงหนักผิดปกติในรอบถัดไปโดยไพ่เราไม่ติด ให้พร้อมหมอบอย่างมีวินัย`,
      keyTermBadge: input.callAmount === 0 ? 'Pot Control Check' : 'Pot Odds Call',
      source: 'offline_fallback',
    };
  }

  return {
    headlineTH: 'แนะนำให้หมอบไพ่ (Fold) เพื่อรักษาหน้าตักไว้รอจังหวะที่คุ้มค่ากว่า',
    mathBreakdownTH: `Win Equity ปัจจุบันอยู่ที่เพียง ${input.winEquity.toFixed(1)}% ซึ่งต่ำกว่าเกณฑ์ Pot Odds ที่ต้องการอย่างน้อย ${input.potOdds.toFixed(1)}%${evText}`,
    tacticalReasonTH: `การฝืนจ่ายชิปในจุดที่เสียเปรียบทางคณิตศาสตร์ (Negative EV) คือจุดรั่วไหลหลักที่ทำให้เสียชิปสะสมในระยะยาว การหมอบตอนนี้ช่วยเซฟชิปไว้ทำกำไรในตาที่เราได้เปรียบตำแหน่งและหน้าไพ่`,
    nextStreetPlanTH: `เก็บข้อมูลสไตล์การลงเงินของคู่แข่งในตานี้ไว้ใช้ดักทางในรอบถัดไป`,
    keyTermBadge: 'Disciplined Fold (-EV Spot)',
    source: 'offline_fallback',
  };
}

/**
 * บทบาทที่ 2: Session Leak Reviewer — สรุปจุดรั่วไหล 3 อันดับแรกจากสถิติผู้เล่น
 */
export async function generateLeakReview(
  input: LeakReviewPromptInput,
  config?: MultiProviderClientConfig
): Promise<AILeakReviewResult> {
  if (buildCandidateTargets(config).length > 0) {
    try {
      const { content, providerUsed, modelUsed } = await callAIProvider(buildLeakReviewPrompt(input), {
        ...config,
        temperature: 0.4,
        maxTokens: 750,
        expectJson: true,
      });

      const parsed = extractSafeJSON<Partial<AILeakReviewResult>>(content);
      if (parsed && parsed.overallSummaryTH && Array.isArray(parsed.topLeaks) && parsed.topLeaks.length > 0) {
        return {
          playerStyleBadge: parsed.playerStyleBadge ?? classifyStyleBadge(input.vpip, input.pfr),
          overallSummaryTH: parsed.overallSummaryTH,
          topLeaks: parsed.topLeaks.slice(0, 3).map((item) => ({
            titleTH: item.titleTH ?? 'จุดที่ควรปรับสมดุลการตัดสินใจ',
            severity:
              item.severity === 'high' || item.severity === 'medium' || item.severity === 'low'
                ? item.severity
                : 'medium',
            evidenceTH: item.evidenceTH ?? 'พบจังหวะตัดสินใจคลาดเคลื่อนจากค่าคาดหวังทางคณิตศาสตร์',
            fixActionTH: item.fixActionTH ?? 'ตรวจสอบค่า Pot Odds และตำแหน่งบนโต๊ะก่อนจ่ายชิปเสมอ',
          })),
          recommendedAcademyModule:
            parsed.recommendedAcademyModule ?? 'Pre-Flop Range Trainer & Pot Odds Math',
          source: providerUsed,
          providerUsed,
          modelUsed,
        };
      }
    } catch {
      // สลับไปใช้การวิเคราะห์จุดอ่อนในเครื่องทันที
    }
  }

  return buildOfflineLeakFallback(input);
}

function classifyStyleBadge(vpip: number, pfr: number): string {
  if (vpip > 36 && pfr < 14) return 'Loose-Passive (Calling Station / สายตามดูไพ่)';
  if (vpip > 36 && pfr >= 24) return 'LAG / Action Maniac (สายลุยดุดัน)';
  if (vpip < 16) return 'Ultra-Tight Rock (สายเน้นชัวร์ระวังตัวสูง)';
  if (vpip >= 18 && vpip <= 30 && pfr >= 14) return 'TAG - Tight Aggressive (สมดุลมาตรฐานโปร)';
  return 'Developing Strategist (กำลังปรับสมดุลกลยุทธ์)';
}

function buildOfflineLeakFallback(input: LeakReviewPromptInput): AILeakReviewResult {
  const leaks: AILeakItem[] = [];
  const gap = Math.max(0, input.vpip - input.pfr);

  if (input.vpip > 34) {
    leaks.push({
      titleTH: 'Over-Playing Starting Hands (เข้าเล่นไพ่เริ่มต้นกว้างเกินไป)',
      severity: 'high',
      evidenceTH: `ค่า VPIP ของคุณอยู่ที่ ${input.vpip.toFixed(1)}% ซึ่งสูงกว่าเกณฑ์แนะนำ (20%–28%) ทำให้ต้องเล่นไพ่รองบ่อยครั้งหลังเปิดฟลอป`,
      fixActionTH: 'คัดไพ่ให้แน่นขึ้นเมื่ออยู่นอกตำแหน่ง (UTG/MP) และหมอบไพ่ตัวเตี้ยคนละดอกตั้งแต่ Pre-Flop',
    });
  } else if (input.vpip < 15 && input.handsPlayed >= 8) {
    leaks.push({
      titleTH: 'Over-Folding Pre-Flop (หมอบบ่อยเกินไปจนเสียค่า Blind ฟรี)',
      severity: 'medium',
      evidenceTH: `ค่า VPIP อยู่ที่เพียง ${input.vpip.toFixed(1)}% ทำให้บอทระดับสูงสามารถขโมย Blind จากคุณได้ง่าย`,
      fixActionTH: 'เปิดเกทับ (Open Raise) ให้กว้างขึ้นเมื่อได้ตำแหน่งดีบริเวณ Cutoff (CO) และปุ่มเจ้ามือ (BTN)',
    });
  }

  if (gap > 14) {
    leaks.push({
      titleTH: 'Passive Calling Gap (เน้นกด Call ตามดูแทนที่จะชิงเปิด Raise)',
      severity: 'high',
      evidenceTH: `ส่วนต่างระหว่าง VPIP (${input.vpip.toFixed(1)}%) กับ PFR (${input.pfr.toFixed(1)}%) ห่างกันถึง ${gap.toFixed(1)}%`,
      fixActionTH: 'เมื่อถือไพ่ที่แข็งแกร่งพอจะเล่น ให้เลือก Open Raise แทนการ Limp หรือกดตามดูเฉยๆ เพื่อชิงความได้เปรียบ (Initiative)',
    });
  }

  if (input.blundersCount > 0 || leaks.length === 0) {
    leaks.push({
      titleTH: 'Pot Odds & EV Discipline (จังหวะจ่ายชิปสวนทางกับความคุ้มค่า)',
      severity: input.blundersCount >= 3 ? 'high' : 'medium',
      evidenceTH: `พบจังหวะตัดสินใจคลาดเคลื่อนสำคัญ ${input.blundersCount} ครั้ง จากการเล่น ${input.handsPlayed} มือ`,
      fixActionTH: 'เทียบแถบ Win Equity กับ Pot Odds ทุกครั้งก่อนกด Call เดิมพันก้อนใหญ่ในรอบ Turn และ River',
    });
  }

  return {
    playerStyleBadge: classifyStyleBadge(input.vpip, input.pfr),
    overallSummaryTH: `จากการเล่น ${input.handsPlayed} มือ สถิติของคุณคือ VPIP ${input.vpip.toFixed(1)}% / PFR ${input.pfr.toFixed(1)}% การปรับสมดุลไพ่เริ่มต้นและวินัย Pot Odds จะช่วยยกระดับกำไรชิปได้ทันทีครับ`,
    topLeaks: leaks.slice(0, 3),
    recommendedAcademyModule:
      input.vpip > 34 || gap > 14 ? 'Pre-Flop Range Trainer (ตารางไพ่ 13x13)' : 'คณิตศาสตร์ Pot Odds & EV',
    source: 'offline_fallback',
  };
}

/**
 * บทบาทที่ 3: Roguelike Boss Table Talk — สร้างคำพูดตามนิสัยบอทแบบไม่ขวางเทิร์นและมี Cooldown
 */
export async function generateBotTableTalk(
  input: TableTalkPromptInput,
  config?: MultiProviderClientConfig
): Promise<BotTableTalkResult> {
  const now = Date.now();
  const withinCooldown = now - lastTableTalkTimestamp < TABLE_TALK_COOLDOWN_MS;

  if (!withinCooldown && buildCandidateTargets(config).length > 0) {
    lastTableTalkTimestamp = now;
    try {
      const { content, providerUsed } = await callAIProvider(buildTableTalkPrompt(input), {
        ...config,
        timeoutMs: 5500,
        temperature: 0.75,
        maxTokens: 160,
        expectJson: true,
      });

      const parsed = extractSafeJSON<{ text?: string; mood?: string }>(content);
      if (parsed && parsed.text && parsed.text.trim().length > 0) {
        const mood =
          parsed.mood === 'confident' ||
          parsed.mood === 'taunt' ||
          parsed.mood === 'surprised' ||
          parsed.mood === 'respect'
            ? parsed.mood
            : 'confident';

        return {
          text: parsed.text.trim().slice(0, 110),
          mood,
          source: providerUsed,
          providerUsed,
        };
      }
    } catch {
      // ใช้ประโยคสำรองประจำบุคลิกบอททันที
    }
  }

  return buildOfflineTableTalk(input);
}

function buildOfflineTableTalk(input: TableTalkPromptInput): BotTableTalkResult {
  const personaKey = input.persona.toLowerCase();

  const linesByEvent: Record<TableTalkPromptInput['triggerEvent'], string[]> = {
    stage_start: [
      `ยินดีต้อนรับสู่โต๊ะ Lv.${input.level}! ด่านนี้ไม่ได้ผ่านกันง่ายๆ หรอกนะ`,
      'สับไพ่รอไว้แล้ว ขอดูฝีมือการอ่านเกมของคุณหน่อย!',
    ],
    bot_big_bet: [
      'กองนี้ผมขอเดินเกมหนักหน่อย กล้าวัด Pot Odds ด้วยกันไหม?',
      'จังหวะนี้เป็น Value หรือ Bluff... ลองทายดูสิครับ!',
    ],
    bot_bluff_caught: [
      'อ่านขาดจริงๆ! ยอมรับเลยว่าจังหวะนี้คุณจับ Bluff ได้คมมาก',
      'โอ้โห ไม่ยอมหมอบง่ายๆ ด้วย รอบหน้าผมต้องปรับแผนใหม่แล้ว!',
    ],
    bot_wins_pot: [
      'ขอบคุณสำหรับชิปกองนี้นะครับ จังหวะและตำแหน่งมันเป็นใจ!',
      'คณิตศาสตร์ไม่เคยโกหก เก็บสะสมชิปเพิ่มอีกหนึ่งกอง!',
    ],
    hero_wins_pot: [
      'เดินหมากได้เฉียบคมมาก ตานี้ยกให้คุณเลย!',
      'เล่นได้ตามตำราเป๊ะ รอบหน้าผมไม่ปล่อยให้กินง่ายๆ แน่',
    ],
    hero_folds_often: [
      'หมอบรัวๆ แบบนี้ ระวังโดนผมขโมย Blind เพลินนะครับ!',
      'เล่นรัดกุมดีจัง แต่ถ้ารอนานเกินไป Blind จะกินหน้าตักเอานะ',
    ],
    all_in: [
      'All-in หมดหน้าตัก! มาตัดสินกันที่ความแม่นยำของ Equity เลย!',
      'เทหมดหน้าตักแบบนี้ หัวใจแกร่งไม่เบา มาเปิดไพ่วัดกัน!',
    ],
  };

  if (personaKey.includes('rock') && input.triggerEvent === 'bot_big_bet') {
    return {
      text: 'ปกติผมหมอบตลอด... แต่ถ้าผมเกทับเมื่อไหร่ คุณน่าจะรู้ว่าผมถือของจริง!',
      mood: 'confident',
      source: 'offline_fallback',
    };
  }

  if (personaKey.includes('maniac') && input.triggerEvent === 'bot_big_bet') {
    return {
      text: 'ชิปมีไว้กดดัน! กองนี้ใครใจไม่ถึงก็หมอบไปได้เลย!',
      mood: 'taunt',
      source: 'offline_fallback',
    };
  }

  const pool = linesByEvent[input.triggerEvent] ?? linesByEvent.stage_start;
  const pick = pool[Math.floor(Math.random() * pool.length)];

  return {
    text: pick,
    mood: input.triggerEvent === 'hero_wins_pot' || input.triggerEvent === 'bot_bluff_caught' ? 'respect' : 'confident',
    source: 'offline_fallback',
  };
}

const STANDARD_RANKS = new Set(['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']);
const SHORT_DECK_RANKS = new Set(['6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']);
const VALID_SUITS = new Set(['s', 'h', 'd', 'c']);

function validateQuizCards(
  heroRaw: unknown[],
  boardRaw: unknown[],
  variant: 'cash' | 'tournament' | 'short_deck'
): { valid: boolean; hero: [string, string]; board: string[] } {
  const rankPool = variant === 'short_deck' ? SHORT_DECK_RANKS : STANDARD_RANKS;
  const hero = (Array.isArray(heroRaw) ? heroRaw : []).map(normalizeCardToCode);
  const board = (Array.isArray(boardRaw) ? boardRaw : []).map(normalizeCardToCode).filter(Boolean);

  if (hero.length !== 2) {
    return { valid: false, hero: ['As', 'Ks'], board: [] };
  }
  if (![0, 3, 4, 5].includes(board.length)) {
    return { valid: false, hero: ['As', 'Ks'], board: [] };
  }

  const seen = new Set<string>();
  for (const code of [...hero, ...board]) {
    if (code.length !== 2) return { valid: false, hero: ['As', 'Ks'], board: [] };
    if (!rankPool.has(code[0]) || !VALID_SUITS.has(code[1])) {
      return { valid: false, hero: ['As', 'Ks'], board: [] };
    }
    if (seen.has(code)) {
      return { valid: false, hero: ['As', 'Ks'], board: [] };
    }
    seen.add(code);
  }

  return { valid: true, hero: [hero[0], hero[1]], board };
}

/**
 * บทบาทที่ 4: Dynamic Quiz Generator — สร้างโจทย์ใหม่พร้อมตรวจความถูกต้องของไพ่และค่า Pot Odds 100%
 */
export async function generateDynamicQuiz(
  input: QuizGeneratorPromptInput,
  config?: MultiProviderClientConfig
): Promise<VerifiedDynamicQuiz> {
  const variant = input.variant ?? 'cash';

  if (buildCandidateTargets(config).length > 0) {
    try {
      const { content, providerUsed } = await callAIProvider(buildQuizGeneratorPrompt(input), {
        ...config,
        temperature: 0.65,
        maxTokens: 700,
        expectJson: true,
      });

      const parsed = extractSafeJSON<{
        titleTH?: string;
        scenarioTH?: string;
        street?: string;
        position?: string;
        villainPersona?: string;
        heroCards?: unknown[];
        boardCards?: unknown[];
        potBB?: number;
        callBB?: number;
        heroStackBB?: number;
        correctAction?: string;
        explanationTH?: string;
      }>(content);

      if (parsed && parsed.titleTH && parsed.scenarioTH && parsed.explanationTH) {
        const cardCheck = validateQuizCards(
          parsed.heroCards ?? [],
          parsed.boardCards ?? [],
          variant
        );

        if (cardCheck.valid) {
          const potBB = Math.max(1.5, Number(parsed.potBB) || 10);
          const callBB = Math.max(0, Number(parsed.callBB) || 3);
          const heroStackBB = Math.max(callBB + 2, Number(parsed.heroStackBB) || 40);
          const verifiedPotOddsPct =
            callBB > 0 ? Number(((callBB / (potBB + callBB)) * 100).toFixed(1)) : 0;

          const rawAction = (parsed.correctAction ?? 'call').toLowerCase();
          const correctAction: 'fold' | 'call' | 'raise' =
            rawAction === 'fold' || rawAction === 'raise' || rawAction === 'call'
              ? rawAction
              : 'call';

          const streetByBoard: 'preflop' | 'flop' | 'turn' | 'river' =
            cardCheck.board.length === 0
              ? 'preflop'
              : cardCheck.board.length === 3
                ? 'flop'
                : cardCheck.board.length === 4
                  ? 'turn'
                  : 'river';

          return {
            id: `ai-quiz-${Date.now()}`,
            topic: input.topic,
            variant,
            titleTH: parsed.titleTH,
            scenarioTH: parsed.scenarioTH,
            street: streetByBoard,
            position: parsed.position ?? 'BTN',
            villainPersona: parsed.villainPersona ?? 'Shark',
            heroCards: cardCheck.hero,
            boardCards: cardCheck.board,
            potBB,
            callBB,
            heroStackBB,
            verifiedPotOddsPct,
            correctAction,
            explanationTH: parsed.explanationTH,
            source: providerUsed,
            providerUsed,
          };
        }
      }
    } catch {
      // สลับไปใช้คลังโจทย์มาตรฐานในเครื่องทันทีเมื่อออฟไลน์
    }
  }

  return buildOfflineQuizFallback(input.topic, variant);
}

function buildOfflineQuizFallback(
  topic: QuizTopicKey,
  variant: 'cash' | 'tournament' | 'short_deck'
): VerifiedDynamicQuiz {
  const isShort = variant === 'short_deck';

  const curatedByTopic: Record<QuizTopicKey, Omit<VerifiedDynamicQuiz, 'id' | 'variant' | 'source'>> = {
    preflop_ranges: {
      topic: 'preflop_ranges',
      titleTH: 'จังหวะชิงเปิดเกมจากตำแหน่งปุ่มเจ้ามือ (Button Open)',
      scenarioTH:
        'ผู้เล่นก่อนหน้าหมอบกันหมดจนมาถึงคุณในตำแหน่ง BTN โดยผู้เล่นในตำแหน่ง Blinds เป็นสายรัดกุม (Tight Rock)',
      street: 'preflop',
      position: 'BTN',
      villainPersona: 'Rock',
      heroCards: ['Ah', '9h'],
      boardCards: [],
      potBB: 1.5,
      callBB: 1,
      heroStackBB: 50,
      verifiedPotOddsPct: 40.0,
      correctAction: 'raise',
      explanationTH:
        'ไพ่ A9s (Suited Ace) ในตำแหน่ง BTN มีความได้เปรียบสูงมากเมื่อทุกคนหมอบมาถึงเรา การเลือก Open Raise (ประมาณ 2.5 BB) ช่วยกดดันขโมย Blind ได้ทันทีและเล่นหลังฟลอปได้ง่าย',
    },
    pot_odds_math: {
      topic: 'pot_odds_math',
      titleTH: 'คำนวณความคุ้มค่าเมื่อถือ Nut Flush Draw ในรอบ Turn',
      scenarioTH:
        'คู่แข่งสไตล์ ABC ยิงเดิมพันครึ่งกองกลางในรอบ Turn ทำให้กองกลางรวมเป็น 18 BB และคุณต้องจ่าย 6 BB เพื่อดูไพ่ใบสุดท้าย',
      street: 'turn',
      position: 'CO',
      villainPersona: 'ABC',
      heroCards: ['As', 'Ts'],
      boardCards: isShort ? ['Ks', '8s', '7d', 'Qc'] : ['Ks', '7s', '2d', 'Qc'],
      potBB: 18,
      callBB: 6,
      heroStackBB: 42,
      verifiedPotOddsPct: 25.0,
      correctAction: 'call',
      explanationTH:
        'คุณต้องจ่าย 6 BB เพื่อชิงกองกลางรวม 24 BB คิดเป็น Pot Odds 25% นอกจากคุณจะมีลุ้นติด Nut Flush แล้ว ไพ่ Ace ยังอาจเป็นใบชนะเสริม (Overcard Outs) และเก็บมูลค่าเพิ่มในรอบ River ได้ (Implied Odds) จึงคุ้มค่าที่จะกด Call',
    },
    cbet_postflop: {
      topic: 'cbet_postflop',
      titleTH: 'ชิงลงเงินต่อเนื่องบนบอร์ดแห้ง (Dry High-Card Board C-Bet)',
      scenarioTH:
        'คุณเป็นคนเกทับเปิดเกมมาจาก CO และคู่แข่งที่ BB กดตามดูคนเดียว เมื่อเปิด Flop มาคู่แข่งกด Check มาหาคุณ',
      street: 'flop',
      position: 'CO',
      villainPersona: 'Calling Station',
      heroCards: ['Kd', 'Qd'],
      boardCards: isShort ? ['Kh', '8c', '6s'] : ['Kh', '7c', '2s'],
      potBB: 6.5,
      callBB: 0,
      heroStackBB: 60,
      verifiedPotOddsPct: 0,
      correctAction: 'raise',
      explanationTH:
        'คุณติดคู่สูงสุด (Top Pair Good Kicker) บนหน้าไพ่ที่แทบไม่มีโอกาสติดสเตรทหรือฟลัช (Dry Board) การยิง Continuation Bet (C-Bet) ขนาดประมาณ 33%–50% ของกองกลางจะรีดชิปจากไพ่คู่รองของ Calling Station ได้ดีเยี่ยม',
    },
    short_stack_push_fold: {
      topic: 'short_stack_push_fold',
      titleTH: 'จังหวะตัดสินใจ Push/Fold เมื่อหน้าตักเหลือ 8.5 BB ในทัวร์นาเมนต์',
      scenarioTH:
        'ค่า Blind กำลังบีบหนัก คุณเหลือหน้าตัก 8.5 BB อยู่ที่ตำแหน่ง Cutoff (CO) และผู้เล่นก่อนหน้าหมอบทั้งหมด',
      street: 'preflop',
      position: 'CO',
      villainPersona: 'Shark',
      heroCards: ['Kc', 'Js'],
      boardCards: [],
      potBB: 1.5,
      callBB: 1,
      heroStackBB: 8.5,
      verifiedPotOddsPct: 40.0,
      correctAction: 'raise',
      explanationTH:
        'เมื่อหน้าตักต่ำกว่า 10 BB การกดเกทับ All-in (Push) ด้วยไพ่ Broadway แข็งแกร่งอย่าง KJo จากตำแหน่ง CO เป็นการสร้าง Fold Equity สูงสุดและไม่เปิดโอกาสให้คู่แข่งเข้ามาดูฟลอปราคาถูก',
    },
    bluff_catching: {
      topic: 'bluff_catching',
      titleTH: 'อ่านจังหวะจับบลัฟคู่แข่งสาย Maniac ในรอบ River',
      scenarioTH:
        'ไพ่ลุ้นฟลัชบนโต๊ะพลาดเป้าในใบ River แต่คู่แข่งสาย Maniac ที่ยิงแหลกทุกตาตัดสินใจยิงเดิมพันครึ่งกองกลางใส่คุณ',
      street: 'river',
      position: 'BTN',
      villainPersona: 'Maniac',
      heroCards: ['Ac', 'Jc'],
      boardCards: isShort ? ['Jd', '9h', '8h', '6c', 'Ks'] : ['Jd', '9h', '8h', '3c', '4s'],
      potBB: 24,
      callBB: 8,
      heroStackBB: 35,
      verifiedPotOddsPct: 25.0,
      correctAction: 'call',
      explanationTH:
        'ด้วย Pot Odds เพียง 25% คุณขอแค่ชนะมากกว่า 1 ใน 4 ครั้งก็กำไรแล้ว เมื่อเจอกับคู่แข่งสไตล์ Maniac บนบอร์ดที่ไพ่โพแดง (Flush Draw) พลาดเป้า คู่แข่งมีโอกาสถือไพ่อากาศบลัฟสูงมาก การกด Call เพื่อ Bluff Catch จึงเป็น +EV',
    },
  };

  return {
    ...curatedByTopic[topic],
    id: `offline-quiz-${Date.now()}`,
    variant,
    source: 'offline_fallback',
  };
}
