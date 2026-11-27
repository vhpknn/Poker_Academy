import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Flame,
  Shuffle,
  Coins,
  History,
  Sparkles,
  BookOpen,
  Shield,
} from 'lucide-react';
import type { Card, GameVariant } from '../types/poker';
import {
  computeLiveSpotMath,
  evaluatePlayerHandTH,
  buildShowdownSummary,
} from '../core/liveSpotMath';
import { useGameStore } from '../store/useGameStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { PokerTable } from '../components/table/PokerTable';
import { useTableChoreographer, type DealSpeedMode } from '../components/table/useTableChoreographer';
import type { SeatDisplayData, TableTalkBubbleData } from '../components/table/PlayerSeat';
import type { SidePotDisplay } from '../components/table/CommunityCards';
import { ActionControls, type PlayerActionKind } from '../components/controls/ActionControls';
import { CoachBanner } from '../components/coach/CoachBanner';
import { EquityMeter } from '../components/coach/EquityMeter';
import { LiveActionFeed } from '../components/coach/LiveActionFeed';
import { HoverTooltip } from '../components/common/HoverTooltip';
import { RangeChart13x13 } from '../components/pro-tools/RangeChart13x13';
import { RoguelikePerkModal, type PerkChoiceItem } from '../components/pro-tools/RoguelikePerkModal';
import { HandReplayerModal } from '../components/pro-tools/HandReplayerModal';
import { AILeakReviewerModal } from '../components/pro-tools/AILeakReviewerModal';
import { HandRankCheatSheet } from '../components/coach/HandRankCheatSheet';

function toCardCodeStr(c: Card | string | undefined): string {
  if (!c) return '';
  if (typeof c === 'string') return c;
  if ('code' in c && typeof (c as unknown as { code?: string }).code === 'string') {
    return (c as unknown as { code: string }).code;
  }
  const rMap: Record<number, string> = { 10: 'T', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const rNum = Number(c.rank);
  const rChar = rMap[rNum] ?? String(c.rank);
  return `${rChar}${c.suit}`;
}

export const SimulatorPage: React.FC = () => {
  const game = useGameStore() as unknown as Record<string, unknown>;

  const [selectedVariant, setSelectedVariant] = useState<GameVariant>('cash');
  const [selectedBotLevel, setSelectedBotLevel] = useState<number>(3);
  const [seatCount, setSeatCount] = useState<number>(6);
  const [cheatOpen, setCheatOpen] = useState<boolean>(false);
  const [replayerOpen, setReplayerOpen] = useState<boolean>(false);
  const [leakModalOpen, setLeakModalOpen] = useState<boolean>(false);
  const [showSideRange, setShowSideRange] = useState<boolean>(false);

  const rawPlayers = Array.isArray(game.players) ? (game.players as Record<string, unknown>[]) : [];

  useEffect(() => {
    if (rawPlayers.length === 0 && typeof game.initTable === 'function') {
      (game.initTable as (cfg: Record<string, unknown>) => void)({
        variant: 'cash',
        botLevel: 3,
        numPlayers: 6,
      });
    }
  }, [rawPlayers.length, game.initTable]);

  const variant = ((game.variant as GameVariant | undefined) ?? selectedVariant) as GameVariant;
  const street = String(game.street ?? 'preflop');
  const pot = Number(game.pot ?? 0);
  const bigBlind = Math.max(1, Number(game.bigBlind ?? 20));
  const dealerSeat = Number(game.dealerSeat ?? 0);

  const rawSeatProp =
    game.currentTurnSeat ??
    game.activeSeat ??
    game.turnSeat ??
    game.actingSeat ??
    game.currentSeat ??
    game.activeSeatIndex;

  const rawIdxProp =
    game.currentTurnIndex ??
    game.activePlayerIndex ??
    game.currentPlayerIndex ??
    game.turnIndex;

  const flagTurnIdx = rawPlayers.findIndex((p: Record<string, unknown>) =>
    Boolean(p.isTurn ?? p.isActiveTurn ?? p.isCurrentTurn)
  );
  const heroRaw =
    rawPlayers.find((p: Record<string, unknown>, idx: number) => Boolean(p.isHero ?? idx === 0)) ??
    rawPlayers[0];
  const bannerText = typeof game.statusBannerTH === 'string' ? game.statusBannerTH : '';

  const currentTurnSeat: number | null =
    typeof rawSeatProp === 'number'
      ? rawPlayers.some((p: Record<string, unknown>, i: number) => Number(p.seatIndex ?? i) === rawSeatProp)
        ? rawSeatProp
        : Number(rawPlayers[rawSeatProp]?.seatIndex ?? rawSeatProp)
      : typeof rawIdxProp === 'number'
      ? Number(rawPlayers[rawIdxProp]?.seatIndex ?? rawIdxProp)
      : flagTurnIdx >= 0
      ? Number(rawPlayers[flagTurnIdx]?.seatIndex ?? flagTurnIdx)
      : bannerText.includes('Hero') && heroRaw
      ? Number(heroRaw.seatIndex ?? 0)
      : null;

  const boardCards = Array.isArray(game.boardCards) ? (game.boardCards as Card[]) : [];
  const winningCardCodes = Array.isArray(game.winningCardCodes)
    ? (game.winningCardCodes as string[])
    : [];

  const showdownAwards = Array.isArray(game.showdownAwards)
    ? (game.showdownAwards as Array<Record<string, unknown>>)
    : [];
  const winnerSeats: number[] = Array.isArray(game.winnerSeats)
    ? (game.winnerSeats as number[])
    : showdownAwards
        .map((a) => Number(a.seatIndex ?? a.winnerSeat ?? -1))
        .filter((idx: number) => idx >= 0);

  const sidePots: SidePotDisplay[] = Array.isArray(game.sidePots)
    ? (game.sidePots as Array<Record<string, unknown>>).map((sp) => ({
        amount: Number(sp.amount ?? 0),
        label: typeof sp.label === 'string' ? sp.label : undefined,
      }))
    : [];

  const players: SeatDisplayData[] = rawPlayers.map((p: Record<string, unknown>, idx: number) => ({
    seatIndex: Number(p.seatIndex ?? idx),
    name: String(p.name ?? (idx === 0 ? 'Hero (คุณ)' : `Bot ${idx}`)),
    isHero: Boolean(p.isHero ?? idx === 0),
    stack: Number(p.stack ?? 0),
    betThisStreet: Number(p.betThisStreet ?? p.currentBet ?? 0),
    holeCards: Array.isArray(p.holeCards)
      ? (p.holeCards as Card[])
      : Array.isArray(p.cards)
      ? (p.cards as Card[])
      : [],
    folded: Boolean(p.folded ?? p.isFolded),
    allIn: Boolean(p.allIn ?? p.isAllIn),
    lastActionLabel: typeof p.lastActionLabel === 'string' ? p.lastActionLabel : typeof p.lastAction === 'string' ? p.lastAction : undefined,
    persona: typeof p.persona === 'string' ? p.persona : undefined,
    level: typeof p.level === 'number' ? p.level : undefined,
    positionLabel: typeof p.position === 'string' ? p.position : typeof p.positionLabel === 'string' ? p.positionLabel : undefined,
    vpipPct: typeof p.vpipPct === 'number' ? p.vpipPct : undefined,
    pfrPct: typeof p.pfrPct === 'number' ? p.pfrPct : undefined,
    revealedCardIndices: Array.isArray(p.revealedCardIndices)
      ? (p.revealedCardIndices as number[])
      : [],
    handSummaryTH: typeof p.handSummaryTH === 'string' ? p.handSummaryTH : undefined,
  }));

  const hero = players.find((p: SeatDisplayData) => p.isHero) ?? players[0];
  const isIdle = street.toLowerCase() === 'idle';
  const isHandOver =
    street === 'showdown' ||
    street === 'complete' ||
    street === 'ended' ||
    Boolean(game.isHandComplete);
  const needsDeal = isIdle || isHandOver || rawPlayers.length === 0;
  const isHeroTurn = !needsDeal && hero !== undefined && currentTurnSeat === hero.seatIndex;

  const highestStreetBet = Math.max(
    Number(game.highestBet ?? game.currentBet ?? 0),
    ...players.map((p: SeatDisplayData) => Number(p.betThisStreet ?? 0))
  );
  const heroStreetBet = Number(hero?.betThisStreet ?? 0);
  const heroStack = Number(hero?.stack ?? 0);
  const callAmount = Math.max(0, Math.min(heroStack, highestStreetBet - heroStreetBet));
  const canCheck = callAmount === 0;
  const maxRaiseTo = heroStreetBet + heroStack;
  const minRaiseDelta = Math.max(bigBlind, Number(game.minRaise ?? bigBlind));
  const minRaiseTo = Math.min(maxRaiseTo, Math.max(bigBlind * 2, highestStreetBet + minRaiseDelta));

  const isRoguelike = Boolean(game.isRoguelikeRun);
  const runStage = Number(game.roguelikeStage ?? game.runStage ?? 1);
  const activePerks = Array.isArray(game.activePerks) ? (game.activePerks as string[]) : [];
  const peekCharges = Number(game.peekChargesThisHand ?? 0);
  const modifier = String(game.tableModifier ?? 'none');
  const hideOppStacks = modifier === 'blindfolded';

  const pendingPerks: PerkChoiceItem[] = Array.isArray(game.pendingPerkChoices)
    ? (game.pendingPerkChoices as PerkChoiceItem[])
    : Array.isArray(game.perkChoices)
    ? (game.perkChoices as PerkChoiceItem[])
    : [];

  const rawTalks = (game.tableTalks as Record<number, TableTalkBubbleData> | undefined) ?? {};

  const liveMath = useMemo(() => {
    const heroHole = (hero?.holeCards ?? []) as unknown[];
    const activeOpps = Math.max(
      1,
      players.filter((p: SeatDisplayData) => !p.isHero && !p.folded).length
    );

    return computeLiveSpotMath({
      heroCards: heroHole,
      boardCards: boardCards as unknown[],
      activeOpponents: activeOpps,
      position: hero?.positionLabel ?? 'BTN',
      pot,
      callAmount,
      heroStack,
      bigBlind,
      variant,
      iterations: 360,
    });
  }, [hero, players, boardCards, variant, callAmount, pot, bigBlind, heroStack]);

  const handleApplyTableConfig = (nextVariant: GameVariant, nextLvl: number, nextSeats: number) => {
    setSelectedVariant(nextVariant);
    setSelectedBotLevel(nextLvl);
    setSeatCount(nextSeats);

    if (typeof game.initTable === 'function') {
      (game.initTable as (cfg: Record<string, unknown>) => void)({
        variant: nextVariant,
        botLevel: nextLvl,
        numPlayers: nextSeats,
        playerCount: nextSeats,
        seatCount: nextSeats,
        maxPlayers: nextSeats,
        botCount: Math.max(1, nextSeats - 1),
      });
    }

    const storeApi = useGameStore as unknown as {
      getState?: () => Record<string, unknown>;
      setState?: (
        updater:
          | Record<string, unknown>
          | ((prev: Record<string, unknown>) => Record<string, unknown>)
      ) => void;
    };

    if (typeof storeApi.getState === 'function' && typeof storeApi.setState === 'function') {
      const st = storeApi.getState();
      const currentList = Array.isArray(st.players)
        ? (st.players as Array<Record<string, unknown>>)
        : [];

      if (currentList.length > nextSeats) {
        const heroObj =
          currentList.find((p, i) => Boolean(p.isHero ?? i === 0)) ?? currentList[0];
        const botObjs = currentList
          .filter((p) => p !== heroObj)
          .slice(0, Math.max(1, nextSeats - 1));

        const posLabels =
          nextSeats === 2
            ? ['BTN', 'BB']
            : nextSeats === 4
            ? ['BTN', 'SB', 'BB', 'UTG']
            : ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'];

        const trimmed = [heroObj, ...botObjs].map((p, idx) => ({
          ...p,
          seatIndex: idx,
          position: posLabels[idx] ?? 'MP',
          positionLabel: posLabels[idx] ?? 'MP',
        }));

        storeApi.setState({
          players: trimmed,
          dealerSeat: 0,
          street: 'idle',
          pot: 0,
          boardCards: [],
          statusBannerTH: `ตั้งค่าโต๊ะ ${nextSeats} คนเรียบร้อย!`,
        });

        const fresh = storeApi.getState();
        const dealFn =
          fresh.dealNewHand ?? fresh.startNewHand ?? fresh.dealHand ?? fresh.nextHand;
        if (typeof dealFn === 'function') {
          (dealFn as () => void)();
        }
      }
    }
  };

  const handleHeroAction = (act: PlayerActionKind, raiseTo?: number) => {
    const storeApi = useGameStore as unknown as {
      getState?: () => Record<string, unknown>;
    };
    const getSnap = () => {
      const s = storeApi.getState ? storeApi.getState() : game;
      return `${String(s.street)}-${String(s.pot)}-${String(s.statusBannerTH)}`;
    };

    let actFn =
      game.handlePlayerAction ??
      game.playerAction ??
      game.heroAction ??
      game.submitHeroAction ??
      game.submitAction ??
      game.applyPlayerAction ??
      game.applyAction ??
      game.executeAction ??
      game.takeAction ??
      game.handleAction ??
      game.performAction ??
      game.act;

    if (typeof actFn !== 'function') {
      const foundKey = Object.keys(game).find(
        (k: string) => /action/i.test(k) && typeof game[k] === 'function'
      );
      if (foundKey) actFn = game[foundKey];
    }

    if (typeof actFn !== 'function') return;

    const invoke = actFn as (...args: unknown[]) => void;
    const before = getSnap();

    if (act === 'all_in') {
      invoke('all_in', maxRaiseTo);
      if (getSnap() === before) invoke('all-in', maxRaiseTo);
      if (getSnap() === before) {
        invoke(maxRaiseTo > highestStreetBet ? 'raise' : 'call', maxRaiseTo);
      }
      return;
    }

    invoke(act, raiseTo);
    if (getSnap() === before && act === 'raise' && highestStreetBet === 0) {
      invoke('bet', raiseTo);
    }
    if (getSnap() === before) {
      invoke({ type: act, action: act, amount: raiseTo });
    }
  };

  const rawSettings = useSettingsStore() as unknown as Record<string, unknown>;
  const settingsToggles = (rawSettings.toggles as Record<string, boolean> | undefined) ?? {};
  const showShowdownHands = settingsToggles.showShowdownHands !== false;
  const dealSpeed = ((rawSettings.dealSpeed as DealSpeedMode | undefined) ??
    'normal') as DealSpeedMode;
  const stepDelaySec =
    typeof rawSettings.stepDelaySec === 'number' ? rawSettings.stepDelaySec : 1.5;

  const showdownInfo = useMemo(() => {
    if (!isHandOver || isIdle || players.length === 0) return null;
    return buildShowdownSummary(
      players.map((p: SeatDisplayData) => ({
        seatIndex: p.seatIndex,
        name: p.name,
        positionLabel: p.positionLabel,
        folded: Boolean(p.folded),
        holeCards: (p.holeCards ?? []) as unknown[],
      })),
      boardCards as unknown[],
      variant
    );
  }, [isHandOver, isIdle, players, boardCards, variant]);

  const effectiveWinners =
    showdownInfo && showdownInfo.winnerSeats.length > 0
      ? showdownInfo.winnerSeats
      : winnerSeats;

  const effectiveWinCards =
    showdownInfo && showdownInfo.winningCardCodes.length > 0
      ? showdownInfo.winningCardCodes
      : winningCardCodes;

  const effectiveBannerTH =
    isHandOver && !isIdle && showShowdownHands && showdownInfo
      ? showdownInfo.bannerTH
      : typeof game.statusBannerTH === 'string'
      ? game.statusBannerTH
      : undefined;

  const choreo = useTableChoreographer({
    players,
    boardCards,
    street,
    pot,
    bigBlind,
    dealerSeat,
    actualTurnSeat: currentTurnSeat,
    rawStatusBannerTH: effectiveBannerTH,
    showdownLogsTH: showdownInfo?.seatDetailLogsTH ?? [],
    winnerSeats: effectiveWinners,
    dealSpeed,
    stepDelaySec,
  });

  const displayedBoard = boardCards.slice(0, choreo.visibleBoardCount);

  const enrichedPlayers: SeatDisplayData[] = useMemo(() => {
    return players.map((p: SeatDisplayData) => {
      const liveEval = p.isHero
        ? evaluatePlayerHandTH(
            (p.holeCards ?? []) as unknown[],
            displayedBoard as unknown[],
            p.positionLabel ?? '',
            variant
          )
        : null;

      return {
        ...p,
        liveHandLabelTH: liveEval?.heroLiveBadgeTH,
        showdownBadgeTH: showdownInfo?.seatBadgesTH[p.seatIndex],
      };
    });
  }, [players, displayedBoard, variant, showdownInfo]);

  return (
    <div className="max-w-[1600px] mx-auto lg:h-full px-2.5 py-2 flex flex-col gap-2 text-slate-900 dark:text-slate-100">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <HoverTooltip termKey="VARIANT_SELECT">
            <select
              value={selectedVariant}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleApplyTableConfig(e.target.value as GameVariant, selectedBotLevel, seatCount)
              }
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              <option value="cash">💵 Cash Game</option>
              <option value="tournament">🏆 Tournament (Sit & Go)</option>
              <option value="short_deck">⚡ Short Deck (6+)</option>
            </select>
          </HoverTooltip>

          <HoverTooltip termKey="BOT_LV_SELECT">
            <select
              value={selectedBotLevel}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleApplyTableConfig(selectedVariant, Number(e.target.value), seatCount)
              }
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv: number) => (
                <option key={lv} value={lv}>
                  🤖 บอท Lv.{lv}{' '}
                  {lv <= 2
                    ? '(Rookie)'
                    : lv <= 4
                    ? '(Amateur)'
                    : lv <= 6
                    ? '(Regular)'
                    : lv <= 8
                    ? '(Shark)'
                    : '(GTO Boss)'}
                </option>
              ))}
            </select>
          </HoverTooltip>

          <HoverTooltip termKey="SEAT_COUNT_SELECT">
            <select
              value={seatCount}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                handleApplyTableConfig(selectedVariant, selectedBotLevel, Number(e.target.value))
              }
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              <option value={2}>Heads-Up (2 คน)</option>
              <option value={4}>4-Max (4 คน)</option>
              <option value={6}>6-Max (6 คน)</option>
            </select>
          </HoverTooltip>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <HoverTooltip termKey="ROGUELIKE">
            <button
              type="button"
              onClick={() => {
                if (typeof game.startPokerRun === 'function') {
                  (game.startPokerRun as () => void)();
                }
              }}
              className={[
                'inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition',
                isRoguelike
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-purple-600 hover:bg-purple-500 text-white',
              ].join(' ')}
            >
              <Flame className="w-3.5 h-3.5" />
              {isRoguelike ? `Tower Lv.${runStage}/10` : 'ไต่หอคอย Roguelike'}
            </button>
          </HoverTooltip>

          {typeof game.generateDynamicScenario === 'function' && (
            <HoverTooltip termKey="SCENARIO">
              <button
                type="button"
                onClick={() => (game.generateDynamicScenario as () => void)()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-xs font-bold transition"
              >
                <Shuffle className="w-3.5 h-3.5" /> สุ่มโจทย์ด่วน
              </button>
            </HoverTooltip>
          )}

          <HoverTooltip termKey="CHEAT_SHEET_BTN">
            <button
              type="button"
              onClick={() => setCheatOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-500" /> โพยไพ่
            </button>
          </HoverTooltip>

          <HoverTooltip termKey="REPLAYER_BTN">
            <button
              type="button"
              onClick={() => setReplayerOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              <History className="w-3.5 h-3.5 text-indigo-500" /> ย้อนหลัง
            </button>
          </HoverTooltip>

          <HoverTooltip termKey="LEAK_AI_BTN">
            <button
              type="button"
              onClick={() => setLeakModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 text-xs font-extrabold"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI วิเคราะห์จุดรั่ว
            </button>
          </HoverTooltip>
        </div>
      </div>

      {isRoguelike && activePerks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
          <span className="font-extrabold text-amber-500 inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5" /> บัฟที่ถืออยู่:
          </span>
          {activePerks.map((pk: string) => (
            <span
              key={pk}
              className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-200 font-bold"
            >
              {pk}
            </span>
          ))}
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-2 min-h-0 h-full">
          <PokerTable
            className="flex-1 min-h-0"
            players={enrichedPlayers}
            boardCards={displayedBoard}
            pot={pot}
            bigBlind={bigBlind}
            street={street}
            dealerSeat={dealerSeat}
            currentTurnSeat={choreo.visualTurnSeat ?? currentTurnSeat}
            winnerSeats={choreo.isAnimating ? [] : effectiveWinners}
            winningCardCodes={choreo.isAnimating ? [] : effectiveWinCards}
            sidePots={sidePots}
            statusBannerTH={choreo.liveStatusTH ?? effectiveBannerTH}
            showAllCards={isHandOver && !isIdle && !choreo.isAnimating}
            hideOpponentStacks={hideOppStacks}
            tableTalks={rawTalks}
            canPeekBotCard={peekCharges > 0 && !needsDeal && !choreo.isAnimating}
            onPeekBotCard={(seatIdx: number) => {
              const peekFn = game.usePeekBotCardPerk ?? game.peekBotCard;
              if (typeof peekFn === 'function') {
                (peekFn as (s: number) => void)(seatIdx);
              }
            }}
            dealtCardCounts={choreo.dealtCardCounts}
            revealedSeats={choreo.revealedSeats}
          />

          {needsDeal ? (
            <div className="shrink-0 flex flex-wrap items-center justify-center gap-3 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow">
              <button
                type="button"
                onClick={() => {
                  const dealFn =
                    game.dealNewHand ??
                    game.startNewHand ??
                    game.dealHand ??
                    game.nextHand;
                  if (typeof dealFn === 'function') {
                    (dealFn as () => void)();
                  }
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition animate-pulse"
              >
                <Play className="w-4 h-4" />
                {isIdle ? 'แจกไพ่เริ่มเกม (Deal New Hand)' : 'แจกไพ่ตาถัดไป (Deal Next Hand)'}
              </button>

              {heroStack < bigBlind * 5 && (
                <button
                  type="button"
                  onClick={() => {
                    const rebuyFn = game.rebuyHeroCash ?? game.rebuyHero ?? game.rebuy;
                    if (typeof rebuyFn === 'function') {
                      (rebuyFn as () => void)();
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm inline-flex items-center gap-1.5"
                >
                  <Coins className="w-4 h-4" /> เติมชิปเริ่มต้นใหม่ (Rebuy 100 BB)
                </button>
              )}
            </div>
          ) : (
            <ActionControls
              className="shrink-0"
              disabled={!isHeroTurn || choreo.isAnimating}
              canCheck={canCheck}
              callAmount={callAmount}
              minRaiseTo={minRaiseTo}
              maxRaiseTo={maxRaiseTo}
              pot={pot}
              bigBlind={bigBlind}
              isBlunderToFold={liveMath.isBlunderToFold}
              isBlunderToCall={liveMath.isBlunderToCall}
              onAction={handleHeroAction}
            />
          )}
        </div>

        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-2.5 min-h-0 lg:overflow-y-auto pr-0.5">
          <CoachBanner
            signal={liveMath.signal}
            recommendedAction={liveMath.recommendedAction}
            headlineTH={liveMath.headlineTH}
            reasonTH={liveMath.reasonTH}
            strategyTag={liveMath.strategyTag}
            isBlunderRisk={liveMath.isBlunderToCall}
            spotContext={{
              heroCards: (hero?.holeCards ?? []).map(toCardCodeStr),
              boardCards: boardCards.map(toCardCodeStr),
              street,
              position: hero?.positionLabel ?? 'BTN',
              equityPct: liveMath.equityPct,
              potOddsPct: liveMath.potOddsPct,
              evBB: liveMath.evBB,
              variant,
            }}
          />

          <EquityMeter
            equityPct={liveMath.equityPct}
            tiePct={liveMath.tiePct}
            potOddsPct={liveMath.potOddsPct}
            evBB={liveMath.evBB}
            spr={liveMath.spr}
          />

          <div className="shrink-0 space-y-2">
            <button
              type="button"
              onClick={() => setShowSideRange((v: boolean) => !v)}
              className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-extrabold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {showSideRange ? 'ซ่อนตาราง Pre-Flop 13x13' : '📊 เปิดดูตาราง Pre-Flop 13x13 ข้างโต๊ะ'}
            </button>
            {showSideRange && <RangeChart13x13 compact />}
          </div>

          <LiveActionFeed
            className="flex-1"
            logs={choreo.actionLogs}
            isAnimating={choreo.isAnimating}
            onSkipAnimation={choreo.skipAnimation}
          />
        </div>
      </div>

      <RoguelikePerkModal
        isOpen={pendingPerks.length > 0}
        stageNumber={runStage + 1}
        choices={pendingPerks}
        onSelectPerk={(perkId: string) => {
          if (typeof game.selectPerk === 'function') {
            (game.selectPerk as (id: string) => void)(perkId);
          }
        }}
      />

      <HandRankCheatSheet
        isOpen={cheatOpen}
        onClose={() => setCheatOpen(false)}
        variant={variant}
      />

      <HandReplayerModal isOpen={replayerOpen} onClose={() => setReplayerOpen(false)} />

      <AILeakReviewerModal isOpen={leakModalOpen} onClose={() => setLeakModalOpen(false)} />
    </div>
  );
};

export default SimulatorPage;
