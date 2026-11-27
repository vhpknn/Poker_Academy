import React from 'react';
import { X, Trophy, AlertCircle } from 'lucide-react';
import type { GameVariant } from '../../types/poker';

export interface HandRankCheatSheetProps {
  isOpen: boolean;
  onClose: () => void;
  variant?: GameVariant;
}

interface RankRow {
  order: number;
  nameEN: string;
  nameTH: string;
  example: string;
  descTH: string;
  highlightShortDeck?: boolean;
}

export const HandRankCheatSheet: React.FC<HandRankCheatSheetProps> = ({
  isOpen,
  onClose,
  variant = 'cash',
}) => {
  if (!isOpen) return null;

  const isShortDeck = variant === 'short_deck';

  const rows: RankRow[] = [
    {
      order: 1,
      nameEN: 'Royal Flush',
      nameTH: 'รอยัลฟลัช',
      example: 'A♠ K♠ Q♠ J♠ T♠',
      descTH: 'เรียงดอกเดียวกันสูงสุด 10 ถึง A (ใหญ่ที่สุดในเกม)',
    },
    {
      order: 2,
      nameEN: 'Straight Flush',
      nameTH: 'สเตรทฟลัช',
      example: '9♥ 8♥ 7♥ 6♥ 5♥',
      descTH: 'ไพ่เรียงกัน 5 ใบ และมีดอกเดียวกันทั้งหมด',
    },
    {
      order: 3,
      nameEN: 'Four of a Kind (Quads)',
      nameTH: 'ไพ่หอน / โฟร์การ์ด',
      example: 'K♠ K♥ K♦ K♣ A♠',
      descTH: 'ไพ่แต้มเดียวกันครบทั้ง 4 ใบ',
    },
    isShortDeck
      ? {
          order: 4,
          nameEN: 'Flush (ชนะ Full House ใน Short Deck!)',
          nameTH: 'ฟลัช (สีเดียวกัน 5 ใบ)',
          example: 'A♦ J♦ 9♦ 7♦ 6♦',
          descTH: 'กติกา 6+ มีไพ่แต่ละดอกแค่ 9 ใบ ทำให้ติดยากกว่าตองคู่',
          highlightShortDeck: true,
        }
      : {
          order: 4,
          nameEN: 'Full House',
          nameTH: 'ฟูลเฮาส์ (ตองคู่)',
          example: 'Q♠ Q♥ Q♦ 9♣ 9♠',
          descTH: 'ไพ่ตอง 3 ใบ รวมกับไพ่คู่ 2 ใบ',
        },
    isShortDeck
      ? {
          order: 5,
          nameEN: 'Full House',
          nameTH: 'ฟูลเฮาส์ (ตองคู่)',
          example: 'Q♠ Q♥ Q♦ 9♣ 9♠',
          descTH: 'ในโหมด Short Deck จะเล็กกว่า Flush 1 ขั้น',
          highlightShortDeck: true,
        }
      : {
          order: 5,
          nameEN: 'Flush',
          nameTH: 'ฟลัช (สี/ดอกเดียวกัน)',
          example: 'A♦ J♦ 8♦ 5♦ 2♦',
          descTH: 'ไพ่ดอกเดียวกัน 5 ใบ โดยไม่จำเป็นต้องเรียงแต้ม',
        },
    {
      order: 6,
      nameEN: 'Straight',
      nameTH: 'สเตรท (ไพ่เรียง)',
      example: isShortDeck ? 'A♠ 9♦ 8♣ 7♥ 6♠' : 'T♠ 9♦ 8♣ 7♥ 6♠',
      descTH: isShortDeck
        ? 'เรียง 5 ใบติดกัน (ในโหมด 6+ ใช้ A-6-7-8-9 เป็นสเตรทต่ำสุด)'
        : 'เรียงแต้มติดกัน 5 ใบ ดอกใดก็ได้ (A-2-3-4-5 คือสเตรทต่ำสุด)',
      highlightShortDeck: isShortDeck,
    },
    {
      order: 7,
      nameEN: 'Three of a Kind (Trips / Set)',
      nameTH: 'ตอง',
      example: '8♠ 8♥ 8♣ A♦ K♠',
      descTH: 'ไพ่แต้มเดียวกัน 3 ใบ',
    },
    {
      order: 8,
      nameEN: 'Two Pair',
      nameTH: 'สองคู่',
      example: 'J♠ J♦ 7♣ 7♥ A♠',
      descTH: 'มีไพ่คู่ 2 ชุด และตัวคุม (Kicker) 1 ใบ',
    },
    {
      order: 9,
      nameEN: 'One Pair',
      nameTH: 'หนึ่งคู่',
      example: 'A♠ A♥ K♦ T♣ 6♠',
      descTH: 'มีไพ่แต้มเท่ากัน 1 คู่',
    },
    {
      order: 10,
      nameEN: 'High Card',
      nameTH: 'ไพ่สูง',
      example: 'A♠ Q♦ 9♣ 7♥ 4♠',
      descTH: 'ไม่ติดชุดใดเลย วัดกันที่ใบแต้มสูงสุดในมือ',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h2 className="font-extrabold text-sm sm:text-base">
              โพยลำดับความใหญ่ไพ่ ({isShortDeck ? 'Short Deck 6+' : "Texas Hold'em"})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isShortDeck && (
          <div className="mx-4 mt-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs flex items-start gap-2 text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>กติกา Short Deck (6+):</strong> ตัดไพ่ 2–5 ออก ทำให้{' '}
              <strong>Flush ชนะ Full House</strong> และใช้ <strong>A-6-7-8-9</strong> เป็นสเตรทต่ำสุด!
            </span>
          </div>
        )}

        <div className="p-4 overflow-y-auto space-y-2">
          {rows.map((r) => (
            <div
              key={r.order}
              className={[
                'flex items-center justify-between gap-3 p-2.5 rounded-xl border text-xs',
                r.highlightShortDeck
                  ? 'border-amber-500/50 bg-amber-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50',
              ].join(' ')}
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  #{r.order} {r.nameEN}{' '}
                  <span className="text-indigo-600 dark:text-indigo-400">({r.nameTH})</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {r.descTH}
                </div>
              </div>
              <div className="font-mono font-bold text-xs px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0">
                {r.example}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HandRankCheatSheet;
