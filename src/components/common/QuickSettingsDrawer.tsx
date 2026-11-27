import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ClipboardPaste,
  Trash2,
} from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useRosterStore } from '../../store/useRosterStore';

export interface QuickSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type AIProviderId = 'gemini' | 'openrouter' | 'groq' | 'local';
type DealSpeedId = 'slow' | 'normal' | 'fast' | 'instant';

interface ProviderPreset {
  id: AIProviderId;
  badge: string;
  placeholder: string;
  defaultBaseUrl: string;
  models: Array<{ id: string; label: string }>;
}

const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'gemini',
    badge: '✨ Gemini (ฟรี)',
    placeholder: 'วาง Google AI Studio Key (AIza...)',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Free / แนะนำ)' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (ประหยัดโควตา)' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
  },
  {
    id: 'openrouter',
    badge: '🌐 OpenRouter',
    placeholder: 'วาง OpenRouter API Key (sk-or-v1-...)',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    models: [
      { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B Instruct (Free)' },
      { id: 'deepseek/deepseek-chat-v3-0324:free', label: 'DeepSeek V3 (Free)' },
      { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini' },
    ],
  },
  {
    id: 'groq',
    badge: '⚡ Groq (ไว)',
    placeholder: 'วาง GroqCloud API Key (gsk_...)',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (เร็วมาก)' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
    ],
  },
  {
    id: 'local',
    badge: '🖥️ Local/Custom',
    placeholder: 'API Key (เว้นว่างได้สำหรับ Ollama ในเครื่อง)',
    defaultBaseUrl: 'http://localhost:11434/v1',
    models: [
      { id: 'llama3.2', label: 'Ollama: llama3.2' },
      { id: 'qwen2.5:7b', label: 'Ollama: qwen2.5:7b' },
      { id: 'deepseek-r1:8b', label: 'Ollama: deepseek-r1:8b' },
    ],
  },
];

type StoreSetter = (
  updater: (prev: Record<string, unknown>) => Record<string, unknown>
) => void;

function patchStore(updater: (prev: Record<string, unknown>) => Record<string, unknown>): void {
  const storeAny = useSettingsStore as unknown as { setState?: StoreSetter };
  if (typeof storeAny.setState === 'function') {
    storeAny.setState(updater);
  }
}

export const QuickSettingsDrawer: React.FC<QuickSettingsDrawerProps> = ({ isOpen, onClose }) => {
  const raw = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (raw.toggles as Record<string, boolean> | undefined) ?? {};
  const existingAI =
    (raw.aiConfig as Record<string, unknown> | undefined) ??
    (raw.aiSettings as Record<string, unknown> | undefined) ??
    (raw.ai as Record<string, unknown> | undefined) ??
    {};

  const theme = (raw.theme as 'dark' | 'light' | undefined) ?? 'dark';
  const soundOn = raw.soundEnabled !== false && toggles.sound !== false;
  const dealSpeed = ((raw.dealSpeed as DealSpeedId | undefined) ?? 'normal') as DealSpeedId;
  const stepDelaySec =
    typeof raw.stepDelaySec === 'number'
      ? raw.stepDelaySec
      : dealSpeed === 'slow'
      ? 2.2
      : dealSpeed === 'fast'
      ? 0.6
      : dealSpeed === 'instant'
      ? 0
      : 1.5;

  const [aiEnabled, setAiEnabled] = useState<boolean>(existingAI.enabled !== false);
  const [provider, setProvider] = useState<AIProviderId>(
    ((existingAI.provider as AIProviderId | undefined) ?? 'gemini') as AIProviderId
  );
  const [apiKeys, setApiKeys] = useState<Record<AIProviderId, string>>(() => {
    const savedMap = (existingAI.apiKeys as Record<string, string> | undefined) ?? {};
    const singleKey = typeof existingAI.apiKey === 'string' ? existingAI.apiKey : '';
    const initProv = ((existingAI.provider as AIProviderId | undefined) ?? 'gemini') as AIProviderId;
    return {
      gemini: savedMap.gemini ?? (initProv === 'gemini' ? singleKey : ''),
      openrouter: savedMap.openrouter ?? (initProv === 'openrouter' ? singleKey : ''),
      groq: savedMap.groq ?? (initProv === 'groq' ? singleKey : ''),
      local: savedMap.local ?? (initProv === 'local' ? singleKey : ''),
    };
  });

  const [modelsByProv, setModelsByProv] = useState<Record<AIProviderId, string>>(() => {
    const savedModels = (existingAI.models as Record<string, string> | undefined) ?? {};
    return {
      gemini: savedModels.gemini ?? PROVIDER_PRESETS[0].models[0].id,
      openrouter: savedModels.openrouter ?? PROVIDER_PRESETS[1].models[0].id,
      groq: savedModels.groq ?? PROVIDER_PRESETS[2].models[0].id,
      local: savedModels.local ?? PROVIDER_PRESETS[3].models[0].id,
    };
  });

  const [customBaseUrl, setCustomBaseUrl] = useState<string>(
    typeof existingAI.baseUrl === 'string' && existingAI.baseUrl.length > 0
      ? existingAI.baseUrl
      : 'http://localhost:11434/v1'
  );

  const savedRoles = (existingAI.roles as Record<string, boolean> | undefined) ?? {};
  const [roles, setRoles] = useState({
    askCoach: savedRoles.askCoach !== false,
    leakReviewer: savedRoles.leakReviewer !== false,
    tableTalk: savedRoles.tableTalk !== false,
    dynamicQuiz: savedRoles.dynamicQuiz !== false,
  });

  const [showKey, setShowKey] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const activePreset =
    PROVIDER_PRESETS.find((p) => p.id === provider) ?? PROVIDER_PRESETS[0];
  const currentKey = apiKeys[provider] ?? '';
  const currentModel = modelsByProv[provider] ?? activePreset.models[0].id;
  const effectiveBaseUrl =
    provider === 'local' ? customBaseUrl : activePreset.defaultBaseUrl;

  useEffect(() => {
    const unifiedAI = {
      enabled: aiEnabled,
      provider,
      apiKey: currentKey.trim(),
      apiKeys,
      model: currentModel,
      models: modelsByProv,
      baseUrl: effectiveBaseUrl,
      customBaseUrl,
      roles,
    };
    patchStore((prev) => ({
      ...prev,
      aiConfig: unifiedAI,
      aiSettings: unifiedAI,
      ai: unifiedAI,
    }));
  }, [aiEnabled, provider, currentKey, apiKeys, currentModel, modelsByProv, effectiveBaseUrl, customBaseUrl, roles]);

  if (!isOpen) return null;

  const setAssistToggle = (keys: string[], nextVal: boolean) => {
    patchStore((prev) => {
      const prevToggles = (prev.toggles as Record<string, boolean> | undefined) ?? {};
      const updated = { ...prevToggles };
      keys.forEach((k) => {
        updated[k] = nextVal;
      });
      return { ...prev, toggles: updated };
    });
  };

  const handlePasteClipboard = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        setApiKeys((prev) => ({ ...prev, [provider]: clipText.trim() }));
        setTestResult(null);
      }
    } catch {
      setTestResult({
        ok: false,
        msg: 'เบราว์เซอร์บล็อกปุ่มลัด กรุณาคลิกในช่องแล้วกด Ctrl+V แทนครับ',
      });
    }
  };

  const handleTestAI = async () => {
    const trimmedKey = currentKey.trim();
    if (provider !== 'local' && !trimmedKey) {
      setTestResult({
        ok: false,
        msg: 'กรุณาวาง API Key ในช่องด้านบนก่อนกดทดสอบการเชื่อมต่อครับ',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    const t0 = performance.now();

    try {
      if (provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          currentModel
        )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Reply with OK' }] }],
          }),
        });

        if (!resp.ok) {
          const errJson = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
          const errMsg =
            ((errJson.error as Record<string, unknown> | undefined)?.message as string | undefined) ??
            `HTTP ${resp.status}`;
          throw new Error(errMsg);
        }
      } else {
        const cleanBase = effectiveBaseUrl.replace(/\/+$/, '');
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (trimmedKey) headers.Authorization = `Bearer ${trimmedKey}`;

        const resp = await fetch(`${cleanBase}/chat/completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: currentModel,
            messages: [{ role: 'user', content: 'Reply OK' }],
            max_tokens: 8,
          }),
        });

        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status} — ตรวจสอบ API Key หรือชื่อโมเดลอีกครั้ง`);
        }
      }

      const ms = Math.round(performance.now() - t0);
      setTestResult({
        ok: true,
        msg: `เชื่อมต่อสำเร็จ! (${currentModel} • ${ms} ms) พร้อมใช้งานจริงแล้วครับ`,
      });
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้';
      setTestResult({
        ok: false,
        msg: `เชื่อมต่อไม่สำเร็จ: ${detail}`,
      });
    } finally {
      setTesting(false);
    }
  };

  const assistRows: Array<{ label: string; keys: string[]; defaultOn: boolean }> = [
    { label: 'แสดงสถานะระดับไพ่และตำแหน่งของฉันสดๆ (Hero Hand)', keys: ['showHeroHandRank'], defaultOn: true },
    { label: 'เฉลยระดับไพ่ทุกคน & เหตุผลผู้ชนะตอนจบตา (Showdown)', keys: ['showShowdownHands'], defaultOn: true },
    { label: 'ป๊อปอัปอธิบายคำศัพท์เมื่อชี้เมาส์ (Hover Tooltips)', keys: ['hoverTooltips'], defaultOn: true },
    { label: 'ลำดับเหตุการณ์สดภาษาไทย (Step-by-Step Log)', keys: ['liveActionLog'], defaultOn: true },
    { label: 'คำแนะนำโค้ชสด (Live Coach Banner)', keys: ['coachAdvice'], defaultOn: true },
    { label: 'ระบบเตือนกันพลาด (Blunder Guardrails)', keys: ['guardrails'], defaultOn: true },
    { label: 'แถบเปอร์เซ็นต์ชนะ (Win Equity)', keys: ['equityMeter', 'winEquity', 'showEquity'], defaultOn: true },
    { label: 'ตัวคำนวณ Pot Odds & EV', keys: ['potOdds', 'potOddsEV', 'showPotOdds'], defaultOn: true },
    { label: 'ป้ายสถิติคู่แข่ง (Pro HUD)', keys: ['proHUD', 'showHUD'], defaultOn: true },
    { label: 'ไฮไลต์ไพ่ชุดที่ชนะบนโต๊ะ', keys: ['highlightWinningCards', 'highlightWinningHand'], defaultOn: true },
    { label: 'แสดงชิปเป็นหน่วย Big Blind (BB)', keys: ['showStackInBB', 'stackInBB'], defaultOn: true },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div
        className="flex-1"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col text-slate-900 dark:text-slate-100">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-500" />
            ตั้งค่าตัวช่วย & ระบบ AI
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="p-3 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl leading-none shrink-0">
                {useRosterStore.getState().heroProfile.emoji}
              </span>
              <div className="truncate">
                <div className="font-extrabold truncate">
                  {useRosterStore.getState().heroProfile.name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  โปรไฟล์ของคุณ & รายชื่อบอท Lv.1–10
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                useRosterStore.getState().openRosterModal();
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold shrink-0 shadow"
            >
              🎭 ตั้งค่าผู้เล่น
            </button>
          </div>

          <div className="space-y-1.5">
            {assistRows.map((row) => {
              const primaryKey = row.keys[0];
              const isChecked =
                typeof toggles[primaryKey] === 'boolean' ? toggles[primaryKey] : row.defaultOn;
              return (
                <label
                  key={primaryKey}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 cursor-pointer hover:border-indigo-500/50 transition"
                >
                  <span className="font-semibold">{row.label}</span>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setAssistToggle(row.keys, e.target.checked)
                    }
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                patchStore((prev) => ({
                  ...prev,
                  theme: theme === 'dark' ? 'light' : 'dark',
                }))
              }
              className="py-2 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold flex items-center justify-center gap-1.5 hover:border-indigo-500"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" /> สลับโหมดสว่าง (Light)
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-500" /> สลับโหมดมืด (Dark)
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                patchStore((prev) => ({
                  ...prev,
                  soundEnabled: !soundOn,
                  toggles: {
                    ...((prev.toggles as Record<string, boolean> | undefined) ?? {}),
                    sound: !soundOn,
                  },
                }))
              }
              className="py-2 px-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold flex items-center justify-center gap-1.5 hover:border-indigo-500"
            >
              {soundOn ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> เสียงเอฟเฟกต์: เปิด
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" /> เสียงเอฟเฟกต์: ปิด
                </>
              )}
            </button>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold">หน่วงเวลาแจกไพ่ & บอท (วินาที/จังหวะ):</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={Number(stepDelaySec.toFixed(1))}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const val = Math.max(0, Math.min(5, Number(e.target.value) || 0));
                    patchStore((prev) => ({ ...prev, stepDelaySec: val }));
                  }}
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center font-mono font-extrabold text-indigo-500"
                />
                <span className="text-[11px] text-slate-400 font-bold">วิ</span>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={5}
              step={0.1}
              value={stepDelaySec}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                patchStore((prev) => ({ ...prev, stepDelaySec: Number(e.target.value) }))
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />

            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 'ทันที (0s)', val: 0 },
                { label: 'ไว (0.6s)', val: 0.6 },
                { label: 'ปกติ (1.5s)', val: 1.5 },
                { label: 'ช้าชัด (2.8s)', val: 2.8 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => patchStore((prev) => ({ ...prev, stepDelaySec: preset.val }))}
                  className={[
                    'py-1 rounded-lg text-[10px] font-extrabold border transition',
                    Math.abs(stepDelaySec - preset.val) < 0.06
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700',
                  ].join(' ')}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-500/30 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-extrabold text-sm flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-500" />
                Hybrid AI (Multi-Provider)
              </span>
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAiEnabled(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              {PROVIDER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setProvider(p.id);
                    setTestResult(null);
                  }}
                  className={[
                    'py-2 px-2.5 rounded-xl border font-extrabold text-left transition',
                    provider === p.id
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 hover:border-indigo-400',
                  ].join(' ')}
                >
                  {p.badge}
                </button>
              ))}
            </div>

            {provider === 'local' && (
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-400">Local / Custom Base URL</div>
                <input
                  type="text"
                  value={customBaseUrl}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomBaseUrl(e.target.value)}
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400">
                  API Key ({activePreset.badge})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePasteClipboard}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-500 dark:text-indigo-300 font-bold text-[11px]"
                  >
                    <ClipboardPaste className="w-3 h-3" /> วางคีย์
                  </button>
                  {currentKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setApiKeys((prev) => ({ ...prev, [provider]: '' }));
                        setTestResult(null);
                      }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 font-bold text-[11px]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="relative flex items-center">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={currentKey}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const val = e.target.value;
                    setApiKeys((prev) => ({ ...prev, [provider]: val }));
                    setTestResult(null);
                  }}
                  placeholder={activePreset.placeholder}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3 pr-9 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  title={showKey ? 'ซ่อนคีย์' : 'แสดงคีย์'}
                  className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-200"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <select
              value={currentModel}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                setModelsByProv((prev) => ({ ...prev, [provider]: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs font-bold cursor-pointer"
            >
              {activePreset.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={testing}
              onClick={handleTestAI}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-extrabold text-xs transition shadow"
            >
              {testing ? 'กำลังทดสอบการเชื่อมต่อ...' : 'ทดสอบการเชื่อมต่อ AI'}
            </button>

            {testResult && (
              <div
                className={[
                  'p-2.5 rounded-xl border text-xs font-semibold flex items-start gap-2 leading-relaxed',
                  testResult.ok
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300',
                ].join(' ')}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                )}
                <span>{testResult.msg}</span>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {[
                { key: 'askCoach' as const, label: 'Ask AI Coach (อธิบายเชิงลึก)' },
                { key: 'leakReviewer' as const, label: 'Session Leak Reviewer (วิเคราะห์จุดรั่ว)' },
                { key: 'tableTalk' as const, label: 'Boss Table Talk (คำพูดบอทมีชีวิต)' },
                { key: 'dynamicQuiz' as const, label: 'Dynamic Quiz (สร้างโจทย์ฝึกซ้อม)' },
              ].map((r) => (
                <label
                  key={r.key}
                  className="flex items-center justify-between cursor-pointer py-0.5"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{r.label}</span>
                  <input
                    type="checkbox"
                    checked={roles[r.key]}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setRoles((prev) => ({ ...prev, [r.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default QuickSettingsDrawer;
