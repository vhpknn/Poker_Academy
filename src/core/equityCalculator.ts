import { Card, EquityResult, GameVariant } from '../types/poker';
import { createDeck, removeKnownCards } from './deck';
import { compareHands, evaluateHand } from './evaluator';

const equityCache = new Map<string, EquityResult>();
const MAX_EQUITY_CACHE = 120;

function makeEquityCacheKey(
  heroCards: Card[],
  boardCards: Card[],
  numOpponents: number,
  variant: GameVariant,
  iterations: number
): string {
  const heroKey = heroCards.map((c) => c.code).sort().join('');
  const boardKey = boardCards.map((c) => c.code).sort().join('');
  return `${variant}|${heroKey}|${boardKey}|opp:${numOpponents}|it:${iterations}`;
}

/**
 * Fast Pre-Flop calibrated equity estimator (< 0.1ms)
 * Used for zero-lag bot decisions & instant slider responsiveness on mobile
 */
export function estimatePreFlopStrength(
  holeCards: Card[],
  numOpponents = 1,
  variant: GameVariant = 'cash'
): EquityResult {
  if (holeCards.length < 2) {
    return { winPct: 50, tiePct: 0, equityPct: 50, iterations: 0 };
  }

  const [c1, c2] =
    holeCards[0].rank >= holeCards[1].rank
      ? [holeCards[0], holeCards[1]]
      : [holeCards[1], holeCards[0]];

  const isPair = c1.rank === c2.rank;
  const isSuited = c1.suit === c2.suit;
  const gap = c1.rank - c2.rank;

  // Base heads-up equity calibration (32% to 85%)
  let headsUpEq = 34;

  if (isPair) {
    headsUpEq = 51 + (c1.rank - 2) * 2.8; // 22 ~ 51%, AA ~ 84.6%
  } else {
    headsUpEq = 30 + (c1.rank - 2) * 1.85 + (c2.rank - 2) * 1.1;
    if (isSuited) headsUpEq += variant === 'short_deck' ? 4.2 : 3.1;
    if (gap === 1) headsUpEq += 2.4;
    else if (gap === 2) headsUpEq += 1.4;
    else if (gap === 3) headsUpEq += 0.5;
  }

  headsUpEq = Math.min(85.5, Math.max(31, headsUpEq));

  const opps = Math.max(1, Math.min(8, numOpponents));
  // Multi-way scaling factor
  const scaledEq =
    opps === 1
      ? headsUpEq
      : Math.max(11, headsUpEq * Math.pow(0.79, opps - 1));

  const tiePct = isPair ? 1.2 : 2.4;
  const winPct = Math.max(0, scaledEq - tiePct / 2);

  return {
    winPct: Number(winPct.toFixed(1)),
    tiePct: Number(tiePct.toFixed(1)),
    equityPct: Number(scaledEq.toFixed(1)),
    iterations: 0,
  };
}

/**
 * Monte Carlo Equity Simulation with partial Fisher-Yates draw & caching
 */
export function calculateEquity(
  heroCards: Card[],
  boardCards: Card[],
  numOpponents = 1,
  variant: GameVariant = 'cash',
  iterations?: number
): EquityResult {
  if (heroCards.length < 2) {
    return { winPct: 0, tiePct: 0, equityPct: 0, iterations: 0 };
  }

  const opps = Math.max(1, Math.min(8, numOpponents));

  // Adaptive iteration budget to keep frame times smooth on mobile & desktop
  const defaultIterations =
    boardCards.length === 0 ? 420 : boardCards.length >= 4 ? 650 : 520;
  const simCount = iterations ?? defaultIterations;

  const cacheKey = makeEquityCacheKey(
    heroCards,
    boardCards,
    opps,
    variant,
    simCount
  );
  const cached = equityCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const fullDeck = createDeck(variant);
  const remainingDeck = removeKnownCards(fullDeck, [...heroCards, ...boardCards]);
  const boardNeeded = Math.max(0, 5 - boardCards.length);
  const cardsNeededPerSim = boardNeeded + opps * 2;

  if (remainingDeck.length < cardsNeededPerSim) {
    return estimatePreFlopStrength(heroCards, opps, variant);
  }

  let wins = 0;
  let ties = 0;
  const pool = [...remainingDeck];
  const poolLen = pool.length;

  for (let sim = 0; sim < simCount; sim++) {
    // Partial Fisher-Yates shuffle only for needed cards
    for (let i = 0; i < cardsNeededPerSim; i++) {
      const randIdx = i + Math.floor(Math.random() * (poolLen - i));
      const tmp = pool[i];
      pool[i] = pool[randIdx];
      pool[randIdx] = tmp;
    }

    let cursor = 0;
    const simBoard =
      boardNeeded === 0
        ? boardCards
        : [...boardCards, ...pool.slice(0, boardNeeded)];
    cursor += boardNeeded;

    const heroEval = evaluateHand([...heroCards, ...simBoard], variant);

    let heroBeaten = false;
    let tiedWithAny = false;

    for (let o = 0; o < opps; o++) {
      const oppHole = [pool[cursor], pool[cursor + 1]];
      cursor += 2;
      const oppEval = evaluateHand([...oppHole, ...simBoard], variant);
      const cmp = compareHands(heroEval, oppEval);

      if (cmp < 0) {
        heroBeaten = true;
        break;
      }
      if (cmp === 0) {
        tiedWithAny = true;
      }
    }

    if (!heroBeaten) {
      if (tiedWithAny) {
        ties += 1;
      } else {
        wins += 1;
      }
    }
  }

  const winPct = (wins / simCount) * 100;
  const tiePct = (ties / simCount) * 100;
  const equityPct = ((wins + ties * 0.5) / simCount) * 100;

  const result: EquityResult = {
    winPct: Number(winPct.toFixed(1)),
    tiePct: Number(tiePct.toFixed(1)),
    equityPct: Number(equityPct.toFixed(1)),
    iterations: simCount,
  };

  if (equityCache.size >= MAX_EQUITY_CACHE) {
    const firstKey = equityCache.keys().next().value;
    if (firstKey) equityCache.delete(firstKey);
  }
  equityCache.set(cacheKey, result);

  return result;
}

export function createDebouncedEquityRunner(delayMs = 150) {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return (
    params: {
      heroCards: Card[];
      boardCards: Card[];
      numOpponents: number;
      variant: GameVariant;
      iterations?: number;
    },
    onResult: (res: EquityResult) => void
  ) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      const result = calculateEquity(
        params.heroCards,
        params.boardCards,
        params.numOpponents,
        params.variant,
        params.iterations
      );
      onResult(result);
    }, delayMs);
  };
}

export function calculatePotOdds(callAmount: number, currentPot: number): number {
  if (callAmount <= 0) return 0;
  const totalPotAfterCall = currentPot + callAmount;
  if (totalPotAfterCall <= 0) return 0;
  return Number(((callAmount / totalPotAfterCall) * 100).toFixed(1));
}

export function calculateEV(
  equityPct: number,
  currentPot: number,
  callAmount: number
): number {
  const eq = Math.max(0, Math.min(100, equityPct)) / 100;
  if (callAmount <= 0) {
    return Number((eq * currentPot).toFixed(1));
  }
  const profitWhenWin = currentPot;
  const ev = eq * profitWhenWin - (1 - eq) * callAmount;
  return Number(ev.toFixed(1));
}

export function calculateSPR(effectiveStack: number, currentPot: number): number {
  if (currentPot <= 0) return 99;
  return Number((effectiveStack / currentPot).toFixed(1));
}