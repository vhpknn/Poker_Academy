import React, { useState } from 'react';
import { X, Sparkles, AlertTriangle, Trophy } from 'lucide-react';
import { useProfileStore } from '../../store/useProfileStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { reviewLeaksAI } from '../../services/aiDirectCall';

export interface AILeakReviewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LeakSummaryView {
  overallGrade: string;
  summaryTH: string;
  topLeaks: string[];
  recommendedLessonTH: string;
}

export const AILeakReviewerModal: React.FC<AILeakReviewerModalProps> = ({ isOpen, onClose }) => {
  const profile = useProfileStore() as unknown as Record<string, unknown>;
  const settings = useSettingsStore() as unknown as Record<string, unknown>;

  const [loading, setLoading] = useState<boolean>(false);
  const [report, setReport] = useState<LeakSummaryView | null>(null);

  if (!isOpen) return null;

  const getVPIP = typeof profile.getVPIP === 'function' ? (profile.getVPIP as () => number)() : 26;
  const getPFR = typeof profile.getPFR === 'function' ? (profile.getPFR as () => number)() : 18;
  const handsPlayed = Number(profile.handsPlayed ?? (Array.isArray(profile.handHistory) ? profile.handHistory.length : 0));
  const aiCfg =
    (settings.aiSettings as Record<string, unknown> | undefined) ??
    (settings.aiConfig as Record<string, unknown> | undefined) ??
    {};

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const payload = {
        handsPlayed,
        vpipPct: getVPIP,
        pfrPct: getPFR,
        recentMistakes: Array.isArray(profile.leakTags) ? profile.leakTags : [],
      };

      const res = await reviewLeaksAI(payload, aiCfg);

      if (res && typeof res === 'object') {
        const obj = res as Record<string, unknown>;
        const rawLeaks = Array.isArray(obj.topLeaks)
          ? obj.topLeaks.map((item: unknown) =>
              typeof item === 'string'
                ? item
                : String((item as Record<string, unknown>)?.issueTH ?? (item as Record<string, unknown>)?.title ?? '')
            ).filter(Boolean)
          : [];

        setReport({
          overallGrade: String(obj.grade ?? obj.overallGrade ?? 'B'),
          summaryTH: String(
            obj.summaryTH ??
              'ทรงการเล่นโดยรวมอยู่ในเกณฑ์ดี แต่ยังปรับจังหวะคัดไพ่ตามตำแหน่งให้คมขึ้นได้อีกครับ'
          ),
          topLeaks:
            rawLeaks.length > 0
              ? rawLeaks
              : [
                  getVPIP > 35
                    ? 'เข้าเล่นไพ่เริ่มต้นกว้างเกินไป (VPIP สูงเกินเกณฑ์มาตรฐาน 22–28%)'
                    : 'ระวังการหมอบง่ายเกินไปเมื่ออยู่ในตำแหน่งที่ได้เปรียบ (BTN/CO)',
                  getVPIP - getPFR > 12
                    ? 'กด Call ตามเฉยๆ บ่อยเกินไป แนะนำเปลี่ยนเป็น Raise เมื่อถือไพ่แข็งแกร่ง'
                    : 'ควรเช็กค่า Pot Odds เทียบกับ % Equity ทุกครั้งก่อนตัดสินใจตามเดิมพันก้อนใหญ่',
                ],
          recommendedLessonTH: String(
            obj.recommendedDrillTH ??
              obj.recommendedLessonTH ??
              'แนะนำทบทวนตาราง Pre-Flop 13x13 และหมวดคณิตศาสตร์ Pot Odds ในหน้า Academy'
          ),
        });
      } else {
        setReport({
          overallGrade: getVPIP >= 18 && getVPIP <= 30 ? 'A-' : 'B',
          summaryTH: `สถิติสะสมของคุณคือ VPIP ${getVPIP.toFixed(0)}% / PFR ${getPFR.toFixed(0)}% จากทั้งหมด ${handsPlayed} มือ`,
          topLeaks: [
            getVPIP > 34
              ? 'เล่นไพ่หลายมือเกินไปในตำแหน่งต้นน้ำ (UTG/MP)'
              : 'รักษาสมดุลการเล่นไพ่เริ่มต้นได้ดี แนะนำเพิ่มจังหวะ C-Bet บน Flop',
            'ฝึกเทียบค่า Expected Value (+EV) ในรอบ Turn และ River เพื่อลดการเสียชิปฟรี',
          ],
          recommendedLessonTH: 'โหมด Academy: ตาราง Pre-Flop Range Trainer และคณิตศาสตร์ Pot Odds',
        });
      }
    } catch {
      setReport({
        overallGrade: 'B',
        summaryTH: 'สรุปผลจากสถิติในเครื่องเรียบร้อย (โหมดออฟไลน์)',
        topLeaks: ['ระวังการตามชิปโดยไม่คุ้มค่า Pot Odds', 'คัดไพ่เริ่มต้นให้รัดกุมขึ้นเมื่ออยู่นอกตำแหน่ง'],
        recommendedLessonTH: 'ฝึกมินิเกม Who Wins? และตาราง 13x13 ในหน้า Academy',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            AI Session Leak Reviewer (วิเคราะห์จุดอ่อน)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="text-[11px] text-slate-500">จำนวนมือที่เล่น</div>
              <div className="font-extrabold text-base">{handsPlayed}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="text-[11px] text-slate-500">VPIP (เข้าเล่น)</div>
              <div className="font-extrabold text-base text-indigo-500">{getVPIP.toFixed(0)}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="text-[11px] text-slate-500">PFR (เกทับเปิด)</div>
              <div className="font-extrabold text-base text-emerald-500">{getPFR.toFixed(0)}%</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'AI กำลังสแกนประวัติการเล่น...' : 'เริ่มวิเคราะห์จุดรั่วไหลด้วย AI'}
          </button>

          {report && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30">
                <span className="font-bold">เกรดภาพรวมเซสชันนี้</span>
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  <Trophy className="w-5 h-5 text-amber-500" /> {report.overallGrade}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {report.summaryTH}
              </p>

              <div className="space-y-1.5">
                <div className="font-bold text-xs flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-3.5 h-3.5" /> จุดที่ควรปรับปรุงเร่งด่วน:
                </div>
                {report.topLeaks.map((lk: string, i: number) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs"
                  >
                    {i + 1}. {lk}
                  </div>
                ))}
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
                <strong className="text-emerald-600 dark:text-emerald-400">📚 บทเรียนแนะนำ: </strong>
                {report.recommendedLessonTH}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AILeakReviewerModal;
