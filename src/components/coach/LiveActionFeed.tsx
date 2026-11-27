import React, { useEffect, useRef } from 'react';
import { ScrollText, FastForward, Gauge } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { ThaiActionLogEntry } from '../table/useTableChoreographer';

export interface LiveActionFeedProps {
  logs: ThaiActionLogEntry[];
  isAnimating?: boolean;
  onSkipAnimation?: () => void;
  className?: string;
}

export const LiveActionFeed: React.FC<LiveActionFeedProps> = ({
  logs,
  isAnimating = false,
  onSkipAnimation,
  className = '',
}) => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (settings.toggles as Record<string, boolean> | undefined) ?? {};
  const showLog = toggles.liveActionLog !== false;
  const stepDelaySec =
    typeof settings.stepDelaySec === 'number' ? settings.stepDelaySec : 1.5;

  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollBoxRef.current) {
      scrollBoxRef.current.scrollTop = scrollBoxRef.current.scrollHeight;
    }
  }, [logs.length]);

  if (!showLog) return null;

  const nudgeDelay = (delta: number) => {
    const next = Math.max(0, Math.min(5, Number((stepDelaySec + delta).toFixed(1))));
    const storeAny = useSettingsStore as unknown as {
      setState?: (fn: (prev: Record<string, unknown>) => Record<string, unknown>) => void;
    };
    if (typeof storeAny.setState === 'function') {
      storeAny.setState((prev) => ({ ...prev, stepDelaySec: next }));
    }
  };

  const getRowStyle = (kind: ThaiActionLogEntry['kind']): string => {
    switch (kind) {
      case 'phase':
        return 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-extrabold border-l-2 border-indigo-500';
      case 'deal':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold';
      case 'hero':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-200 font-extrabold border-l-2 border-amber-400';
      case 'win':
        return 'bg-amber-500/25 text-amber-800 dark:text-amber-200 font-black border border-amber-400/50';
      default:
        return 'bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200';
    }
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm flex flex-col min-h-[165px] text-slate-900 dark:text-slate-100',
        className,
      ].join(' ')}
    >
      <div className="shrink-0 flex items-center justify-between gap-1.5 pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-extrabold truncate">
          <ScrollText className="w-4 h-4 text-indigo-500 shrink-0" />
          <span className="truncate">ลำดับเหตุการณ์สด (Step-by-Step)</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isAnimating && onSkipAnimation && (
            <button
              type="button"
              onClick={onSkipAnimation}
              title="ข้ามแอนิเมชันตานี้"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-[10px] font-extrabold animate-pulse"
            >
              <FastForward className="w-3 h-3" /> ข้าม
            </button>
          )}

          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-bold">
            <Gauge className="w-3 h-3 text-emerald-400" />
            <button
              type="button"
              onClick={() => nudgeDelay(-0.3)}
              title="ลดเวลาหน่วง (เร็วขึ้น)"
              className="px-1 rounded hover:bg-indigo-600 hover:text-white font-black"
            >
              -
            </button>
            <span className="font-mono min-w-[36px] text-center">
              {stepDelaySec <= 0 ? 'ทันที' : `${stepDelaySec.toFixed(1)}วิ`}
            </span>
            <button
              type="button"
              onClick={() => nudgeDelay(0.3)}
              title="เพิ่มเวลาหน่วง (ช้าลง ดูง่ายขึ้น)"
              className="px-1 rounded hover:bg-indigo-600 hover:text-white font-black"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollBoxRef}
        className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px] leading-relaxed"
      >
        {logs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-slate-400 py-6 text-xs">
            กดปุ่ม “แจกไพ่เริ่มเกม” เพื่อดูลำดับการเล่นจริงทีละขั้นตอนตั้งแต่ต้นจนจบครับ
          </div>
        ) : (
          logs.map((item: ThaiActionLogEntry) => (
            <div
              key={item.id}
              className={['px-2.5 py-1.5 rounded-lg transition-all', getRowStyle(item.kind)].join(
                ' '
              )}
            >
              <span className="opacity-60 font-mono mr-1.5">#{item.step}</span>
              <span>{item.textTH}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LiveActionFeed;
