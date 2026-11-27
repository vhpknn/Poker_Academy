import React, { useState } from 'react';
import { BookOpen, Swords, Grid, Brain } from 'lucide-react';
import { WhoWinsDrill } from '../components/coach/WhoWinsDrill';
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

export const AcademyPage: React.FC = () => {
  const [tab, setTab] = useState<AcademyTab>('lessons');
  const [cheatOpen, setCheatOpen] = useState<boolean>(false);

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

      {tab === 'who_wins' && <WhoWinsDrill />}

      {tab === 'range_13x13' && <RangeChart13x13 />}

      {tab === 'ai_quiz' && <DynamicQuizPanel />}

      <HandRankCheatSheet isOpen={cheatOpen} onClose={() => setCheatOpen(false)} variant="cash" />
    </div>
  );
};

export default AcademyPage;
