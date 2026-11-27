import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Swords, Grid, Brain, Timer, Trophy, RefreshCw } from 'lucide-react';
import type { Card } from '../types/poker';
import * as deckMod from '../core/deck';
import * as evalMod from '../core/evaluator';
import { CardView } from '../components/common/CardView';
import { RangeChart13x13 } from '../components/pro-tools/RangeChart13x13';
import { DynamicQuizPanel } from '../components/pro-tools/DynamicQuizPanel';
import { HandRankCheatSheet } from '../components/coach/HandRankCheatSheet';

type AcademyTab = 'lessons' | 'who_wins' | 'range_13x13' | 'ai_quiz';

interface LessonCardItem {
  id: string;
  categoryTH: string;
  titleEN: string;
  titleTH: string;
  duration: string;
  bulletsTH: string[];
  proTipTH: string;
}

const LESSONS: LessonCardItem[] = [
  {
    id: 'ranks',
    categoryTH: 'หมวดที่ 1: พื้นฐานลำดับไพ่',
    titleEN: 'Hand Rankings & Kickers',
    titleTH: 'ลำดับความใหญ่ของไพ่และตัวคุม (Kicker)',
    duration: '3 นาที',
    bulletsTH: [
      'โป๊กเกอร์เลือกไพ่ชุดที่ดีที่สุด 5 ใบจากทั้งหมด 7 ใบ (ไพ่ในมือ 2 + กองกลาง 5)',
      'ลำดับจากใหญ่ไปเล็ก: Royal Flush > Straight Flush > Four of a Kind > Full House > Flush > Straight > Trips > Two Pair > One Pair > High Card',
      'หากติดคู่แต้มเท่ากัน จะตัดสินผู้ชนะด้วยไพ่ใบข้างเคียงที่สูงที่สุด เรียกว่า Kicker (เช่น A-K ชนะ A-Q บนบอร์ด A-8-3-2-5)',
    ],
    proTipTH: 'ระวังไพ่ที่มีแต้มสูงใบเดียวแต่ Kicker ต่ำ (เช่น A-4 คนละดอก) มักทำให้เสียชิปก้อนใหญ่เมื่อชนคู่ A ที่ Kicker สูงกว่า',
  },
  {
    id: 'positions',
    categoryTH: 'หมวดที่ 2: ตำแหน่งและรอบการเล่น',
    titleEN: 'Position Power & Streets',
    titleTH: 'พลังของตำแหน่งที่นั่งและรอบเดิมพัน 4 รอบ',
    duration: '4 นาที',
    bulletsTH: [
      '4 รอบการเล่น: Pre-Flop (ก่อนเปิดกองกลาง) -> Flop (3 ใบแรก) -> Turn (ใบที่ 4) -> River (ใบสุดท้าย)',
      'ตำแหน่งปุ่ม Dealer (BTN) และ Cutoff (CO) ได้เปรียบที่สุด เพราะได้เห็นคู่แข่งตัดสินใจก่อนทุกรอบหลัง Flop',
      'ตำแหน่งต้นน้ำอย่าง UTG ต้องเล่นไพ่ให้แน่นที่สุด เพราะยังมีผู้เล่นรอพูดต่ออีกหลายขา',
    ],
    proTipTH: 'ยิ่งตำแหน่งได้เปรียบ (BTN) ยิ่งเปิดเล่นไพ่ได้กว้างขึ้น ส่วนตำแหน่งเสียเปรียบ (UTG/SB) ต้องคัดเฉพาะไพ่เกรดพรีเมียม',
  },
  {
    id: 'actions',
    categoryTH: 'หมวดที่ 3: การตัดสินใจพื้นฐาน',
    titleEN: 'Aggression vs Calling',
    titleTH: 'ทำไมการบุก (Raise) ถึงชนะมากกว่าการตาม (Call)',
    duration: '3 นาที',
    bulletsTH: [
      'การกด Bet / Raise มีทางชนะถึง 2 ทาง: ชนะทันทีเมื่อคู่แข่งหมอบ (Fold Equity) หรือชนะเมื่อเปิดไพ่วัดแต้ม',
      'C-Bet (Continuation Bet): เมื่อเราเป็นฝ่ายเกทับก่อน Flop การแทงต่อบนบอร์ดแห้งช่วยให้เก็บกองกลางได้บ่อย',
      'Semi-Bluff: การบุกด้วยไพ่ลุ้นฟลัชหรือสเตรทที่มีโอกาสพัฒนาเป็นไพ่ใหญ่ในใบถัดไป',
    ],
    proTipTH: 'หลีกเลี่ยงการกด Call ไพ่เริ่มต้นไปเรื่อยๆ (Limping) หากไพ่ดีพอที่จะเล่น มักดีพอที่จะกด Open Raise',
  },
  {
    id: 'math',
    categoryTH: 'หมวดที่ 4: คณิตศาสตร์และจิตวิทยา',
    titleEN: 'Pot Odds, Rule of 2 & 4, and EV',
    titleTH: 'สูตรคูณ 2 และ 4 เทียบกับ Pot Odds อย่างง่าย',
    duration: '5 นาที',
    bulletsTH: [
      'กฎคูณ 4 และ 2: นับจำนวนไพ่ที่ช่วยเราชนะ (Outs) -> บน Flop คูณ 4 (ลุ้น 2 ใบ), บน Turn คูณ 2 (ลุ้นใบเดียว) จะได้ % ชนะคร่าวๆ ทันที',
      'Pot Odds = เงินที่ต้องจ่ายตาม ÷ (กองกลางรวมหลังเราจ่ายตาม) คิดเป็นเปอร์เซ็นต์ความคุ้มทุน',
      'ถ้า % โอกาสชนะ (Equity) สูงกว่า % Pot Odds แปลว่าคุ้มค่าที่จะกดตาม (+EV)',
    ],
    proTipTH: 'ผู้เล่นมืออาชีพไม่ได้หวังชนะทุกตา แต่เน้นตัดสินใจให้เป็น +EV ทุกครั้ง แล้วกำไรจะมาเองในระยะยาว',
  },
];

interface WhoWinsRound {
  board: Card[];
  handA: Card[];
  handB: Card[];
  winner: 'A' | 'B' | 'tie';
  nameA: string;
  nameB: string;
}

function generateWhoWinsRound(): WhoWinsRound {
  const createFn = (deckMod as unknown as { createDeck?: (v?: string) => Card[] }).createDeck;
  const shuffleFn = (deckMod as unknown as { shuffleDeck?: (d: Card[]) => Card[] }).shuffleDeck;
  const evalFn = (
    evalMod as unknown as {
      evaluateHand?: (cards: Card[], v?: string) => { score?: number; rankValue?: number; nameTH?: string; nameEN?: string };
    }
  ).evaluateHand;

  const baseDeck = createFn ? createFn('cash') : [];
  const shuffled = shuffleFn ? shuffleFn(baseDeck) : baseDeck;

  const handA = shuffled.slice(0, 2);
  const handB = shuffled.slice(2, 4);
  const board = shuffled.slice(4, 9);

  const resA = evalFn ? evalFn([...handA, ...board], 'cash') : { score: 1, nameTH: 'มือ A' };
  const resB = evalFn ? evalFn([...handB, ...board], 'cash') : { score: 0, nameTH: 'มือ B' };

  const scoreA = Number(resA.score ?? resA.rankValue ?? 0);
  const scoreB = Number(resB.score ?? resB.rankValue ?? 0);

  return {
    board,
    handA,
    handB,
    winner: scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : 'tie',
    nameA: String(resA.nameTH ?? resA.nameEN ?? 'ไพ่ชุด A'),
    nameB: String(resB.nameTH ?? resB.nameEN ?? 'ไพ่ชุด B'),
  };
}

export const AcademyPage: React.FC = () => {
  const [tab, setTab] = useState<AcademyTab>('lessons');
  const [cheatOpen, setCheatOpen] = useState<boolean>(false);

  const [round, setRound] = useState<WhoWinsRound>(() => generateWhoWinsRound());
  const [timeLeft, setTimeLeft] = useState<number>(10);
  const [userGuess, setUserGuess] = useState<'A' | 'B' | 'tie' | null>(null);
  const [streak, setStreak] = useState<number>(0);

  const startNextMiniGame = useCallback(() => {
    setRound(generateWhoWinsRound());
    setUserGuess(null);
    setTimeLeft(10);
  }, []);

  useEffect(() => {
    if (tab !== 'who_wins' || userGuess !== null) return;
    if (timeLeft <= 0) {
      setUserGuess('tie');
      setStreak(0);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t: number) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [tab, timeLeft, userGuess]);

  const handleGuess = (pick: 'A' | 'B' | 'tie') => {
    if (userGuess !== null) return;
    setUserGuess(pick);
    if (pick === round.winner) {
      setStreak((s: number) => s + 1);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-5 space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-black">🎓 Poker Academy & Interactive Drills</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ปูพื้นฐานไวใน 3 นาที พร้อมมินิเกมอ่านบอร์ดและตารางฝึกจำไพ่ระดับโปร
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCheatOpen(true)}
          className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold"
        >
          🏆 เปิดโพยลำดับไพ่
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { id: 'lessons' as const, label: 'บทเรียน 3 นาที', icon: BookOpen },
          { id: 'who_wins' as const, label: 'เกม Who Wins? (10s)', icon: Swords },
          { id: 'range_13x13' as const, label: 'ตาราง Pre-Flop 13x13', icon: Grid },
          { id: 'ai_quiz' as const, label: 'AI สร้างโจทย์ฝึกซ้อม', icon: Brain },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={[
                'py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition',
                tab === item.id
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LESSONS.map((ls: LessonCardItem) => (
            <div
              key={ls.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {ls.categoryTH}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold">
                  ⏱ {ls.duration}
                </span>
              </div>

              <div>
                <h2 className="font-extrabold text-base">{ls.titleTH}</h2>
                <div className="text-xs text-slate-400 font-semibold">{ls.titleEN}</div>
              </div>

              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                {ls.bulletsTH.map((b: string, idx: number) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>

              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200">
                <strong>💡 Pro Tip:</strong> {ls.proTipTH}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'who_wins' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-300 font-extrabold text-xs">
                <Trophy className="w-3.5 h-3.5" /> ชนะต่อเนื่อง: {streak}
              </span>
              <span
                className={[
                  'inline-flex items-center gap-1 px-3 py-1 rounded-full font-extrabold text-xs',
                  timeLeft <= 3
                    ? 'bg-rose-500/20 text-rose-500 animate-pulse'
                    : 'bg-indigo-500/15 text-indigo-500',
                ].join(' ')}
              >
                <Timer className="w-3.5 h-3.5" /> เวลาเหลือ: {timeLeft} วินาที
              </span>
            </div>

            <button
              type="button"
              onClick={startNextMiniGame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> แจกข้อถัดไป
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-950 text-white text-center space-y-2">
            <div className="text-xs font-bold text-emerald-300 uppercase">ไพ่กองกลาง (Community Board)</div>
            <div className="flex items-center justify-center gap-2">
              {round.board.map((c: Card, i: number) => (
                <CardView key={i} card={c} size="md" />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['A', 'B'] as const).map((side) => {
              const cards = side === 'A' ? round.handA : round.handB;
              const handName = side === 'A' ? round.nameA : round.nameB;
              const isWinner = round.winner === side;

              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => handleGuess(side)}
                  className={[
                    'p-4 rounded-2xl border-2 transition flex flex-col items-center gap-2',
                    userGuess !== null && isWinner
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:border-indigo-500',
                  ].join(' ')}
                >
                  <div className="font-extrabold text-sm">ผู้เล่นฝั่ง {side}</div>
                  <div className="flex gap-2">
                    {cards.map((c: Card, idx: number) => (
                      <CardView key={idx} card={c} size="md" />
                    ))}
                  </div>
                  {userGuess !== null && (
                    <div className="text-xs font-bold text-indigo-500">{handName}</div>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleGuess('tie')}
            className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-extrabold text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            🤝 เสมอ / แบ่งกองกลาง (Split Pot)
          </button>

          {userGuess !== null && (
            <div
              className={[
                'p-3.5 rounded-xl border text-xs sm:text-sm font-semibold text-center',
                userGuess === round.winner
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300',
              ].join(' ')}
            >
              {userGuess === round.winner ? '✅ ตอบถูกต้อง! ' : '❌ ยังไม่ถูกครับ! '}
              เฉลย:{' '}
              {round.winner === 'tie'
                ? `เสมอกัน (${round.nameA})`
                : `ฝั่ง ${round.winner} ชนะด้วย "${round.winner === 'A' ? round.nameA : round.nameB}" (อีกฝั่งได้ "${round.winner === 'A' ? round.nameB : round.nameA}")`}
            </div>
          )}
        </div>
      )}

      {tab === 'range_13x13' && <RangeChart13x13 />}

      {tab === 'ai_quiz' && <DynamicQuizPanel />}

      <HandRankCheatSheet isOpen={cheatOpen} onClose={() => setCheatOpen(false)} variant="cash" />
    </div>
  );
};

export default AcademyPage;
