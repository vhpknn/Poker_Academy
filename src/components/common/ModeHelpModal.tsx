import React, { useState, useEffect } from 'react';
import { X, HelpCircle, Send, Sparkles, Gamepad2, GraduationCap, Crosshair } from 'lucide-react';
import { requestAIText } from '../../services/aiDirectCall';

export type HelpModeKey = 'simulator' | 'academy' | 'analyzer';

export interface ModeHelpModalProps {
  isOpen: boolean;
  initialMode: HelpModeKey;
  onClose: () => void;
}

interface ModeGuideContent {
  titleTH: string;
  whatIsIt: string;
  howToPlay: string[];
  howToTrain: string[];
  quickQuestions: string[];
}

const MODE_GUIDES: Record<HelpModeKey, ModeGuideContent> = {
  simulator: {
    titleTH: '🎮 โหมดโต๊ะจำลอง & ไต่หอคอย (Simulator & Roguelike)',
    whatIsIt:
      'สนามฝึกเล่นโป๊กเกอร์เสมือนจริงกับบอท 10 ระดับความเก่ง มีโค้ชสัญญาณไฟจราจร (เขียว/เหลือง/แดง) และตัวคำนวณเปอร์เซ็นต์ชนะคอยเป็นพี่เลี้ยงแบบเรียลไทม์',
    howToPlay: [
      'กดปุ่มสีเขียว "แจกไพ่เริ่มเกม (Deal New Hand)" เพื่อรับไพ่ประจำตัว 2 ใบ',
      'ดูคำแนะนำกล่องขวาบน: ไฟเขียว = แนะนำเกทับ (RAISE), ไฟเหลือง = เช็กฟรีหรือจ่ายตาม (CHECK/CALL), ไฟแดง = หมอบทิ้ง (FOLD)',
      'กดปุ่มตัดสินใจด้านล่างสุด (หรือกดคีย์ลัด F = หมอบ, C = เช็ก/ตาม, R = เกทับ) เล่นไปจนครบ 4 รอบเปิดไพ่',
    ],
    howToTrain: [
      'มือใหม่แนะนำตั้งค่าด้านบนซ้ายเป็น "Cash Game" + "บอท Lv.1" + "4-Max (4 คน)" จะดูง่ายไม่ตาลาย',
      'หากสงสัยว่าทำไมตานี้โค้ชแนะนำแบบนั้น กดปุ่ม "Ask AI" ขวาบนให้ AI อธิบายเหตุผลเชิงลึกได้ทันที',
      'พอเริ่มคล่องแล้ว ลองกดปุ่มสีม่วง "ไต่หอคอย Roguelike" เพื่อสะสมการ์ดบัฟสู้บอสไต่ระดับ Lv.1–10!',
    ],
    quickQuestions: [
      'SB กับ BB คืออะไร ทำไมต้องเสียชิปก่อนแจกไพ่?',
      'จังหวะไหนควรใช้ปุ่ม 1/2 Pot หรือ 3/4 Pot เวลาเกทับ?',
      'วิธีเอาชนะบอทสาย Calling Station กับ Maniac ทำยังไง?',
    ],
  },
  academy: {
    titleTH: '🎓 โหมดโรงเรียนฝึกโป๊กเกอร์ (Poker Academy & Drills)',
    whatIsIt:
      'ศูนย์รวมบทเรียนสั้นเข้าใจง่ายใน 3 นาที พร้อมมินิเกมฝึกสายตาอ่านไพ่ และตารางจำไพ่เริ่มต้น 13x13 ก่อนลงสนามจริง',
    howToPlay: [
      'แท็บ "บทเรียน 3 นาที": อ่านสรุปกติกา ลำดับไพ่ พลังของตำแหน่ง และวิธีคิดเลข Pot Odds แบบรวบรัด',
      'แท็บ "เกม Who Wins? (10s)": แข่งกับเวลา 10 วินาที ทายว่าไพ่ฝั่ง A, ฝั่ง B หรือเสมอ เป็นฝ่ายชนะ',
      'แท็บ "ตาราง Pre-Flop 13x13": กดดูแผนผังไพ่เริ่มต้นของแต่ละตำแหน่ง (s = ดอกเดียวกัน เช่น AKs, o = คนละดอก เช่น AKo)',
      'แท็บ "AI สร้างโจทย์ฝึกซ้อม": ให้ AI เสกโจทย์สถานการณ์ใหม่ๆ มาทดสอบการตัดสินใจได้ไม่จำกัด',
    ],
    howToTrain: [
      'เล่นเกม Who Wins? ให้ชนะต่อเนื่อง (Streak) เกิน 5 ข้อ จะช่วยให้มองฟลัช สเตรท และตัวคุมแต้ม (Kicker) ขาดทันที',
      'ในตาราง 13x13 ลองกดปุ่ม "ฝึกความจำ (Drill)" มุมขวาบน แล้วลองระบายสีไพ่ที่ควรเล่นด้วยตัวเองเพื่อเช็กความแม่นยำ',
    ],
    quickQuestions: [
      'ทำไมไพ่ดอกเดียวกัน (Suited เช่น AKs) ถึงดีกว่าคนละดอก (AKo)?',
      'ตัวคุมแต้ม (Kicker) คืออะไร ยกตัวอย่างง่ายๆ ให้หน่อย?',
      'ทำไมตำแหน่ง BTN ถึงเปิดเล่นไพ่ได้เยอะกว่า UTG?',
    ],
  },
  analyzer: {
    titleTH: '🎯 โหมดวิเคราะห์หน้าไพ่ใน 3 วินาที (Spot & Hand Analyzer)',
    whatIsIt:
      'เครื่องคิดเลขโป๊กเกอร์ความเร็วสูง เอาไว้จำลองหน้าไพ่ที่คุณสงสัยหรือเพิ่งเจอมา เพื่อดูว่ามีโอกาสชนะกี่ % และควรเล่นอย่างไรจึงจะได้กำไรสูงสุด',
    howToPlay: [
      'คลิกกล่องที่ 1 แล้วจิ้มเลือก "ไพ่ในมือคุณ" 2 ใบจากแผงไพ่ด้านล่าง (แตะซ้ำที่ไพ่เพื่อลบออก)',
      'คลิกกล่องที่ 2 แล้วจิ้ม "ไพ่กองกลาง" (เว้นว่าง 0 ใบ = Pre-Flop, หรือจิ้ม 3 ใบ = Flop, 4 ใบ = Turn, 5 ใบ = River)',
      'ปรับจำนวนคู่แข่ง ตำแหน่งที่นั่ง ขนาดกองกลาง (Pot) และชิปที่ต้องจ่ายตาม (Call) ด้านล่าง ระบบจะคำนวณผลข้างขวาให้ทันที',
    ],
    howToTrain: [
      'ลองตั้งไพ่คู่ A-A ในมือ แล้วลองกดเพิ่ม "จำนวนคู่แข่ง" จาก 1 คนเป็น 5 คน สังเกตดูว่า % โอกาสชนะลดลงเยอะแค่ไหน!',
      'ลองขยับสไลเดอร์ "ต้องจ่ายตาม (Call)" เพิ่มขึ้นเรื่อยๆ เพื่อดูจุดเปลี่ยนที่ไฟเขียว/เหลืองกลายเป็นไฟแดง (ไม่คุ้มต้นทุน)',
    ],
    quickQuestions: [
      'ค่า Pot Odds กับ Win Equity ต้องเปรียบเทียบกันยังไง?',
      'ค่า Expected Value (+EV / -EV) แปลว่าอะไร?',
      'กติกา Short Deck (6+) ต่างจากโป๊กเกอร์ปกติยังไง?',
    ],
  },
};

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
}

export const ModeHelpModal: React.FC<ModeHelpModalProps> = ({
  isOpen,
  initialMode,
  onClose,
}) => {
  const [mode, setMode] = useState<HelpModeKey>(initialMode);
  const [question, setQuestion] = useState<string>('');
  const [asking, setAsking] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const guide = MODE_GUIDES[mode];

  const handleAsk = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || asking) return;
    setQuestion('');
    setMessages((prev: ChatMsg[]) => [...prev, { role: 'user', text: trimmed }]);
    setAsking(true);

    try {
      const sys =
        'คุณคือครูสอนโป๊กเกอร์ใจดีสำหรับมือใหม่ อธิบายภาษาไทยให้เข้าใจง่ายที่สุด เห็นภาพชัดเจน กระชับไม่เกิน 5-6 บรรทัด หลีกเลี่ยงศัพท์ยากโดยไม่อธิบาย';
      const prompt = `[ผู้เล่นกำลังใช้งาน ${guide.titleTH}] คำถาม: ${trimmed}`;
      const reply = await requestAIText(sys, prompt);
      setMessages((prev: ChatMsg[]) => [...prev, { role: 'ai', text: reply }]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'ไม่สามารถเชื่อมต่อ AI ได้ กรุณาเช็ก API Key ในเมนู ตัวช่วย & AI มุมขวาบนครับ';
      setMessages((prev: ChatMsg[]) => [
        ...prev,
        { role: 'ai', text: `⚠️ ${msg}` },
      ]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-3xl max-h-[90dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
            <HelpCircle className="w-5 h-5 text-indigo-500" />
            <span>คู่มืออธิบายโหมด & ถาม-ตอบกับ AI โค้ช</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="shrink-0 grid grid-cols-3 gap-1.5 p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900">
          {[
            { id: 'simulator' as const, label: 'โต๊ะจำลอง', icon: Gamepad2 },
            { id: 'academy' as const, label: 'บทเรียน & เกม', icon: GraduationCap },
            { id: 'analyzer' as const, label: 'วิเคราะห์ไพ่ 3 วิ', icon: Crosshair },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={[
                  'py-2 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition',
                  mode === tab.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400',
                ].join(' ')}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-1">
            <h3 className="font-extrabold text-sm sm:text-base text-indigo-600 dark:text-indigo-300">
              {guide.titleTH}
            </h3>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {guide.whatIsIt}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
                🕹️ วิธีใช้งานทีละขั้นตอน
              </div>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {guide.howToPlay.map((step: string, i: number) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
              <div className="font-extrabold text-xs text-amber-600 dark:text-amber-400">
                🏋️ เทคนิคการฝึกให้เข้าใจไว
              </div>
              <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {guide.howToTrain.map((tip: string, i: number) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-500/30 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 font-extrabold text-xs sm:text-sm text-indigo-600 dark:text-indigo-300">
              <Sparkles className="w-4 h-4" />
              <span>ยังไม่เข้าใจจุดไหน? พิมพ์ถาม AI โค้ชได้เลย!</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {guide.quickQuestions.map((qq: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  disabled={asking}
                  onClick={() => handleAsk(qq)}
                  className="px-2.5 py-1 rounded-full bg-indigo-500/15 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 text-[11px] font-semibold transition disabled:opacity-40"
                >
                  💬 {qq}
                </button>
              ))}
            </div>

            {messages.length > 0 && (
              <div className="max-h-48 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {messages.map((m: ChatMsg, idx: number) => (
                  <div
                    key={idx}
                    className={[
                      'p-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-line',
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white ml-8 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-4',
                    ].join(' ')}
                  >
                    {m.role === 'ai' && (
                      <strong className="text-indigo-500 dark:text-amber-300">✨ AI Coach: </strong>
                    )}
                    {m.text}
                  </div>
                ))}
                {asking && (
                  <div className="text-xs text-indigo-400 animate-pulse px-2">
                    AI โค้ชกำลังพิมพ์คำอธิบาย...
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={question}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuestion(e.target.value)}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAsk(question);
                  }
                }}
                placeholder="พิมพ์คำถามโป๊กเกอร์ที่สงสัย เช่น Kicker ดูยังไง, ทำไมต้องหมอบ..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={asking || !question.trim()}
                onClick={() => handleAsk(question)}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" /> ถาม AI
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModeHelpModal;
