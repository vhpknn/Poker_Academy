import React, { useState } from 'react';
import { Brain, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { CardView } from '../common/CardView';
import { useSettingsStore } from '../../store/useSettingsStore';
import { generateQuizAI } from '../../services/aiDirectCall';

export interface DynamicQuizPanelProps {
  className?: string;
}

interface VerifiedQuizItem {
  topic: string;
  questionTH: string;
  heroCards: string[];
  boardCards: string[];
  potBB: number;
  callBB: number;
  correctAction: 'fold' | 'call' | 'raise';
  explanationTH: string;
}

const FALLBACK_QUIZZES: VerifiedQuizItem[] = [
  {
    topic: 'Pot Odds & Flush Draw',
    questionTH: 'คุณถือไพ่ลุ้นฟลัช (9 Outs ≈ 36% บน Flop) กองกลางมี 12 BB คู่แข่งแทงมา 4 BB (ต้องการ Pot Odds 20%) ควรทำอย่างไร?',
    heroCards: ['Ah', 'Kh'],
    boardCards: ['Qh', '7h', '2s'],
    potBB: 16,
    callBB: 4,
    correctAction: 'call',
    explanationTH: 'โอกาสติดฟลัช ~36% สูงกว่า Pot Odds 20% อย่างชัดเจน การกด Call (หรือกึ่งบลัฟ) จึงได้กำไรระยะยาว (+EV)',
  },
  {
    topic: 'Pre-Flop Discipline',
    questionTH: 'คุณอยู่ตำแหน่งแรกสุด (UTG) ถือไพ่คนละดอกห่างกันมาก คู่แข่งข้างหลังยังเหลืออีก 5 คน ควรตัดสินใจอย่างไร?',
    heroCards: ['7d', '2c'],
    boardCards: [],
    potBB: 1.5,
    callBB: 1,
    correctAction: 'fold',
    explanationTH: '7-2 คนละดอกเป็นไพ่เริ่มต้นที่เสียเปรียบที่สุด ยิ่งอยู่ตำแหน่ง UTG ยิ่งต้องหมอบทันทีเพื่อรักษาชิป',
  },
  {
    topic: 'Value Bet on River',
    questionTH: 'เปิดครบ 5 ใบ คุณติดฟูลเฮาส์สูงสุด (Top Full House) คู่แข่งเช็กมาหาคุณในตำแหน่งปุ่ม Dealer ควรทำอย่างไร?',
    heroCards: ['As', 'Ad'],
    boardCards: ['Ac', 'Ks', 'Kd', '7h', '3c'],
    potBB: 24,
    callBB: 0,
    correctAction: 'raise',
    explanationTH: 'ถือไพ่ใหญ่ระดับอมตะ (Nuts) ในรอบสุดท้าย ต้องกด Bet/Raise เพื่อดึงมูลค่าชิปสูงสุดจากคู่แข่งที่อาจถือ K',
  },
];

export const DynamicQuizPanel: React.FC<DynamicQuizPanelProps> = ({ className = '' }) => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const aiCfg =
    (settings.aiSettings as Record<string, unknown> | undefined) ??
    (settings.aiConfig as Record<string, unknown> | undefined) ??
    {};

  const [topic, setTopic] = useState<string>('Pot Odds & Draws');
  const [loading, setLoading] = useState<boolean>(false);
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quiz, setQuiz] = useState<VerifiedQuizItem>(FALLBACK_QUIZZES[0]);
  const [picked, setPicked] = useState<'fold' | 'call' | 'raise' | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setPicked(null);
    try {
      const res = await generateQuizAI({ topic, difficulty: 'intermediate' }, aiCfg);

      if (res && typeof res === 'object') {
        const obj = res as Record<string, unknown>;
        const rawAct = String(obj.correctAction ?? 'call').toLowerCase();
        const validAct: 'fold' | 'call' | 'raise' =
          rawAct === 'fold' || rawAct === 'raise' ? rawAct : 'call';

        const hCards = Array.isArray(obj.heroCards)
          ? obj.heroCards.map((c: unknown) => String(c))
          : ['As', 'Ks'];
        const bCards = Array.isArray(obj.boardCards)
          ? obj.boardCards.map((c: unknown) => String(c))
          : ['Qs', 'Jd', '4c'];

        setQuiz({
          topic,
          questionTH: String(
            obj.scenarioTH ?? obj.questionTH ?? FALLBACK_QUIZZES[0].questionTH
          ),
          heroCards: hCards.length >= 2 ? hCards : ['As', 'Ks'],
          boardCards: bCards,
          potBB: Number(obj.potBB ?? 12),
          callBB: Number(obj.callBB ?? 4),
          correctAction: validAct,
          explanationTH: String(
            obj.explanationTH ?? 'ตัดสินใจตามความคุ้มค่าของ % Equity เทียบกับขนาดเดิมพัน'
          ),
        });
      } else {
        const nextIdx = (quizIdx + 1) % FALLBACK_QUIZZES.length;
        setQuizIdx(nextIdx);
        setQuiz(FALLBACK_QUIZZES[nextIdx]);
      }
    } catch {
      const nextIdx = (quizIdx + 1) % FALLBACK_QUIZZES.length;
      setQuizIdx(nextIdx);
      setQuiz(FALLBACK_QUIZZES[nextIdx]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-4 text-slate-900 dark:text-slate-100',
        className,
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <Brain className="w-4 h-4 text-indigo-500" />
          <span>AI Dynamic Quiz (สร้างโจทย์ฝึกซ้อม)</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={topic}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setTopic(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
          >
            <option value="Pot Odds & Draws">Pot Odds & ไพ่ลุ้นติด</option>
            <option value="Pre-Flop Position">การคัดไพ่ตามตำแหน่ง</option>
            <option value="Value Bet vs Bluff">จังหวะทำกำไร & บลัฟ</option>
          </select>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition"
          >
            <RefreshCw className={['w-3.5 h-3.5', loading ? 'animate-spin' : ''].join(' ')} />
            {loading ? 'กำลังสร้าง...' : 'สุ่มโจทย์ใหม่'}
          </button>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
        <p className="text-xs sm:text-sm font-semibold leading-relaxed">{quiz.questionTH}</p>

        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">ไพ่ในมือคุณ</div>
            <div className="flex gap-1.5">
              {quiz.heroCards.map((c: string, i: number) => (
                <CardView key={`${c}-${i}`} card={c} size="sm" />
              ))}
            </div>
          </div>

          {quiz.boardCards.length > 0 && (
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">ไพ่กองกลาง</div>
              <div className="flex gap-1.5">
                {quiz.boardCards.map((c: string, i: number) => (
                  <CardView key={`${c}-${i}`} card={c} size="sm" />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(['fold', 'call', 'raise'] as const).map((act) => {
          const isSelected = picked === act;
          const isRight = act === quiz.correctAction;
          let btnCls =
            'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700';

          if (picked !== null) {
            if (isRight) {
              btnCls = 'border-emerald-500 bg-emerald-600 text-white';
            } else if (isSelected) {
              btnCls = 'border-rose-500 bg-rose-600 text-white';
            }
          }

          return (
            <button
              key={act}
              type="button"
              onClick={() => setPicked(act)}
              className={[
                'py-2 rounded-xl border font-extrabold text-xs uppercase transition',
                btnCls,
              ].join(' ')}
            >
              {act === 'fold' ? 'FOLD (หมอบ)' : act === 'call' ? 'CALL / CHECK' : 'RAISE / BET'}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div
          className={[
            'p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2',
            picked === quiz.correctAction
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200',
          ].join(' ')}
        >
          {picked === quiz.correctAction ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          )}
          <div>
            <strong>
              {picked === quiz.correctAction
                ? 'ถูกต้องครับ! '
                : `คำตอบที่เหมาะสมที่สุดคือ ${quiz.correctAction.toUpperCase()}: `}
            </strong>
            {quiz.explanationTH}
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicQuizPanel;
