// Path: POKER_ACADEMY/src/store/useGameStore.ts

import { create } from 'zustand';
import * as DeckCore from '../core/deck';
import * as EvaluatorCore from '../core/evaluator';
import * as EquityCore from '../core/equityCalculator';
import * as BotCore from '../core/botEngine';
import * as CoachCore from '../core/coachEngine';
import * as SoundCore from '../core/soundEngine';
import {
  generateBotTableTalk,
} from '../services/openRouterService';
import { TableTalkPromptInput, normalizeCardToCode } from '../services/aiPrompts';
import { getDealDelayMs, useSettingsStore } from './useSettingsStore';
import { HandActionLogItem, useProfileStore } from './useProfileStore';

export type TableVariant = 'cash' | 'tournament' | 'short_deck';
export type StreetPhase = 'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';
export type TableModifier = 'none' | 'turbo_blinds' | 'blindfolded_stacks' | 'deep_ante';
export type PlayerActionType = 'fold' | 'check' | 'call' | 'raise' | 'all_in';
export type BotPersonaType = 'Rookie' | 'ABC' | 'Rock' | 'Calling Station' | 'Maniac' | 'Shark' | 'GTO';

export interface TableCard {
  rank: string;
  suit: 's' | 'h' | 'd' | 'c';
  code: string;
}

export interface SeatPlayer {
  seatIndex: number;
  id: string;
  name: string;
  isHero: boolean;
  persona: BotPersonaType;
  level: number;
  stack: number;
  holeCards: TableCard[];
  betThisStreet: number;
  totalCommitted: number;
  folded: boolean;
  isAllIn: boolean;
  isEliminated: boolean;
  positionLabel: string;
  lastActionLabel?: string;
  revealedCardIndex?: number | null;
  // Pro HUD Stats for Bots
  vpip: number;
  pfr: number;
  handsObserved: number;
}

export interface SidePotSlice {
  id: string;
  label: string;
  amount: number;
  eligibleSeatIndices: number[];
}

export interface LiveCoachGuidance {
  signal: 'green' | 'yellow' | 'red';
  recommendedAction: 'fold' | 'check' | 'call' | 'raise';
  recommendedSizing?: number;
  strategyTag: string;
  headlineTH: string;
  reasonTH: string;
  handNameDual: string;
  winEquity: number;
  potOdds: number;
  expectedValue: number;
  spr: number;
  guardrailWarningTH?: string;
}

export interface RoguelikePerkCard {
  id: string;
  nameEN: string;
  nameTH: string;
  descriptionTH: string;
  badge: string;
}

export interface TableTalkBubble {
  seatIndex: number;
  botName: string;
  text: string;
  mood: 'confident' | 'taunt' | 'surprised' | 'respect';
  expiresAt: number;
}

export interface ShowdownPotAward {
  potLabel: string;
  amount: number;
  winnerNames: string[];
  winningHandName: string;
}

export interface GameStoreState {
  variant: TableVariant;
  botLevel: number;
  seatCount: number;
  smallBlind: number;
  bigBlind: number;
  ante: number;
  handNumber: number;
  dealerSeat: number;
  activeSeat: number;
  street: StreetPhase;
  pot: number;
  sidePots: SidePotSlice[];
  currentBet: number;
  minRaiseTo: number;
  lastAggressorSeat: number | null;

  deck: TableCard[];
  boardCards: TableCard[];
  players: SeatPlayer[];
  actedSeatsThisStreet: number[];
  actionLog: HandActionLogItem[];
  heroStartStackThisHand: number;
  heroDidVPIPThisHand: boolean;
  heroDidPFRThisHand: boolean;

  // Live Math, Highlights & Coach
  liveCoach: LiveCoachGuidance;
  winningCardCodes: string[];
  showdownAwards: ShowdownPotAward[];
  statusBannerTH: string;
  isBotThinking: boolean;

  // Roguelike Mode ("The Poker Run") & Modifiers
  isRoguelikeRun: boolean;
  runStage: number;
  activePerks: RoguelikePerkCard[];
  pendingPerkChoices: RoguelikePerkCard[];
  isPerkModalOpen: boolean;
  peekUsesRemaining: number;
  insuranceAvailableThisStage: boolean;
  blindFreezeHandsLeft: number;
  tableModifier: TableModifier;

  // Non-blocking AI Table Talk
  tableTalks: Record<number, TableTalkBubble>;

  // Core Table Actions
  initTable: (config?: {
    variant?: TableVariant;
    botLevel?: number;
    seatCount?: number;
    tableModifier?: TableModifier;
    isRoguelikeRun?: boolean;
  }) => void;
  startNewHand: () => void;
  handlePlayerAction: (action: PlayerActionType, raiseToAmount?: number) => void;
  rebuyHeroCashStack: () => void;
  setVariant: (variant: TableVariant) => void;
  setBotLevel: (level: number) => void;
  setTableModifier: (modifier: TableModifier) => void;

  // Roguelike & Scenario Actions
  startPokerRun: () => void;
  advancePokerRunStage: () => void;
  selectPerk: (perkId: string) => void;
  usePeekBotCardPerk: (targetSeatIndex?: number) => void;
  generateDynamicScenario: (
    scenarioType?: 'short_stack_push' | 'flush_draw_turn' | 'river_bluff_catch' | 'random'
  ) => void;

  // Table Talk Helpers
  triggerBotTableTalk: (
    seatIndex: number,
    event: TableTalkPromptInput['triggerEvent']
  ) => void;
  clearExpiredTableTalks: () => void;
}

const ALL_PERKS_POOL: RoguelikePerkCard[] = [
  {
    id: 'eagle_eye',
    nameEN: 'Eagle Eye',
    nameTH: 'ตาทิพย์ส่องไพ่บอท',
    descriptionTH: 'กดเปิดดูไพ่ในมือของบอทที่ยังอยู่ในเกมได้ 1 ใบ (1 ครั้งต่อด่าน)',
    badge: 'VISION',
  },
  {
    id: 'all_in_shield',
    nameEN: 'Chip Insurance',
    nameTH: 'เกราะประกันภัยหน้าตัก',
    descriptionTH: 'หากแพ้จนชิปหมดหน้าตักครั้งแรกของด่าน ระบบคืนชิปฉุกเฉินให้ 25% ทันที',
    badge: 'DEFENSE',
  },
  {
    id: 'pot_sweetener',
    nameEN: 'High Roller Bonus',
    nameTH: 'โบนัสผู้ชนะกองใหญ่',
    descriptionTH: 'ทุกครั้งที่คุณชนะกองกลางขนาดตั้งแต่ 10 BB ขึ้นไป รับโบนัสพิเศษเพิ่ม +2 BB',
    badge: 'ECONOMY',
  },
  {
    id: 'blind_freeze',
    nameEN: 'Blind Freezer',
    nameTH: 'หยุดเวลาค่าต๋ง',
    descriptionTH: 'ตรึงระดับค่า Small/Big Blind ไม่ให้พุ่งขึ้นเป็นเวลา 4 มือติดต่อกัน',
    badge: 'CONTROL',
  },
  {
    id: 'bounty_hunter',
    nameEN: 'Bounty Hunter',
    nameTH: 'นักล่าค่าหัวบอท',
    descriptionTH: 'ทุกครั้งที่ทำให้บอทชิปหมดตูด (Eliminate) รับเงินรางวัลค่าหัวทันที +8 BB',
    badge: 'BOUNTY',
  },
];

const BOT_PROFILES_BY_LEVEL: Array<{
  minLv: number;
  maxLv: number;
  personas: BotPersonaType[];
  names: string[];
  vpipRange: [number, number];
  pfrRange: [number, number];
}> = [
  {
    minLv: 1,
    maxLv: 2,
    personas: ['Rookie', 'Calling Station'],
    names: ['Rookie Ben', 'Sunny Call', 'Lucky Tim', 'Casual Mia', 'Friendly Dan'],
    vpipRange: [44, 58],
    pfrRange: [4, 10],
  },
  {
    minLv: 3,
    maxLv: 4,
    personas: ['ABC', 'Rock'],
    names: ['ABC Hannah', 'Solid Ken', 'Bookworm Leo', 'Steady Nina', 'Patient Roy'],
    vpipRange: [20, 26],
    pfrRange: [13, 18],
  },
  {
    minLv: 5,
    maxLv: 6,
    personas: ['Rock', 'Calling Station', 'Maniac'],
    names: ['Iron Rock', 'Sticky Pete', 'Wild Max', 'nit-picker', 'Turbo Zoe'],
    vpipRange: [16, 46],
    pfrRange: [12, 34],
  },
  {
    minLv: 7,
    maxLv: 8,
    personas: ['Shark', 'Maniac', 'ABC'],
    names: ['Shark Viktor', 'Bluff Queen', 'Apex Raven', 'Cold-Blood Kai', 'Vegas Aria'],
    vpipRange: [23, 30],
    pfrRange: [19, 26],
  },
  {
    minLv: 9,
    maxLv: 10,
    personas: ['GTO', 'Shark'],
    names: ['GTO Titan', 'Solver Omega', 'Final Boss Zero', 'Nexus GTO', 'Grandmaster X'],
    vpipRange: [24, 27],
    pfrRange: [20, 24],
  },
];

let botTurnTimeoutId: ReturnType<typeof globalThis.setTimeout> | null = null;
let equityDebounceId: ReturnType<typeof globalThis.setTimeout> | null = null;

function clearBotTimer(): void {
  if (botTurnTimeoutId !== null) {
    globalThis.clearTimeout(botTurnTimeoutId);
    botTurnTimeoutId = null;
  }
}

/**
 * เชื่อมระบบเสียงจาก src/core/soundEngine.ts อย่างปลอดภัย
 */
function triggerTableSound(effect: 'deal' | 'chip' | 'check' | 'fold' | 'win' | 'alert'): void {
  const { soundEnabled } = useSettingsStore.getState();
  if (!soundEnabled) return;

  try {
    const mod = SoundCore as Record<string, unknown>;
    if (typeof mod.playSound === 'function') {
      (mod.playSound as (t: string) => void)(effect);
      return;
    }
    if (mod.soundEngine && typeof (mod.soundEngine as Record<string, unknown>).play === 'function') {
      ((mod.soundEngine as Record<string, unknown>).play as (t: string) => void)(effect);
      return;
    }
  } catch {
    // ข้ามเสียงหากเบราว์เซอร์ยังไม่ปลดล็อก AudioContext
  }
}

function toTableCard(raw: unknown): TableCard {
  const code = normalizeCardToCode(raw);
  const rank = code.slice(0, -1) || 'A';
  const suitRaw = code.slice(-1).toLowerCase();
  const suit: 's' | 'h' | 'd' | 'c' =
    suitRaw === 'h' || suitRaw === 'd' || suitRaw === 'c' ? suitRaw : 's';
  return { rank, suit, code: `${rank}${suit}` };
}

function buildFreshShuffledDeck(variant: TableVariant): TableCard[] {
  try {
    const mod = DeckCore as Record<string, unknown>;
    if (typeof mod.createDeck === 'function' && typeof mod.shuffleDeck === 'function') {
      const rawDeck = (mod.createDeck as (v: TableVariant) => unknown[])(variant);
      const shuffled = (mod.shuffleDeck as (d: unknown[]) => unknown[])(rawDeck);
      if (Array.isArray(shuffled) && shuffled.length >= 36) {
        return shuffled.map(toTableCard);
      }
    }
  } catch {
    // Fallback deck builder below
  }

  const ranks =
    variant === 'short_deck'
      ? ['6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']
      : ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
  const suits: Array<'s' | 'h' | 'd' | 'c'> = ['s', 'h', 'd', 'c'];
  const cards: TableCard[] = [];
  for (const r of ranks) {
    for (const s of suits) {
      cards.push({ rank: r, suit: s, code: `${r}${s}` });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const RANK_NUM: Record<string, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

interface NormalizedEval {
  score: number;
  nameDual: string;
  bestCodes: string[];
}

function evaluateCardsSafe(cards: TableCard[], variant: TableVariant): NormalizedEval {
  if (cards.length < 5) {
    if (cards.length >= 2 && cards[0].rank === cards[1].rank) {
      return {
        score: 200 + (RANK_NUM[cards[0].rank] ?? 10),
        nameDual: `Pocket Pair (${cards[0].rank}${cards[1].rank}) / ไพ่คู่ในมือ`,
        bestCodes: [cards[0].code, cards[1].code],
      };
    }
    return {
      score: 100 + Math.max(...cards.map((c) => RANK_NUM[c.rank] ?? 8)),
      nameDual: 'High Card / ไพ่สูง',
      bestCodes: cards.slice(0, 2).map((c) => c.code),
    };
  }

  try {
    const mod = EvaluatorCore as Record<string, unknown>;
    if (typeof mod.evaluateHand === 'function') {
      const res = (mod.evaluateHand as (c: unknown[], v: TableVariant) => Record<string, unknown>)(
        cards,
        variant
      );
      if (res && typeof res.score === 'number') {
        const nameEN = String(res.nameEN ?? res.name ?? res.categoryName ?? 'Made Hand');
        const nameTH = res.nameTH ? ` / ${String(res.nameTH)}` : '';
        const rawBest = Array.isArray(res.bestCards)
          ? res.bestCards
          : Array.isArray(res.winningCards)
            ? res.winningCards
            : cards.slice(0, 5);
        return {
          score: res.score,
          nameDual: `${nameEN}${nameTH}`,
          bestCodes: rawBest.map(normalizeCardToCode),
        };
      }
    }
  } catch {
    // Fallback deterministic 5-of-7 evaluator
  }

  return fallbackEvaluate5Of7(cards, variant);
}

function fallbackEvaluate5Of7(cards: TableCard[], variant: TableVariant): NormalizedEval {
  const combos: TableCard[][] = [];
  const n = cards.length;
  const pick = (start: number, acc: TableCard[]) => {
    if (acc.length === 5) {
      combos.push(acc);
      return;
    }
    for (let i = start; i < n; i++) {
      pick(i + 1, [...acc, cards[i]]);
    }
  };
  pick(0, []);

  let best: NormalizedEval = { score: 0, nameDual: 'High Card / ไพ่สูง', bestCodes: [] };
  for (const five of combos) {
    const cur = scoreFiveCards(five, variant);
    if (cur.score > best.score) best = cur;
  }
  return best;
}

function scoreFiveCards(five: TableCard[], variant: TableVariant): NormalizedEval {
  const vals = five.map((c) => RANK_NUM[c.rank] ?? 2).sort((a, b) => b - a);
  const isFlush = five.every((c) => c.suit === five[0].suit);

  const uniqueVals = Array.from(new Set(vals));
  let isStraight = false;
  let straightHigh = vals[0];

  if (uniqueVals.length === 5) {
    if (uniqueVals[0] - uniqueVals[4] === 4) {
      isStraight = true;
      straightHigh = uniqueVals[0];
    } else if (
      variant !== 'short_deck' &&
      uniqueVals[0] === 14 &&
      uniqueVals[1] === 5 &&
      uniqueVals[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    } else if (
      variant === 'short_deck' &&
      uniqueVals[0] === 14 &&
      uniqueVals[1] === 9 &&
      uniqueVals[4] === 6
    ) {
      isStraight = true;
      straightHigh = 9;
    }
  }

  const freq = new Map<number, number>();
  for (const v of vals) freq.set(v, (freq.get(v) ?? 0) + 1);
  const groups = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const tieBreaker = groups.reduce((acc, [val], idx) => acc + val * Math.pow(15, 4 - idx), 0);
  const codes = five.map((c) => c.code);

  const fullHouseRank = variant === 'short_deck' ? 6_000_000 : 7_000_000;
  const flushRank = variant === 'short_deck' ? 7_000_000 : 6_000_000;

  if (isFlush && isStraight) {
    return {
      score: 9_000_000 + straightHigh,
      nameDual: straightHigh === 14 ? 'Royal Flush / รอยัลฟลัช' : 'Straight Flush / สเตรทฟลัช',
      bestCodes: codes,
    };
  }
  if (groups[0][1] === 4) {
    return { score: 8_000_000 + tieBreaker, nameDual: 'Four of a Kind / ไพ่โฟร์', bestCodes: codes };
  }
  if (groups[0][1] === 3 && groups[1]?.[1] === 2) {
    return { score: fullHouseRank + tieBreaker, nameDual: 'Full House / ตองคู่', bestCodes: codes };
  }
  if (isFlush) {
    return { score: flushRank + tieBreaker, nameDual: 'Flush / สีเดียวกันเรียงดอก', bestCodes: codes };
  }
  if (isStraight) {
    return { score: 5_000_000 + straightHigh, nameDual: 'Straight / ไพ่เรียง', bestCodes: codes };
  }
  if (groups[0][1] === 3) {
    return { score: 4_000_000 + tieBreaker, nameDual: 'Three of a Kind / ไพ่ตอง', bestCodes: codes };
  }
  if (groups[0][1] === 2 && groups[1]?.[1] === 2) {
    return { score: 3_000_000 + tieBreaker, nameDual: 'Two Pair / สองคู่', bestCodes: codes };
  }
  if (groups[0][1] === 2) {
    const pairCards = five.filter((c) => (RANK_NUM[c.rank] ?? 0) === groups[0][0]).map((c) => c.code);
    return { score: 2_000_000 + tieBreaker, nameDual: 'One Pair / หนึ่งคู่', bestCodes: pairCards };
  }
  return { score: 1_000_000 + tieBreaker, nameDual: 'High Card / ไพ่สูง', bestCodes: [five[0].code] };
}

function computeFastEquity(
  heroCards: TableCard[],
  boardCards: TableCard[],
  opponentsCount: number,
  variant: TableVariant
): number {
  if (heroCards.length < 2) return 50;
  const opp = Math.max(1, opponentsCount);

  try {
    const mod = EquityCore as Record<string, unknown>;
    if (typeof mod.calculateEquity === 'function') {
      const res = (
        mod.calculateEquity as (
          h: unknown[],
          b: unknown[],
          o: number,
          v: TableVariant,
          iter?: number
        ) => unknown
      )(heroCards, boardCards, opp, variant, boardCards.length === 0 ? 160 : 280);

      if (typeof res === 'number') return Number(res.toFixed(1));
      if (res && typeof res === 'object') {
        const obj = res as Record<string, unknown>;
        const eq = Number(obj.equity ?? obj.totalEquity ?? obj.winEquity ?? obj.winPct ?? NaN);
        if (!Number.isNaN(eq)) return Number(eq.toFixed(1));
      }
    }
  } catch {
    // Fallback quick Monte Carlo
  }

  // Fast Lightweight Monte Carlo (200 iterations, < 4ms on mobile)
  const used = new Set([...heroCards, ...boardCards].map((c) => c.code));
  const fullDeck = buildFreshShuffledDeck(variant).filter((c) => !used.has(c.code));
  const neededBoard = Math.max(0, 5 - boardCards.length);
  const iterations = boardCards.length === 0 ? 140 : 220;
  let equityPoints = 0;

  for (let it = 0; it < iterations; it++) {
    for (let i = fullDeck.length - 1; i > fullDeck.length - 1 - (neededBoard + opp * 2) && i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fullDeck[i], fullDeck[j]] = [fullDeck[j], fullDeck[i]];
    }
    let cursor = fullDeck.length - 1;
    const simBoard = [...boardCards];
    for (let b = 0; b < neededBoard; b++) {
      simBoard.push(fullDeck[cursor--]);
    }
    const heroScore = evaluateCardsSafe([...heroCards, ...simBoard], variant).score;
    let bestOppScore = 0;
    for (let o = 0; o < opp; o++) {
      const oppHand = [fullDeck[cursor--], fullDeck[cursor--]];
      const s = evaluateCardsSafe([...oppHand, ...simBoard], variant).score;
      if (s > bestOppScore) bestOppScore = s;
    }
    if (heroScore > bestOppScore) equityPoints += 1;
    else if (heroScore === bestOppScore) equityPoints += 0.5;
  }

  return Number(((equityPoints / iterations) * 100).toFixed(1));
}

/**
 * Production Edge Case #1: คำนวณแยกกองหลัก (Main Pot) และกองรอง (Multi-Way Side Pots)
 * พร้อมคืนชิปส่วนเกินที่ไม่มีใครหน้าตักถึง (Uncalled Bet) กลับให้เจ้าของโดยอัตโนมัติ
 */
export function buildSidePotsAndReturnUncalled(players: SeatPlayer[]): {
  pots: SidePotSlice[];
  uncalledRefunds: Record<number, number>;
} {
  const contributors = players.filter((p) => p.totalCommitted > 0);
  const uncalledRefunds: Record<number, number> = {};
  if (contributors.length === 0) return { pots: [], uncalledRefunds };

  const committedMap = new Map<number, number>();
  for (const p of contributors) {
    committedMap.set(p.seatIndex, p.totalCommitted);
  }

  // ตรวจสอบกรณีมีคนลงเงินสูงสุดอยู่คนเดียวโดยคนอื่นหมอบหรือหน้าตักน้อยกว่า
  const sortedByCommit = [...contributors].sort((a, b) => b.totalCommitted - a.totalCommitted);
  if (sortedByCommit.length >= 2) {
    const top = sortedByCommit[0];
    const second = sortedByCommit[1];
    const excess = top.totalCommitted - second.totalCommitted;
    if (excess > 0 && !top.folded) {
      uncalledRefunds[top.seatIndex] = excess;
      committedMap.set(top.seatIndex, second.totalCommitted);
    }
  }

  const levels = Array.from(new Set(Array.from(committedMap.values()).filter((v) => v > 0))).sort(
    (a, b) => a - b
  );

  const pots: SidePotSlice[] = [];
  let prevLevel = 0;

  for (const level of levels) {
    const delta = level - prevLevel;
    if (delta <= 0) continue;

    let sliceAmount = 0;
    const eligible: number[] = [];

    for (const p of contributors) {
      const c = committedMap.get(p.seatIndex) ?? 0;
      if (c >= level) {
        sliceAmount += delta;
        if (!p.folded) {
          eligible.push(p.seatIndex);
        }
      }
    }

    if (sliceAmount > 0 && eligible.length > 0) {
      // รวมเข้ากับกองก่อนหน้าได้หากผู้มีสิทธิ์ชิงกองนี้เป็นกลุ่มเดียวกันเป๊ะ
      const lastPot = pots[pots.length - 1];
      const sameEligible =
        lastPot &&
        lastPot.eligibleSeatIndices.length === eligible.length &&
        lastPot.eligibleSeatIndices.every((s) => eligible.includes(s));

      if (sameEligible) {
        lastPot.amount += sliceAmount;
      } else {
        pots.push({
          id: `pot-${pots.length + 1}`,
          label: pots.length === 0 ? 'Main Pot' : `Side Pot #${pots.length}`,
          amount: sliceAmount,
          eligibleSeatIndices: eligible,
        });
      }
    }

    prevLevel = level;
  }

  return { pots, uncalledRefunds };
}

function assignPositionLabels(players: SeatPlayer[], dealerSeat: number): SeatPlayer[] {
  const alive = players.filter((p) => !p.isEliminated);
  const count = alive.length;
  if (count === 0) return players;

  const namesByCount: Record<number, string[]> = {
    2: ['BTN/SB', 'BB'],
    3: ['BTN', 'SB', 'BB'],
    4: ['BTN', 'SB', 'BB', 'UTG'],
    5: ['BTN', 'SB', 'BB', 'UTG', 'CO'],
    6: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'],
  };
  const labels = namesByCount[count] ?? ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'];

  let dealerIdxInAlive = alive.findIndex((p) => p.seatIndex === dealerSeat);
  if (dealerIdxInAlive === -1) dealerIdxInAlive = 0;

  const seatToLabel = new Map<number, string>();
  for (let offset = 0; offset < count; offset++) {
    const target = alive[(dealerIdxInAlive + offset) % count];
    seatToLabel.set(target.seatIndex, labels[offset] ?? `P${offset + 1}`);
  }

  return players.map((p) => ({
    ...p,
    positionLabel: seatToLabel.get(p.seatIndex) ?? 'OUT',
  }));
}

function buildLiveCoachFromState(
  players: SeatPlayer[],
  boardCards: TableCard[],
  pot: number,
  currentBet: number,
  bigBlind: number,
  variant: TableVariant,
  street: StreetPhase
): { guidance: LiveCoachGuidance; winningCodes: string[] } {
  const hero = players.find((p) => p.isHero);
  if (!hero || hero.holeCards.length < 2 || street === 'idle' || street === 'showdown') {
    return {
      guidance: {
        signal: 'yellow',
        recommendedAction: 'check',
        strategyTag: 'Ready to Deal',
        headlineTH: 'พร้อมเริ่มแจกไพ่ตาถัดไป',
        reasonTH: 'กดเริ่มแจกไพ่เพื่อประเมินหน้าไพ่และคำนวณโอกาสชนะแบบเรียลไทม์',
        handNameDual: 'Waiting / รอแจกไพ่',
        winEquity: 50,
        potOdds: 0,
        expectedValue: 0,
        spr: 10,
      },
      winningCodes: [],
    };
  }

  const activeOpponents = players.filter((p) => !p.isHero && !p.folded && !p.isEliminated).length;
  const callAmount = Math.max(0, Math.min(hero.stack, currentBet - hero.betThisStreet));
  const potOdds =
    callAmount > 0 ? Number(((callAmount / (pot + callAmount)) * 100).toFixed(1)) : 0;

  const evalResult = evaluateCardsSafe([...hero.holeCards, ...boardCards], variant);
  const winEquity = computeFastEquity(hero.holeCards, boardCards, activeOpponents, variant);
  const totalFuturePot = pot + callAmount;
  const expectedValue = Number(
    ((winEquity / 100) * totalFuturePot - callAmount).toFixed(1)
  );
  const spr = pot > 0 ? Number((hero.stack / pot).toFixed(1)) : 20;

  // ลองเรียก CoachCore จาก src/core/coachEngine.ts หากมีข้อมูลเสริม
  try {
    const mod = CoachCore as Record<string, unknown>;
    if (typeof mod.analyzeSpot === 'function') {
      (mod.analyzeSpot as (ctx: Record<string, unknown>) => unknown)({
        heroCards: hero.holeCards,
        boardCards,
        pot,
        callAmount,
        winEquity,
        potOdds,
        position: hero.positionLabel,
        street,
        variant,
      });
    }
  } catch {
    // ใช้ผลลัพธ์มาตรฐานด้านล่างร่วมด้วยเสมอ
  }

  const edge = winEquity - potOdds;
  let signal: 'green' | 'yellow' | 'red' = 'yellow';
  let recommendedAction: 'fold' | 'check' | 'call' | 'raise' = callAmount === 0 ? 'check' : 'call';
  let strategyTag = 'Pot Control';
  let headlineTH = '';
  let reasonTH = '';
  let guardrailWarningTH: string | undefined;

  const suggestedRaise = Math.min(
    hero.stack + hero.betThisStreet,
    Math.max(currentBet * 2, Math.round(currentBet + Math.max(bigBlind * 2.5, pot * 0.65)))
  );

  if (winEquity >= 64 || (callAmount === 0 && winEquity >= 58)) {
    signal = 'green';
    recommendedAction = 'raise';
    strategyTag = street === 'preflop' ? 'Value Open / 3-Bet' : 'Value Bet / C-Bet';
    headlineTH = `แนะนำเกทับ (Raise) — โอกาสชนะสูงถึง ${winEquity}%`;
    reasonTH = `ไพ่ของคุณ (${evalResult.nameDual}) เหนือกว่าคู่แข่งชัดเจน ค่าคาดหวังเป็นบวก (EV ${expectedValue >= 0 ? '+' : ''}${expectedValue}) ควรเกทับเพื่อสร้างกองกลาง`;
    if (winEquity >= 72) {
      guardrailWarningTH = `คุณถือไพ่แข็งแกร่งมาก (Win Equity ${winEquity}%) การกดหมอบ (Fold) ตอนนี้จะเป็นการทิ้งกำไรก้อนใหญ่!`;
    }
  } else if (callAmount === 0) {
    signal = 'yellow';
    recommendedAction = 'check';
    strategyTag = 'Free Card / Pot Control';
    headlineTH = 'แนะนำกดเช็ก (Check) ดูไพ่ใบถัดไปฟรี';
    reasonTH = `ไม่ต้องเสียชิปเพิ่ม (Pot Odds 0%) ขณะที่มี Win Equity ${winEquity}% เหมาะกับการควบคุมขนาดกองกลาง`;
  } else if (edge >= -2) {
    signal = 'yellow';
    recommendedAction = 'call';
    strategyTag = 'Positive EV Call (Pot Odds)';
    headlineTH = `แนะนำตามดู (Call ${callAmount}) — คุ้มค่าตามหลัก Pot Odds`;
    reasonTH = `Win Equity (${winEquity}%) สูงกว่าเกณฑ์ Pot Odds (${potOdds}%) ทำให้การจ่ายเพื่อดูไพ่ต่อมีกำไรระยะยาว (EV +${Math.max(0, expectedValue).toFixed(1)})`;
  } else {
    signal = 'red';
    recommendedAction = 'fold';
    strategyTag = 'Disciplined Fold (-EV)';
    headlineTH = `แนะนำหมอบ (Fold) — ไม่คุ้มราคา Pot Odds (${potOdds}%)`;
    reasonTH = `โอกาสชนะปัจจุบัน (${winEquity}%) ต่ำกว่าสัดส่วนชิปที่ต้องจ่าย (${potOdds}%) การฝืนเล่นต่อจะทำให้เสียเปรียบ (EV ${expectedValue})`;
    if (edge < -14 && callAmount >= bigBlind * 3) {
      guardrailWarningTH = `คำเตือน Guardrail: คุณต้องจ่ายแพงเกินไปเทียบกับโอกาสชนะเพียง ${winEquity}% (เสียเปรียบ -EV หนัก)`;
    }
  }

  return {
    guidance: {
      signal,
      recommendedAction,
      recommendedSizing: recommendedAction === 'raise' ? suggestedRaise : undefined,
      strategyTag,
      headlineTH,
      reasonTH,
      handNameDual: evalResult.nameDual,
      winEquity,
      potOdds,
      expectedValue,
      spr,
      guardrailWarningTH,
    },
    winningCodes: boardCards.length >= 3 ? evalResult.bestCodes : hero.holeCards.map((c) => c.code),
  };
}

function createInitialSeats(
  seatCount: number,
  botLevel: number,
  startingStack: number
): SeatPlayer[] {
  const tier =
    BOT_PROFILES_BY_LEVEL.find((t) => botLevel >= t.minLv && botLevel <= t.maxLv) ??
    BOT_PROFILES_BY_LEVEL[1];

  const seats: SeatPlayer[] = [];
  for (let i = 0; i < seatCount; i++) {
    if (i === 0) {
      seats.push({
        seatIndex: 0,
        id: 'hero',
        name: useProfileStore.getState().playerName || 'Hero (คุณ)',
        isHero: true,
        persona: 'GTO',
        level: botLevel,
        stack: startingStack,
        holeCards: [],
        betThisStreet: 0,
        totalCommitted: 0,
        folded: false,
        isAllIn: false,
        isEliminated: false,
        positionLabel: 'BTN',
        revealedCardIndex: null,
        vpip: useProfileStore.getState().getVPIP(),
        pfr: useProfileStore.getState().getPFR(),
        handsObserved: useProfileStore.getState().handsPlayed,
      });
    } else {
      const persona = tier.personas[(i - 1) % tier.personas.length];
      const botName = tier.names[(i - 1) % tier.names.length];
      const spanVpip = tier.vpipRange[1] - tier.vpipRange[0];
      const spanPfr = tier.pfrRange[1] - tier.pfrRange[0];
      seats.push({
        seatIndex: i,
        id: `bot-${i}`,
        name: `${botName}`,
        isHero: false,
        persona,
        level: botLevel,
        stack: startingStack,
        holeCards: [],
        betThisStreet: 0,
        totalCommitted: 0,
        folded: false,
        isAllIn: false,
        isEliminated: false,
        positionLabel: `P${i}`,
        revealedCardIndex: null,
        vpip: tier.vpipRange[0] + ((i * 7) % (spanVpip + 1)),
        pfr: tier.pfrRange[0] + ((i * 5) % (spanPfr + 1)),
        handsObserved: 24 + i * 8,
      });
    }
  }
  return seats;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  const scheduleLiveCoachRefresh = () => {
    if (equityDebounceId !== null) {
      globalThis.clearTimeout(equityDebounceId);
    }
    equityDebounceId = globalThis.setTimeout(() => {
      const st = get();
      const { guidance, winningCodes } = buildLiveCoachFromState(
        st.players,
        st.boardCards,
        st.pot,
        st.currentBet,
        st.bigBlind,
        st.variant,
        st.street
      );
      set({ liveCoach: guidance, winningCardCodes: winningCodes });
    }, 110);
  };

  const findNextToAct = (
    players: SeatPlayer[],
    fromSeat: number,
    actedSeats: number[],
    currentBet: number
  ): number | null => {
    const total = players.length;
    for (let step = 1; step <= total; step++) {
      const idx = (fromSeat + step) % total;
      const p = players[idx];
      if (p.folded || p.isEliminated || p.isAllIn || p.stack <= 0) continue;
      const needsToMatch = p.betThisStreet < currentBet;
      const hasNotActed = !actedSeats.includes(p.seatIndex);
      if (needsToMatch || hasNotActed) {
        return p.seatIndex;
      }
    }
    return null;
  };

  const resolveShowdownOrSingleWinner = () => {
    clearBotTimer();
    const st = get();
    let deckCopy = [...st.deck];
    let boardCopy = [...st.boardCards];
    const contenders = st.players.filter((p) => !p.folded && !p.isEliminated);

    // หากเหลือผู้ไม่หมอบเพียงคนเดียว ชนะกองกลางทันทีโดยไม่ต้องเปิดไพ่ครบ 5 ใบ
    if (contenders.length === 1) {
      const winner = contenders[0];
      let bonus = 0;
      if (
        winner.isHero &&
        st.isRoguelikeRun &&
        st.activePerks.some((pk) => pk.id === 'pot_sweetener') &&
        st.pot >= st.bigBlind * 10
      ) {
        bonus = st.bigBlind * 2;
      }

      const updatedPlayers = st.players.map((p) =>
        p.seatIndex === winner.seatIndex
          ? { ...p, stack: p.stack + st.pot + bonus, lastActionLabel: `WIN +${st.pot + bonus}` }
          : p
      );

      const heroAfter = updatedPlayers.find((p) => p.isHero)!;
      const netDelta = heroAfter.stack - st.heroStartStackThisHand;

      useProfileStore.getState().recordPreFlopTendency(
        st.heroDidVPIPThisHand,
        st.heroDidPFRThisHand
      );
      useProfileStore.getState().saveHandHistory({
        id: `hand-${Date.now()}`,
        timestamp: Date.now(),
        variant: st.variant,
        botLevel: st.botLevel,
        heroPosition: heroAfter.positionLabel,
        heroCards: [
          heroAfter.holeCards[0]?.code ?? 'As',
          heroAfter.holeCards[1]?.code ?? 'Ks',
        ],
        boardCards: boardCopy.map((c) => c.code),
        potSize: st.pot,
        bigBlind: st.bigBlind,
        netChipsDelta: netDelta,
        netBBDelta: Number((netDelta / Math.max(1, st.bigBlind)).toFixed(1)),
        winnerNames: [winner.name],
        winningHandName: 'Uncontested Pot (คู่แข่งหมอบทั้งหมด)',
        actions: st.actionLog,
      });

      triggerTableSound('win');
      set({
        players: updatedPlayers,
        street: 'showdown',
        activeSeat: -1,
        isBotThinking: false,
        showdownAwards: [
          {
            potLabel: 'Main Pot',
            amount: st.pot + bonus,
            winnerNames: [winner.name],
            winningHandName: 'ชนะโดยคู่แข่งหมอบทั้งหมด (Fold Equity)',
          },
        ],
        statusBannerTH: `${winner.name} ชนะกองกลาง ${st.pot + bonus} ชิป!`,
      });

      if (!winner.isHero) {
        get().triggerBotTableTalk(winner.seatIndex, 'bot_wins_pot');
      }
      return;
    }

    // เปิดไพ่กองกลางที่เหลือให้ครบ 5 ใบกรณี All-in ก่อน River
    while (boardCopy.length < 5 && deckCopy.length > 0) {
      boardCopy.push(deckCopy.pop()!);
    }

  const { pots, uncalledRefunds } = buildSidePotsAndReturnUncalled(st.players);
    const stackAdditions = new Map<number, number>();

    for (const [seatStr, refund] of Object.entries(uncalledRefunds)) {
      const sIdx = Number(seatStr);
      stackAdditions.set(sIdx, (stackAdditions.get(sIdx) ?? 0) + refund);
    }

    const evalBySeat = new Map<number, NormalizedEval>();
    for (const p of contenders) {
      evalBySeat.set(p.seatIndex, evaluateCardsSafe([...p.holeCards, ...boardCopy], st.variant));
    }

    const awards: ShowdownPotAward[] = [];
    let highlightCodes: string[] = [];
    let heroWonAnyPot = false;

    const effectivePots: SidePotSlice[] =
      pots.length > 0
        ? pots
        : [
            {
              id: 'pot-fallback',
              label: 'Main Pot',
              amount: st.pot,
              eligibleSeatIndices: contenders.map((c) => c.seatIndex),
            },
          ];

    for (const slice of effectivePots) {
      let bestScore = -1;
      let sliceWinners: SeatPlayer[] = [];

      for (const sIdx of slice.eligibleSeatIndices) {
        const seatPlayer = st.players.find((p) => p.seatIndex === sIdx && !p.folded);
        const ev = evalBySeat.get(sIdx);
        if (!seatPlayer || !ev) continue;

        if (ev.score > bestScore) {
          bestScore = ev.score;
          sliceWinners = [seatPlayer];
        } else if (ev.score === bestScore) {
          sliceWinners.push(seatPlayer);
        }
      }

      if (sliceWinners.length === 0) continue;

      const baseShare = Math.floor(slice.amount / sliceWinners.length);
      let remainder = slice.amount - baseShare * sliceWinners.length;

      for (const w of sliceWinners) {
        const extraOddChip = remainder > 0 ? 1 : 0;
        if (remainder > 0) remainder -= 1;
        stackAdditions.set(w.seatIndex, (stackAdditions.get(w.seatIndex) ?? 0) + baseShare + extraOddChip);
        if (w.isHero) heroWonAnyPot = true;
      }

      const sampleEval = evalBySeat.get(sliceWinners[0].seatIndex);
      if (highlightCodes.length === 0 && sampleEval) {
        highlightCodes = sampleEval.bestCodes;
      }

      awards.push({
        potLabel: slice.label,
        amount: slice.amount,
        winnerNames: sliceWinners.map((w) => w.name),
        winningHandName: sampleEval?.nameDual ?? 'Winning Hand',
      });
    }

    // คำนวณการ์ดบัฟโหมด Roguelike (โบนัสกองใหญ่, ล่าค่าหัวบอท, ประกันภัยหน้าตัก)
    let perkNotice = '';
    if (
      heroWonAnyPot &&
      st.isRoguelikeRun &&
      st.activePerks.some((pk) => pk.id === 'pot_sweetener') &&
      st.pot >= st.bigBlind * 10
    ) {
      const sweetBonus = st.bigBlind * 2;
      stackAdditions.set(0, (stackAdditions.get(0) ?? 0) + sweetBonus);
      perkNotice = ` (+${sweetBonus} โบนัสบัฟ High Roller)`;
    }

    let eliminatedBotsThisHand = 0;
    let nextInsuranceAvailable = st.insuranceAvailableThisStage;

    const updatedPlayers = st.players.map((p) => {
      const gained = stackAdditions.get(p.seatIndex) ?? 0;
      let nextStack = p.stack + gained;
      let nextEliminated = p.isEliminated;
      let actionBadge = gained > 0 ? `WIN +${gained}` : p.lastActionLabel;

      if (p.isHero && nextStack <= 0 && st.isRoguelikeRun && nextInsuranceAvailable) {
        const rescueChips = Math.max(st.bigBlind * 6, Math.round(st.bigBlind * 25));
        nextStack = rescueChips;
        nextInsuranceAvailable = false;
        actionBadge = `SHIELD +${rescueChips}`;
        perkNotice = ` [ทำงาน: เกราะประกันภัยคืนชิปฉุกเฉิน ${rescueChips}!]`;
      }

      if (!p.isHero && !p.isEliminated && nextStack <= 0) {
        if (st.variant === 'tournament' || st.isRoguelikeRun) {
          nextEliminated = true;
          eliminatedBotsThisHand += 1;
          actionBadge = 'BUSTED';
        }
      }

      return {
        ...p,
        stack: nextStack,
        isEliminated: nextEliminated,
        lastActionLabel: actionBadge,
      };
    });

    if (
      eliminatedBotsThisHand > 0 &&
      st.isRoguelikeRun &&
      st.activePerks.some((pk) => pk.id === 'bounty_hunter')
    ) {
      const bountyReward = eliminatedBotsThisHand * st.bigBlind * 8;
      updatedPlayers[0] = {
        ...updatedPlayers[0],
        stack: updatedPlayers[0].stack + bountyReward,
      };
      perkNotice += ` (+${bountyReward} ค่าหัวบอท!)`;
    }

    const heroFinal = updatedPlayers.find((p) => p.isHero)!;
    const netDelta = heroFinal.stack - st.heroStartStackThisHand;

    useProfileStore.getState().recordPreFlopTendency(
      st.heroDidVPIPThisHand,
      st.heroDidPFRThisHand
    );
    useProfileStore.getState().saveHandHistory({
      id: `hand-${Date.now()}`,
      timestamp: Date.now(),
      variant: st.variant,
      botLevel: st.botLevel,
      heroPosition: heroFinal.positionLabel,
      heroCards: [
        heroFinal.holeCards[0]?.code ?? 'As',
        heroFinal.holeCards[1]?.code ?? 'Ks',
      ],
      boardCards: boardCopy.map((c) => c.code),
      potSize: st.pot,
      bigBlind: st.bigBlind,
      netChipsDelta: netDelta,
      netBBDelta: Number((netDelta / Math.max(1, st.bigBlind)).toFixed(1)),
      winnerNames: awards[0]?.winnerNames ?? [],
      winningHandName: awards[0]?.winningHandName ?? 'Showdown',
      actions: st.actionLog,
    });

    // ตรวจสอบเงื่อนไขเคลียร์ด่านในโหมด Roguelike Run
    const remainingBots = updatedPlayers.filter((p) => !p.isHero && !p.isEliminated);
    let nextPerkChoices = st.pendingPerkChoices;
    let openPerkModal = st.isPerkModalOpen;
    let summaryBanner =
      awards.length > 0
        ? `${awards[0].winnerNames.join(', ')} ชนะ ${awards[0].potLabel} (${awards[0].amount}) ด้วย ${awards[0].winningHandName}${perkNotice}`
        : 'จบการเปิดไพ่ตัดสิน (Showdown)';

    if (st.isRoguelikeRun && remainingBots.length === 0 && heroFinal.stack > 0) {
      const clearedAllTen = st.runStage >= 10;
      useProfileStore.getState().recordPokerRunProgress(st.runStage, clearedAllTen);
      if (!clearedAllTen) {
        const unowned = ALL_PERKS_POOL.filter(
          (pk) => !st.activePerks.some((owned) => owned.id === pk.id)
        );
        const pool = unowned.length >= 3 ? unowned : ALL_PERKS_POOL;
        nextPerkChoices = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
        openPerkModal = true;
        summaryBanner = `เคลียร์ด่าน Lv.${st.runStage} สำเร็จ! เลือกการ์ดบัฟ 1 ใบเพื่อลุยด่านถัดไป`;
      } else {
        summaryBanner = 'ยินดีด้วย! คุณพิชิตหอคอย The Poker Run ครบทั้ง 10 ด่านสำเร็จ!';
      }
    }

    triggerTableSound(heroWonAnyPot ? 'win' : 'chip');

    set({
      deck: deckCopy,
      boardCards: boardCopy,
      players: updatedPlayers,
      sidePots: effectivePots,
      street: 'showdown',
      activeSeat: -1,
      isBotThinking: false,
      winningCardCodes: highlightCodes,
      showdownAwards: awards,
      insuranceAvailableThisStage: nextInsuranceAvailable,
      pendingPerkChoices: nextPerkChoices,
      isPerkModalOpen: openPerkModal,
      statusBannerTH: summaryBanner,
    });

    if (heroWonAnyPot) {
      const anyAliveBot = updatedPlayers.find((p) => !p.isHero && !p.isEliminated);
      if (anyAliveBot) get().triggerBotTableTalk(anyAliveBot.seatIndex, 'hero_wins_pot');
    } else {
      const winningBot = updatedPlayers.find(
        (p) => !p.isHero && awards[0]?.winnerNames.includes(p.name)
      );
      if (winningBot) get().triggerBotTableTalk(winningBot.seatIndex, 'bot_wins_pot');
    }
  };

  const scheduleBotTurnIfNeeded = () => {
    clearBotTimer();
    const st = get();
    if (
      st.activeSeat < 0 ||
      st.street === 'idle' ||
      st.street === 'showdown'
    ) {
      set({ isBotThinking: false });
      return;
    }

    const currentActor = st.players[st.activeSeat];
    if (!currentActor || currentActor.isHero || currentActor.folded || currentActor.isEliminated) {
      set({ isBotThinking: false });
      return;
    }

    set({ isBotThinking: true });
    const delayMs = getDealDelayMs(useSettingsStore.getState().dealSpeed);

    botTurnTimeoutId = globalThis.setTimeout(() => {
      const live = get();
      const bot = live.players[live.activeSeat];
      if (!bot || bot.isHero || live.street === 'idle' || live.street === 'showdown') {
        set({ isBotThinking: false });
        return;
      }

      const toCall = Math.max(0, live.currentBet - bot.betThisStreet);
      const heroVPIP = useProfileStore.getState().getVPIP();

      let chosenAction: PlayerActionType = toCall === 0 ? 'check' : 'call';
      let chosenRaiseTo: number | undefined;

      // พยายามเรียกสมองกลหลักจาก src/core/botEngine.ts ก่อนเสมอ
      let handledByCore = false;
      try {
        const mod = BotCore as Record<string, unknown>;
        if (typeof mod.decideBotAction === 'function') {
          const decision = (
            mod.decideBotAction as (
              gameCtx: Record<string, unknown>,
              botCtx: Record<string, unknown>,
              heroStats: Record<string, unknown>
            ) => Record<string, unknown>
          )(
            {
              variant: live.variant,
              street: live.street,
              pot: live.pot,
              currentBet: live.currentBet,
              minRaiseTo: live.minRaiseTo,
              bigBlind: live.bigBlind,
              boardCards: live.boardCards,
            },
            bot as unknown as Record<string, unknown>,
            { vpip: heroVPIP, pfr: useProfileStore.getState().getPFR() }
          );

          if (decision && typeof decision.action === 'string') {
            const rawAct = decision.action.toLowerCase();
            if (
              rawAct === 'fold' ||
              rawAct === 'check' ||
              rawAct === 'call' ||
              rawAct === 'raise' ||
              rawAct === 'all_in'
            ) {
              chosenAction = rawAct;
              if (typeof decision.amount === 'number') {
                chosenRaiseTo = decision.amount;
              } else if (typeof decision.raiseTo === 'number') {
                chosenRaiseTo = decision.raiseTo;
              }
              handledByCore = true;
            }
          }
        }
      } catch {
        handledByCore = false;
      }

      // ระบบสำรองตัดสินใจตามระดับความยาก 1-10 และบุคลิกบอท
      if (!handledByCore) {
        const activeCount = live.players.filter(
          (p) => !p.folded && !p.isEliminated && p.seatIndex !== bot.seatIndex
        ).length;
        const eq = computeFastEquity(bot.holeCards, live.boardCards, activeCount, live.variant);
        const potOdds = toCall > 0 ? (toCall / (live.pot + toCall)) * 100 : 0;

        // Adaptive Bluffing สำหรับบอท Lv.7+ หากเห็นผู้เล่นหมอบบ่อย (VPIP ต่ำ)
        const exploitBluffBoost =
          bot.level >= 7 && heroVPIP < 20 ? 12 : bot.persona === 'Maniac' ? 15 : 0;
        const tightnessOffset =
          bot.persona === 'Rock' ? 8 : bot.persona === 'Calling Station' ? -10 : 0;
        const effectiveStrength = eq + exploitBluffBoost - tightnessOffset;

        if (effectiveStrength >= 66 && bot.stack > toCall + live.bigBlind) {
          chosenAction = 'raise';
          const target = Math.max(
            live.minRaiseTo,
            Math.round(live.currentBet + Math.max(live.bigBlind * 2.5, live.pot * 0.65))
          );
          chosenRaiseTo = Math.min(bot.stack + bot.betThisStreet, target);
        } else if (toCall === 0) {
          if (effectiveStrength >= 56 && Math.random() < 0.45) {
            chosenAction = 'raise';
            chosenRaiseTo = Math.min(
              bot.stack + bot.betThisStreet,
              Math.max(live.minRaiseTo, Math.round(live.pot * 0.55))
            );
          } else {
            chosenAction = 'check';
          }
        } else if (
          bot.persona === 'Calling Station' &&
          toCall <= bot.stack * 0.35 &&
          eq >= 24
        ) {
          chosenAction = 'call';
        } else if (effectiveStrength >= potOdds - (bot.level <= 2 ? 6 : 1)) {
          chosenAction = 'call';
        } else {
          chosenAction = 'fold';
        }
      }

      if (chosenAction === 'fold' && toCall === 0) {
        chosenAction = 'check';
      }

      set({ isBotThinking: false });
      applySeatAction(bot.seatIndex, chosenAction, chosenRaiseTo);
    }, delayMs);
  };

  const advanceStreetOrShowdown = () => {
    const st = get();
    let deckCopy = [...st.deck];
    let boardCopy = [...st.boardCards];

    const resetPlayers = st.players.map((p) => ({
      ...p,
      betThisStreet: 0,
    }));

    const { pots } = buildSidePotsAndReturnUncalled(resetPlayers);
    const playersAbleToBet = resetPlayers.filter(
      (p) => !p.folded && !p.isEliminated && !p.isAllIn && p.stack > 0
    );

    if (st.street === 'river' || playersAbleToBet.length < 2) {
      set({ players: resetPlayers, currentBet: 0, actedSeatsThisStreet: [], sidePots: pots });
      resolveShowdownOrSingleWinner();
      return;
    }

    let nextStreet: StreetPhase = 'flop';
    if (st.street === 'preflop') {
      nextStreet = 'flop';
      for (let i = 0; i < 3 && deckCopy.length > 0; i++) {
        boardCopy.push(deckCopy.pop()!);
      }
    } else if (st.street === 'flop') {
      nextStreet = 'turn';
      if (deckCopy.length > 0) boardCopy.push(deckCopy.pop()!);
    } else if (st.street === 'turn') {
      nextStreet = 'river';
      if (deckCopy.length > 0) boardCopy.push(deckCopy.pop()!);
    }

    triggerTableSound('deal');

     const nextActive = findNextToAct(resetPlayers, st.dealerSeat, [], 0);
    if (nextActive === null) {
      while (boardCopy.length < 5 && deckCopy.length > 0) {
        boardCopy.push(deckCopy.pop()!);
      }
      set({
        deck: deckCopy,
        boardCards: boardCopy,
        players: resetPlayers,
        street: nextStreet,
        currentBet: 0,
        minRaiseTo: st.bigBlind,
        actedSeatsThisStreet: [],
        sidePots: pots,
        activeSeat: -1,
      });
      resolveShowdownOrSingleWinner();
      return;
    }

    set({
      deck: deckCopy,
      boardCards: boardCopy,
      players: resetPlayers,
      street: nextStreet,
      currentBet: 0,
      minRaiseTo: st.bigBlind,
      actedSeatsThisStreet: [],
      sidePots: pots,
      activeSeat: nextActive,
      statusBannerTH: `รอบ ${nextStreet.toUpperCase()} — ตาของ ${resetPlayers[nextActive]?.name ?? ''}`,
    });

    scheduleBotTurnIfNeeded();
  };

  const commitChipsFromPlayer = (p: SeatPlayer, rawPaid: number): SeatPlayer => {
    const paid = Math.max(0, Math.min(p.stack, Math.round(rawPaid)));
    const nextStack = p.stack - paid;
    const nextStreetBet = p.betThisStreet + paid;
    const rec = {
      ...p,
      stack: nextStack,
      betThisStreet: nextStreetBet,
      isAllIn: p.isAllIn || (paid > 0 && nextStack === 0),
    } as Record<string, unknown>;

    for (const key of ['totalCommitted', 'totalBetThisHand', 'committedThisHand', 'investedThisHand']) {
      if (typeof rec[key] === 'number') {
        rec[key] = (rec[key] as number) + paid;
      } else {
        rec[key] = paid;
      }
    }
    return rec as unknown as SeatPlayer;
  };

  const applySeatAction = (
    seatIndex: number,
    action: PlayerActionType,
    raiseToAmount?: number
  ) => {
    const st = get();
    const actor = st.players[seatIndex];
    if (!actor || actor.folded || actor.isEliminated) return;
    if (st.street === 'idle' || st.street === 'showdown') return;

    const toCall = Math.max(0, st.currentBet - actor.betThisStreet);
    let resolvedAction: PlayerActionType = action;
    let paid = 0;
    let nextCurrentBet = st.currentBet;
    let nextMinRaiseTo = st.minRaiseTo;
    let nextActed = st.actedSeatsThisStreet.includes(seatIndex)
      ? [...st.actedSeatsThisStreet]
      : [...st.actedSeatsThisStreet, seatIndex];

    let updatedActor: SeatPlayer = { ...actor };

    if (action === 'fold') {
      if (toCall === 0) {
        resolvedAction = 'check';
        updatedActor = { ...actor, lastActionLabel: 'CHECK' };
        triggerTableSound('chip');
      } else {
        updatedActor = { ...actor, folded: true, lastActionLabel: 'FOLD' };
        triggerTableSound('deal');
      }
    } else if (action === 'check') {
      if (toCall > 0) {
        resolvedAction = 'call';
        paid = Math.min(actor.stack, toCall);
        updatedActor = commitChipsFromPlayer(actor, paid);
        updatedActor.lastActionLabel = updatedActor.isAllIn ? 'ALL-IN' : `CALL ${paid}`;
      } else {
        updatedActor = { ...actor, lastActionLabel: 'CHECK' };
      }
      triggerTableSound('chip');
    } else if (action === 'call') {
      paid = Math.min(actor.stack, toCall);
      updatedActor = commitChipsFromPlayer(actor, paid);
      updatedActor.lastActionLabel =
        paid === 0 ? 'CHECK' : updatedActor.isAllIn ? 'ALL-IN' : `CALL ${paid}`;
      triggerTableSound('chip');
    } else if (action === 'all_in') {
      paid = actor.stack;
      updatedActor = commitChipsFromPlayer(actor, paid);
      updatedActor.isAllIn = true;
      updatedActor.lastActionLabel = `ALL-IN ${updatedActor.betThisStreet}`;
      if (updatedActor.betThisStreet > nextCurrentBet) {
        const diff = Math.max(st.bigBlind, updatedActor.betThisStreet - nextCurrentBet);
        nextCurrentBet = updatedActor.betThisStreet;
        nextMinRaiseTo = nextCurrentBet + diff;
        nextActed = [seatIndex];
      }
      triggerTableSound('chip');
      if (actor.isHero) {
        const oppBot = st.players.find((p) => !p.isHero && !p.folded && !p.isEliminated);
        if (oppBot) get().triggerBotTableTalk(oppBot.seatIndex, 'all_in');
      } else {

        get().triggerBotTableTalk(seatIndex, 'bot_big_bet');
      }
    } else if (action === 'raise') {
      const desiredStreetBet = Math.max(st.minRaiseTo, raiseToAmount ?? st.minRaiseTo);
      const needed = Math.max(toCall, desiredStreetBet - actor.betThisStreet);
      paid = Math.min(actor.stack, needed);
      updatedActor = commitChipsFromPlayer(actor, paid);
      if (updatedActor.betThisStreet > nextCurrentBet) {
        const diff = Math.max(st.bigBlind, updatedActor.betThisStreet - nextCurrentBet);
        nextCurrentBet = updatedActor.betThisStreet;
        nextMinRaiseTo = nextCurrentBet + diff;
        nextActed = [seatIndex];
        updatedActor.lastActionLabel = updatedActor.isAllIn
          ? `ALL-IN ${updatedActor.betThisStreet}`
          : `RAISE ${updatedActor.betThisStreet}`;
      } else {
        resolvedAction = 'call';
        updatedActor.lastActionLabel = updatedActor.isAllIn ? 'ALL-IN' : `CALL ${paid}`;
      }
      triggerTableSound('chip');
      if (!actor.isHero && paid >= st.bigBlind * 6) {
        get().triggerBotTableTalk(seatIndex, 'bot_big_bet');
      }
    }

    const nextPot = st.pot + paid;
    const nextPlayers = st.players.map((p) => (p.seatIndex === seatIndex ? updatedActor : p));
    const { pots } = buildSidePotsAndReturnUncalled(nextPlayers);

    let nextVPIP = st.heroDidVPIPThisHand;
    let nextPFR = st.heroDidPFRThisHand;
    if (actor.isHero && st.street === 'preflop') {
      if (resolvedAction === 'call' || resolvedAction === 'raise' || resolvedAction === 'all_in') {
        nextVPIP = true;
      }
      if (resolvedAction === 'raise' || resolvedAction === 'all_in') {
        nextPFR = true;
      }
    }

    const nextLog = [
      ...st.actionLog,
      {
        street: st.street,
        seatIndex,
        actorName: actor.name,
        isHero: actor.isHero,
        action: resolvedAction,
        amount: paid,
        potAfter: nextPot,
      },
    ];

    const aliveContenders = nextPlayers.filter((p) => !p.folded && !p.isEliminated);
    if (aliveContenders.length <= 1) {
      set({
        players: nextPlayers,
        pot: nextPot,
        sidePots: pots,
        currentBet: nextCurrentBet,
        minRaiseTo: nextMinRaiseTo,
        actedSeatsThisStreet: nextActed,
        heroDidVPIPThisHand: nextVPIP,
        heroDidPFRThisHand: nextPFR,
        actionLog: nextLog as typeof st.actionLog,
      });
      resolveShowdownOrSingleWinner();
      return;
    }

    const nextSeat = findNextToAct(nextPlayers, seatIndex, nextActed, nextCurrentBet);
    if (nextSeat === null) {
      set({
        players: nextPlayers,
        pot: nextPot,
        sidePots: pots,
        currentBet: nextCurrentBet,
        minRaiseTo: nextMinRaiseTo,
        actedSeatsThisStreet: nextActed,
        heroDidVPIPThisHand: nextVPIP,
        heroDidPFRThisHand: nextPFR,
        actionLog: nextLog as typeof st.actionLog,
      });
      advanceStreetOrShowdown();
      return;
    }

    set({
      players: nextPlayers,
      pot: nextPot,
      sidePots: pots,
      currentBet: nextCurrentBet,
      minRaiseTo: nextMinRaiseTo,
      actedSeatsThisStreet: nextActed,
      activeSeat: nextSeat,
      heroDidVPIPThisHand: nextVPIP,
      heroDidPFRThisHand: nextPFR,
      actionLog: nextLog as typeof st.actionLog,
      statusBannerTH: `รอบ ${st.street.toUpperCase()} — ตาของ ${nextPlayers[nextSeat]?.name ?? ''}`,
    });

    scheduleBotTurnIfNeeded();
  };

  type GameVariant = GameStoreState['variant'];
  type Card = SeatPlayer['holeCards'][number];
  type RoguelikePerk = any;
  type TableTalkMessage = any;

  const buildLocalShuffledDeck = (variant: GameVariant): Card[] => {
    const suits = ['s', 'h', 'd', 'c'] as const;
    const ranks =
      variant === 'short_deck'
        ? ([
            ['6', 6],
            ['7', 7],
            ['8', 8],
            ['9', 9],
            ['T', 10],
            ['J', 11],
            ['Q', 12],
            ['K', 13],
            ['A', 14],
          ] as const)
        : ([
            ['2', 2],
            ['3', 3],
            ['4', 4],
            ['5', 5],
            ['6', 6],
            ['7', 7],
            ['8', 8],
            ['9', 9],
            ['T', 10],
            ['J', 11],
            ['Q', 12],
            ['K', 13],
            ['A', 14],
          ] as const);

    const cards: Card[] = [];
    for (const s of suits) {
      for (const [r, v] of ranks) {
        const code = `${r}${s}`;
        cards.push({ id: code, code, rank: r, suit: s, value: v } as unknown as Card);
      }
    }
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  };

  const createDefaultSeats = (
    botLevel: number,
    startingStack: number,
    preserveHeroStack?: number
  ): SeatPlayer[] => {
    const personas: Array<{ name: string; persona: SeatPlayer['persona'] }> = [
      { name: 'Hero (คุณ)', persona: 'ABC' },
      { name: 'Bot Alpha (Rock)', persona: 'Rock' },
      { name: 'Bot Beta (Station)', persona: 'Calling Station' },
      { name: 'Bot Gamma (Maniac)', persona: 'Maniac' },
      { name: 'Bot Delta (Shark)', persona: botLevel >= 7 ? 'Shark' : 'ABC' },
      { name: 'Bot Omega (GTO)', persona: botLevel >= 9 ? 'GTO' : 'ABC' },
    ];
    const posLabels = ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'] as const;

    return personas.map((cfg, idx) =>
      ({
        seatIndex: idx,
        id: idx === 0 ? 'hero' : `bot-${idx}`,
        name: cfg.name,
        isHero: idx === 0,
        persona: cfg.persona,
        level: botLevel,
        positionLabel: posLabels[idx],
        stack: idx === 0 && preserveHeroStack !== undefined ? preserveHeroStack : startingStack,
        betThisStreet: 0,
        totalCommitted: 0,
        totalBetThisHand: 0,
        committedThisHand: 0,
        investedThisHand: 0,
        holeCards: [],
        folded: false,
        isAllIn: false,
        isEliminated: false,
        lastActionLabel: '',
        revealedCardIndices: [],
      } as unknown as SeatPlayer)
    );
  };

  const initialStartingStack = 1000;

  const storeApi = {
    variant: 'cash' as GameVariant,
    botLevel: 3,
    tableModifier: 'none' as string,
    isRoguelikeRun: false,
    runStage: 1,
    activePerks: [] as RoguelikePerk[],
    pendingPerkChoices: [] as RoguelikePerk[],
    isPerkModalOpen: false,
    insuranceAvailableThisStage: false,
    peekChargesThisHand: 0,
    deck: [] as Card[],
    boardCards: [] as Card[],
    players: createDefaultSeats(3, initialStartingStack),
    dealerSeat: 0,
    activeSeat: -1,
    street: 'idle' as StreetPhase,
    pot: 0,
    sidePots: [] as SidePotSlice[],
    currentBet: 0,
    minRaiseTo: 20,
    smallBlind: 5,
    bigBlind: 10,
    handNumber: 0,
    actedSeatsThisStreet: [] as number[],
    actionLog: [] as unknown[],
    winningCardCodes: [] as string[],
    showdownAwards: [] as ShowdownPotAward[],
    isBotThinking: false,
    heroStartStackThisHand: initialStartingStack,
    heroDidVPIPThisHand: false,
    heroDidPFRThisHand: false,
    statusBannerTH: 'กดปุ่ม Deal New Hand เพื่อเริ่มแจกไพ่ตาแรก',
    tableTalks: {} as Record<number, TableTalkMessage>,
    activeTableTalk: null as TableTalkMessage | null,

    initTable: (config?: {
      variant?: GameVariant;
      botLevel?: number;
      startingStack?: number;
      smallBlind?: number;
      bigBlind?: number;
      tableModifier?: string;
    }) => {
      clearBotTimer();
      const cur = get();
      const nextVariant = config?.variant ?? cur.variant;
      const nextLevel = config?.botLevel ?? cur.botLevel;
      const nextSB = config?.smallBlind ?? 5;
      const nextBB = config?.bigBlind ?? 10;
      const startStack = config?.startingStack ?? nextBB * 100;

      set({
        variant: nextVariant,
        botLevel: nextLevel,
        smallBlind: nextSB,
        bigBlind: nextBB,
        tableModifier: (config?.tableModifier ?? 'none') as never,
        isRoguelikeRun: false,
        runStage: 1,
        activePerks: [],
        pendingPerkChoices: [],
        isPerkModalOpen: false,
        players: createDefaultSeats(nextLevel, startStack),
        boardCards: [],
        pot: 0,
        sidePots: [],
        street: 'idle',
        activeSeat: -1,
        handNumber: 0,
        winningCardCodes: [],
        showdownAwards: [],
        statusBannerTH: `ตั้งโต๊ะ ${nextVariant.toUpperCase()} (AI Lv.${nextLevel}) พร้อมเล่น`,
      });
    },

    setVariant: (variant: GameVariant) => {
      get().initTable({ variant });
    },

    setBotLevel: (botLevel: number) => {
      const clamped = Math.max(1, Math.min(10, Math.round(botLevel)));
      const st = get();
      set({
        botLevel: clamped,
        players: st.players.map((p) => (p.isHero ? p : { ...p, level: clamped })),
      });
    },

    setTableModifier: (modifier: string) => {
      set({ tableModifier: modifier as never });
    },

    rebuyHeroCash: (bbAmount = 100) => {
      const st = get();
      const addChips = st.bigBlind * bbAmount;
      set({
        players: st.players.map((p) =>
          p.isHero
            ? { ...p, stack: Math.max(p.stack, addChips), isEliminated: false, lastActionLabel: 'REBUY' }
            : p.stack <= 0
              ? { ...p, stack: addChips, isEliminated: false }
              : p
        ),
        statusBannerTH: `เติมชิปหน้าตักเป็น ${addChips} เรียบร้อย`,
      });
    },

    startNewHand: () => {
      clearBotTimer();
      const st = get();
      const nextHandNum = st.handNumber + 1;

      // ปรับ Blind เพิ่มในโหมด Tournament หรือ Turbo Blinds
      const blindScale =
        (st.variant === 'tournament' || st.tableModifier === 'turbo_blinds') &&
        nextHandNum > 1 &&
        nextHandNum % (st.tableModifier === 'turbo_blinds' ? 3 : 6) === 0
          ? 1.5
          : 1;
      const nextSB = Math.round(st.smallBlind * blindScale);
      const nextBB = Math.round(st.bigBlind * blindScale);

      const refreshedPlayers = st.players.map((p) => {
        let stack = p.stack;
        let elim = p.isEliminated;
        if (st.variant === 'cash' && !st.isRoguelikeRun && stack <= 0) {
          stack = nextBB * 100;
          elim = false;
        }
        return {
          ...p,
          stack,
          isEliminated: elim || stack <= 0,
          folded: elim || stack <= 0,
          isAllIn: false,
          betThisStreet: 0,
          totalCommitted: 0,
          totalBetThisHand: 0,
          committedThisHand: 0,
          investedThisHand: 0,
          holeCards: [],
          lastActionLabel: elim || stack <= 0 ? 'OUT' : '',
          revealedCardIndices: [],
        } as unknown as SeatPlayer;
      });

      const activeIndices = refreshedPlayers
        .filter((p) => !p.isEliminated && p.stack > 0)
        .map((p) => p.seatIndex);

      if (activeIndices.length < 2 || refreshedPlayers[0].isEliminated) {
        set({
          players: refreshedPlayers,
          street: 'idle',
          statusBannerTH: refreshedPlayers[0].isEliminated
            ? 'ชิปของคุณหมดแล้ว! กด Rebuy หรือเริ่ม The Poker Run รอบใหม่'
            : 'ไม่มีคู่แข่งเหลือบนโต๊ะ กดเริ่มด่านถัดไปได้เลย!',
        });
        return;
      }

      // เลื่อนปุ่ม Dealer และกำหนดตำแหน่ง SB / BB
      const prevDealerPos = activeIndices.indexOf(st.dealerSeat);
      const nextDealerIdx = activeIndices[(prevDealerPos + 1) % activeIndices.length];
      const sbSeat =
        activeIndices.length === 2
          ? nextDealerIdx
          : activeIndices[(activeIndices.indexOf(nextDealerIdx) + 1) % activeIndices.length];
      const bbSeat =
        activeIndices.length === 2
          ? activeIndices[(activeIndices.indexOf(nextDealerIdx) + 1) % activeIndices.length]
          : activeIndices[(activeIndices.indexOf(sbSeat) + 1) % activeIndices.length];

      const posNames = ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'];
      const dealerOffset = activeIndices.indexOf(nextDealerIdx);

      const deck = buildLocalShuffledDeck(st.variant);
      let potTotal = 0;

      const dealtPlayers = refreshedPlayers.map((p) => {
        if (p.isEliminated) return p;
        const relIdx =
          (activeIndices.indexOf(p.seatIndex) - dealerOffset + activeIndices.length) %
          activeIndices.length;
        const card1 = deck.pop()!;
        const card2 = deck.pop()!;
        let seatWithCards: SeatPlayer = {
          ...p,
          positionLabel: (posNames[relIdx] ?? 'MP') as SeatPlayer['positionLabel'],
          holeCards: [card1, card2],
        };

        if (p.seatIndex === sbSeat) {
          const sbPaid = Math.min(seatWithCards.stack, nextSB);
          seatWithCards = commitChipsFromPlayer(seatWithCards, sbPaid);
          seatWithCards.lastActionLabel = `SB ${sbPaid}`;
          potTotal += sbPaid;
        } else if (p.seatIndex === bbSeat) {
          const bbPaid = Math.min(seatWithCards.stack, nextBB);
          seatWithCards = commitChipsFromPlayer(seatWithCards, bbPaid);
          seatWithCards.lastActionLabel = `BB ${bbPaid}`;
          potTotal += bbPaid;
        }

        return seatWithCards;
      });

      const hasPeekPerk =
        st.isRoguelikeRun && st.activePerks.some((pk) => pk.id === 'xray_peek' || pk.id === 'peek_one');

      const firstToAct = findNextToAct(dealtPlayers, bbSeat, [], nextBB) ?? sbSeat;
      const { pots } = buildSidePotsAndReturnUncalled(dealtPlayers);

      triggerTableSound('deal');

      set({
        deck,
        boardCards: [],
        players: dealtPlayers,
        dealerSeat: nextDealerIdx,
        activeSeat: firstToAct,
        street: 'preflop',
        pot: potTotal,
        sidePots: pots,
        currentBet: nextBB,
        minRaiseTo: nextBB * 2,
        smallBlind: nextSB,
        bigBlind: nextBB,
        handNumber: nextHandNum,
        actedSeatsThisStreet: [],
        actionLog: [],
        winningCardCodes: [],
        showdownAwards: [],
        ...({
          peekChargesThisHand: hasPeekPerk ? 1 : 0,
          heroStartStackThisHand: refreshedPlayers[0].stack,
          heroDidVPIPThisHand: false,
          heroDidPFRThisHand: false,
        } as unknown as Partial<GameStoreState>),
        statusBannerTH: `ตาที่ #${nextHandNum} — รอบ PREFLOP (ตาของ ${dealtPlayers[firstToAct]?.name ?? ''})`,
      });

      scheduleBotTurnIfNeeded();
    },

    handlePlayerAction: (action: PlayerActionType, raiseToAmount?: number) => {
      const st = get();
      if (st.activeSeat !== 0) return;
      applySeatAction(0, action, raiseToAmount);
    },

    startPokerRun: () => {
      clearBotTimer();
      const startStack = 1500;
      const seats = createDefaultSeats(1, 750, startStack).slice(0, 4);
      set({
        variant: 'tournament',
        botLevel: 1,
        tableModifier: 'none' as never,
        isRoguelikeRun: true,
        runStage: 1,
        activePerks: [],
        pendingPerkChoices: [],
        isPerkModalOpen: false,
        insuranceAvailableThisStage: false,
        smallBlind: 10,
        bigBlind: 20,
        players: seats,
        boardCards: [],
        pot: 0,
        street: 'idle',
        handNumber: 0,
        statusBannerTH: 'เริ่มหอคอย The Poker Run ด่านที่ 1/10! ล้มบอทให้หมดเพื่อรับการ์ดบัฟ',
      });
      get().startNewHand();
    },

    selectPerk: (perkId: string) => {
      const st = get();
      const chosen =
        st.pendingPerkChoices.find((pk) => pk.id === perkId) ??
        ALL_PERKS_POOL.find((pk) => pk.id === perkId);
      const nextPerks = chosen ? [...st.activePerks, chosen] : [...st.activePerks];
      const nextStage = Math.min(10, st.runStage + 1);
      const heroCurrentStack = Math.max(st.bigBlind * 25, st.players[0]?.stack ?? 1500);
      const nextBB = 20 + (nextStage - 1) * 10;
      const nextSB = Math.round(nextBB / 2);
      const botStack = Math.round(heroCurrentStack * (0.65 + nextStage * 0.08));

      const nextSeats = createDefaultSeats(nextStage, botStack, heroCurrentStack).slice(
        0,
        nextStage >= 7 ? 6 : 4
      );
      const hasShield = nextPerks.some((pk) => pk.id === 'chip_insurance' || pk.id === 'shield');

      set({
        botLevel: nextStage,
        runStage: nextStage,
        activePerks: nextPerks,
        pendingPerkChoices: [],
        isPerkModalOpen: false,
        insuranceAvailableThisStage: hasShield,
        smallBlind: nextSB,
        bigBlind: nextBB,
        players: nextSeats,
        street: 'idle',
        ...({
          statusBannerTH: `เข้าสู่ด่าน Lv.${nextStage}/10 พร้อมบัฟ "${(chosen as { titleTH?: string; name?: string } | undefined)?.titleTH ?? (chosen as { name?: string } | undefined)?.name ?? 'Perk'}"!`,
        } as unknown as Partial<GameStoreState>),
      });


      get().startNewHand();
    },

    usePeekBotCardPerk: (targetSeatIndex?: number) => {
      const st = get();
      if ((st as unknown as { peekChargesThisHand?: number }).peekChargesThisHand! <= 0) return;
      const target =
        targetSeatIndex !== undefined
          ? st.players.find((p) => p.seatIndex === targetSeatIndex && !p.isHero && !p.folded)
          : st.players.find((p) => !p.isHero && !p.folded && !p.isEliminated);
      if (!target) return;

      set({
        peekChargesThisHand: 0,
        players: st.players.map((p) =>
          p.seatIndex === target.seatIndex
            ? ({ ...p, revealedCardIndices: [0] } as unknown as SeatPlayer)
            : p
        ),
        statusBannerTH: `สแกนไพ่ใบแรกของ ${target.name}: ${target.holeCards[0]?.code ?? '?'}`,
      } as Partial<GameStoreState>);
    },

    generateDynamicScenario: () => {
      clearBotTimer();
      const st = get();
      const bb = 20;
      const deck = buildLocalShuffledDeck(st.variant);
      const heroStack = bb * 9; // สถานการณ์บีบหัวใจ 9 BB Push/Fold หรือ Flop Spot
      const seats = createDefaultSeats(Math.max(5, st.botLevel), bb * 22, heroStack);
      const board = [deck.pop()!, deck.pop()!, deck.pop()!];

      const configuredSeats = seats.map((p, idx) => {
        if (idx === 0) {
          return commitChipsFromPlayer(
            { ...p, positionLabel: 'BTN', holeCards: [deck.pop()!, deck.pop()!] },
            bb * 2
          );
        }
        if (idx === 2) {
          const villain = commitChipsFromPlayer(
            { ...p, positionLabel: 'BB', holeCards: [deck.pop()!, deck.pop()!] },
            bb * 5
          );
          villain.lastActionLabel = `BET ${bb * 3}`;
          return villain;
        }
        return { ...p, folded: true, lastActionLabel: 'FOLD' };
      });

      set({
        deck,
        boardCards: board,
        players: configuredSeats,
        dealerSeat: 0,
        activeSeat: 0,
        street: 'flop',
        smallBlind: 10,
        bigBlind: bb,
        pot: bb * 7,
        currentBet: bb * 3,
        minRaiseTo: bb * 6,
        actedSeatsThisStreet: [2],
        winningCardCodes: [],
        showdownAwards: [],
        statusBannerTH: 'Scenario Drill: หน้าตักสั้นโดนคู่แข่งยิง C-Bet บน Flop — คุณจะตัดสินใจอย่างไร?',
      });
    },

    triggerBotTableTalk: (seatIndex: number, triggerEvent: string) => {
      const st = get();
      const bot = st.players[seatIndex];
      if (!bot || bot.isHero) return;

      const settingsSnap = useSettingsStore.getState() as unknown as {
        ai?: { enabled?: boolean; roles?: { tableTalk?: boolean } };
        aiRoles?: { tableTalk?: boolean };
        getAIClientConfig?: () => Parameters<typeof import('../services/openRouterService')['generateBotTableTalk']>[1];
      };
      const roleEnabled =
        settingsSnap.ai?.roles?.tableTalk ?? settingsSnap.aiRoles?.tableTalk ?? true;
      if (!roleEnabled && !st.isRoguelikeRun) return;

      void import('../services/openRouterService')
        .then(async (svc) => {
          const clientCfg = settingsSnap.getAIClientConfig ? settingsSnap.getAIClientConfig() : undefined;
          const promptPayload = {
            botName: bot.name,
            persona: bot.persona,
            botPersona: bot.persona,
            botLevel: bot.level,
            event: triggerEvent,
            triggerEvent,
            potBB: Math.round(st.pot / Math.max(1, st.bigBlind)),
            heroVPIP: useProfileStore.getState().getVPIP(),
          } as unknown as Parameters<typeof svc.generateBotTableTalk>[0];

          const line = await svc.generateBotTableTalk(promptPayload, clientCfg);
          if (!line) return;

          const lineRecord = line as unknown as { text?: string; lineTH?: string; mood?: string };
          const textVal = typeof line === 'string' ? line : (lineRecord.text ?? lineRecord.lineTH ?? '');
          if (!textVal) return;

          const msgObj = {
            seatIndex,
            botName: bot.name,
            persona: bot.persona,
            text: textVal,
            mood: lineRecord.mood ?? 'confident',
            timestamp: Date.now(),
          } as unknown as TableTalkMessage;

          set((prev) => ({
            tableTalks: {
              ...((prev as unknown as { tableTalks?: Record<number, TableTalkMessage> }).tableTalks ?? {}),
              [seatIndex]: msgObj,
            },
            activeTableTalk: msgObj,
          } as unknown as Partial<GameStoreState>));

          globalThis.setTimeout(() => {
            (get() as unknown as { clearTableTalk?: (s?: number) => void }).clearTableTalk?.(seatIndex);
          }, 5500);
        })
        .catch(() => {
          // Non-blocking silent fallback
        });
    },

    clearTableTalk: (seatIndex?: number) => {
      if (seatIndex === undefined) {
        set({ tableTalks: {}, activeTableTalk: null } as unknown as Partial<GameStoreState>);
        return;
      }
      set((prev) => {
        const nextMap = {
          ...((prev as unknown as { tableTalks?: Record<number, TableTalkMessage> }).tableTalks ?? {}),
        };
        delete nextMap[seatIndex];
        return {
          tableTalks: nextMap,
          activeTableTalk: null,
        } as unknown as Partial<GameStoreState>;
      });
    },
  };

  return storeApi as unknown as GameStoreState;
});
