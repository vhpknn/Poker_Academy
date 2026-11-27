import React from 'react';
import { Eye, Bot, User } from 'lucide-react';
import type { Card } from '../../types/poker';
import { CardView } from '../common/CardView';
import { ChipStack } from '../common/ChipStack';
import { HoverTooltip } from '../common/HoverTooltip';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface SeatDisplayData {
  seatIndex: number;
  name: string;
  emoji?: string;
  rosterId?: string;
  isHero: boolean;
  stack: number;
  betThisStreet?: number;
  currentBet?: number;
  holeCards?: Array<Card | string>;
  cards?: Array<Card | string>;
  folded?: boolean;
  isFolded?: boolean;
  allIn?: boolean;
  isAllIn?: boolean;
  lastActionLabel?: string;
  persona?: string;
  level?: number;
  positionLabel?: string;
  vpipPct?: number;
  pfrPct?: number;
  revealedCardIndices?: number[];
  handSummaryTH?: string;
  liveHandLabelTH?: string;
  showdownBadgeTH?: string;
}

export interface TableTalkBubbleData {
  text: string;
  mood?: string;
}

export interface PlayerSeatProps {
  player: SeatDisplayData;
  isActiveTurn?: boolean;
  isDealer?: boolean;
  isWinner?: boolean;
  showAllCards?: boolean;
  hideOpponentStack?: boolean;
  bigBlind?: number;
  winningCardCodes?: string[];
  tableTalk?: TableTalkBubbleData | null;
  canPeekCard?: boolean;
  onPeekCard?: (seatIndex: number) => void;
  dealtCardCount?: number;
  hideActionState?: boolean;
  compact?: boolean;
  className?: string;
}

function extractCardCode(c: Card | string | undefined): string {
  if (!c) return '';
  return typeof c === 'string' ? c : `${c.rank}${c.suit}`;
}

function translateSeatBadgeTH(raw: string | undefined, folded: boolean, allIn: boolean): string {
  if (folded) return 'หมอบ (FOLD)';
  if (allIn) return 'เทหน้าตัก (ALL-IN)';
  if (!raw) return '';
  const up = raw.toUpperCase();
  if (up.startsWith('CHECK')) return 'เช็กดูฟรี (CHECK)';
  if (up.startsWith('CALL')) return 'จ่ายตาม (CALL)';
  if (up.startsWith('RAISE')) return 'เกทับ (RAISE)';
  if (up.startsWith('BET')) return 'เปิดแทง (BET)';
  if (up.startsWith('SB')) return 'บลายด์เล็ก (SB)';
  if (up.startsWith('BB')) return 'บลายด์ใหญ่ (BB)';
  return raw;
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  player,
  isActiveTurn = false,
  isDealer = false,
  isWinner = false,
  showAllCards = false,
  hideOpponentStack = false,
  bigBlind = 20,
  winningCardCodes = [],
  tableTalk = null,
  canPeekCard = false,
  onPeekCard,
  dealtCardCount = 2,
  hideActionState = false,
  compact = false,
  className = '',
}) => {
  const rawSettings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (rawSettings.toggles as Record<string, boolean> | undefined) ?? {};
  const showHUD = toggles.proHUD !== false;
  const showHeroRank = toggles.showHeroHandRank !== false;
  const showShowdownRanks = toggles.showShowdownHands !== false;

  const rawLbl = player.lastActionLabel ?? '';
  const isBlindPost = rawLbl.toUpperCase().startsWith('SB') || rawLbl.toUpperCase().startsWith('BB');
  const folded = hideActionState ? false : Boolean(player.folded ?? player.isFolded);
  const allIn = hideActionState ? false : Boolean(player.allIn ?? player.isAllIn);
  const visibleActionLabel = hideActionState && !isBlindPost ? undefined : player.lastActionLabel;
  const cards = player.holeCards ?? player.cards ?? [];
  const rawBet = Number(player.betThisStreet ?? player.currentBet ?? 0);
  const streetBet = hideActionState && !isBlindPost ? 0 : rawBet;
  const revealed = player.revealedCardIndices ?? [];

  return (
    <div
      className={[
        'relative flex flex-col items-center select-none transition-all',
        folded ? 'opacity-50' : '',
        className,
      ].join(' ')}
    >
      {tableTalk?.text && (
        <div className="absolute -top-11 z-30 max-w-[180px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-indigo-400/60 shadow-lg text-[11px] font-semibold leading-snug animate-bounce">
          “{tableTalk.text}”
        </div>
      )}

      <div className="flex items-center gap-1 mb-1">
        {[0, 1].map((idx: number) => {
          const cardSize = compact && !player.isHero ? 'sm' : player.isHero ? 'md' : 'sm';
          const placeholderCls =
            cardSize === 'sm' ? 'w-10 h-14' : 'w-12 h-16 sm:w-14 sm:h-20';

          if (idx >= dealtCardCount || !cards[idx]) {
            return <div key={idx} className={placeholderCls} />;
          }

          const cardItem = cards[idx];
          const isPeeked = revealed.includes(idx);
          const faceUp = player.isHero || showAllCards || isPeeked;
          const code = extractCardCode(cardItem);
          const highlighted =
            faceUp && winningCardCodes.length > 0 && winningCardCodes.includes(code);

          return (
            <div key={idx} className="animate-card-deal">
              <CardView
                card={cardItem}
                faceDown={!faceUp}
                peeked={!player.isHero && isPeeked}
                highlighted={highlighted}
                size={cardSize}
              />
            </div>
          );
        })}
      </div>

      <div
        className={[
          compact && !player.isHero
            ? 'relative min-w-[104px] sm:min-w-[118px] rounded-xl px-2 pt-2.5 pb-1 border backdrop-blur-md shadow-md text-center transition-all'
            : 'relative min-w-[132px] sm:min-w-[156px] rounded-xl px-3 pt-2.5 pb-1.5 border backdrop-blur-md shadow-md text-center transition-all',
          isWinner
            ? 'bg-amber-950/90 border-amber-400 ring-2 ring-amber-400 text-amber-100'
            : isActiveTurn
            ? 'bg-indigo-950/90 border-indigo-400 ring-2 ring-indigo-400/80 text-white'
            : 'bg-slate-900/85 border-slate-700 text-slate-100',
        ].join(' ')}
      >
        {isDealer && (
          <HoverTooltip termKey="DEALER_BTN" className="absolute -top-2 -left-2 z-20">
            <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center shadow border border-white cursor-help">
              D
            </span>
          </HoverTooltip>
        )}

        {player.positionLabel && (
          <HoverTooltip termKey={player.positionLabel} className="absolute -top-2 right-1.5 z-20">
            <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-600 text-[9px] font-bold text-slate-300 cursor-help">
              {player.positionLabel}
            </span>
          </HoverTooltip>
        )}

        <div className="flex items-center justify-center gap-1 text-xs font-bold truncate">
          {player.emoji ? (
            <span className="text-sm leading-none shrink-0">{player.emoji}</span>
          ) : player.isHero ? (
            <User className="w-3 h-3 text-emerald-400 shrink-0" />
          ) : (
            <Bot className="w-3 h-3 text-indigo-400 shrink-0" />
          )}
          <span className="truncate">{player.name}</span>
          {!player.isHero && player.level && (
            <span className="text-[10px] text-amber-300 font-extrabold">Lv.{player.level}</span>
          )}
        </div>

        <div className="mt-1 flex items-center justify-center">
          <ChipStack
            amount={player.stack}
            bigBlind={bigBlind}
            hidden={!player.isHero && hideOpponentStack}
            size="sm"
          />
        </div>

        {showHUD && !player.isHero && (
          <div className="mt-1 flex items-center justify-center gap-1.5 text-[9px] text-slate-300 font-mono">
            {player.persona && (
              <HoverTooltip termKey={player.persona}>
                <span className="px-1 rounded bg-slate-800 text-indigo-300 cursor-help">
                  {player.persona}
                </span>
              </HoverTooltip>
            )}
            {typeof player.vpipPct === 'number' && (
              <HoverTooltip termKey="HUD_VPIP">
                <span className="cursor-help">V:{player.vpipPct}%</span>
              </HoverTooltip>
            )}
            {typeof player.pfrPct === 'number' && (
              <HoverTooltip termKey="HUD_PFR">
                <span className="cursor-help">P:{player.pfrPct}%</span>
              </HoverTooltip>
            )}
          </div>
        )}

        {(visibleActionLabel || allIn || folded) && (
          <div className="mt-1 text-[10px] font-extrabold tracking-wide text-emerald-300">
            {translateSeatBadgeTH(visibleActionLabel, folded, allIn)}
          </div>
        )}

        {!showAllCards && player.isHero && showHeroRank && player.liveHandLabelTH && !folded && (
          <div className="mt-1 sm:mt-0 sm:absolute sm:right-full sm:top-1/2 sm:-translate-y-1/2 sm:mr-2.5 sm:whitespace-nowrap z-20 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-indigo-400/50 text-[10px] sm:text-[11px] font-extrabold text-amber-200 shadow-lg">
            🃏 {player.liveHandLabelTH}
          </div>
        )}

        {showAllCards && showShowdownRanks && (player.showdownBadgeTH || player.handSummaryTH) && (
          <div
            className={[
              player.isHero
                ? 'mt-1 sm:mt-0 sm:absolute sm:right-full sm:top-1/2 sm:-translate-y-1/2 sm:mr-2.5 sm:whitespace-nowrap z-20 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold shadow-lg'
                : 'mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold leading-snug',
              isWinner
                ? 'bg-amber-400 text-slate-950 shadow'
                : folded
                ? 'bg-slate-800/90 text-slate-400'
                : 'bg-rose-950/90 border border-rose-500/40 text-rose-200',
            ].join(' ')}
          >
            {player.showdownBadgeTH ?? player.handSummaryTH}
          </div>
        )}

        {canPeekCard && !player.isHero && !folded && onPeekCard && (
          <button
            type="button"
            onClick={() => onPeekCard(player.seatIndex)}
            className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold"
          >
            <Eye className="w-3 h-3" /> แอบดูไพ่ 1 ใบ
          </button>
        )}

        {streetBet > 0 && player.isHero && (
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 whitespace-nowrap z-20">
            <ChipStack amount={streetBet} bigBlind={bigBlind} label="Bet" size="sm" />
          </div>
        )}
      </div>

      {streetBet > 0 && !player.isHero && (
        <div className="mt-1">
          <ChipStack amount={streetBet} bigBlind={bigBlind} label="Bet" size="sm" />
        </div>
      )}
    </div>
  );
};

export default PlayerSeat;
