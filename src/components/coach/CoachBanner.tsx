import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { askPokerCoachAI } from '../../services/aiDirectCall';
import { HoverTooltip } from '../common/HoverTooltip';

export interface CoachBannerProps {
  signal: 'green' | 'yellow' | 'red';
  recommendedAction: string;
  headlineTH: string;
  reasonTH: string;
  strategyTag?: string;
  isBlunderRisk?: boolean;
  spotContext?: Record<string, unknown>;
  className?: string;
}

const SIGNAL_STYLES: Record<
  'green' | 'yellow' | 'red',
  { dot: string; badge: string; border: string }
> = {
  green: {
    dot: 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]',
    badge: 'bg-emerald-600 text-white',
    border: 'border-emerald-500/40',
  },
  yellow: {
    dot: 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]',
    badge: 'bg-amber-500 text-slate-950',
    border: 'border-amber-500/40',
  },
  red: {
    dot: 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.9)]',
    badge: 'bg-rose-600 text-white',
    border: 'border-rose-500/40',
  },
};

export const CoachBanner: React.FC<CoachBannerProps> = ({
  signal,
  recommendedAction,
  headlineTH,
  reasonTH,
  strategyTag,
  isBlunderRisk = false,
  spotContext = {},
  className = '',
}) => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (settings.toggles as Record<string, boolean> | undefined) ?? {};
  const showCoach = toggles.coachAdvice !== false;

  const [expanded, setExpanded] = useState<boolean>(true);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const handSig = JSON.stringify({
    h: spotContext.heroCards,
    b: spotContext.boardCards,
    s: spotContext.street,
  });

  useEffect(() => {
    setAiReply(null);
    setAiError(null);
  }, [handSig]);

  if (!showCoach) return null;

  const st = SIGNAL_STYLES[signal] ?? SIGNAL_STYLES.yellow;

  const handleAskAI = async () => {
    setExpanded(true);
    setAiLoading(true);
    setAiError(null);
    try {
      const answer = await askPokerCoachAI({
        ...spotContext,
        coachRecommendation: recommendedAction,
      });
      setAiReply(answer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'เชื่อมต่อไม่สำเร็จ';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div
      className={[
        'rounded-2xl border bg-white dark:bg-slate-900 p-3.5 shadow-sm space-y-2.5 text-slate-900 dark:text-slate-100 transition-all',
        st.border,
        className,
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HoverTooltip
            termKey={
              signal === 'green'
                ? 'SIGNAL_GREEN'
                : signal === 'yellow'
                ? 'SIGNAL_YELLOW'
                : 'SIGNAL_RED'
            }
          >
            <span className="inline-flex items-center gap-2 cursor-help">
              <span className={['w-3 h-3 rounded-full shrink-0', st.dot].join(' ')} />
              <span
                className={[
                  'px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wide shrink-0',
                  st.badge,
                ].join(' ')}
              >
                {recommendedAction}
              </span>
            </span>
          </HoverTooltip>
          {strategyTag && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-indigo-500 dark:text-indigo-300 truncate">
              {strategyTag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <HoverTooltip termKey="ASK_AI_BTN">
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAskAI}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-extrabold shadow transition"
            >
              <Sparkles className={['w-3.5 h-3.5', aiLoading ? 'animate-spin' : ''].join(' ')} />
              <span>{aiLoading ? 'กำลังคิด...' : 'Ask AI'}</span>
            </button>
          </HoverTooltip>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="text-xs sm:text-sm font-extrabold leading-snug">{headlineTH}</div>

      {expanded && (
        <div className="space-y-2">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{reasonTH}</p>

          {isBlunderRisk && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-500">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>ระวังจุดเสียเปรียบ (-EV): ไม่คุ้มต้นทุนที่จะจ่ายตามในระยะยาว</span>
            </div>
          )}

          {aiReply && (
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs leading-relaxed text-slate-800 dark:text-indigo-100 whitespace-pre-line">
              <strong className="text-indigo-600 dark:text-amber-300">✨ AI Coach เชิงลึก: </strong>
              {aiReply}
            </div>
          )}

          {aiError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs leading-relaxed text-rose-600 dark:text-rose-300">
              <strong>⚠️ แจ้งเตือน AI: </strong>
              {aiError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CoachBanner;
