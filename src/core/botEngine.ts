import {
  ActionType,
  BettingStreet,
  BotPersona,
  Card,
  GameVariant,
  PlayerState,
  PlayerStatsHUD,
} from '../types/poker';
import {
  calculateEquity,
  calculatePotOdds,
  calculateSPR,
  estimatePreFlopStrength,
} from './equityCalculator';

export interface BotDecisionContext {
  bot: PlayerState;
  boardCards: Card[];
  street: BettingStreet;
  potSize: number;
  currentHighestBet: number;
  minRaiseAmount: number;
  bigBlind: number;
  activeOpponents: number;
  variant: GameVariant;
  heroHud?: PlayerStatsHUD;
}

export interface BotDecisionResult {
  action: ActionType;
  amount: number;
  isBluff: boolean;
}

export function getPersonaForLevel(level: number, seatOffset = 0): BotPersona {
  if (level <= 2) return 'Rookie';
  if (level <= 4) return 'ABC';
  if (level <= 6) {
    const personas: BotPersona[] = ['Rock', 'CallingStation', 'Maniac', 'TAG'];
    return personas[seatOffset % personas.length];
  }
  if (level <= 8) return 'Shark';
  return 'GTO';
}

export function decideBotAction(ctx: BotDecisionContext): BotDecisionResult {
  const {
    bot,
    boardCards,
    street,
    potSize,
    currentHighestBet,
    minRaiseAmount,
    bigBlind,
    activeOpponents,
    variant,
    heroHud,
  } = ctx;

  const level = bot.botLevel ?? 3;
  const persona = bot.persona ?? getPersonaForLevel(level, bot.seatIndex);
  const toCall = Math.max(0, currentHighestBet - bot.currentBet);

  // If bot has no chips left, can only check
  if (bot.chips <= 0) {
    return { action: 'check', amount: 0, isBluff: false };
  }

  // Fast strength evaluation
  const eqRes =
    street === 'preflop'
      ? estimatePreFlopStrength(bot.holeCards, activeOpponents, variant)
      : calculateEquity(bot.holeCards, boardCards, activeOpponents, variant, 260);

  const equity = eqRes.equityPct;
  const potOdds = calculatePotOdds(toCall, potSize);
  const spr = calculateSPR(bot.chips, Math.max(potSize, bigBlind * 2));

  // Adaptive Memory: Analyze Hero tendencies for Level 7-10
  let heroFoldFreq = 0.45;
  let heroVpipPct = 35;
  if (heroHud && heroHud.hands >= 4) {
    heroVpipPct = (heroHud.vpipCount / heroHud.hands) * 100;
    if (heroHud.facedBetCount >= 3) {
      heroFoldFreq = heroHud.foldToBetCount / heroHud.facedBetCount;
    }
  }

  // Persona modifiers
  let entryThreshold = 42;
  let raiseThreshold = 62;
  let bluffChance = 0.05;

  switch (persona) {
    case 'Rookie':
      entryThreshold = 34;
      raiseThreshold = 74;
      bluffChance = 0.0;
      break;
    case 'ABC':
      entryThreshold = 44;
      raiseThreshold = 64;
      bluffChance = 0.04;
      break;
    case 'Rock':
      entryThreshold = 53;
      raiseThreshold = 70;
      bluffChance = 0.02;
      break;
    case 'CallingStation':
      entryThreshold = 29;
      raiseThreshold = 76;
      bluffChance = 0.03;
      break;
    case 'Maniac':
      entryThreshold = 32;
      raiseThreshold = 49;
      bluffChance = 0.28;
      break;
    case 'TAG':
      entryThreshold = 47;
      raiseThreshold = 60;
      bluffChance = 0.1;
      break;
    case 'Shark':
      entryThreshold = 45;
      raiseThreshold = 58;
      bluffChance = heroFoldFreq > 0.58 ? 0.24 : heroVpipPct > 55 ? 0.05 : 0.13;
      break;
    case 'GTO':
      entryThreshold = Math.max(36, potOdds + 2);
      raiseThreshold = 57;
      bluffChance = heroFoldFreq > 0.62 ? 0.22 : heroFoldFreq < 0.3 ? 0.06 : 0.14;
      break;
  }

  // Short-stack Tournament / Scenario Push-Fold logic (< 10 BB)
  const stackInBB = bot.chips / Math.max(1, bigBlind);
  if (stackInBB <= 9 && street === 'preflop' && level >= 4) {
    if (equity >= 48) {
      return {
        action: 'allin',
        amount: bot.currentBet + bot.chips,
        isBluff: false,
      };
    }
  }

  const roll = Math.random();
  const wantsToBluff = roll < bluffChance && street !== 'preflop' && activeOpponents <= 2;

  // Helper to compute legal raise target (total bet on this street)
  const computeRaiseTotal = (potMultiplier: number): BotDecisionResult => {
    const desiredExtra = Math.max(
      minRaiseAmount,
      Math.round((potSize + toCall) * potMultiplier)
    );
    const desiredTotalBet = currentHighestBet + desiredExtra;
    const maxPossibleTotal = bot.currentBet + bot.chips;

    if (desiredTotalBet >= maxPossibleTotal * 0.85 || spr <= 1.3) {
      return {
        action: 'allin',
        amount: maxPossibleTotal,
        isBluff: wantsToBluff && equity < 50,
      };
    }

    const clampedTotal = Math.max(
      currentHighestBet + minRaiseAmount,
      Math.min(desiredTotalBet, maxPossibleTotal)
    );

    if (clampedTotal >= maxPossibleTotal) {
      return {
        action: 'allin',
        amount: maxPossibleTotal,
        isBluff: wantsToBluff && equity < 50,
      };
    }

    return {
      action: 'raise',
      amount: clampedTotal,
      isBluff: wantsToBluff && equity < 50,
    };
  };

  // CASE 1: Facing no bet (can Check or Bet/Raise)
  if (toCall === 0) {
    if (equity >= raiseThreshold) {
      // Value bet sizing scales with skill & persona
      const mult =
        persona === 'Maniac'
          ? 0.85
          : level >= 7 && heroVpipPct > 55
          ? 0.78
          : 0.62;
      return computeRaiseTotal(mult);
    }

    if (wantsToBluff) {
      return computeRaiseTotal(0.55);
    }

    return { action: 'check', amount: 0, isBluff: false };
  }

  // CASE 2: Facing a bet (Fold / Call / Raise / All-in)
  if (toCall >= bot.chips) {
    // Facing an all-in or stack-committing bet
    const callNeededEq = persona === 'CallingStation' ? potOdds - 8 : potOdds - 1.5;
    if (equity >= Math.max(28, callNeededEq)) {
      return {
        action: 'allin',
        amount: bot.currentBet + bot.chips,
        isBluff: false,
      };
    }
    return { action: 'fold', amount: 0, isBluff: false };
  }

  // Strong hand -> Value Raise
  if (equity >= raiseThreshold + 6 && bot.chips > toCall + minRaiseAmount) {
    return computeRaiseTotal(0.68);
  }

  // Bluff Raise occasionally for Maniac / Shark / GTO
  if (
    wantsToBluff &&
    toCall <= potSize * 0.5 &&
    bot.chips > toCall + minRaiseAmount * 2
  ) {
    return computeRaiseTotal(0.6);
  }

  // Pot-odds aware call check
  const effectiveRequiredEq =
    persona === 'CallingStation'
      ? Math.max(18, potOdds - 12)
      : persona === 'Rock'
      ? Math.max(entryThreshold, potOdds + 5)
      : level >= 5
      ? Math.max(potOdds - 2, entryThreshold - 8)
      : entryThreshold;

  if (equity >= effectiveRequiredEq) {
    return {
      action: 'call',
      amount: Math.min(toCall, bot.chips),
      isBluff: false,
    };
  }

  return { action: 'fold', amount: 0, isBluff: false };
}
