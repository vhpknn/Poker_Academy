import React, { useState, useEffect } from 'react';
import { ShieldAlert, Flame, Check, XCircle, ArrowUpCircle } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { HoverTooltip } from '../common/HoverTooltip';

export type PlayerActionKind = 'fold' | 'check' | 'call' | 'raise' | 'all_in';

export interface ActionControlsProps {
  disabled?: boolean;
  canCheck: boolean;
  callAmount: number;
  minRaiseTo: number;
  maxRaiseTo: number;
  pot: number;
  bigBlind?: number;
  isBlunderToFold?: boolean;
  isBlunderToCall?: boolean;
  onAction: (action: PlayerActionKind, raiseToAmount?: number) => void;
  className?: string;
}

export const ActionControls: React.FC<ActionControlsProps> = ({
  disabled = false,
  canCheck,
  callAmount,
  minRaiseTo,
  maxRaiseTo,
  pot,
  bigBlind = 20,
  isBlunderToFold = false,
  isBlunderToCall = false,
  onAction,
  className = '',
}) => {
  const rawSettings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (rawSettings.toggles as Record<string, boolean> | undefined) ?? {};
  const showBB = Boolean(toggles.showStackInBB);
  const guardrailsOn = toggles.guardrails !== false;

  const safeMin = Math.max(bigBlind, Math.min(minRaiseTo, maxRaiseTo));
  const safeMax = Math.max(safeMin, maxRaiseTo);

  const [raiseAmt, setRaiseAmt] = useState<number>(safeMin);
  const [guardPrompt, setGuardPrompt] = useState<{
    action: PlayerActionKind;
    amount?: number;
    reasonTH: string;
  } | null>(null);

  useEffect(() => {
    setRaiseAmt(safeMin);
    setGuardPrompt(null);
  }, [safeMin, safeMax, callAmount, canCheck]);

  const formatAmt = (val: number): string => {
    if (showBB && bigBlind > 0) {
      const bb = val / bigBlind;
      return `${Number.isInteger(bb) ? bb : bb.toFixed(1)} BB`;
    }
    return val.toLocaleString('en-US');
  };

  const triggerWithGuard = (act: PlayerActionKind, amount?: number) => {
    if (disabled) return;
    if (guardrailsOn) {
      if (act === 'fold' && canCheck) {
        setGuardPrompt({
          action: 'fold',
          reasonTH: 'คุณสามารถกด CHECK ดูไพ่ใบถัดไปได้ฟรี การหมอบตอนนี้จะทิ้งโอกาสชนะโดยไม่จำเป็น!',
        });
        return;
      }
      if (act === 'fold' && isBlunderToFold) {
        setGuardPrompt({
          action: 'fold',
          reasonTH: 'หน้าไพ่ของคุณมีความได้เปรียบสูงมาก (+EV) แน่ใจหรือไม่ว่าจะหมอบ?',
        });
        return;
      }
      if (act === 'call' && callAmount > 0 && isBlunderToCall) {
        setGuardPrompt({
          action: 'call',
          reasonTH: 'โอกาสชนะต่ำกว่าค่า Pot Odds อย่างมาก (-EV) การกดตามอาจเสียชิปฟรี',
        });
        return;
      }
    }
    setGuardPrompt(null);
    onAction(act, amount);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const key = e.key.toLowerCase();
      if (key === 'f') {
        e.preventDefault();
        triggerWithGuard('fold');
      } else if (key === 'c') {
        e.preventDefault();
        triggerWithGuard(canCheck ? 'check' : 'call');
      } else if (key === 'r' && safeMax > callAmount) {
        e.preventDefault();
        triggerWithGuard('raise', raiseAmt);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const applyPotPreset = (mult: number) => {
    const target = Math.round(pot * mult);
    const clamped = Math.max(safeMin, Math.min(safeMax, target));
    setRaiseAmt(clamped);
  };

  const canRaise = safeMax > callAmount;

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3 py-2 shadow-lg space-y-2 text-slate-900 dark:text-slate-100 select-none',
        className,
      ].join(' ')}
    >
      {guardPrompt && (
        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300 font-semibold">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span>
              <strong>Guardrail เตือนกันพลาด:</strong> {guardPrompt.reasonTH}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setGuardPrompt(null)}
              className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => {
                const act = guardPrompt.action;
                const amt = guardPrompt.amount;
                setGuardPrompt(null);
                onAction(act, amt);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold"
            >
              ยืนยันทำต่อ
            </button>
          </div>
        </div>
      )}

      {canRaise && (
        <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            {[
              { label: 'Min', tip: 'PRESET_MIN', fn: () => setRaiseAmt(safeMin) },
              { label: '1/2', tip: 'PRESET_HALF', fn: () => applyPotPreset(0.5) },
              { label: '3/4', tip: 'PRESET_THREE_QUARTER', fn: () => applyPotPreset(0.75) },
              { label: 'Pot', tip: 'PRESET_POT', fn: () => applyPotPreset(1) },
              { label: 'Max', tip: 'PRESET_MAX', fn: () => setRaiseAmt(safeMax) },
            ].map((btn) => (
              <HoverTooltip key={btn.label} termKey={btn.tip}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={btn.fn}
                  className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white border border-slate-300 dark:border-slate-700 transition disabled:opacity-40"
                >
                  {btn.label}
                </button>
              </HoverTooltip>
            ))}
          </div>

          <input
            type="range"
            min={safeMin}
            max={safeMax}
            step={Math.max(1, Math.floor(bigBlind / 2))}
            value={raiseAmt}
            disabled={disabled}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRaiseAmt(Number(e.target.value))}
            className="flex-1 min-w-[120px] accent-indigo-600 cursor-pointer"
          />

          <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 shrink-0 min-w-[95px] text-right">
            เกทับ: {formatAmt(raiseAmt)}
          </span>
        </div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        <HoverTooltip termKey="ACT_FOLD" className="w-full">
          <button
            type="button"
            disabled={disabled}
            onClick={() => triggerWithGuard('fold')}
            className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>FOLD [F]</span>
          </button>
        </HoverTooltip>

        <HoverTooltip termKey="ACT_CHECK_CALL" className="w-full">
          <button
            type="button"
            disabled={disabled}
            onClick={() => triggerWithGuard(canCheck ? 'check' : 'call')}
            className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{canCheck ? 'CHECK [C]' : `CALL ${formatAmt(callAmount)}`}</span>
          </button>
        </HoverTooltip>

        <HoverTooltip termKey="ACT_RAISE" className="w-full">
          <button
            type="button"
            disabled={disabled || !canRaise}
            onClick={() =>
              triggerWithGuard(raiseAmt >= safeMax ? 'all_in' : 'raise', raiseAmt)
            }
            className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition"
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" />
            <span>{raiseAmt >= safeMax ? 'ALL-IN' : `RAISE [R]`}</span>
          </button>
        </HoverTooltip>

        <HoverTooltip termKey="ACT_ALLIN" className="hidden sm:flex w-full">
          <button
            type="button"
            disabled={disabled || safeMax <= 0}
            onClick={() => triggerWithGuard('all_in', safeMax)}
            className="w-full py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow transition"
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span>ALL-IN</span>
          </button>
        </HoverTooltip>
      </div>
    </div>
  );
};

export default ActionControls;
