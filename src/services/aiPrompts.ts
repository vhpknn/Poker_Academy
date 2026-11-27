// Path: POKER_ACADEMY/src/services/aiPrompts.ts

export type AIProviderId = 'gemini' | 'openrouter' | 'groq' | 'custom';

export interface AIProviderInfo {
  id: AIProviderId;
  name: string;
  badgeTH: string;
  descriptionTH: string;
  keyPlaceholder: string;
  requiresApiKey: boolean;
  defaultEndpoint: string;
}

export interface AIModelOption {
  id: string;
  provider: AIProviderId;
  label: string;
  tier: 'free' | 'fast' | 'pro' | 'local';
  descriptionTH: string;
}

// คง Type เดิมไว้เพื่อความเข้ากันได้ของโมดูลทั้งหมด
export type OpenRouterModelOption = AIModelOption;

export const AI_PROVIDERS: AIProviderInfo[] = [
  {
    id: 'gemini',
    name: 'Google Gemini (Direct Free)',
    badgeTH: 'ฟรี • แนะนำอันดับ 1',
    descriptionTH: 'เชื่อมต่อตรงกับ Google AI Studio ใช้โควตา Free Tier ได้ทันที ภาษาไทยและ JSON แม่นยำสูง',
    keyPlaceholder: 'AIzaSy...',
    requiresApiKey: true,
    defaultEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    badgeTH: 'รวมหลายค่าย • มีโมเดล :free',
    descriptionTH: 'สลับใช้โมเดลหลากหลายค่ายในกุญแจเดียว ทั้ง GPT, Claude, DeepSeek และ Llama รุ่นฟรี',
    keyPlaceholder: 'sk-or-v1-...',
    requiresApiKey: true,
    defaultEndpoint: 'https://openrouter.ai/api/v1/chat/completions',
  },
  {
    id: 'groq',
    name: 'Groq Cloud (LPU Fast)',
    badgeTH: 'มีโควตาฟรี • เร็วพิเศษ',
    descriptionTH: 'ประมวลผลระดับเสี้ยววินาที เหมาะมากสำหรับคำพูดบอทโต้ตอบบนโต๊ะและการขอคำใบ้ด่วน',
    keyPlaceholder: 'gsk_...',
    requiresApiKey: true,
    defaultEndpoint: 'https://api.groq.com/openai/v1/chat/completions',
  },
  {
    id: 'custom',
    name: 'Custom / Local AI (Ollama)',
    badgeTH: 'ออฟไลน์ในเครื่อง 100%',
    descriptionTH: 'เชื่อมต่อเซิร์ฟเวอร์แบบ OpenAI-Compatible เช่น Ollama หรือ LM Studio ในคอมพิวเตอร์ของคุณเอง',
    keyPlaceholder: 'เว้นว่างได้หากใช้ Local Ollama',
    requiresApiKey: false,
    defaultEndpoint: 'http://localhost:11434/v1/chat/completions',
  },
];

export const MODELS_BY_PROVIDER: Record<AIProviderId, AIModelOption[]> = {
  gemini: [
    {
      id: 'gemini-2.5-flash',
      provider: 'gemini',
      label: 'Gemini 2.5 Flash (Free Tier • Smartest)',
      tier: 'free',
      descriptionTH: 'รุ่นใหม่ล่าสุด ฉลาดและวิเคราะห์กลยุทธ์โป๊กเกอร์ภาษาไทยได้ลึกซึ้งที่สุดในกลุ่มฟรี',
    },
    {
      id: 'gemini-2.0-flash',
      provider: 'gemini',
      label: 'Gemini 2.0 Flash (Free Tier • Ultra Fast)',
      tier: 'free',
      descriptionTH: 'ตอบกลับไวมาก เสถียรสูง เหมาะกับการใช้งานต่อเนื่องทุกโหมด',
    },
    {
      id: 'gemini-2.0-flash-lite',
      provider: 'gemini',
      label: 'Gemini 2.0 Flash-Lite (Free Tier • High Quota)',
      tier: 'free',
      descriptionTH: 'เบาและประหยัดโควตารายวันสูงสุด เหมาะสำหรับเปิด Table Talk ยาวๆ',
    },
  ],
  openrouter: [
    {
      id: 'google/gemini-2.0-flash-001',
      provider: 'openrouter',
      label: 'Gemini 2.0 Flash (via OpenRouter)',
      tier: 'fast',
      descriptionTH: 'ตอบไวมาก แม่นยำภาษาไทยและ JSON คุ้มค่าระดับแนะนำ',
    },
    {
      id: 'meta-llama/llama-3.3-70b-instruct:free',
      provider: 'openrouter',
      label: 'Llama 3.3 70B Instruct (:free)',
      tier: 'free',
      descriptionTH: 'โมเดลฟรีขนาดใหญ่บน OpenRouter ทดลองใช้งานได้โดยไม่เสียค่าใช้จ่าย',
    },
    {
      id: 'qwen/qwen-2.5-72b-instruct:free',
      provider: 'openrouter',
      label: 'Qwen 2.5 72B Instruct (:free)',
      tier: 'free',
      descriptionTH: 'โมเดลฟรีทางเลือก เก่งตรรกะและการจัดรูปแบบ JSON',
    },
    {
      id: 'openai/gpt-4o-mini',
      provider: 'openrouter',
      label: 'GPT-4o Mini (Balanced)',
      tier: 'fast',
      descriptionTH: 'เสถียรสูง อธิบายกลยุทธ์โป๊กเกอร์เข้าใจง่ายเป็นธรรมชาติ',
    },
    {
      id: 'deepseek/deepseek-chat',
      provider: 'openrouter',
      label: 'DeepSeek V3 Chat (Pro Strategy)',
      tier: 'pro',
      descriptionTH: 'วิเคราะห์เชิงลึกและวางแผนแก้เกมคู่แข่งได้ละเอียดระดับโปร',
    },
  ],
  groq: [
    {
      id: 'llama-3.3-70b-versatile',
      provider: 'groq',
      label: 'Llama 3.3 70B Versatile (Free Tier)',
      tier: 'free',
      descriptionTH: 'ทั้งฉลาดและตอบไวมากด้วยชิป LPU รองรับทั้งโค้ชและสร้างโจทย์',
    },
    {
      id: 'llama-3.1-8b-instant',
      provider: 'groq',
      label: 'Llama 3.1 8B Instant (Free • Sub-Second)',
      tier: 'free',
      descriptionTH: 'ความเร็วระดับเสี้ยววินาที เหมาะกับบทสนทนาบอทแบบเรียลไทม์',
    },
    {
      id: 'gemma2-9b-it',
      provider: 'groq',
      label: 'Gemma 2 9B IT (Free Tier)',
      tier: 'free',
      descriptionTH: 'ขนาดกะทัดรัด จัดรูปแบบ JSON ได้สะอาดและประหยัดโควตา',
    },
  ],
  custom: [
    {
      id: 'qwen2.5:7b',
      provider: 'custom',
      label: 'Qwen 2.5 7B (Ollama Local)',
      tier: 'local',
      descriptionTH: 'โมเดลรันบนเครื่องตัวเองที่เก่งภาษาไทยและส่งคืน JSON ได้เสถียร',
    },
    {
      id: 'llama3.2:3b',
      provider: 'custom',
      label: 'Llama 3.2 3B (Ollama Lightweight)',
      tier: 'local',
      descriptionTH: 'ขนาดเล็ก กินแรมน้อย รันลื่นบนโน้ตบุ๊กทั่วไปแบบไม่ต้องต่อเน็ต',
    },
  ],
};

export const DEFAULT_MODEL_BY_PROVIDER: Record<AIProviderId, string> = {
  gemini: 'gemini-2.5-flash',
  openrouter: 'google/gemini-2.0-flash-001',
  groq: 'llama-3.3-70b-versatile',
  custom: 'qwen2.5:7b',
};

export const RECOMMENDED_OPENROUTER_MODELS: AIModelOption[] = MODELS_BY_PROVIDER.openrouter;
export const DEFAULT_OPENROUTER_MODEL = DEFAULT_MODEL_BY_PROVIDER.openrouter;

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CoachPromptInput {
  variant?: string;
  street?: string;
  position?: string;
  heroCards: unknown[];
  boardCards: unknown[];
  potSize: number;
  callAmount: number;
  heroStack?: number;
  bigBlind?: number;
  activeOpponents?: number;
  winEquity: number;
  potOdds: number;
  expectedValue?: number;
  recommendedAction: string;
  strategyTag?: string;
  handName?: string;
  villainPersona?: string;
  userQuestion?: string;
}

export interface LeakSampleItem {
  street: string;
  position?: string;
  heroCards: string;
  actionTaken: string;
  recommendedAction: string;
  chipsLostBB?: number;
}

export interface LeakReviewPromptInput {
  handsPlayed: number;
  vpip: number;
  pfr: number;
  accuracyScore?: number;
  blundersCount: number;
  recentMistakes: LeakSampleItem[];
}

export interface TableTalkPromptInput {
  botName: string;
  persona: string;
  level: number;
  triggerEvent:
    | 'stage_start'
    | 'bot_big_bet'
    | 'bot_bluff_caught'
    | 'bot_wins_pot'
    | 'hero_wins_pot'
    | 'hero_folds_often'
    | 'all_in';
  potBB?: number;
  heroVPIP?: number;
  isBoss?: boolean;
}

export type QuizTopicKey =
  | 'preflop_ranges'
  | 'pot_odds_math'
  | 'cbet_postflop'
  | 'short_stack_push_fold'
  | 'bluff_catching';

export interface QuizGeneratorPromptInput {
  topic: QuizTopicKey;
  variant?: 'cash' | 'tournament' | 'short_deck';
  difficulty?: 'beginner' | 'intermediate' | 'pro';
}

const RANK_MAP: Record<string, string> = {
  '14': 'A',
  '13': 'K',
  '12': 'Q',
  '11': 'J',
  '10': 'T',
  A: 'A',
  K: 'K',
  Q: 'Q',
  J: 'J',
  T: 'T',
  '9': '9',
  '8': '8',
  '7': '7',
  '6': '6',
  '5': '5',
  '4': '4',
  '3': '3',
  '2': '2',
};

const SUIT_MAP: Record<string, string> = {
  s: 's',
  spade: 's',
  spades: 's',
  h: 'h',
  heart: 'h',
  hearts: 'h',
  d: 'd',
  diamond: 'd',
  diamonds: 'd',
  c: 'c',
  club: 'c',
  clubs: 'c',
};

export function normalizeCardToCode(card: unknown): string {
  if (!card) return '';
  if (typeof card === 'string') {
    const trimmed = card.trim();
    if (trimmed.length === 2) {
      const r = RANK_MAP[trimmed[0].toUpperCase()] ?? trimmed[0].toUpperCase();
      const s = SUIT_MAP[trimmed[1].toLowerCase()] ?? trimmed[1].toLowerCase();
      return `${r}${s}`;
    }
    if (trimmed.length === 3 && trimmed.startsWith('10')) {
      const s = SUIT_MAP[trimmed[2].toLowerCase()] ?? trimmed[2].toLowerCase();
      return `T${s}`;
    }
    return trimmed;
  }

  if (typeof card === 'object') {
    const obj = card as Record<string, unknown>;
    if (typeof obj.code === 'string' && obj.code.length >= 2) {
      return normalizeCardToCode(obj.code);
    }
    if (typeof obj.id === 'string' && obj.id.length === 2) {
      return normalizeCardToCode(obj.id);
    }
    const rawRank = obj.rank !== undefined ? String(obj.rank) : '';
    const rawSuit = obj.suit !== undefined ? String(obj.suit).toLowerCase() : '';
    const mappedRank = RANK_MAP[rawRank.toUpperCase()] ?? RANK_MAP[rawRank] ?? rawRank;
    const mappedSuit = SUIT_MAP[rawSuit] ?? rawSuit[0] ?? '';
    if (mappedRank && mappedSuit) {
      return `${mappedRank}${mappedSuit}`;
    }
  }

  return String(card);
}

export function formatCardList(cards: unknown[]): string {
  if (!Array.isArray(cards) || cards.length === 0) return 'None (Pre-Flop)';
  const codes = cards.map(normalizeCardToCode).filter(Boolean);
  return codes.length > 0 ? codes.join(' ') : 'None (Pre-Flop)';
}

export function buildSpotCacheKey(input: CoachPromptInput): string {
  const hero = formatCardList(input.heroCards);
  const board = formatCardList(input.boardCards);
  const variant = input.variant ?? 'cash';
  const street = input.street ?? 'preflop';
  const pos = input.position ?? 'BTN';
  const action = input.recommendedAction.toUpperCase();
  const potBucket = Math.round(input.potSize);
  const callBucket = Math.round(input.callAmount);
  const question = (input.userQuestion ?? '').trim().toLowerCase();
  return `${variant}|${street}|${pos}|${hero}|${board}|${potBucket}|${callBucket}|${action}|${question}`;
}

export function buildCoachPrompt(input: CoachPromptInput): ChatMessage[] {
  const heroStr = formatCardList(input.heroCards);
  const boardStr = formatCardList(input.boardCards);
  const evText =
    input.expectedValue !== undefined
      ? `${input.expectedValue >= 0 ? '+' : ''}${input.expectedValue.toFixed(2)}`
      : 'N/A';
  const bb = input.bigBlind && input.bigBlind > 0 ? input.bigBlind : 1;
  const stackBB =
    input.heroStack !== undefined ? `${(input.heroStack / bb).toFixed(1)} BB` : 'Unknown';

  const systemPrompt = [
    'คุณคือโค้ชโป๊กเกอร์ระดับมืออาชีพ (Adaptive Poker Coach) ที่สอนผู้เล่นชาวไทยให้เก่งขึ้นอย่างรวดเร็ว',
    'กฎเหล็กสำคัญที่สุด:',
    '1. ห้ามคำนวณตัวเลข Win Equity, Pot Odds หรือ EV ใหม่ด้วยตัวเองเด็ดขาด ให้ยึดตัวเลขที่ระบบคณิตศาสตร์ส่งให้ว่าเป็นความจริง 100%',
    '2. ใช้คำศัพท์สากลภาษาอังกฤษควบคู่กับคำอธิบายภาษาไทยที่เข้าใจง่าย (Dual-Language Terminology เช่น Win Equity / โอกาสชนะ, Pot Odds / อัตราส่วนความคุ้มค่าของกองกลาง, C-Bet / การชิงลงเงินต่อเนื่อง)',
    '3. ตอบกลับเป็น JSON เท่านั้น ตามโครงสร้างที่กำหนด ห้ามมีข้อความเกริ่นนำนอก JSON',
  ].join('\n');

  const userPrompt = [
    'วิเคราะห์สถานการณ์โป๊กเกอร์ต่อไปนี้จากตัวเลขคณิตศาสตร์ที่คำนวณเสร็จแล้ว:',
    `- กติกา (Variant): ${input.variant ?? 'Texas Holdem Cash Game'}`,
    `- รอบการเล่น (Street): ${input.street ?? 'Pre-Flop'}`,
    `- ตำแหน่งผู้เล่น (Hero Position): ${input.position ?? 'BTN'}`,
    `- หน้าตักผู้เล่น (Hero Effective Stack): ${stackBB}`,
    `- ไพ่ในมือ (Hero Cards): ${heroStr}`,
    `- ไพ่กองกลาง (Board Cards): ${boardStr}`,
    `- ไพ่ปัจจุบันที่ติด: ${input.handName ?? 'ประเมินตามหน้าไพ่'}`,
    `- จำนวนคู่แข่งที่ยังอยู่ในมือ: ${input.activeOpponents ?? 1} คน (${input.villainPersona ?? 'Standard Opponent'})`,
    `- ขนาดกองกลาง (Pot Size): ${input.potSize} | ยอดที่ต้องจ่ายเพื่อเล่นต่อ (Call Amount): ${input.callAmount}`,
    `- [ล็อกค่าคณิตศาสตร์] Win Equity: ${input.winEquity.toFixed(1)}% | Pot Odds: ${input.potOdds.toFixed(1)}% | EV: ${evText}`,
    `- คำแนะนำหลักจากเอนจิน: ${input.recommendedAction.toUpperCase()} (${input.strategyTag ?? 'Standard Line'})`,
    input.userQuestion ? `- คำถามเพิ่มเติมจากผู้เล่น: "${input.userQuestion}"` : '',
    '',
    'ตอบกลับเป็น JSON รูปแบบนี้เท่านั้น:',
    '{',
    '  "headlineTH": "สรุปสั้นๆ 1 ประโยคว่าควรทำอะไรและทำไม",',
    '  "mathBreakdownTH": "อธิบายการเทียบค่า Win Equity กับ Pot Odds และ EV แบบเข้าใจง่าย 1-2 ประโยค",',
    '  "tacticalReasonTH": "อธิบายเหตุผลเชิงกลยุทธ์ ตำแหน่ง และจิตวิทยาคู่แข่ง 2-3 ประโยค",',
    '  "nextStreetPlanTH": "แผนการเล่นในรอบถัดไป (เช่น ไพ่ใบไหนมาควรลุยต่อ หรือจังหวะไหนควรถอย)",',
    '  "keyTermBadge": "คำศัพท์กลยุทธ์หลัก เช่น Positive EV Call / Semi-Bluff / Value Raise"',
    '}',
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}

export function buildLeakReviewPrompt(input: LeakReviewPromptInput): ChatMessage[] {
  const mistakesText =
    input.recentMistakes.length > 0
      ? input.recentMistakes
          .slice(0, 8)
          .map(
            (m, i) =>
              `${i + 1}. [${m.street} | ${m.position ?? 'Hero'}] ถือ ${m.heroCards} -> ผู้เล่นกด ${m.actionTaken} (ควรเป็น ${m.recommendedAction})`
          )
          .join('\n')
      : 'ยังไม่มีรายการผิดพลาดรุนแรงที่บันทึกไว้ ให้วิเคราะห์จากค่าสถิติ VPIP และ PFR เป็นหลัก';

  const systemPrompt = [
    'คุณคือนักวิเคราะห์จุดรั่วไหลโป๊กเกอร์ (Poker Leak Analyst) สำหรับผู้เล่นไทย',
    'วิเคราะห์สถิติ VPIP (อัตราการเข้าเล่นไพ่), PFR (อัตราการเกทับก่อนเปิดฟลอป) และประวัติความผิดพลาด เพื่อหาจุดที่ควรปรับปรุงสูงสุด 3 ข้อ',
    'ตอบกลับเป็น JSON เท่านั้น ห้ามใส่ข้อความอื่นนอกเหนือจาก JSON',
  ].join('\n');

  const userPrompt = [
    'ข้อมูลสถิติสะสมของผู้เล่นในเซสชันนี้:',
    `- จำนวนมือที่เล่นทั้งหมด: ${input.handsPlayed} มือ`,
    `- VPIP (เข้าเล่นไพ่): ${input.vpip.toFixed(1)}% (ค่าสมดุลมาตรฐาน 6-Max อยู่ที่ประมาณ 20%-28%)`,
    `- PFR (เปิดเกทับ Pre-Flop): ${input.pfr.toFixed(1)}% (ค่าสมดุลมาตรฐานอยู่ที่ประมาณ 15%-22%)`,
    `- ความแม่นยำรวมเทียบกับโค้ช: ${(input.accuracyScore ?? 75).toFixed(1)}%`,
    `- จำนวนจังหวะพลาดรุนแรง (Blunders): ${input.blundersCount} ครั้ง`,
    '- ตัวอย่างจังหวะที่ตัดสินใจพลาดล่าสุด:',
    mistakesText,
    '',
    'ตอบกลับเป็น JSON รูปแบบนี้เท่านั้น:',
    '{',
    '  "playerStyleBadge": "ฉายาสไตล์ผู้เล่นปัจจุบัน เช่น Loose-Passive (สายตามดูไพ่) หรือ Solid TAG",',
    '  "overallSummaryTH": "สรุปภาพรวมการเล่นแบบให้กำลังใจแต่ตรงจุด 2 ประโยค",',
    '  "topLeaks": [',
    '    {',
    '      "titleTH": "ชื่อจุดอ่อน (ผสมคำศัพท์สากล)",',
    '      "severity": "high",',
    '      "evidenceTH": "อ้างอิงจากตัวเลขสถิติหรือตัวอย่างมือที่พลาด",',
    '      "fixActionTH": "วิธีปรับแก้ที่นำไปใช้ได้ทันทีบนโต๊ะ"',
    '    }',
    '  ],',
    '  "recommendedAcademyModule": "หมวดบทเรียนที่ควรกลับไปฝึกซ้ำ เช่น Pre-Flop Range Trainer หรือ Pot Odds & EV Math"',
    '}',
  ].join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}

export function buildTableTalkPrompt(input: TableTalkPromptInput): ChatMessage[] {
  const systemPrompt = [
    'คุณกำลังสวมบทบาทเป็นบอทคู่แข่งบนโต๊ะโป๊กเกอร์ในโหมด Roguelike',
    'สร้างประโยคพูดสั้นๆ กระชับ มีสีสัน กวนนิดๆ แบบสุภาพสนุกสนาน (ไม่หยาบคาย) เป็นภาษาไทยปนศัพท์โป๊กเกอร์สั้นๆ ความยาวไม่เกิน 90 ตัวอักษร',
    'ตอบกลับเป็น JSON เท่านั้น: {"text": "ประโยคพูดของบอท", "mood": "confident | taunt | surprised | respect"}',
  ].join('\n');

  const userPrompt = [
    `- ชื่อบอท: ${input.botName} (ระดับ Lv.${input.level}${input.isBoss ? ' - ด่านบอสประจำชั้น!' : ''})`,
    `- บุคลิก (Persona): ${input.persona}`,
    `- เหตุการณ์ที่เพิ่งเกิดขึ้น: ${input.triggerEvent}`,
    input.potBB !== undefined ? `- ขนาดกองกลาง: ${input.potBB.toFixed(1)} BB` : '',
    input.heroVPIP !== undefined ? `- สถิติ VPIP ของผู้เล่น: ${input.heroVPIP.toFixed(0)}%` : '',
    'สร้างประโยคพูดสั้นๆ 1 ประโยคที่เข้ากับบุคลิกและเหตุการณ์นี้ในรูปแบบ JSON:',
  ]
    .filter(Boolean)
    .join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}

export function buildQuizGeneratorPrompt(input: QuizGeneratorPromptInput): ChatMessage[] {
  const variant = input.variant ?? 'cash';
  const difficulty = input.difficulty ?? 'intermediate';
  const isShortDeck = variant === 'short_deck';

  const topicDescriptions: Record<QuizTopicKey, string> = {
    preflop_ranges: 'การคัดเลือกไพ่เริ่มต้นตามตำแหน่ง (Pre-Flop Opening & 3-Bet Ranges)',
    pot_odds_math: 'การคำนวณ Pot Odds เทียบกับโอกาสติดไพ่ (Flush Draw / Straight Draw Math)',
    cbet_postflop: 'จังหวะชิงลงเงินต่อเนื่องหลังเปิดฟลอป (Continuation Bet & Board Texture)',
    short_stack_push_fold: 'การตัดสินใจ All-in หรือหมอบเมื่อหน้าตักเหลือน้อย (Short Stack < 12 BB)',
    bluff_catching: 'การอ่านเกมจับบลัฟคู่แข่งในรอบ River (River Bluff Catching)',
  };

  const allowedRanksText = isShortDeck
    ? 'ใช้เฉพาะแต้ม 6, 7, 8, 9, T, J, Q, K, A เท่านั้น (ห้ามมีไพ่ 2, 3, 4, 5 เด็ดขาด เพราะเป็นกติกา Short Deck 6+)'
    : 'ใช้แต้มมาตรฐาน 2, 3, 4, 5, 6, 7, 8, 9, T, J, Q, K, A';

  const systemPrompt = [
    'คุณคือผู้ออกข้อสอบฝึกซ้อมโป๊กเกอร์เชิงกลยุทธ์ (Interactive Poker Drill Designer)',
    `กติกาไพ่: ${allowedRanksText} และใช้ดอก s (โพดำ), h (โพแดง), d (ข้าวหลามตัด), c (ดอกจิก) เช่น "As", "Kh", "Td"`,
    'ห้ามสร้างไพ่ซ้ำกันเด็ดขาดระหว่าง heroCards และ boardCards!',
    'ตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON',
  ].join('\n');

  const userPrompt = [
    'สร้างโจทย์สถานการณ์โป๊กเกอร์ใหม่ 1 ข้อ:',
    `- หัวข้อฝึกซ้อม: ${topicDescriptions[input.topic]}`,
    `- รูปแบบกติกา: ${variant}`,
    `- ระดับความยาก: ${difficulty}`,
    '',
    'ตอบกลับเป็น JSON โครงสร้างนี้เท่านั้น:',
    '{',
    '  "titleTH": "ชื่อโจทย์สั้นๆ น่าตื่นเต้น",',
    '  "scenarioTH": "บรรยายสถานการณ์บนโต๊ะ ตำแหน่ง นิสัยคู่แข่ง และการกระทำล่าสุด 2 ประโยค",',
    '  "street": "preflop | flop | turn | river",',
    '  "position": "UTG | MP | CO | BTN | SB | BB",',
    '  "villainPersona": "Rock | Calling Station | Maniac | Shark | GTO",',
    '  "heroCards": ["As", "Ks"],',
    '  "boardCards": ["Qs", "Jd", "7s"],',
    '  "potBB": 12,',
    '  "callBB": 4,',
    '  "heroStackBB": 45,',
    '  "correctAction": "fold | call | raise",',
    '  "explanationTH": "เฉลยละเอียดพร้อมเหตุผลเชิงกลยุทธ์และคำศัพท์สากล 2-3 ประโยค"',
    '}',
  ].join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
}
