import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Timer,
  RefreshCw,
  HelpCircle,
  Handshake,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';

type SuitCode = 's' | 'h' | 'd' | 'c';

interface DrillCard {
  id: string;
  rankVal: number; // 2..14
  rankStr: string; // '2'..'10', 'J', 'Q', 'K', 'A'
  suit: SuitCode;
}

interface EvalResult {
  category: number; // 0..8
  scoreVec: number[];
  bestFiveIds: string[];
  labelTH: string;
}

interface DrillRound {
  board: DrillCard[];
  handA: DrillCard[];
  handB: DrillCard[];
  evalA: EvalResult;
  evalB: EvalResult;
  winner: 'A' | 'B' | 'tie';
  reasonTH: string;
}

const RANK_LABELS: Record<number, string> = {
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

const SUIT_META: Record<
  SuitCode,
  { symbol: string; nameTH: string; textClass: string; badgeBg: string }
> = {
  s: {
    symbol: '♠',
    nameTH: 'โพดำ',
    textClass: 'text-slate-900 dark:text-slate-100',
    badgeBg: 'border-slate-400/40',
  },
  h: {
    symbol: '♥',
    nameTH: 'โพแดง',
    textClass: 'text-rose-500',
    badgeBg: 'border-rose-500/40',
  },
  d: {
    symbol: '♦',
    nameTH: 'ข้าวหลามตัด',
    textClass: 'text-sky-500',
    badgeBg: 'border-sky-500/40',
  },
  c: {
    symbol: '♣',
    nameTH: 'ดอกจิก',
    textClass: 'text-emerald-500',
    badgeBg: 'border-emerald-500/40',
  },
};

function rStr(val: number): string {
  return RANK_LABELS[val] ?? String(val);
}

function compareVec(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateFive(five: DrillCard[]): EvalResult {
  const sorted = [...five].sort((a, b) => b.rankVal - a.rankVal);
  const vals = sorted.map((c) => c.rankVal);
  const ids = sorted.map((c) => c.id);

  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);
  const suitTH = SUIT_META[sorted[0].suit].nameTH;

  const uniqueVals = Array.from(new Set(vals));
  let isStraight = false;
  let straightHigh = 0;

  if (uniqueVals.length === 5) {
    if (uniqueVals[0] - uniqueVals[4] === 4) {
      isStraight = true;
      straightHigh = uniqueVals[0];
    } else if (
      uniqueVals[0] === 14 &&
      uniqueVals[1] === 5 &&
      uniqueVals[2] === 4 &&
      uniqueVals[3] === 3 &&
      uniqueVals[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  if (isFlush && isStraight) {
    return {
      category: 8,
      scoreVec: [8, straightHigh],
      bestFiveIds: ids,
      labelTH:
        straightHigh === 14
          ? `รอยัลฟลัช${suitTH} (Royal Flush)`
          : `สเตรทฟลัช${suitTH} เรียงถึง ${rStr(straightHigh)}`,
    };
  }

  const counts = new Map<number, number>();
  vals.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  const groups = Array.from(counts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  if (groups[0][1] === 4) {
    const quad = groups[0][0];
    const kicker = groups[1][0];
    return {
      category: 7,
      scoreVec: [7, quad, kicker],
      bestFiveIds: ids,
      labelTH: `โฟร์การ์ด ${rStr(quad)} (ตัวคุม ${rStr(kicker)})`,
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    const trip = groups[0][0];
    const pair = groups[1][0];
    return {
      category: 6,
      scoreVec: [6, trip, pair],
      bestFiveIds: ids,
      labelTH: `ฟูลเฮาส์ (ตอง ${rStr(trip)} คู่ ${rStr(pair)})`,
    };
  }

  if (isFlush) {
    return {
      category: 5,
      scoreVec: [5, ...vals],
      bestFiveIds: ids,
      labelTH: `ฟลัช${suitTH} (สูง ${rStr(vals[0])} • ${vals.map(rStr).join('-')})`,
    };
  }

  if (isStraight) {
    return {
      category: 4,
      scoreVec: [4, straightHigh],
      bestFiveIds: ids,
      labelTH: `สเตรท เรียงถึง ${rStr(straightHigh)}`,
    };
  }

  if (groups[0][1] === 3) {
    const trip = groups[0][0];
    const k1 = groups[1][0];
    const k2 = groups[2][0];
    return {
      category: 3,
      scoreVec: [3, trip, k1, k2],
      bestFiveIds: ids,
      labelTH: `ตอง ${rStr(trip)} (ตัวคุม ${rStr(k1)}-${rStr(k2)})`,
    };
  }

  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const p1 = groups[0][0];
    const p2 = groups[1][0];
    const k1 = groups[2][0];
    return {
      category: 2,
      scoreVec: [2, p1, p2, k1],
      bestFiveIds: ids,
      labelTH: `สองคู่ ${rStr(p1)} กับ ${rStr(p2)} (ตัวคุม ${rStr(k1)})`,
    };
  }

  if (groups[0][1] === 2) {
    const pair = groups[0][0];
    const k1 = groups[1][0];
    const k2 = groups[2][0];
    const k3 = groups[3][0];
    return {
      category: 1,
      scoreVec: [1, pair, k1, k2, k3],
      bestFiveIds: ids,
      labelTH: `หนึ่งคู่ ${rStr(pair)} (ตัวคุม ${rStr(k1)}-${rStr(k2)}-${rStr(k3)})`,
    };
  }

  return {
    category: 0,
    scoreVec: [0, ...vals],
    bestFiveIds: ids,
    labelTH: `ไพ่สูง ${rStr(vals[0])} (ตัวคุม ${vals.slice(1).map(rStr).join('-')})`,
  };
}

function evaluateBestSeven(seven: DrillCard[]): EvalResult {
  let best: EvalResult | null = null;
  for (let i = 0; i < 7; i++) {
    for (let j = i + 1; j < 7; j++) {
      const five = seven.filter((_, idx) => idx !== i && idx !== j);
      const res = evaluateFive(five);
      if (!best || compareVec(res.scoreVec, best.scoreVec) > 0) {
        best = res;
      }
    }
  }
  return best!;
}

function buildRound(): DrillRound {
  const suits: SuitCode[] = ['s', 'h', 'd', 'c'];
  const deck: DrillCard[] = [];
  for (let rv = 2; rv <= 14; rv++) {
    for (const s of suits) {
      deck.push({
        id: `${rv}${s}`,
        rankVal: rv,
        rankStr: rStr(rv),
        suit: s,
      });
    }
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }

  const board = deck.slice(0, 5);
  const handA = deck.slice(5, 7);
  const handB = deck.slice(7, 9);

  const evalA = evaluateBestSeven([...board, ...handA]);
  const evalB = evaluateBestSeven([...board, ...handB]);
  const cmp = compareVec(evalA.scoreVec, evalB.scoreVec);
  const winner: 'A' | 'B' | 'tie' = cmp > 0 ? 'A' : cmp < 0 ? 'B' : 'tie';

  let reasonTH = '';
  if (winner === 'tie') {
    reasonTH = `เสมอกัน! ทั้งสองฝั่งจัดไพ่ดีสุด 5 ใบได้ "${evalA.labelTH}" เท่ากันทุกใบ จึงแบ่งกองกลางคนละครึ่ง (Split Pot)`;
  } else {
    const winSide = winner === 'A' ? 'ฝั่ง A' : 'ฝั่ง B';
    const loseSide = winner === 'A' ? 'ฝั่ง B' : 'ฝั่ง A';
    const winEv = winner === 'A' ? evalA : evalB;
    const loseEv = winner === 'A' ? evalB : evalA;

    if (winEv.category !== loseEv.category) {
      reasonTH = `${winSide} ชนะด้วย "${winEv.labelTH}" ซึ่งมีลำดับใหญ่กว่า "${loseEv.labelTH}" ของ${loseSide}`;
    } else {
      let diffIdx = 1;
      while (
        diffIdx < winEv.scoreVec.length &&
        winEv.scoreVec[diffIdx] === loseEv.scoreVec[diffIdx]
      ) {
        diffIdx++;
      }
      const wRank = rStr(winEv.scoreVec[diffIdx] ?? 14);
      const lRank = rStr(loseEv.scoreVec[diffIdx] ?? 2);
      reasonTH = `ระดับไพ่ชนกัน! แต่ ${winSide} ได้ "${winEv.labelTH}" เฉือนชนะ ${loseSide} ที่ได้ "${loseEv.labelTH}" ด้วยแต้มไพ่/ตัวคุม ${wRank} ที่ใหญ่กว่า ${lRank}`;
    }
  }

  return { board, handA, handB, evalA, evalB, winner, reasonTH };
}

export const WhoWinsDrill: React.FC = () => {
  const [round, setRound] = useState<DrillRound>(() => buildRound());
  const [picked, setPicked] = useState<'A' | 'B' | 'tie' | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [timerSetting, setTimerSetting] = useState<number>(0); // 0 = ไม่จำกัดเวลา (เหมาะกับมือใหม่), 10, 15
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const startNextRound = useCallback(
    (customLimit?: number) => {
      const limit = typeof customLimit === 'number' ? customLimit : timerSetting;
      setRound(buildRound());
      setPicked(null);
      setTimeLeft(limit);
    },
    [timerSetting]
  );

  useEffect(() => {
    if (timerSetting <= 0 || picked !== null) return;
    if (timeLeft <= 0) {
      setPicked('tie'); // หมดเวลาให้เฉลยทันที
      setStreak(0);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timerSetting, timeLeft, picked]);

  const handleChoose = (choice: 'A' | 'B' | 'tie') => {
    if (picked !== null) return;
    setPicked(choice);
    if (choice === round.winner) {
      const next = streak + 1;
      setStreak(next);
      if (next > bestStreak) setBestStreak(next);
    } else {
      setStreak(0);
    }
  };

  const winningCardIds =
    picked === null
      ? new Set<string>()
      : round.winner === 'B'
      ? new Set<string>(round.evalB.bestFiveIds)
      : new Set<string>(round.evalA.bestFiveIds);

  const renderCard = (card: DrillCard) => {
    const meta = SUIT_META[card.suit];
    const isHighlighted = picked !== null && winningCardIds.has(card.id);
    return (
      <div
        key={card.id}
        className={[
          'w-12 h-16 sm:w-14 sm:h-20 rounded-xl bg-white dark:bg-slate-900 border-2 flex flex-col items-center justify-between p-1.5 shadow transition-all select-none',
          isHighlighted
            ? 'border-amber-400 ring-2 ring-amber-400/50 -translate-y-1'
            : meta.badgeBg,
        ].join(' ')}
      >
        <div className={['w-full text-left font-black text-xs sm:text-sm leading-none', meta.textClass].join(' ')}>
          {card.rankStr}
        </div>
        <div className={['text-lg sm:text-xl leading-none', meta.textClass].join(' ')}>
          {meta.symbol}
        </div>
        <div className={['w-full text-right font-bold text-[10px] leading-none opacity-70', meta.textClass].join(' ')}>
          {meta.symbol}
        </div>
      </div>
    );
  };

  const isCorrect = picked !== null && picked === round.winner;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 sm:p-5 space-y-4 text-slate-900 dark:text-slate-100">
      {/* TOP CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-extrabold">
            <Trophy className="w-3.5 h-3.5" /> ชนะต่อเนื่อง: {streak}{' '}
            {bestStreak > 0 ? `(สูงสุด ${bestStreak})` : ''}
          </span>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <Timer className="w-3.5 h-3.5 text-indigo-400 ml-1.5" />
            {[
              { sec: 0, label: 'ไม่จำกัดเวลา (มือใหม่)' },
              { sec: 15, label: '15 วิ' },
              { sec: 10, label: '10 วิ' },
            ].map((opt) => (
              <button
                key={opt.sec}
                type="button"
                onClick={() => {
                  setTimerSetting(opt.sec);
                  startNextRound(opt.sec);
                }}
                className={[
                  'px-2 py-1 rounded-lg text-[11px] font-extrabold transition',
                  timerSetting === opt.sec
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {timerSetting > 0 && (
            <span
              className={[
                'px-2.5 py-1 rounded-xl font-extrabold',
                timeLeft <= 3
                  ? 'bg-rose-500/20 text-rose-400 animate-pulse'
                  : 'bg-indigo-500/15 text-indigo-300',
              ].join(' ')}
            >
              เหลือเวลา: {timeLeft} วินาที
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showGuide ? 'ซ่อนวิธีเล่น' : 'วิธีเล่น Who Wins?'}</span>
          </button>

          <button
            type="button"
            onClick={() => startNextRound()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> แจกข้อถัดไป
          </button>
        </div>
      </div>

      {/* HOW TO PLAY GUIDE PANEL */}
      {showGuide && (
        <div className="p-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-2 text-xs leading-relaxed">
          <div className="font-extrabold text-sm text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> กติกาและวิธีดูผู้ชนะในเกม Who Wins? (ฉบับเข้าใจง่าย)
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>กฎเหล็ก “คัด 5 ใบดีที่สุดจาก 7 ใบ”:</strong> นำไพ่ในมือของฝั่งนั้น (2 ใบ) มารวมกับไพ่กองกลางด้านบน (5 ใบ) แล้วเลือกชุดไพ่ที่ใหญ่ที่สุดเพียง <strong>5 ใบ</strong> เท่านั้น (ไพ่ที่เหลืออีก 2 ใบไม่นำมาคิด)
            </li>
            <li>
              <strong>ลำดับแต้มไพ่จากเล็กไปใหญ่:</strong>{' '}
              <span className="font-mono font-bold">2 - 3 - 4 - 5 - 6 - 7 - 8 - 9 - 10 - J - Q - K - A</span>{' '}
              (<strong>A</strong> ใหญ่ที่สุด แต่สามารถต่อเป็นสเตรทต่ำ <span className="font-mono">A-2-3-4-5</span> ได้ด้วย)
            </li>
            <li>
              <strong>ถ้าได้คู่เท่ากัน ดูที่ “ตัวคุม (Kicker)”:</strong> เช่น ทั้งคู่ได้ “หนึ่งคู่ Q” เหมือนกัน ให้เทียบไพ่เดี่ยวที่เหลือในชุด 5 ใบว่าฝั่งไหนมีแต้มสูงกว่า
            </li>
            <li>
              <strong>เมื่อไหร่ถึงตอบ “เสมอ / แบ่งกองกลาง (Split Pot)”:</strong> เมื่อชุดไพ่ดีที่สุด 5 ใบของทั้งสองฝั่งมีแต้มเท่ากันครบทุกใบ (เช่น ชุดดีสุดอยู่บนกองกลางทั้ง 5 ใบเลย)
            </li>
            <li>
              <strong>กรอบสีทองหลังกดตอบ:</strong> ระบบจะตีกรอบทองให้ดูชัดๆ ว่าไพ่ 5 ใบไหนบ้างที่ถูกดึงมาใช้ชนะ!
            </li>
          </ul>
        </div>
      )}

      {/* COMMUNITY BOARD */}
      <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-500/30 flex flex-col items-center gap-2.5">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
          ไพ่กองกลาง 5 ใบที่ใช้ร่วมกัน (COMMUNITY BOARD)
        </div>
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          {round.board.map(renderCard)}
        </div>
      </div>

      {/* SIDE A vs SIDE B */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(
          [
            { key: 'A', title: 'ผู้เล่นฝั่ง A', hand: round.handA, ev: round.evalA },
            { key: 'B', title: 'ผู้เล่นฝั่ง B', hand: round.handB, ev: round.evalB },
          ] as const
        ).map((side) => {
          const isWinnerSide = picked !== null && round.winner === side.key;
          const isSelectedWrong =
            picked === side.key && round.winner !== side.key;

          return (
            <button
              key={side.key}
              type="button"
              onClick={() => handleChoose(side.key)}
              className={[
                'p-4 rounded-2xl border-2 flex flex-col items-center gap-2.5 transition text-center',
                picked === null
                  ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-emerald-400 hover:bg-emerald-500/5 cursor-pointer'
                  : isWinnerSide
                  ? 'border-emerald-500 bg-emerald-500/10 shadow-lg'
                  : isSelectedWrong
                  ? 'border-rose-500 bg-rose-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 opacity-80',
              ].join(' ')}
            >
              <div className="font-extrabold text-sm">
                คลิกเลือก: {side.title} ชนะ
              </div>
              <div className="flex items-center justify-center gap-2.5">
                {side.hand.map(renderCard)}
              </div>
              <div className="text-xs font-bold text-indigo-500 dark:text-indigo-300">
                {picked !== null
                  ? `ผลไพ่ 5 ใบดีสุด: ${side.ev.labelTH}`
                  : 'คลิกการ์ดนี้หากคิดว่าฝั่งนี้ชนะ'}
              </div>
            </button>
          );
        })}
      </div>

      {/* SPLIT POT BUTTON */}
      <button
        type="button"
        onClick={() => handleChoose('tie')}
        className={[
          'w-full py-2.5 px-4 rounded-xl border-2 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition',
          picked === null
            ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-amber-400 cursor-pointer'
            : round.winner === 'tie'
            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
            : picked === 'tie'
            ? 'border-rose-500 bg-rose-500/15 text-rose-400'
            : 'border-slate-200 dark:border-slate-800 opacity-70',
        ].join(' ')}
      >
        <Handshake className="w-4 h-4 text-amber-400" />
        <span>🤝 เสมอ / แบ่งกองกลางคนละครึ่ง (Split Pot)</span>
      </button>

      {/* DETAILED EXPLANATION AFTER ANSWERING */}
      {picked !== null && (
        <div
          className={[
            'p-3.5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs',
            isCorrect
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-200',
          ].join(' ')}
        >
          <div className="space-y-1">
            <div className="font-extrabold text-sm flex items-center gap-1.5">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>ถูกต้องแม่นยำครับ!</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>ยังไม่ถูกครับ — ดูกรอบสีทองบนไพ่ 5 ใบที่ใช้ชนะได้เลย!</span>
                </>
              )}
            </div>
            <div className="font-semibold leading-relaxed">{round.reasonTH}</div>
          </div>

          <button
            type="button"
            onClick={() => startNextRound()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold shrink-0 shadow"
          >
            ลุยข้อถัดไป →
          </button>
        </div>
      )}
    </div>
  );
};

export default WhoWinsDrill;
