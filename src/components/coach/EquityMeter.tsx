import React from 'react';
import { TrendingUp, Scale } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { HoverTooltip } from '../common/HoverTooltip';

export interface EquityMeterProps {
  equityPct: number;
  tiePct?: number;
  potOddsPct?: number;
  evBB?: number;
  spr?: number;
  className?: string;
}

export const EquityMeter: React.FC<EquityMeterProps> = ({
  equityPct,
  tiePct = 0,
  potOddsPct = 0,
  evBB = 0,
  spr = 0,
  className = '',
}) => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (settings.toggles as Record<string, boolean> | undefined) ?? {};
  const showEquity = toggles.equityMeter !== false;
  const showPotOdds = toggles.potOdds !== false;

  if (!showEquity && !showPotOdds) return null;

  const clampedEq = Math.max(0, Math.min(100, equityPct));
  const clampedOdds = Math.max(0, Math.min(100, potOddsPct));

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm space-y-3 text-slate-900 dark:text-slate-100 select-none',
        className,
      ].join(' ')}
    >
      {showEquity && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <HoverTooltip termKey="WIN_EQUITY">
              <span className="inline-flex items-center gap-1.5 underline decoration-dotted cursor-help">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Win Equity (โอกาสชนะ)</span>
              </span>
            </HoverTooltip>
            <span className="text-emerald-500 dark:text-emerald-400">
              {clampedEq.toFixed(1)}%
              {tiePct > 0.2 ? ` (เสมอ ${tiePct.toFixed(1)}%)` : ''}
            </span>
          </div>

          <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${clampedEq}%` }}
              className={[
                'h-full rounded-full transition-all duration-300',
                clampedEq >= clampedOdds
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-rose-500 to-amber-500',
              ].join(' ')}
            />
            {showPotOdds && clampedOdds > 0 && (
              <div
                style={{ left: `${clampedOdds}%` }}
                title={`เกณฑ์ Pot Odds: ${clampedOdds.toFixed(1)}%`}
                className="absolute top-0 bottom-0 w-0.5 bg-rose-400 shadow"
              />
            )}
          </div>
        </div>
      )}

      {showPotOdds && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <HoverTooltip termKey="POT_ODDS_METRIC" className="w-full">
            <div className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 cursor-help">
              <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-center gap-1 underline decoration-dotted">
                <Scale className="w-3 h-3" /> Pot Odds
              </div>
              <div className="font-extrabold mt-0.5">{clampedOdds.toFixed(1)}%</div>
            </div>
          </HoverTooltip>

          <HoverTooltip termKey="EV_METRIC" className="w-full">
            <div className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 cursor-help">
              <div className="text-[10px] text-slate-400 font-semibold underline decoration-dotted">
                Expected Value
              </div>
              <div
                className={[
                  'font-extrabold mt-0.5',
                  evBB >= 0 ? 'text-emerald-400' : 'text-rose-400',
                ].join(' ')}
              >
                {evBB >= 0 ? `+${evBB.toFixed(2)}` : evBB.toFixed(2)} BB
              </div>
            </div>
          </HoverTooltip>

          <HoverTooltip termKey="SPR_METRIC" className="w-full">
            <div className="w-full p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 cursor-help">
              <div className="text-[10px] text-slate-400 font-semibold underline decoration-dotted">
                SPR
              </div>
              <div className="font-extrabold mt-0.5">{spr.toFixed(1)}</div>
            </div>
          </HoverTooltip>
        </div>
      )}
    </div>
  );
};

export default EquityMeter;
