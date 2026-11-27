import React from 'react';
import type { Card } from '../../types/poker';
import { CardView } from '../common/CardView';
import { ChipStack } from '../common/ChipStack';
import { HoverTooltip } from '../common/HoverTooltip';

export interface SidePotDisplay {
  amount: number;
  label?: string;
}

export interface CommunityCardsProps {
  boardCards: Array<Card | string>;
  pot: number;
  bigBlind?: number;
  street?: string;
  winningCardCodes?: string[];
  sidePots?: SidePotDisplay[];
  statusBannerTH?: string;
  className?: string;
}

function getCardCode(c: Card | string | undefined): string {
  if (!c) return '';
  if (typeof c === 'string') return c;
  return `${c.rank}${c.suit}`;
}

export const CommunityCards: React.FC<CommunityCardsProps> = ({
  boardCards,
  pot,
  bigBlind = 20,
  street = 'preflop',
  winningCardCodes = [],
  sidePots = [],
  statusBannerTH,
  className = '',
}) => {
  const slots = [0, 1, 2, 3, 4];
  const stLower = street.toLowerCase();
  const streetTipKey =
    stLower === 'idle'
      ? 'STREET_IDLE'
      : stLower === 'preflop'
      ? 'STREET_PREFLOP'
      : stLower === 'flop'
      ? 'STREET_FLOP'
      : stLower === 'turn'
      ? 'STREET_TURN'
      : stLower === 'river'
      ? 'STREET_RIVER'
      : 'STREET_SHOWDOWN';

  return (
    <div className={['flex flex-col items-center justify-center gap-1 select-none', className].join(' ')}>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <HoverTooltip termKey={streetTipKey}>
          <span className="px-2 py-0.5 rounded-full bg-black/40 text-emerald-200 border border-emerald-400/30 text-[10px] font-extrabold uppercase tracking-wider cursor-help">
            {street}
          </span>
        </HoverTooltip>

        <HoverTooltip termKey="POT">
          <span className="cursor-help inline-flex">
            <ChipStack amount={pot} bigBlind={bigBlind} label="POT" size="md" />
          </span>
        </HoverTooltip>

        {sidePots.length > 1 &&
          sidePots.map((sp: SidePotDisplay, idx: number) => (
            <HoverTooltip key={idx} termKey={idx === 0 ? 'POT' : 'SIDE_POT'}>
              <span className="cursor-help inline-flex">
                <ChipStack
                  amount={sp.amount}
                  bigBlind={bigBlind}
                  label={idx === 0 ? 'Main' : `Side ${idx}`}
                  size="sm"
                />
              </span>
            </HoverTooltip>
          ))}
      </div>

      <div className="flex items-center justify-center gap-1.5 sm:gap-2 my-0.5">
        {slots.map((idx: number) => {
          const c = boardCards[idx];
          if (!c) {
            const slotTip = idx < 3 ? 'SLOT_FLOP' : idx === 3 ? 'SLOT_TURN' : 'SLOT_RIVER';
            return (
              <HoverTooltip key={idx} termKey={slotTip}>
                <div className="w-10 h-14 sm:w-14 sm:h-20 rounded-lg border border-dashed border-emerald-300/30 bg-emerald-950/30 flex items-center justify-center text-[10px] text-emerald-200/40 font-bold cursor-help">
                  {idx < 3 ? 'FLOP' : idx === 3 ? 'TURN' : 'RIVER'}
                </div>
              </HoverTooltip>
            );
          }

          const code = getCardCode(c);
          const isWinCard = winningCardCodes.length > 0 && winningCardCodes.includes(code);
          const isDimmed = winningCardCodes.length > 0 && !isWinCard;

          return (
            <div key={`${code}-${idx}`} className="animate-card-deal">
              <CardView
                card={c}
                size="md"
                highlighted={isWinCard}
                dimmed={isDimmed}
              />
            </div>
          );
        })}
      </div>

      {statusBannerTH && (
        <div className="max-w-xs sm:max-w-md text-center px-3 py-1 rounded-xl bg-slate-950/75 text-amber-200 border border-amber-400/30 text-[11px] sm:text-xs font-semibold shadow">
          {statusBannerTH}
        </div>
      )}
    </div>
  );
};

export default CommunityCards;
