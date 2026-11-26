import { Card, GameVariant, Rank, Suit } from '../types/poker';

export const SUITS: Suit[] = ['s', 'h', 'd', 'c'];

export const FULL_DECK_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export const SHORT_DECK_RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];

export const RANK_TO_CHAR: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: 'T',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

export const CHAR_TO_RANK: Record<string, Rank> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  t: 10,
  J: 11,
  j: 11,
  Q: 12,
  q: 12,
  K: 13,
  k: 13,
  A: 14,
  a: 14,
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  s: '\u2660', // Spade
  h: '\u2665', // Heart
  d: '\u2666', // Diamond
  c: '\u2663', // Club
};

export const SUIT_NAMES_TH: Record<Suit, string> = {
  s: 'โพดำ',
  h: 'โพแดง',
  d: 'ข้าวหลามตัด',
  c: 'ดอกจิก',
};

export function getRankLabel(rank: Rank): string {
  if (rank === 10) return '10';
  return RANK_TO_CHAR[rank];
}

export function formatCard(card: Card): string {
  return `${RANK_TO_CHAR[card.rank]}${card.suit}`;
}

export function parseCard(code: string): Card | null {
  const trimmed = code.trim();
  if (trimmed.length < 2) return null;

  let rankPart = trimmed.slice(0, -1);
  const suitPart = trimmed.slice(-1).toLowerCase() as Suit;

  if (rankPart === '10') {
    rankPart = 'T';
  }

  const rank = CHAR_TO_RANK[rankPart];
  if (!rank || !SUITS.includes(suitPart)) {
    return null;
  }

  return {
    rank,
    suit: suitPart,
    code: `${RANK_TO_CHAR[rank]}${suitPart}`,
  };
}

export function createDeck(variant: GameVariant = 'cash'): Card[] {
  const ranks = variant === 'short_deck' ? SHORT_DECK_RANKS : FULL_DECK_RANKS;
  const deck: Card[] = [];

  for (const suit of SUITS) {
    for (const rank of ranks) {
      deck.push({
        rank,
        suit,
        code: `${RANK_TO_CHAR[rank]}${suit}`,
      });
    }
  }

  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function removeKnownCards(deck: Card[], knownCards: Card[]): Card[] {
  if (knownCards.length === 0) return [...deck];
  const knownSet = new Set(knownCards.map((c) => c.code));
  return deck.filter((c) => !knownSet.has(c.code));
}
