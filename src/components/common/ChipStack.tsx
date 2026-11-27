import React from 'react';
import { Coins } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface ChipStackProps {
  amount: number;
  bigBlind?: number;
  hidden?: boolean;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ChipStack: React.FC<ChipStackProps> = ({
  amount,
  bigBlind = 20,
  hidden = false,
  label,
  size = 'md',
  className = '',
}) => {
  const rawStore = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (rawStore.toggles as Record<string, boolean> | undefined) ?? {};
  const showInBB = Boolean(toggles.showStackInBB);

  const formattedValue = React.useMemo(() => {
    if (hidden) return '???';
    const safeAmt = Math.max(0, Number.isFinite(amount) ? amount : 0);
    if (showInBB && bigBlind > 0) {
      const bb = safeAmt / bigBlind;
      const cleanBB = Number.isInteger(bb) ? String(bb) : bb.toFixed(1);
      return `${cleanBB} BB`;
    }
    return safeAmt.toLocaleString('en-US');
  }, [amount, bigBlind, hidden, showInBB]);

  const tierStyle =
    amount >= bigBlind * 50
      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40'
      : amount >= bigBlind * 15
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40';

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : size === 'lg'
      ? 'px-3.5 py-1.5 text-sm gap-2'
      : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <div
      className={[
        'inline-flex items-center rounded-full border font-semibold backdrop-blur-sm select-none',
        tierStyle,
        sizeClass,
        className,
      ].join(' ')}
    >
      <Coins className={size === 'sm' ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      {label && <span className="opacity-75 font-normal">{label}:</span>}
      <span className="font-bold tracking-tight">{formattedValue}</span>
    </div>
  );
};

export default ChipStack;
