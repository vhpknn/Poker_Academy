import type { GameVariant } from '../types/poker';

export interface ParsedSimpleCard {
  rank: number; // 2..14
  suit: number; // 0=s, 1=h, 2=d, 3=c
  code: string;
}

export interface LiveSpotResult {
  equityPct: number;
  tiePct: number;
  potOddsPct: number;
  evBB: number;
  spr: number;
  signal: 'green' | 'yellow' | 'red';
  recommendedAction: string;
  headlineTH: string;
  reasonTH: string;
  strategyTag: string;
  isBlunderToFold: boolean;
  isBlunderToCall: boolean;
}

const RANK_STR_TO_NUM: Record<string, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

const NUM_TO_RANK_CHAR: Record<number, string> = {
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

const SUIT_TO_INT: Record<string, number> = { s: 0, h: 1, d: 2, c: 3 };
const INT_TO_SUIT: string[] = ['s', 'h', 'd', 'c'];

export function parseAnyCard(raw: unknown): ParsedSimpleCard | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.length < 2) return null;
    const sChar = trimmed.slice(-1).toLowerCase();
    const rPart = trimmed.slice(0, -1).toUpperCase();
    const rNum = RANK_STR_TO_NUM[rPart];
    const sInt = SUIT_TO_INT[sChar];
    if (!rNum || sInt === undefined) return null;
    return { rank: rNum, suit: sInt, code: `${NUM_TO_RANK_CHAR[rNum]}${sChar}` };
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.code === 'string' && obj.code.length >= 2) {
      return parseAnyCard(obj.code);
    }
    const rRaw = obj.rank;
    const sRaw = String(obj.suit ?? '').toLowerCase();
    const rNum =
      typeof rRaw === 'number'
        ? rRaw
        : RANK_STR_TO_NUM[String(rRaw ?? '').toUpperCase()];
    const sInt = SUIT_TO_INT[sRaw];
    if (!rNum || sInt === undefined) return null;
    return { rank: rNum, suit: sInt, code: `${NUM_TO_RANK_CHAR[rNum]}${sRaw}` };
  }
  return null;
}

function findTopStraight(rankMask: number, shortDeck: boolean): number {
  for (let top = 14; top >= (shortDeck ? 10 : 6); top--) {
    const need =
      (1 << top) |
      (1 << (top - 1)) |
      (1 << (top - 2)) |
      (1 << (top - 3)) |
      (1 << (top - 4));
    if ((rankMask & need) === need) return top;
  }
  if (shortDeck) {
    const wheel6 = (1 << 14) | (1 << 6) | (1 << 7) | (1 << 8) | (1 << 9);
    if ((rankMask & wheel6) === wheel6) return 9;
  } else {
    const wheel5 = (1 << 14) | (1 << 2) | (1 << 3) | (1 << 4) | (1 << 5);
    if ((rankMask & wheel5) === wheel5) return 5;
  }
  return 0;
}

function score7Cards(cards: ParsedSimpleCard[], shortDeck: boolean): number {
  const counts = new Int8Array(15);
  const suitCounts = new Int8Array(4);
  const suitMasks = new Int32Array(4);
  let allMask = 0;

  for (let i = 0; i < cards.length; i++) {
    const r = cards[i].rank;
    const s = cards[i].suit;
    counts[r]++;
    suitCounts[s]++;
    const bit = 1 << r;
    suitMasks[s] |= bit;
    allMask |= bit;
  }

  let flushSuit = -1;
  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] >= 5) {
      flushSuit = s;
      break;
    }
  }

  if (flushSuit !== -1) {
    const sfTop = findTopStraight(suitMasks[flushSuit], shortDeck);
    if (sfTop > 0) return 8e10 + sfTop;
  }

  let quad = 0;
  const trips: number[] = [];
  const pairs: number[] = [];
  const singles: number[] = [];

  for (let r = 14; r >= 2; r--) {
    const c = counts[r];
    if (c === 4) quad = r;
    else if (c === 3) trips.push(r);
    else if (c === 2) pairs.push(r);
    else if (c === 1) singles.push(r);
  }

  if (quad > 0) {
    let kicker = 0;
    for (let r = 14; r >= 2; r--) {
      if (r !== quad && counts[r] > 0) {
        kicker = r;
        break;
      }
    }
    return 7e10 + quad * 100 + kicker;
  }

  const hasFullHouse =
    trips.length >= 2 || (trips.length === 1 && pairs.length >= 1);
  const fhCat = shortDeck ? 5e10 : 6e10;
  const flCat = shortDeck ? 6e10 : 5e10;

  if (shortDeck && flushSuit !== -1) {
    let flScore = flCat;
    let mult = 1e8;
    let picked = 0;
    for (let r = 14; r >= 2 && picked < 5; r--) {
      if ((suitMasks[flushSuit] & (1 << r)) !== 0) {
        flScore += r * mult;
        mult /= 100;
        picked++;
      }
    }
    return flScore;
  }

  if (hasFullHouse) {
    const topTrip = trips[0];
    const secondPart = trips.length >= 2 ? trips[1] : pairs[0];
    return fhCat + topTrip * 100 + secondPart;
  }

  if (!shortDeck && flushSuit !== -1) {
    let flScore = flCat;
    let mult = 1e8;
    let picked = 0;
    for (let r = 14; r >= 2 && picked < 5; r--) {
      if ((suitMasks[flushSuit] & (1 << r)) !== 0) {
        flScore += r * mult;
        mult /= 100;
        picked++;
      }
    }
    return flScore;
  }

  const stTop = findTopStraight(allMask, shortDeck);
  if (stTop > 0) return 4e10 + stTop;

  if (trips.length > 0) {
    const k1 = singles[0] ?? 0;
    const k2 = singles[1] ?? 0;
    return 3e10 + trips[0] * 1e4 + k1 * 100 + k2;
  }

  if (pairs.length >= 2) {
    let kicker = 0;
    for (let r = 14; r >= 2; r--) {
      if (r !== pairs[0] && r !== pairs[1] && counts[r] > 0) {
        kicker = r;
        break;
      }
    }
    return 2e10 + pairs[0] * 1e4 + pairs[1] * 100 + kicker;
  }

  if (pairs.length === 1) {
    const k1 = singles[0] ?? 0;
    const k2 = singles[1] ?? 0;
    const k3 = singles[2] ?? 0;
    return 1e10 + pairs[0] * 1e6 + k1 * 1e4 + k2 * 100 + k3;
  }

  return (
    (singles[0] ?? 0) * 1e8 +
    (singles[1] ?? 0) * 1e6 +
    (singles[2] ?? 0) * 1e4 +
    (singles[3] ?? 0) * 100 +
    (singles[4] ?? 0)
  );
}

function getPreflopComboInfo(c1: ParsedSimpleCard, c2: ParsedSimpleCard) {
  const hi = Math.max(c1.rank, c2.rank);
  const lo = Math.min(c1.rank, c2.rank);
  const isPair = hi === lo;
  const suited = !isPair && c1.suit === c2.suit;
  const label = isPair
    ? `${NUM_TO_RANK_CHAR[hi]}${NUM_TO_RANK_CHAR[lo]}`
    : `${NUM_TO_RANK_CHAR[hi]}${NUM_TO_RANK_CHAR[lo]}${suited ? 's' : 'o'}`;

  let score = 0;
  if (isPair) {
    score = Math.min(100, 48 + hi * 4);
  } else {
    const gap = hi - lo;
    const conn = gap === 1 ? 6 : gap === 2 ? 3 : gap === 3 ? 1 : -2;
    score = Math.round(hi * 3.4 + lo * 1.85 + (suited ? 9 : 0) + conn);
  }
  return { label, score };
}

const POS_CUTOFF: Record<string, number> = {
  UTG: 70,
  MP: 62,
  CO: 53,
  BTN: 42,
  SB: 48,
  BB: 46,
};

export function computeLiveSpotMath(params: {
  heroCards: unknown[];
  boardCards: unknown[];
  activeOpponents: number;
  position: string;
  pot: number;
  callAmount: number;
  heroStack: number;
  bigBlind: number;
  variant: GameVariant;
  iterations?: number;
}): LiveSpotResult {
  const hero = params.heroCards.map(parseAnyCard).filter((c): c is ParsedSimpleCard => c !== null);
  const board = params.boardCards.map(parseAnyCard).filter((c): c is ParsedSimpleCard => c !== null);
  const oppCount = Math.max(1, Math.min(8, params.activeOpponents));
  const bb = Math.max(1, params.bigBlind);
  const potOddsPct =
    params.callAmount > 0
      ? (params.callAmount / Math.max(1, params.pot + params.callAmount)) * 100
      : 0;
  const spr = params.pot > 0 ? params.heroStack / params.pot : 0;

  if (hero.length < 2) {
    return {
      equityPct: 0,
      tiePct: 0,
      potOddsPct,
      evBB: 0,
      spr,
      signal: 'yellow',
      recommendedAction: 'WAIT',
      headlineTH: 'กดแจกไพ่หรือเลือกไพ่ในมือให้ครบ 2 ใบเพื่อเริ่มคำนวณ',
      reasonTH: 'ระบบพร้อมวิเคราะห์เปอร์เซ็นต์ชนะและ Pot Odds ทันทีที่มีไพ่ครบครับ',
      strategyTag: 'Waiting',
      isBlunderToFold: false,
      isBlunderToCall: false,
    };
  }

  const shortDeck = params.variant === 'short_deck';
  const minRank = shortDeck ? 6 : 2;
  const usedSet = new Set<string>([...hero, ...board].map((c) => c.code));

  const remainingDeck: ParsedSimpleCard[] = [];
  for (let r = minRank; r <= 14; r++) {
    for (let s = 0; s < 4; s++) {
      const code = `${NUM_TO_RANK_CHAR[r]}${INT_TO_SUIT[s]}`;
      if (!usedSet.has(code)) {
        remainingDeck.push({ rank: r, suit: s, code });
      }
    }
  }

  const trials = params.iterations ?? 360;
  const boardNeed = Math.max(0, 5 - board.length);
  const totalDraw = boardNeed + oppCount * 2;

  let wins = 0;
  let ties = 0;

  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < totalDraw; i++) {
      const j = i + Math.floor(Math.random() * (remainingDeck.length - i));
      const tmp = remainingDeck[i];
      remainingDeck[i] = remainingDeck[j];
      remainingDeck[j] = tmp;
    }

    const fullBoard =
      boardNeed > 0
        ? [...board, ...remainingDeck.slice(0, boardNeed)]
        : board;

    const heroScore = score7Cards([...hero, ...fullBoard], shortDeck);
    let bestOpp = -1;

    for (let o = 0; o < oppCount; o++) {
      const offset = boardNeed + o * 2;
      const oppScore = score7Cards(
        [remainingDeck[offset], remainingDeck[offset + 1], ...fullBoard],
        shortDeck
      );
      if (oppScore > bestOpp) bestOpp = oppScore;
    }

    if (heroScore > bestOpp) wins++;
    else if (heroScore === bestOpp) ties++;
  }

  const tiePct = (ties / trials) * 100;
  const equityPct = ((wins + ties * 0.5) / trials) * 100;
  const evBB =
    ((equityPct / 100) * (params.pot + params.callAmount) - params.callAmount) / bb;

  const posKey = params.position.toUpperCase();
  const canCheck = params.callAmount === 0;

  if (board.length === 0) {
    const combo = getPreflopComboInfo(hero[0], hero[1]);
    const threshold = POS_CUTOFF[posKey] ?? 55;

    if (combo.score >= threshold + 8) {
      return {
        equityPct,
        tiePct,
        potOddsPct,
        evBB,
        spr,
        signal: 'green',
        recommendedAction: 'RAISE',
        headlineTH: `ไพ่แข็งแกร่ง (${combo.label} ตำแหน่ง ${posKey}) • โอกาสชนะ ${equityPct.toFixed(1)}%`,
        reasonTH: `ไพ่ ${combo.label} อยู่ในเกณฑ์เกทับเปิดเกมของตำแหน่ง ${posKey} แนะนำกด RAISE เพื่อชิงความได้เปรียบและคัดคู่แข่งออกครับ`,
        strategyTag: `Pre-Flop ${combo.label}`,
        isBlunderToFold: true,
        isBlunderToCall: false,
      };
    }

    if (combo.score >= threshold - 4 || canCheck) {
      return {
        equityPct,
        tiePct,
        potOddsPct,
        evBB,
        spr,
        signal: 'yellow',
        recommendedAction: canCheck ? 'CHECK' : 'CALL',
        headlineTH: `ไพ่เล่นได้ตามจังหวะ (${combo.label} ตำแหน่ง ${posKey}) • โอกาสชนะ ${equityPct.toFixed(1)}%`,
        reasonTH: canCheck
          ? `คุณดูไพ่ Flop ฟรีได้โดยไม่ต้องเสียชิปเพิ่ม แนะนำกด CHECK ครับ`
          : `ไพ่ ${combo.label} พอลุ้นดู Flop ได้ในต้นทุนที่ไม่แพงเกินไป แนะนำกด CALL ครับ`,
        strategyTag: `Playable ${combo.label}`,
        isBlunderToFold: canCheck,
        isBlunderToCall: false,
      };
    }

    return {
      equityPct,
      tiePct,
      potOddsPct,
      evBB,
      spr,
      signal: 'red',
      recommendedAction: 'FOLD',
      headlineTH: `ไพ่เริ่มต้นเสียเปรียบ (${combo.label} ตำแหน่ง ${posKey}) • โอกาสชนะ ${equityPct.toFixed(1)}%`,
      reasonTH: `ไพ่ ${combo.label} อ่อนแอเกินไปสำหรับตำแหน่ง ${posKey} (Pot Odds ${potOddsPct.toFixed(1)}%, คาดการณ์ ${evBB >= 0 ? '+' : ''}${evBB.toFixed(2)} BB) แนะนำกด FOLD เพื่อรักษาชิปไว้รอไพ่ที่ดีกว่าครับ`,
      strategyTag: `Fold ${combo.label}`,
      isBlunderToFold: false,
      isBlunderToCall: params.callAmount > 0,
    };
  }

  if (equityPct >= Math.max(56, potOddsPct + 14)) {
    return {
      equityPct,
      tiePct,
      potOddsPct,
      evBB,
      spr,
      signal: 'green',
      recommendedAction: canCheck ? 'RAISE' : 'RAISE',
      headlineTH: `หน้าไพ่ได้เปรียบสูง! โอกาสชนะ ${equityPct.toFixed(1)}% > Pot Odds ${potOddsPct.toFixed(1)}%`,
      reasonTH: `คาดการณ์กำไรระยะยาว +${evBB.toFixed(2)} BB แนะนำกด RAISE / BET เพื่อดึงมูลค่าชิปเข้ากองกลางเพิ่มครับ`,
      strategyTag: 'Value +EV',
      isBlunderToFold: true,
      isBlunderToCall: false,
    };
  }

  if (canCheck || equityPct >= potOddsPct - 2) {
    return {
      equityPct,
      tiePct,
      potOddsPct,
      evBB,
      spr,
      signal: 'yellow',
      recommendedAction: canCheck ? 'CHECK' : 'CALL',
      headlineTH: `โอกาสชนะ ${equityPct.toFixed(1)}% • Pot Odds ${potOddsPct.toFixed(1)}%`,
      reasonTH: canCheck
        ? `สามารถกด CHECK เพื่อดูไพ่ใบถัดไปฟรีโดยไม่เสี่ยงเสียชิปเพิ่มครับ`
        : `โอกาสชนะคุ้มกับราคาค่าตาม (${evBB >= 0 ? '+' : ''}${evBB.toFixed(2)} BB) แนะนำกด CALL ประคองขนาดกองกลางครับ`,
      strategyTag: canCheck ? 'Free Card' : 'Pot Odds Call',
      isBlunderToFold: canCheck,
      isBlunderToCall: false,
    };
  }

  return {
    equityPct,
    tiePct,
    potOddsPct,
    evBB,
    spr,
    signal: 'red',
    recommendedAction: 'FOLD',
    headlineTH: `ไม่คุ้มต้นทุน! โอกาสชนะ ${equityPct.toFixed(1)}% ต่ำกว่า Pot Odds ${potOddsPct.toFixed(1)}%`,
    reasonTH: `การจ่ายตามจุดนี้คาดการณ์ขาดทุน ${evBB.toFixed(2)} BB (-EV) แนะนำกด FOLD หมอบรักษาหน้าตักครับ`,
    strategyTag: 'Negative EV',
    isBlunderToFold: false,
    isBlunderToCall: true,
  };
}

const RANK_DISPLAY_TH: Record<number, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const SUIT_NAME_TH: string[] = ['โพดำ♠', 'โพแดง♥', 'ข้าวหลามตัด♦', 'ดอกจิก♣'];

function describeFiveCardHandTH(five: ParsedSimpleCard[], shortDeck: boolean): string {
  const counts = new Int8Array(15);
  const suitCounts = new Int8Array(4);
  let mask = 0;

  for (const c of five) {
    counts[c.rank]++;
    suitCounts[c.suit]++;
    mask |= 1 << c.rank;
  }

  let flushSuit = -1;
  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] === 5) flushSuit = s;
  }

  const stTop = findTopStraight(mask, shortDeck);

  if (flushSuit !== -1 && stTop > 0) {
    return stTop === 14
      ? `รอยัลฟลัช ${SUIT_NAME_TH[flushSuit]}!`
      : `สเตรทฟลัช ${SUIT_NAME_TH[flushSuit]} (สูง ${RANK_DISPLAY_TH[stTop]})`;
  }

  let quad = 0;
  let trip = 0;
  const pairs: number[] = [];
  const singles: number[] = [];

  for (let r = 14; r >= 2; r--) {
    if (counts[r] === 4) quad = r;
    else if (counts[r] === 3) trip = r;
    else if (counts[r] === 2) pairs.push(r);
    else if (counts[r] === 1) singles.push(r);
  }

  if (quad > 0) {
    return `โฟร์การ์ด ${RANK_DISPLAY_TH[quad]} (ตัวคุม ${RANK_DISPLAY_TH[singles[0] ?? 14]})`;
  }

  if (shortDeck && flushSuit !== -1) {
    const topR = Math.max(...five.map((c) => c.rank));
    return `ฟลัช${SUIT_NAME_TH[flushSuit]} (สูง ${RANK_DISPLAY_TH[topR]})`;
  }

  if (trip > 0 && pairs.length > 0) {
    return `ฟูลเฮาส์ (ตอง ${RANK_DISPLAY_TH[trip]} คู่ ${RANK_DISPLAY_TH[pairs[0]]})`;
  }

  if (!shortDeck && flushSuit !== -1) {
    const topR = Math.max(...five.map((c) => c.rank));
    return `ฟลัช${SUIT_NAME_TH[flushSuit]} (สูง ${RANK_DISPLAY_TH[topR]})`;
  }

  if (stTop > 0) {
    return `สเตรท เรียงถึง ${RANK_DISPLAY_TH[stTop]}`;
  }

  if (trip > 0) {
    return `ตอง ${RANK_DISPLAY_TH[trip]} (คุม ${RANK_DISPLAY_TH[singles[0] ?? 2]})`;
  }

  if (pairs.length >= 2) {
    return `สองคู่ ${RANK_DISPLAY_TH[pairs[0]]} กับ ${RANK_DISPLAY_TH[pairs[1]]} (คุม ${RANK_DISPLAY_TH[singles[0] ?? 2]})`;
  }

  if (pairs.length === 1) {
    return `คู่ ${RANK_DISPLAY_TH[pairs[0]]} (ตัวคุม ${RANK_DISPLAY_TH[singles[0] ?? 2]})`;
  }

  return `ไพ่สูง ${RANK_DISPLAY_TH[singles[0] ?? 14]} (รอง ${RANK_DISPLAY_TH[singles[1] ?? 2]})`;
}

export interface EvaluatedSeatHand {
  score: number;
  handNameTH: string;
  heroLiveBadgeTH: string;
  bestFiveCodes: string[];
}

export function evaluatePlayerHandTH(
  holeRaw: unknown[],
  boardRaw: unknown[],
  positionLabel = '',
  variant: GameVariant = 'cash'
): EvaluatedSeatHand | null {
  const hole = holeRaw.map(parseAnyCard).filter((c): c is ParsedSimpleCard => c !== null);
  const board = boardRaw.map(parseAnyCard).filter((c): c is ParsedSimpleCard => c !== null);
  if (hole.length < 2) return null;

  const posPrefix = positionLabel ? `[${positionLabel}] ` : '';

  if (board.length < 3) {
    const hi = Math.max(hole[0].rank, hole[1].rank);
    const lo = Math.min(hole[0].rank, hole[1].rank);
    const isPair = hi === lo;
    const suited = !isPair && hole[0].suit === hole[1].suit;
    const preDesc = isPair
      ? `ไพ่คู่ ${RANK_DISPLAY_TH[hi]}-${RANK_DISPLAY_TH[lo]}`
      : `ไพ่ ${RANK_DISPLAY_TH[hi]}-${RANK_DISPLAY_TH[lo]} ${suited ? 'ดอกเดียวกัน' : 'คนละดอก'}`;

    return {
      score: hi * 100 + lo,
      handNameTH: preDesc,
      heroLiveBadgeTH: `${posPrefix}${preDesc}`,
      bestFiveCodes: [],
    };
  }

  const all = [...hole, ...board];
  const shortDeck = variant === 'short_deck';
  const n = all.length;

  let bestScore = -1;
  let bestFive: ParsedSimpleCard[] = all.slice(0, 5);

  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const sub = [all[a], all[b], all[c], all[d], all[e]];
            const sc = score7Cards(sub, shortDeck);
            if (sc > bestScore) {
              bestScore = sc;
              bestFive = sub;
            }
          }
        }
      }
    }
  }

  const handNameTH = describeFiveCardHandTH(bestFive, shortDeck);
  return {
    score: bestScore,
    handNameTH,
    heroLiveBadgeTH: `${posPrefix}${handNameTH}`,
    bestFiveCodes: bestFive.map((c) => c.code),
  };
}

export interface ShowdownSeatInput {
  seatIndex: number;
  name: string;
  positionLabel?: string;
  folded: boolean;
  holeCards: unknown[];
}

export interface ShowdownSummaryResult {
  winnerSeats: number[];
  winningCardCodes: string[];
  bannerTH: string;
  seatBadgesTH: Record<number, string>;
  seatDetailLogsTH: string[];
}

export function buildShowdownSummary(
  seats: ShowdownSeatInput[],
  boardRaw: unknown[],
  variant: GameVariant = 'cash'
): ShowdownSummaryResult {
  const evalMap = new Map<number, EvaluatedSeatHand>();
  seats.forEach((s) => {
    const ev = evaluatePlayerHandTH(s.holeCards, boardRaw, s.positionLabel ?? '', variant);
    if (ev) evalMap.set(s.seatIndex, ev);
  });

  const activeSeats = seats.filter((s) => !s.folded);
  const seatBadgesTH: Record<number, string> = {};
  const seatDetailLogsTH: string[] = [];

  if (activeSeats.length === 1) {
    const sole = activeSeats[0];
    const solePos = sole.positionLabel ? `[${sole.positionLabel}]` : '';
    const soleEv = evalMap.get(sole.seatIndex);
    seats.forEach((s) => {
      const ev = evalMap.get(s.seatIndex);
      if (s.seatIndex === sole.seatIndex) {
        seatBadgesTH[s.seatIndex] = `🏆 ชนะ (คู่แข่งหมอบหมด)${ev ? ` • ${ev.handNameTH}` : ''}`;
      } else if (ev) {
        seatBadgesTH[s.seatIndex] = `หมอบ (${ev.handNameTH})`;
      }
    });
    const bannerTH = `🏆 ${sole.name} ${solePos} ชนะกองกลางทันที เพราะผู้เล่นคนอื่นหมอบหมด!`;
    return {
      winnerSeats: [sole.seatIndex],
      winningCardCodes: soleEv?.bestFiveCodes ?? [],
      bannerTH,
      seatBadgesTH,
      seatDetailLogsTH: [bannerTH],
    };
  }

  let maxScore = -1;
  activeSeats.forEach((s) => {
    const sc = evalMap.get(s.seatIndex)?.score ?? -1;
    if (sc > maxScore) maxScore = sc;
  });

  const winners = activeSeats.filter((s) => (evalMap.get(s.seatIndex)?.score ?? -2) === maxScore);
  const losers = activeSeats
    .filter((s) => (evalMap.get(s.seatIndex)?.score ?? -2) < maxScore)
    .sort((a, b) => (evalMap.get(b.seatIndex)?.score ?? 0) - (evalMap.get(a.seatIndex)?.score ?? 0));

  const winnerSeats = winners.map((w) => w.seatIndex);
  const winCodeSet = new Set<string>();
  winners.forEach((w) => {
    (evalMap.get(w.seatIndex)?.bestFiveCodes ?? []).forEach((code) => winCodeSet.add(code));
  });

  const isSplit = winners.length > 1;

  seats.forEach((s) => {
    const ev = evalMap.get(s.seatIndex);
    const posTag = s.positionLabel ? `[${s.positionLabel}] ` : '';
    if (!ev) return;

    if (s.folded) {
      seatBadgesTH[s.seatIndex] = `${posTag}หมอบ (${ev.handNameTH})`;
    } else if (winnerSeats.includes(s.seatIndex)) {
      seatBadgesTH[s.seatIndex] = isSplit
        ? `🤝 แบ่งพ็อต: ${ev.handNameTH}`
        : `🏆 ชนะ: ${ev.handNameTH}`;
      seatDetailLogsTH.push(
        `${isSplit ? '🤝' : '🏆'} ${s.name} ${posTag}→ ได้ "${ev.handNameTH}"`
      );
    } else {
      seatBadgesTH[s.seatIndex] = `แพ้: ${ev.handNameTH}`;
      seatDetailLogsTH.push(`• ${s.name} ${posTag}→ ได้ "${ev.handNameTH}" (แพ้)`);
    }
  });

  let bannerTH = '🏁 จบการเปิดไพ่ตัดสิน (Showdown)';
  if (winners.length === 1) {
    const w = winners[0];
    const wPos = w.positionLabel ? `[${w.positionLabel}]` : '';
    const wHand = evalMap.get(w.seatIndex)?.handNameTH ?? '';
    const runner = losers[0];
    const runnerHand = runner ? evalMap.get(runner.seatIndex)?.handNameTH : '';
    const runnerPos = runner?.positionLabel ? `[${runner.positionLabel}]` : '';
    bannerTH = runner
      ? `🏆 ${w.name} ${wPos} ชนะด้วย "${wHand}" (เหนือกว่า ${runner.name} ${runnerPos} ที่ได้ "${runnerHand}")`
      : `🏆 ${w.name} ${wPos} ชนะด้วย "${wHand}"`;
  } else if (winners.length > 1) {
    const wNames = winners
      .map((w) => `${w.name}${w.positionLabel ? ` [${w.positionLabel}]` : ''}`)
      .join(', ');
    const sharedHand = evalMap.get(winners[0].seatIndex)?.handNameTH ?? '';
    bannerTH = `🤝 เสมอแบ่งกองกลาง (${winners.length} คน): ${wNames} ได้ "${sharedHand}" เท่ากัน!`;
  }

  return {
    winnerSeats,
    winningCardCodes: Array.from(winCodeSet),
    bannerTH,
    seatBadgesTH,
    seatDetailLogsTH,
  };
}
