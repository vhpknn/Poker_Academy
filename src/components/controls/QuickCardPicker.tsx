import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Suit, GameVariant } from '../../types/poker';

export interface QuickCardPickerProps {
  selectedCodes: string[];
  usedCodes?: string[];
  maxSelect?: number;
  variant?: GameVariant;
  onSelectCard: (code: string) => void;
  onRemoveCard?: (code: string) => void;
  onClearAll?: () => void;
  className?: string;
}

const FULL_RANKS: string[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
const SHORT_RANKS: string[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6'];

const SUIT_TABS: Array<{ id: Suit; symbol: string; label: string; colorCls: string }> = [
  { id: 's', symbol: '♠', label: 'โพดำ', colorCls: 'text-slate-900 dark:text-slate-100' },
  { id: 'h', symbol: '♥', label: 'โพแดง', colorCls: 'text-rose-600 dark:text-rose-400' },
  { id: 'd', symbol: '♦', label: 'ข้าวหลามตัด', colorCls: 'text-sky-600 dark:text-sky-400' },
  { id: 'c', symbol: '♣', label: 'ดอกจิก', colorCls: 'text-emerald-600 dark:text-emerald-400' },
];

export const QuickCardPicker: React.FC<QuickCardPickerProps> = ({
  selectedCodes,
  usedCodes = [],
  maxSelect = 7,
  variant = 'cash',
  onSelectCard,
  onRemoveCard,
  onClearAll,
  className = '',
}) => {
  const [activeSuit, setActiveSuit] = useState<Suit>('s');
  const ranks = variant === 'short_deck' ? SHORT_RANKS : FULL_RANKS;

  const handleTap = (code: string) => {
    if (selectedCodes.includes(code)) {
      onRemoveCard?.(code);
      return;
    }
    if (usedCodes.includes(code)) return;
    if (selectedCodes.length >= maxSelect) return;
    onSelectCard(code);
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm space-y-2.5 text-slate-900 dark:text-slate-100 select-none',
        className,
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {SUIT_TABS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveSuit(st.id)}
              className={[
                'px-2.5 py-1 rounded-lg border text-xs font-extrabold flex items-center gap-1 transition',
                activeSuit === st.id
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800',
              ].join(' ')}
            >
              <span className={activeSuit === st.id ? 'text-white' : st.colorCls}>{st.symbol}</span>
              <span className="hidden sm:inline">{st.label}</span>
            </button>
          ))}
        </div>

        {onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-500/20 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> ล้างไพ่
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 sm:grid-cols-13 gap-1.5">
        {ranks.map((r: string) => {
          const code = `${r}${activeSuit}`;
          const isPicked = selectedCodes.includes(code);
          const isBlocked = !isPicked && usedCodes.includes(code);
          const suitInfo = SUIT_TABS.find((s) => s.id === activeSuit) ?? SUIT_TABS[0];

          return (
            <button
              key={code}
              type="button"
              disabled={isBlocked}
              onClick={() => handleTap(code)}
              className={[
                'h-11 rounded-lg border font-extrabold text-xs flex flex-col items-center justify-center transition',
                isPicked
                  ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400'
                  : isBlocked
                  ? 'opacity-25 cursor-not-allowed border-slate-300 dark:border-slate-800'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:-translate-y-0.5',
              ].join(' ')}
            >
              <span>{r === 'T' ? '10' : r}</span>
              <span className={suitInfo.colorCls}>{suitInfo.symbol}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickCardPicker;
