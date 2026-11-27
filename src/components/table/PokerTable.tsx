import React from 'react';
import type { Card } from '../../types/poker';
import { CommunityCards, type SidePotDisplay } from './CommunityCards';
import { PlayerSeat, type SeatDisplayData, type TableTalkBubbleData } from './PlayerSeat';

export interface PokerTableProps {
  players: SeatDisplayData[];
  boardCards: Array<Card | string>;
  pot: number;
  bigBlind?: number;
  street?: string;
  dealerSeat?: number;
  currentTurnSeat?: number | null;
  winnerSeats?: number[];
  winningCardCodes?: string[];
  sidePots?: SidePotDisplay[];
  statusBannerTH?: string;
  showAllCards?: boolean;
  hideOpponentStacks?: boolean;
  tableTalks?: Record<number, TableTalkBubbleData | undefined>;
  canPeekBotCard?: boolean;
  onPeekBotCard?: (seatIndex: number) => void;
  dealtCardCounts?: Record<number, number>;
  revealedSeats?: Record<number, boolean>;
  className?: string;
}

export const PokerTable: React.FC<PokerTableProps> = ({
  players,
  boardCards,
  pot,
  bigBlind = 20,
  street = 'preflop',
  dealerSeat = 0,
  currentTurnSeat = null,
  winnerSeats = [],
  winningCardCodes = [],
  sidePots = [],
  statusBannerTH,
  showAllCards = false,
  hideOpponentStacks = false,
  tableTalks = {},
  canPeekBotCard = false,
  onPeekBotCard,
  dealtCardCounts,
  revealedSeats,
  className = '',
}) => {
  const hero = players.find((p: SeatDisplayData) => p.isHero) ?? players[0];
  const opponents = players.filter((p: SeatDisplayData) => p.seatIndex !== hero?.seatIndex);

  return (
    <div
      className={[
        'relative w-full rounded-[32px] sm:rounded-[48px] border-[5px] border-amber-900/80 dark:border-slate-800 bg-gradient-to-b from-emerald-800 via-emerald-900 to-emerald-950 shadow-2xl px-3 py-2 flex flex-col justify-between min-h-[280px] overflow-hidden',
        className,
      ].join(' ')}
    >
      <div className="pointer-events-none absolute inset-2 rounded-[24px] sm:rounded-[40px] border border-emerald-400/20" />

      <div className="relative z-10 flex flex-wrap lg:flex-nowrap items-start justify-around gap-1.5 sm:gap-2">
        {opponents.map((opp: SeatDisplayData) => (
          <PlayerSeat
            key={opp.seatIndex}
            player={opp}
            isActiveTurn={currentTurnSeat === opp.seatIndex}
            isDealer={dealerSeat === opp.seatIndex}
            isWinner={winnerSeats.includes(opp.seatIndex)}
            showAllCards={showAllCards}
            hideOpponentStack={hideOpponentStacks}
            bigBlind={bigBlind}
            winningCardCodes={winningCardCodes}
            tableTalk={tableTalks[opp.seatIndex] ?? null}
            canPeekCard={canPeekBotCard}
            onPeekCard={onPeekBotCard}
            dealtCardCount={dealtCardCounts ? dealtCardCounts[opp.seatIndex] ?? 2 : 2}
            hideActionState={revealedSeats ? !revealedSeats[opp.seatIndex] : false}
            compact={opponents.length >= 4}
          />
        ))}
      </div>

      <div className="relative z-10 my-1 flex items-center justify-center">
        <CommunityCards
          boardCards={boardCards}
          pot={pot}
          bigBlind={bigBlind}
          street={street}
          winningCardCodes={winningCardCodes}
          sidePots={sidePots}
          statusBannerTH={statusBannerTH}
        />
      </div>

      {hero && (
        <div className="relative z-10 flex items-end justify-center pb-1">
          <PlayerSeat
            player={hero}
            isActiveTurn={currentTurnSeat === hero.seatIndex}
            isDealer={dealerSeat === hero.seatIndex}
            isWinner={winnerSeats.includes(hero.seatIndex)}
            showAllCards={showAllCards}
            bigBlind={bigBlind}
            winningCardCodes={winningCardCodes}
            tableTalk={tableTalks[hero.seatIndex] ?? null}
            dealtCardCount={dealtCardCounts ? dealtCardCounts[hero.seatIndex] ?? 2 : 2}
          />
        </div>
      )}
    </div>
  );
};

export default PokerTable;
