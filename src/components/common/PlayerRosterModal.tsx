import React, { useState, useEffect } from 'react';
import { X, Users, RotateCcw, Plus, Trash2, UserCheck } from 'lucide-react';
import {
  useRosterStore,
  type RosterBot,
  type RosterPersona,
} from '../../store/useRosterStore';

const QUICK_EMOJIS: string[] = [
  '😎', '🤠', '👑', '⚽', '🏀', '🎸', '🎮', '🎧', '🧋', '🍜',
  '🍺', '🥃', '🐶', '🐱', '🦊', '🐯', '🦁', '🦈', '🐍', '🦅',
  '🐉', '🦉', '🦇', '🦂', '💎', '💰', '🔥', '⚡', '🧊', '🎭',
  '🎩', '🕶️', '🥷', '🧙‍♂️', '🤖', '🃏',
];

const PERSONA_OPTIONS: Array<{ value: RosterPersona; labelTH: string }> = [
  { value: 'Rock', labelTH: 'Rock (สายเหนียว คัดไพ่)' },
  { value: 'Calling Station', labelTH: 'Station (สายตาม ไม่ค่อยหมอบ)' },
  { value: 'Maniac', labelTH: 'Maniac (สายบุก บลัฟดุ)' },
  { value: 'ABC', labelTH: 'ABC (มาตรฐานตามตำรา)' },
  { value: 'GTO', labelTH: 'GTO (สมดุลระดับโปร)' },
];

export interface PlayerRosterModalProps {
  seatCount?: number;
  onApplyToTable?: (level: number) => void;
}

export const PlayerRosterModal: React.FC<PlayerRosterModalProps> = ({
  seatCount = 6,
  onApplyToTable,
}) => {
  const {
    heroProfile,
    rostersByLevel,
    selectedBotIdsByLevel,
    isRosterModalOpen,
    modalInitialLevel,
    closeRosterModal,
    setHeroProfile,
    updateBotInLevel,
    addBotToLevel,
    removeBotFromLevel,
    resetLevelRoster,
    toggleSelectBot,
    clearSelectedBots,
  } = useRosterStore();

  const [activeLevel, setActiveLevel] = useState<number>(modalInitialLevel);
  const [emojiPickerTarget, setEmojiPickerTarget] = useState<string | null>(null);

  useEffect(() => {
    if (isRosterModalOpen) {
      setActiveLevel(modalInitialLevel);
      setEmojiPickerTarget(null);
    }
  }, [isRosterModalOpen, modalInitialLevel]);

  if (!isRosterModalOpen) return null;

  const botList: RosterBot[] = rostersByLevel[activeLevel] ?? [];
  const neededBots = Math.max(1, seatCount - 1);
  const selectedIds: string[] = selectedBotIdsByLevel[activeLevel] ?? [];
  const activePinnedCount = Math.min(selectedIds.length, neededBots);

  const handlePickQuickEmoji = (emoji: string) => {
    if (emojiPickerTarget === 'hero') {
      setHeroProfile({ emoji });
    } else if (emojiPickerTarget) {
      updateBotInLevel(activeLevel, emojiPickerTarget, { emoji });
    }
    setEmojiPickerTarget(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
            <Users className="w-5 h-5 text-indigo-500" />
            <span>จัดการตัวตนของคุณ & รายชื่อแก๊งผู้เล่น (Lv.1 – Lv.10)</span>
          </div>
          <button
            type="button"
            onClick={closeRosterModal}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* 1. HERO PROFILE */}
          <div className="p-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-extrabold text-emerald-700 dark:text-emerald-300">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>ตัวตนของคุณบนโต๊ะ (Hero Profile):</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setEmojiPickerTarget(emojiPickerTarget === 'hero' ? null : 'hero')
                }
                title="คลิกเพื่อเลือก Emoji ประจำตัว"
                className="w-10 h-10 rounded-xl border border-emerald-500/40 bg-white dark:bg-slate-900 text-xl flex items-center justify-center shadow hover:scale-105 transition"
              >
                {heroProfile.emoji}
              </button>

              <input
                type="text"
                maxLength={4}
                value={heroProfile.emoji}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setHeroProfile({ emoji: e.target.value || '😎' })
                }
                title="พิมพ์หรือวาง Emoji เองได้"
                className="w-14 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-2 text-center text-sm"
              />

              <input
                type="text"
                maxLength={24}
                value={heroProfile.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setHeroProfile({ name: e.target.value })
                }
                placeholder="ตั้งชื่อของคุณ..."
                className="w-48 sm:w-56 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-extrabold text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* QUICK EMOJI PALETTE POPOVER */}
          {emojiPickerTarget && (
            <div className="p-3 rounded-2xl border border-indigo-500/40 bg-indigo-950/90 text-white space-y-2 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[11px] text-amber-300">
                  คลิกเลือกไอคอน Emoji ที่ต้องการ (หรือพิมพ์ Emoji อื่นลงในช่องเล็กได้โดยตรง):
                </span>
                <button
                  type="button"
                  onClick={() => setEmojiPickerTarget(null)}
                  className="text-xs text-slate-300 hover:text-white font-bold"
                >
                  ปิดถาด
                </button>
              </div>
              <div className="grid grid-cols-9 sm:grid-cols-12 gap-1.5">
                {QUICK_EMOJIS.map((em: string) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handlePickQuickEmoji(em)}
                    className="h-8 rounded-lg bg-slate-800 hover:bg-indigo-600 text-base flex items-center justify-center transition"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. LEVEL TABS (Lv.1 - Lv.10) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-xs sm:text-sm">
                เลือกระดับกลุ่มผู้เล่น (สุ่มลงโต๊ะตามจำนวนที่นั่ง • หากใครชิปหมด คนสำรองในกลุ่มเดียวกันจะลงมาแทนอัตโนมัติ):
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv: number) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => {
                    setActiveLevel(lv);
                    setEmojiPickerTarget(null);
                  }}
                  className={[
                    'py-2 rounded-xl border font-extrabold text-xs transition',
                    activeLevel === lv
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-indigo-400',
                  ].join(' ')}
                >
                  Lv.{lv}
                </button>
              ))}
            </div>
          </div>

          {/* 3. BOT LIST FOR SELECTED LEVEL */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-indigo-600 dark:text-indigo-300">
                  รายชื่อกลุ่ม Lv.{activeLevel} ({botList.length} คน)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-extrabold text-[11px]">
                  เลือกเข้าโต๊ะ ({seatCount} คน): {activePinnedCount}/{neededBots} ที่นั่ง
                  {selectedIds.length === 0 ? ' (โหมดสุ่มทั้งหมด)' : ''}
                </span>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearSelectedBots(activeLevel)}
                    className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-600 dark:text-amber-300 font-bold text-[11px]"
                  >
                    ล้างที่เลือก (กลับไปสุ่ม)
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {botList.length < 15 && (
                  <button
                    type="button"
                    onClick={() => addBotToLevel(activeLevel)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> เพิ่มผู้เล่น
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => resetLevelRoster(activeLevel)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-rose-500/20 font-bold"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> คืนค่าเริ่มต้น Lv.{activeLevel}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {botList.map((bot: RosterBot) => {
                const pinIndex = selectedIds.indexOf(bot.id);
                const isPinned = pinIndex !== -1 && pinIndex < neededBots;
                return (
                <div
                  key={bot.id}
                  className={[
                    'flex items-center gap-1.5 p-2 rounded-xl border transition',
                    isPinned
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => toggleSelectBot(activeLevel, bot.id, neededBots)}
                    title={
                      isPinned
                        ? 'คลิกเพื่อยกเลิกการเลือกคนนี้'
                        : `คลิกเพื่อล็อกตัวผู้เล่นคนนี้ลงโต๊ะ (สูงสุด ${neededBots} คนสำหรับโต๊ะ ${seatCount} ที่นั่ง)`
                    }
                    className={[
                      'px-2 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 transition border',
                      isPinned
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-emerald-500',
                    ].join(' ')}
                  >
                    {isPinned ? `✓ #${pinIndex + 1}` : '+ เลือก'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setEmojiPickerTarget(emojiPickerTarget === bot.id ? null : bot.id)
                    }
                    title="คลิกเลือก Emoji จากถาด"
                    className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-lg flex items-center justify-center shrink-0 hover:border-indigo-500"
                  >
                    {bot.emoji}
                  </button>

                  <input
                    type="text"
                    maxLength={4}
                    value={bot.emoji}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      updateBotInLevel(activeLevel, bot.id, { emoji: e.target.value || '🤖' })
                    }
                    title="พิมพ์ Emoji เอง"
                    className="w-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 text-center text-xs shrink-0"
                  />

                  <input
                    type="text"
                    maxLength={22}
                    value={bot.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      updateBotInLevel(activeLevel, bot.id, { name: e.target.value })
                    }
                    placeholder="ชื่อผู้เล่น..."
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-bold text-xs"
                  />

                  <select
                    value={bot.persona}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      updateBotInLevel(activeLevel, bot.id, {
                        persona: e.target.value as RosterPersona,
                      })
                    }
                    className="w-28 sm:w-32 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-1.5 text-[11px] font-semibold shrink-0"
                  >
                    {PERSONA_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.labelTH}
                      </option>
                    ))}
                  </select>

                  {botList.length > 5 && (
                    <button
                      type="button"
                      onClick={() => removeBotFromLevel(activeLevel, bot.id)}
                      title="ลบผู้เล่นคนนี้"
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <span className="text-[11px] text-slate-500">
            กด “+ เลือก” หน้าชื่อคนที่อยากเล่นด้วยได้เลย (หากเลือกไม่ครบ ระบบจะสุ่มคนอื่นเติมให้ครบที่นั่ง)
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {onApplyToTable && (
              <button
                type="button"
                onClick={() => {
                  onApplyToTable(activeLevel);
                  closeRosterModal();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow"
              >
                {activePinnedCount >= neededBots
                  ? `✅ นำผู้เล่นที่เลือก (${neededBots} คน) ลงโต๊ะ Lv.${activeLevel}`
                  : activePinnedCount > 0
                  ? `✅ นำที่เลือก (${activePinnedCount}) + สุ่มเสริม (${neededBots - activePinnedCount}) ลงโต๊ะ`
                  : `🎲 สุ่มแก๊ง Lv.${activeLevel} (${neededBots} คน) ลงโต๊ะทันที`}
              </button>
            )}
            <button
              type="button"
              onClick={closeRosterModal}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
            >
              เสร็จสิ้น
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerRosterModal;
