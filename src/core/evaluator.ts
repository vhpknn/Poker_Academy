import {
  Card,
  GameVariant,
  HandCategory,
  HandEvaluation,
  Rank,
} from '../types/poker';

interface HandMeta {
  en: string;
  th: string;
}

export const HAND_CATEGORY_LABELS: Record<HandCategory, HandMeta> = {
  royal_flush: { en: 'Royal Flush', th: 'รอยัลฟลัช (ใหญ่สุด)' },
  straight_flush: { en: 'Straight Flush', th: 'สเตรทฟลัช (เรียงสีเดียวกัน)' },
  four_of_a_kind: { en: 'Four of a Kind', th: 'โฟร์การ์ด (หาม / ไพ่ซ้ำ 4 ใบ)' },
  full_house: { en: 'Full House', th: 'ฟูลเฮาส์ (ตองคู่)' },
  flush: { en: 'Flush', th: 'ฟลัช (สีเดียวกัน 5 ใบ)' },
  straight: { en: 'Straight', th: 'สเตรท (ไพ่เรียงกัน 5 ใบ)' },
  three_of_a_kind: { en: 'Three of a Kind', th: 'ตอง (ไพ่ซ้ำ 3 ใบ)' },
  two_pair: { en: 'Two Pair', th: 'สองคู่' },
  one_pair: { en: 'One Pair', th: 'หนึ่งคู่' },
  high_card: { en: 'High Card', th: 'ไพ่สูง (ไม่มีคู่)' },
};

function getCategoryRank(category: HandCategory, variant: GameVariant): number {
  const isShortDeck = variant === 'short_deck';
  switch (category) {
    case 'royal_flush':
      return 9;
    case 'straight_flush':
      return 8;
    case 'four_of_a_kind':
      return 7;
    case 'full_house':
      // Short Deck rule: Flush beats Full House
      return isShortDeck ? 5 : 6;
    case 'flush':
      return isShortDeck ? 6 : 5;
    case 'straight':
      return 4;
    case 'three_of_a_kind':
      return 3;
    case 'two_pair':
      return 2;
    case 'one_pair':
      return 1;
    case 'high_card':
    default:
      return 0;
  }
}

function encodeScore(categoryRank: number, tiebreakers: number[]): number {
  let score = categoryRank * Math.pow(15, 5);
  for (let i = 0; i < 5; i++) {
    const val = tiebreakers[i] ?? 0;
    score += val * Math.pow(15, 4 - i);
  }
  return score;
}

function checkStraight5(sortedUniqueDesc: number[], variant: GameVariant): number | null {
  if (sortedUniqueDesc.length !== 5) return null;

  if (sortedUniqueDesc[0] - sortedUniqueDesc[4] === 4) {
    return sortedUniqueDesc[0];
  }

  // Wheel straight check:
  // Standard deck: A-5-4-3-2 -> 5-high straight
  if (
    variant !== 'short_deck' &&
    sortedUniqueDesc[0] === 14 &&
    sortedUniqueDesc[1] === 5 &&
    sortedUniqueDesc[2] === 4 &&
    sortedUniqueDesc[3] === 3 &&
    sortedUniqueDesc[4] === 2
  ) {
    return 5;
  }

  // Short deck (6+): A-9-8-7-6 -> 9-high straight
  if (
    variant === 'short_deck' &&
    sortedUniqueDesc[0] === 14 &&
    sortedUniqueDesc[1] === 9 &&
    sortedUniqueDesc[2] === 8 &&
    sortedUniqueDesc[3] === 7 &&
    sortedUniqueDesc[4] === 6
  ) {
    return 9;
  }

  return null;
}

function evaluateExactFive(fiveCards: Card[], variant: GameVariant): HandEvaluation {
  const sorted = [...fiveCards].sort((a, b) => b.rank - a.rank);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  const freqMap = new Map<Rank, Card[]>();
  for (const card of sorted) {
    const group = freqMap.get(card.rank) || [];
    group.push(card);
    freqMap.set(card.rank, group);
  }

  const groups = Array.from(freqMap.entries()).sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  const uniqueRanksDesc = groups.map((g) => g[0]);
  const straightHigh =
    groups.length === 5 ? checkStraight5(uniqueRanksDesc, variant) : null;

  let category: HandCategory = 'high_card';
  let tiebreakers: number[] = [];
  let highlightCodes: string[] = [];

  if (isFlush && straightHigh !== null) {
    category = straightHigh === 14 ? 'royal_flush' : 'straight_flush';
    tiebreakers = [straightHigh, 0, 0, 0, 0];
    highlightCodes = sorted.map((c) => c.code);
  } else if (groups[0][1].length === 4) {
    category = 'four_of_a_kind';
    tiebreakers = [groups[0][0], groups[1][0], 0, 0, 0];
    highlightCodes = groups[0][1].map((c) => c.code);
  } else if (groups[0][1].length === 3 && groups[1][1].length === 2) {
    category = 'full_house';
    tiebreakers = [groups[0][0], groups[1][0], 0, 0, 0];
    highlightCodes = sorted.map((c) => c.code);
  } else if (isFlush) {
    category = 'flush';
    tiebreakers = sorted.map((c) => c.rank);
    highlightCodes = sorted.map((c) => c.code);
  } else if (straightHigh !== null) {
    category = 'straight';
    tiebreakers = [straightHigh, 0, 0, 0, 0];
    highlightCodes = sorted.map((c) => c.code);
  } else if (groups[0][1].length === 3) {
    category = 'three_of_a_kind';
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0], 0, 0];
    highlightCodes = groups[0][1].map((c) => c.code);
  } else if (groups[0][1].length === 2 && groups[1][1].length === 2) {
    category = 'two_pair';
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0], 0, 0];
    highlightCodes = [
      ...groups[0][1].map((c) => c.code),
      ...groups[1][1].map((c) => c.code),
    ];
  } else if (groups[0][1].length === 2) {
    category = 'one_pair';
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0], groups[3][0], 0];
    highlightCodes = groups[0][1].map((c) => c.code);
  } else {
    category = 'high_card';
    tiebreakers = sorted.map((c) => c.rank);
    highlightCodes = [];
  }

  const categoryRank = getCategoryRank(category, variant);
  const score = encodeScore(categoryRank, tiebreakers);
  const labels = HAND_CATEGORY_LABELS[category];

  return {
    category,
    categoryRank,
    score,
    nameEn: labels.en,
    nameTh: labels.th,
    bestFiveCodes: sorted.map((c) => c.code),
    highlightCodes,
  };
}

function evaluatePartialCards(cards: Card[]): HandEvaluation {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const freqMap = new Map<Rank, Card[]>();
  for (const c of sorted) {
    const list = freqMap.get(c.rank) || [];
    list.push(c);
    freqMap.set(c.rank, list);
  }
  const groups = Array.from(freqMap.entries()).sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  if (groups.length > 0 && groups[0][1].length >= 2) {
    const labels = HAND_CATEGORY_LABELS.one_pair;
    return {
      category: 'one_pair',
      categoryRank: 1,
      score: encodeScore(1, [groups[0][0], groups[1]?.[0] ?? 0, 0, 0, 0]),
      nameEn: 'Pocket Pair',
      nameTh: `${labels.th} (ไพ่คู่ในมือ)`,
      bestFiveCodes: sorted.map((c) => c.code),
      highlightCodes: groups[0][1].map((c) => c.code),
    };
  }

  const labels = HAND_CATEGORY_LABELS.high_card;
  return {
    category: 'high_card',
    categoryRank: 0,
    score: encodeScore(0, sorted.map((c) => c.rank)),
    nameEn: labels.en,
    nameTh: labels.th,
    bestFiveCodes: sorted.map((c) => c.code),
    highlightCodes: [],
  };
}

export function evaluateHand(
  cards: Card[],
  variant: GameVariant = 'cash'
): HandEvaluation {
  if (cards.length < 5) {
    return evaluatePartialCards(cards);
  }

  if (cards.length === 5) {
    return evaluateExactFive(cards, variant);
  }

  let bestEval: HandEvaluation | null = null;
  const n = cards.length;
  const combo: Card[] = new Array(5);

  for (let a = 0; a < n - 4; a++) {
    combo[0] = cards[a];
    for (let b = a + 1; b < n - 3; b++) {
      combo[1] = cards[b];
      for (let c = b + 1; c < n - 2; c++) {
        combo[2] = cards[c];
        for (let d = c + 1; d < n - 1; d++) {
          combo[3] = cards[d];
          for (let e = d + 1; e < n; e++) {
            combo[4] = cards[e];
            const current = evaluateExactFive(combo, variant);
            if (!bestEval || current.score > bestEval.score) {
              bestEval = current;
            }
          }
        }
      }
    }
  }

  return bestEval!;
}

export function compareHands(evalA: HandEvaluation, evalB: HandEvaluation): number {
  if (evalA.score > evalB.score) return 1;
  if (evalA.score < evalB.score) return -1;
  return 0;
}

export function getHandRankingList(variant: GameVariant = 'cash'): Array<{
  rankOrder: number;
  category: HandCategory;
  nameEn: string;
  nameTh: string;
  exampleCodes: string[];
}> {
  const order: HandCategory[] =
    variant === 'short_deck'
      ? [
          'royal_flush',
          'straight_flush',
          'four_of_a_kind',
          'flush',
          'full_house',
          'straight',
          'three_of_a_kind',
          'two_pair',
          'one_pair',
          'high_card',
        ]
      : [
          'royal_flush',
          'straight_flush',
          'four_of_a_kind',
          'full_house',
          'flush',
          'straight',
          'three_of_a_kind',
          'two_pair',
          'one_pair',
          'high_card',
        ];

  const examples: Record<HandCategory, string[]> = {
    royal_flush: ['As', 'Ks', 'Qs', 'Js', 'Ts'],
    straight_flush: ['9h', '8h', '7h', '6h', variant === 'short_deck' ? 'Ah' : '5h'],
    four_of_a_kind: ['Kd', 'Ks', 'Kh', 'Kc', 'Ad'],
    full_house: ['Qh', 'Qd', 'Qc', '9s', '9h'],
    flush: ['Ad', 'Jd', '9d', '7d', '6d'],
    straight: ['Tc', '9d', '8h', '7s', '6c'],
    three_of_a_kind: ['Js', 'Jh', 'Jd', 'Ac', '8s'],
    two_pair: ['Ah', 'Ac', 'Ts', 'Td', '7h'],
    one_pair: ['Ks', 'Kd', 'Qc', '9h', '6s'],
    high_card: ['As', 'Qd', 'Tc', '8h', '6s'],
  };

  return order.map((cat, idx) => ({
    rankOrder: idx + 1,
    category: cat,
    nameEn: HAND_CATEGORY_LABELS[cat].en,
    nameTh: HAND_CATEGORY_LABELS[cat].th,
    exampleCodes: examples[cat],
  }));
}
