import React, { useState, useEffect } from 'react';
import { X, Save, Play, RefreshCw, Trash2, CheckCircle2 } from 'lucide-react';
import type { GameVariant } from '../../types/poker';
import {
  useSaveSlotStore,
  buildDefaultSlotTitle,
  type TableSaveSlot,
} from '../../store/useSaveSlotStore';
import { useUserJournalStore } from '../../store/useUserJournalStore';

export interface SaveSlotsModalProps {
  currentVariant: GameVariant;
  currentBotLevel: number;
  currentSeatCount: number;
  isRoguelike?: boolean;
  runStage?: number;
  getCurrentGameState: () => Record<string, unknown>;
  onLoadSlot: (slot: TableSaveSlot) => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  currentVariant,
  currentBotLevel,
  currentSeatCount,
  isRoguelike = false,
  runStage = 1,
  getCurrentGameState,
  onLoadSlot,
}) => {
  const {
    slotsByUser,
    autoSaveByUser,
    isSaveModalOpen,
    closeSaveModal,
    createSlot,
    overwriteSlot,
    deleteSlot,
  } = useSaveSlotStore();

  const { currentUser } = useUserJournalStore();
  const uKey = currentUser ? currentUser.toLowerCase() : '__guest__';

  const savedSlots: TableSaveSlot[] = slotsByUser[uKey] ?? [];
  const autoSlot: TableSaveSlot | undefined = autoSaveByUser[uKey];

  const [slotTitle, setSlotTitle] = useState<string>('');
  const [feedbackTH, setFeedbackTH] = useState<string | null>(null);

  useEffect(() => {
    if (isSaveModalOpen) {
      const meta = buildDefaultSlotTitle(
        currentVariant,
        currentBotLevel,
        currentSeatCount,
        getCurrentGameState(),
        isRoguelike,
        runStage
      );
      setSlotTitle(meta.title);
      setFeedbackTH(null);
    }
  }, [
    isSaveModalOpen,
    currentVariant,
    currentBotLevel,
    currentSeatCount,
    isRoguelike,
    runStage,
    getCurrentGameState,
  ]);

  if (!isSaveModalOpen) return null;

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createSlot(currentUser, {
      title: slotTitle,
      variant: currentVariant,
      botLevel: currentBotLevel,
      seatCount: currentSeatCount,
      isRoguelike,
      runStage,
      rawGameState: getCurrentGameState(),
    });
    setFeedbackTH(`บันทึกช่องเซฟ "${created.title}" เรียบร้อยแล้วครับ!`);
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[88dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
            <Save className="w-5 h-5 text-emerald-500" />
            <span>
              เซฟ / โหลดโต๊ะการเล่น ({currentUser ? `บัญชี: ${currentUser}` : 'Guest'})
            </span>
          </div>
          <button
            type="button"
            onClick={closeSaveModal}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* AUTO-SAVE STATUS BANNER */}
          <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>ระบบจำโต๊ะอัตโนมัติ (Auto-Save) ทำงานอยู่ตลอดเวลา</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                ปิดเบราว์เซอร์หรือปิดเครื่องแล้วเปิดใหม่ ระบบจะกลับมาโต๊ะล่าสุดให้เล่นต่อทันทีโดยไม่ต้องเลือกใหม่
              </p>
            </div>
            {autoSlot && (
              <button
                type="button"
                onClick={() => {
                  onLoadSlot(autoSlot);
                  closeSaveModal();
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold shrink-0"
              >
                โหลดจุดล่าสุด ({formatTime(autoSlot.updatedAt)})
              </button>
            )}
          </div>

          {/* CREATE NEW SAVE SLOT */}
          <form
            onSubmit={handleCreateNew}
            className="p-3.5 rounded-2xl border border-indigo-500/30 bg-slate-50 dark:bg-slate-800/40 space-y-2.5"
          >
            <div className="font-extrabold text-indigo-600 dark:text-indigo-300">
              ➕ บันทึกโต๊ะปัจจุบันเก็บไว้เป็นช่องเซฟใหม่:
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                required
                maxLength={50}
                value={slotTitle}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSlotTitle(e.target.value)}
                placeholder="ตั้งชื่อเซฟ เช่น Lv.1 ดวลกับบอล, Lv.3 เล่น 6 คน..."
                className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold inline-flex items-center gap-1.5 shadow shrink-0"
              >
                <Save className="w-3.5 h-3.5" /> บันทึกช่องใหม่
              </button>
            </div>
          </form>

          {feedbackTH && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 font-bold">
              ✅ {feedbackTH}
            </div>
          )}

          {/* SAVED SLOTS LIST */}
          <div className="space-y-2">
            <div className="font-extrabold text-slate-600 dark:text-slate-300">
              รายการช่องเซฟของคุณ ({savedSlots.length} ช่อง):
            </div>

            {savedSlots.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-400">
                ยังไม่มีช่องเซฟที่สร้างไว้ กดปุ่ม “บันทึกช่องใหม่” ด้านบนเพื่อเก็บวงโปรดไว้เข้าเล่นด่วนได้เลยครับ!
              </div>
            ) : (
              <div className="space-y-2">
                {savedSlots.map((slot: TableSaveSlot) => (
                  <div
                    key={slot.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="font-extrabold text-sm truncate">{slot.title}</div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {slot.isRoguelike ? (
                          <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-600 dark:text-purple-300 font-extrabold">
                            🔥 Roguelike ชั้น {slot.runStage ?? slot.botLevel}/10
                            {slot.relicCount ? ` • Relic ${slot.relicCount} ชิ้น` : ''}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 font-bold">
                            Lv.{slot.botLevel} • {slot.seatCount} คน
                          </span>
                        )}
                        <span>หน้าตักคุณ: {slot.heroStackBB} BB</span>
                        <span>• อัปเดต {formatTime(slot.updatedAt)}</span>
                      </div>
                      {slot.opponentSummary && (
                        <div className="text-[11px] text-slate-500 truncate">
                          ผู้เล่นร่วมโต๊ะ: {slot.opponentSummary}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadSlot(slot);
                          closeSaveModal();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold shadow transition"
                      >
                        <Play className="w-3.5 h-3.5" /> โหลดเล่นต่อ
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          overwriteSlot(currentUser, slot.id, {
                            variant: currentVariant,
                            botLevel: currentBotLevel,
                            seatCount: currentSeatCount,
                            isRoguelike,
                            runStage,
                            rawGameState: getCurrentGameState(),
                          });
                          setFeedbackTH(`เซฟทับช่อง "${slot.title}" ด้วยสถานะปัจจุบันเรียบร้อย!`);
                        }}
                        title="บันทึกโต๊ะปัจจุบันทับลงช่องนี้"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-amber-500 hover:text-slate-950 font-bold transition"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> เซฟทับ
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSlot(currentUser, slot.id)}
                        title="ลบช่องเซฟนี้"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaveSlotsModal;
