import React from 'react';
import type { Card, Suit } from '../../types/poker';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface CardViewProps {
  card?: Card | string | null;
  faceDown?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  peeked?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

const SUIT_META: Record<Suit, { symbol: string; color: string }> = {
  s: { symbol: '♠', color: 'text-slate-900 dark:text-slate-100' },
  h: { symbol: '♥', color: 'text-rose-600 dark:text-rose-400' },
  d: { symbol: '♦', color: 'text-sky-600 dark:text-sky-400' },
  c: { symbol: '♣', color: 'text-emerald-600 dark:text-emerald-400' },
};

const SIZE_MAP = {
  sm: 'w-10 h-14 text-xs rounded-md',
  md: 'w-14 h-20 text-sm rounded-lg',
  lg: 'w-20 h-28 text-lg rounded-xl',
};

function normalizeCard(input?: Card | string | null): { rank: string; suit: Suit } | null {
  if (!input) return null;
  if (typeof input === 'string') {
    const clean = input.trim();
    if (clean.length < 2) return null;
    const suitChar = clean.slice(-1).toLowerCase() as Suit;
    const rankStr = clean.slice(0, -1).toUpperCase();
    if (!SUIT_META[suitChar]) return null;
    return { rank: rankStr === '10' ? 'T' : rankStr, suit: suitChar };
  }
  return { rank: String(input.rank), suit: input.suit };
}

export const CardView: React.FC<CardViewProps> = ({
  card,
  faceDown = false,
  highlighted = false,
  dimmed = false,
  peeked = false,
  size = 'md',
  onClick,
  className = '',
}) => {
  const rawStore = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (rawStore.toggles as Record<string, boolean> | undefined) ?? {};
  const isGlow = highlighted && toggles.highlightCombos !== false;

  const parsed = normalizeCard(card);
  if (faceDown || !parsed) {
    return (
      <div
        onClick={onClick}
        className={[
          SIZE_MAP[size],
          'relative select-none border-2 border-indigo-400/70 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 shadow-md flex items-center justify-center transition-transform',
          onClick ? 'cursor-pointer hover:-translate-y-0.5' : '',
          className,
        ].join(' ')}
      >
        <div className="w-[80%] h-[82%] rounded border border-indigo-400/30 flex items-center justify-center">
          <span className="text-indigo-300/70 font-bold text-xs">♠♥</span>
        </div>
      </div>
    );
  }

  const meta = SUIT_META[parsed.suit];
  const displayRank = parsed.rank === 'T' ? '10' : parsed.rank;

  return (
    <div
      onClick={onClick}
      className={[
        SIZE_MAP[size],
        'relative select-none bg-white dark:bg-slate-800 border transition-all duration-200 flex flex-col justify-between p-1.5 shadow-md',
        isGlow
          ? 'border-amber-400 ring-2 ring-amber-400/80 -translate-y-1 shadow-amber-500/30'
          : 'border-slate-300 dark:border-slate-600',
        dimmed ? 'opacity-40 grayscale' : '',
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : '',
        className,
      ].join(' ')}
    >
      {peeked && (
        <span className="absolute -top-2 -right-1 bg-purple-600 text-white text-[9px] px-1 rounded font-bold shadow">
          PEEK
        </span>
      )}
      <div className={['font-extrabold leading-none', meta.color].join(' ')}>
        <div>{displayRank}</div>
        <div className="text-[0.8em]">{meta.symbol}</div>
      </div>
      <div className={['self-center font-bold text-lg leading-none', meta.color].join(' ')}>
        {meta.symbol}
      </div>
    </div>
  );
};

export default CardView;
