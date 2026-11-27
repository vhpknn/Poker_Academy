import React, { useState, useMemo } from 'react';
import { LayoutGrid, RotateCcw, CheckCircle2 } from 'lucide-react';
import { HoverTooltip } from '../common/HoverTooltip';

export type TablePosition = 'UTG' | 'MP' | 'CO' | 'BTN' | 'SB' | 'BB';

export interface RangeChart13x13Props {
  initialPosition?: TablePosition;
  compact?: boolean;
  className?: string;
}

const RANKS: string[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

const POS_THRESHOLD: Record<TablePosition, number> = {
  UTG: 72,
  MP: 64,
  CO: 54,
  BTN: 42,
  SB: 48,
  BB: 52,
};

function getHandComboLabel(row: number, col: number): string {
  const r1 = RANKS[row];
  const r2 = RANKS[col];
  if (row === col) return `${r1}${r2}`;
  if (row < col) return `${r1}${r2}s`;
  return `${r2}${r1}o`;
}

function getHandStrengthScore(row: number, col: number): number {
  const hi = Math.min(row, col);
  const lo = Math.max(row, col);
  const vHi = 14 - hi;
  const vLo = 14 - lo;

  if (row === col) {
    return Math.min(100, 46 + vHi * 4);
  }
  const suitedBonus = row < col ? 9 : 0;
  const gap = lo - hi;
  const connBonus = gap === 1 ? 5 : gap === 2 ? 2 : 0;
  return Math.round(vHi * 3.4 + vLo * 1.9 + suitedBonus + connBonus);
}

export const RangeChart13x13: React.FC<RangeChart13x13Props> = ({
  initialPosition = 'BTN',
  compact = false,
  className = '',
}) => {
  const [pos, setPos] = useState<TablePosition>(initialPosition);
  const [drillMode, setDrillMode] = useState<boolean>(false);
  const [userMarks, setUserMarks] = useState<Record<string, boolean>>({});
  const [checkedResult, setCheckedResult] = useState<number | null>(null);

  const recommendedMap = useMemo(() => {
    const map: Record<string, 'raise' | 'marginal' | 'fold'> = {};
    const cut = POS_THRESHOLD[pos];
    for (let r = 0; r < 13; r++) {
      for (let c = 0; c < 13; c++) {
        const label = getHandComboLabel(r, c);
        const score = getHandStrengthScore(r, c);
        map[label] = score >= cut ? 'raise' : score >= cut - 6 ? 'marginal' : 'fold';
      }
    }
    return map;
  }, [pos]);

  const toggleCell = (label: string) => {
    if (!drillMode) return;
    setCheckedResult(null);
    setUserMarks((prev: Record<string, boolean>) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const handleGradeDrill = () => {
    let correct = 0;
    for (let r = 0; r < 13; r++) {
      for (let c = 0; c < 13; c++) {
        const label = getHandComboLabel(r, c);
        const shouldOpen = recommendedMap[label] !== 'fold';
        const picked = Boolean(userMarks[label]);
        if (shouldOpen === picked) correct++;
      }
    }
    setCheckedResult(Math.round((correct / 169) * 100));
  };

  const resetDrill = () => {
    setUserMarks({});
    setCheckedResult(null);
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm text-slate-900 dark:text-slate-100 space-y-3',
        className,
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-extrabold text-xs sm:text-sm">
          <LayoutGrid className="w-4 h-4 text-indigo-500" />
          <span>ตาราง Pre-Flop 13x13 ({pos})</span>
        </div>

        {!compact && (
          <HoverTooltip termKey="DRILL_MODE">
            <button
              type="button"
              onClick={() => {
                setDrillMode((d: boolean) => !d);
                resetDrill();
              }}
              className={[
                'px-2.5 py-1 rounded-lg text-xs font-bold border transition',
                drillMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
              ].join(' ')}
            >
              {drillMode ? 'โหมดจำไพ่: เปิดอยู่' : 'ฝึกความจำ (Drill)'}
            </button>
          </HoverTooltip>
        )}
      </div>

      <div className="grid grid-cols-6 gap-1">
        {(['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'] as TablePosition[]).map((p: TablePosition) => (
          <HoverTooltip key={p} termKey={p} className="w-full">
            <button
              type="button"
              onClick={() => {
                setPos(p);
                resetDrill();
              }}
              className={[
                'w-full py-1 rounded-md text-[11px] font-bold border transition',
                pos === p
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
              ].join(' ')}
            >
              {p}
            </button>
          </HoverTooltip>
        ))}
      </div>

      <div className="grid grid-cols-13 gap-0.5 select-none" style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}>
        {RANKS.map((_: string, r: number) =>
          RANKS.map((__: string, c: number) => {
            const label = getHandComboLabel(r, c);
            const rec = recommendedMap[label];
            const picked = Boolean(userMarks[label]);

            let cellColor = 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400';
            if (drillMode && checkedResult === null) {
              cellColor = picked
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700';
            } else if (rec === 'raise') {
              cellColor = 'bg-emerald-600 text-white font-bold';
            } else if (rec === 'marginal') {
              cellColor = 'bg-amber-500 text-slate-950 font-semibold';
            }

            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleCell(label)}
                title={`${label} (${pos})`}
                className={[
                  'aspect-square flex items-center justify-center rounded-[3px] text-[8px] sm:text-[10px] leading-none transition',
                  cellColor,
                ].join(' ')}
              >
                {label}
              </button>
            );
          })
        )}
      </div>

      {drillMode ? (
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleGradeDrill}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> ตรวจคำตอบ
            </button>
            <button
              type="button"
              onClick={resetDrill}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> ล้างกระดาน
            </button>
          </div>
          {checkedResult !== null && (
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              ความแม่นยำ: {checkedResult}%
            </span>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <HoverTooltip termKey="OPEN_RAISE">
            <span className="inline-flex items-center gap-1 cursor-help">
              <i className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" /> Open Raise
            </span>
          </HoverTooltip>
          <HoverTooltip termKey="MIX_HAND">
            <span className="inline-flex items-center gap-1 cursor-help">
              <i className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> ไพ่ก้ำกึ่ง (Mix)
            </span>
          </HoverTooltip>
          <HoverTooltip termKey="FOLD_HAND">
            <span className="inline-flex items-center gap-1 cursor-help">
              <i className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" /> Fold
            </span>
          </HoverTooltip>
          <HoverTooltip
            title="ตัวย่อ s และ o บนตาราง"
            desc="s (Suited) = ดอกเดียวกัน เช่น AKs • o (Offsuit) = คนละดอก เช่น AKo • ตัวอักษรซ้ำ เช่น AA, JJ = ไพ่คู่ในมือ"
          >
            <span className="underline decoration-dotted cursor-help font-semibold">s / o คือ?</span>
          </HoverTooltip>
        </div>
      )}
    </div>
  );
};

export default RangeChart13x13;
