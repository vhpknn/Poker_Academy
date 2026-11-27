import React, { useState } from 'react';
import { X, History, Play, SkipBack, SkipForward, Trash2 } from 'lucide-react';
import { useProfileStore } from '../../store/useProfileStore';
import { CardView } from '../common/CardView';

export interface HandReplayerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NormalizedHistoryItem {
  id: string;
  timestamp: number;
  variant: string;
  heroCards: string[];
  boardCards: string[];
  netChips: number;
  potSize: number;
  resultLabelTH: string;
  actions: string[];
}

function toCardCode(c: unknown): string {
  if (!c) return '';
  if (typeof c === 'string') return c;
  if (typeof c === 'object') {
    const obj = c as Record<string, unknown>;
    if (obj.rank && obj.suit) return `${String(obj.rank)}${String(obj.suit)}`;
  }
  return '';
}

function normalizeRecord(raw: unknown, idx: number): NormalizedHistoryItem {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const heroArr = Array.isArray(r.heroCards) ? r.heroCards.map(toCardCode).filter(Boolean) : [];
  const boardArr = Array.isArray(r.boardCards) ? r.boardCards.map(toCardCode).filter(Boolean) : [];
  const net = Number(r.netChips ?? r.profitChips ?? r.netBB ?? 0);
  const actionsRaw = Array.isArray(r.actionLog)
    ? r.actionLog
    : Array.isArray(r.actions)
    ? r.actions
    : [];

  const actionStrings = actionsRaw.map((a: unknown) => {
    if (typeof a === 'string') return a;
    if (a && typeof a === 'object') {
      const ao = a as Record<string, unknown>;
      return `[${String(ao.street ?? 'hand')}] ${String(ao.actorName ?? ao.player ?? 'Player')}: ${String(ao.action ?? ao.type ?? '')} ${ao.amount ? `(${String(ao.amount)})` : ''}`.trim();
    }
    return '';
  }).filter(Boolean);

  return {
    id: String(r.id ?? `hand-${idx}`),
    timestamp: Number(r.timestamp ?? Date.now()),
    variant: String(r.variant ?? 'cash'),
    heroCards: heroArr,
    boardCards: boardArr,
    netChips: net,
    potSize: Number(r.potSize ?? r.pot ?? 0),
    resultLabelTH: String(
      r.summaryTH ?? r.handRankTH ?? (net > 0 ? 'ชนะกองกลาง' : net < 0 ? 'เสียชิป' : 'เสมอ / หมอบ')
    ),
    actions: actionStrings,
  };
}

const STAGES: Array<{ label: string; boardCount: number }> = [
  { label: 'Pre-Flop', boardCount: 0 },
  { label: 'Flop (3 ใบ)', boardCount: 3 },
  { label: 'Turn (4 ใบ)', boardCount: 4 },
  { label: 'River / จบมือ', boardCount: 5 },
];

export const HandReplayerModal: React.FC<HandReplayerModalProps> = ({ isOpen, onClose }) => {
  const profile = useProfileStore() as unknown as Record<string, unknown>;
  const rawList = Array.isArray(profile.handHistory) ? profile.handHistory : [];
  const historyList: NormalizedHistoryItem[] = rawList.map(normalizeRecord);

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [stageStep, setStageStep] = useState<number>(3);

  if (!isOpen) return null;

  const current = historyList[selectedIdx] ?? null;
  const visibleBoard = current
    ? current.boardCards.slice(0, STAGES[stageStep]?.boardCount ?? 5)
    : [];

  const handleClear = () => {
    const clearFn = profile.clearHandHistory ?? profile.clearHistory;
    if (typeof clearFn === 'function') {
      (clearFn as () => void)();
      setSelectedIdx(0);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[88dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-500" />
            Hand Replayer (ดูย้อนหลังประวัติการเล่น)
          </h2>
          <div className="flex items-center gap-2">
            {historyList.length > 0 && typeof (profile.clearHandHistory ?? profile.clearHistory) === 'function' && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" /> ล้างประวัติ
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {historyList.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            ยังไม่มีประวัติการเล่นที่บันทึกไว้ ลองเล่นในโหมด Simulator จบสัก 1 มือแล้วกลับมาดูย้อนหลังได้เลยครับ!
          </div>
        ) : (
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3">
            <div className="border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-y-auto max-h-44 md:max-h-full p-2 space-y-1.5">
              {historyList.map((item: NormalizedHistoryItem, i: number) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(i);
                    setStageStep(3);
                  }}
                  className={[
                    'w-full text-left p-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2',
                    selectedIdx === i
                      ? 'border-indigo-500 bg-indigo-600/10 font-bold'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60',
                  ].join(' ')}
                >
                  <div className="truncate">
                    <div>
                      มือ #{historyList.length - i} • {item.heroCards.join(' ') || 'N/A'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">{item.resultLabelTH}</div>
                  </div>
                  <span
                    className={[
                      'font-extrabold shrink-0',
                      item.netChips > 0
                        ? 'text-emerald-500'
                        : item.netChips < 0
                        ? 'text-rose-500'
                        : 'text-slate-400',
                    ].join(' ')}
                  >
                    {item.netChips > 0 ? `+${item.netChips}` : item.netChips}
                  </span>
                </button>
              ))}
            </div>

            {current && (
              <div className="md:col-span-2 p-4 overflow-y-auto space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/30 text-white space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-300">
                      รอบแสดงผล: {STAGES[stageStep]?.label}
                    </span>
                    <span className="font-bold text-amber-300">Pot: {current.potSize}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-[10px] text-emerald-200/70 mb-1">ไพ่ Hero</div>
                      <div className="flex gap-1.5">
                        {current.heroCards.map((c: string, idx: number) => (
                          <CardView key={`${c}-${idx}`} card={c} size="sm" />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-emerald-200/70 mb-1">ไพ่กองกลาง</div>
                      <div className="flex gap-1.5 min-h-[56px] items-center">
                        {visibleBoard.length > 0 ? (
                          visibleBoard.map((c: string, idx: number) => (
                            <CardView key={`${c}-${idx}`} card={c} size="sm" />
                          ))
                        ) : (
                          <span className="text-xs text-emerald-200/50">ยังไม่เปิดไพ่กองกลาง</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStageStep((s: number) => Math.max(0, s - 1))}
                      disabled={stageStep <= 0}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <SkipBack className="w-3.5 h-3.5" /> ก่อนหน้า
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageStep(3)}
                      className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> เปิดครบจบมือ
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageStep((s: number) => Math.min(3, s + 1))}
                      disabled={stageStep >= 3}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold inline-flex items-center gap-1"
                    >
                      ถัดไป <SkipForward className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-500">ลำดับเหตุการณ์ในตานี้:</div>
                  {current.actions.length > 0 ? (
                    <div className="max-h-40 overflow-y-auto space-y-1 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-mono">
                      {current.actions.map((line: string, idx: number) => (
                        <div key={idx}>{line}</div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">{current.resultLabelTH}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HandReplayerModal;
