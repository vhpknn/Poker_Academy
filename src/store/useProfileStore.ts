// Path: POKER_ACADEMY/src/store/useProfileStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AILeakReviewResult } from '../services/openRouterService';
import { LeakSampleItem } from '../services/aiPrompts';

export interface HandActionLogItem {
  actorName: string;
  isHero: boolean;
  street: 'preflop' | 'flop' | 'turn' | 'river';
  action: string;
  amount: number;
  potAfter: number;
}

export interface HandHistoryItem {
  id: string;
  timestamp: number;
  variant: 'cash' | 'tournament' | 'short_deck';
  botLevel: number;
  heroPosition: string;
  heroCards: [string, string];
  boardCards: string[];
  potSize: number;
  bigBlind: number;
  netChipsDelta: number;
  netBBDelta: number;
  winnerNames: string[];
  winningHandName: string;
  actions: HandActionLogItem[];
  heroAccuracyNote?: string;
}

export interface MistakeLogEntry extends LeakSampleItem {
  id: string;
  timestamp: number;
}

export interface LocalLeakSummary {
  vpipPct: number;
  pfrPct: number;
  accuracyPct: number;
  styleLabelTH: string;
  quickTipsTH: string[];
}

export interface ProfileStoreState {
  playerName: string;
  xp: number;
  level: number;

  // Academy & Roguelike Milestones
  completedLessons: string[];
  whoWinsBestStreak: number;
  rangeTrainerBestScore: number;
  highestPokerRunStage: number;
  pokerRunsWon: number;

  // Cumulative HUD & Decision Stats
  handsPlayed: number;
  handsWon: number;
  vpipCount: number;
  pfrCount: number;
  totalDecisions: number;
  optimalDecisions: number;
  blundersCount: number;

  // Replayer & AI Leak Reviewer Data
  handHistory: HandHistoryItem[];
  mistakeLogs: MistakeLogEntry[];
  lastAILeakReport: AILeakReviewResult | null;

  // Actions
  setPlayerName: (name: string) => void;
  addXP: (amount: number) => void;
  markLessonCompleted: (lessonId: string) => void;
  updateWhoWinsStreak: (streak: number) => void;
  updateRangeTrainerScore: (score: number) => void;
  recordPokerRunProgress: (stageReached: number, wonRun?: boolean) => void;

  recordPreFlopTendency: (didVPIP: boolean, didPFR: boolean) => void;
  recordDecisionQuality: (params: {
    street: string;
    position: string;
    heroCards: string;
    actionTaken: string;
    recommendedAction: string;
    isOptimal: boolean;
    isBlunder: boolean;
    chipsLostBB?: number;
  }) => void;

  saveHandHistory: (record: HandHistoryItem) => void;
  setLastAILeakReport: (report: AILeakReviewResult | null) => void;

  // Computed Helpers
  getVPIP: () => number;
  getPFR: () => number;
  getAccuracyPct: () => number;
  analyzeLeaksLocal: () => LocalLeakSummary;

  // JSON Backup & Reset
  exportProfileJSON: () => string;
  importProfileJSON: (jsonString: string) => { ok: boolean; messageTH: string };
  resetStatsOnly: () => void;
}

const MAX_HAND_HISTORY = 80;
const MAX_MISTAKE_LOGS = 40;

function computeLevelFromXP(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 120)) + 1);
}

export const useProfileStore = create<ProfileStoreState>()(
  persist(
    (set, get) => ({
      playerName: 'Hero Player',
      xp: 0,
      level: 1,

      completedLessons: [],
      whoWinsBestStreak: 0,
      rangeTrainerBestScore: 0,
      highestPokerRunStage: 1,
      pokerRunsWon: 0,

      handsPlayed: 0,
      handsWon: 0,
      vpipCount: 0,
      pfrCount: 0,
      totalDecisions: 0,
      optimalDecisions: 0,
      blundersCount: 0,

      handHistory: [],
      mistakeLogs: [],
      lastAILeakReport: null,

      setPlayerName: (playerName) =>
        set({ playerName: playerName.trim() || 'Hero Player' }),

      addXP: (amount) =>
        set((state) => {
          const nextXP = Math.max(0, state.xp + amount);
          return {
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      markLessonCompleted: (lessonId) =>
        set((state) => {
          if (state.completedLessons.includes(lessonId)) return state;
          const nextXP = state.xp + 60;
          return {
            completedLessons: [...state.completedLessons, lessonId],
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      updateWhoWinsStreak: (streak) =>
        set((state) => {
          const best = Math.max(state.whoWinsBestStreak, streak);
          const bonusXP = streak > state.whoWinsBestStreak ? 25 : 5;
          const nextXP = state.xp + bonusXP;
          return {
            whoWinsBestStreak: best,
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      updateRangeTrainerScore: (score) =>
        set((state) => {
          const best = Math.max(state.rangeTrainerBestScore, score);
          const nextXP = state.xp + 20;
          return {
            rangeTrainerBestScore: best,
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      recordPokerRunProgress: (stageReached, wonRun = false) =>
        set((state) => {
          const nextXP = state.xp + (wonRun ? 250 : 35);
          return {
            highestPokerRunStage: Math.max(state.highestPokerRunStage, stageReached),
            pokerRunsWon: state.pokerRunsWon + (wonRun ? 1 : 0),
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      recordPreFlopTendency: (didVPIP, didPFR) =>
        set((state) => ({
          vpipCount: state.vpipCount + (didVPIP ? 1 : 0),
          pfrCount: state.pfrCount + (didPFR ? 1 : 0),
        })),

      recordDecisionQuality: (params) =>
        set((state) => {
          const nextTotal = state.totalDecisions + 1;
          const nextOptimal = state.optimalDecisions + (params.isOptimal ? 1 : 0);
          const nextBlunders = state.blundersCount + (params.isBlunder ? 1 : 0);

          let nextMistakes = state.mistakeLogs;
          if (!params.isOptimal) {
            const newEntry: MistakeLogEntry = {
              id: `mistake-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              timestamp: Date.now(),
              street: params.street,
              position: params.position,
              heroCards: params.heroCards,
              actionTaken: params.actionTaken,
              recommendedAction: params.recommendedAction,
              chipsLostBB: params.chipsLostBB,
            };
            nextMistakes = [newEntry, ...state.mistakeLogs].slice(0, MAX_MISTAKE_LOGS);
          }

          return {
            totalDecisions: nextTotal,
            optimalDecisions: nextOptimal,
            blundersCount: nextBlunders,
            mistakeLogs: nextMistakes,
          };
        }),

      saveHandHistory: (record) =>
        set((state) => {
          const didHeroWin = record.netChipsDelta > 0;
          const nextXP = state.xp + (didHeroWin ? 18 : 8);
          return {
            handsPlayed: state.handsPlayed + 1,
            handsWon: state.handsWon + (didHeroWin ? 1 : 0),
            handHistory: [record, ...state.handHistory].slice(0, MAX_HAND_HISTORY),
            xp: nextXP,
            level: computeLevelFromXP(nextXP),
          };
        }),

      setLastAILeakReport: (lastAILeakReport) => set({ lastAILeakReport }),

      getVPIP: () => {
        const { handsPlayed, vpipCount } = get();
        if (handsPlayed <= 0) return 24.0;
        return Number(((vpipCount / handsPlayed) * 100).toFixed(1));
      },

      getPFR: () => {
        const { handsPlayed, pfrCount } = get();
        if (handsPlayed <= 0) return 18.0;
        return Number(((pfrCount / handsPlayed) * 100).toFixed(1));
      },

      getAccuracyPct: () => {
        const { totalDecisions, optimalDecisions } = get();
        if (totalDecisions <= 0) return 100.0;
        return Number(((optimalDecisions / totalDecisions) * 100).toFixed(1));
      },

      analyzeLeaksLocal: () => {
        const vpipPct = get().getVPIP();
        const pfrPct = get().getPFR();
        const accuracyPct = get().getAccuracyPct();
        const tips: string[] = [];

        let styleLabelTH = 'TAG - Tight Aggressive (สมดุลดีเยี่ยม)';
        if (vpipPct > 35 && pfrPct < 15) {
          styleLabelTH = 'Loose-Passive (Calling Station / ตามดูไพ่บ่อยเกินไป)';
          tips.push('ลดการกด Call ดูฟลอปด้วยไพ่คนละดอกแต้มต่ำ และเปลี่ยนเป็น Open Raise เมื่อถือไพ่ดี');
        } else if (vpipPct > 36 && pfrPct >= 24) {
          styleLabelTH = 'LAG - Loose Aggressive (สายบุกดุดัน)';
          tips.push('ระวังการเปิดไพ่กว้างเกินไปในตำแหน่งต้นโต๊ะ (UTG / MP)');
        } else if (vpipPct < 16) {
          styleLabelTH = 'Tight Rock (รัดกุมสูง ระวังโดนขโมย Blind)';
          tips.push('ขยาย Range เปิดเกทับให้กว้างขึ้นเมื่ออยู่ตำแหน่ง Cutoff (CO) และปุ่มเจ้ามือ (BTN)');
        }

        if (accuracyPct < 75) {
          tips.push('สังเกตสัดส่วน Win Equity เทียบกับ Pot Odds ก่อนจ่ายชิปก้อนใหญ่ในรอบ Turn และ River');
        }
        if (tips.length === 0) {
          tips.push('รักษาวินัยการเลือกไพ่ตามตำแหน่ง และกดดันบอทต่อเนื่องเมื่อถือความได้เปรียบ');
        }

        return {
          vpipPct,
          pfrPct,
          accuracyPct,
          styleLabelTH,
          quickTipsTH: tips,
        };
      },

      exportProfileJSON: () => {
        const state = get();
        const payload = {
          exportedAt: new Date().toISOString(),
          version: '2.0',
          profile: {
            playerName: state.playerName,
            xp: state.xp,
            level: state.level,
            completedLessons: state.completedLessons,
            whoWinsBestStreak: state.whoWinsBestStreak,
            rangeTrainerBestScore: state.rangeTrainerBestScore,
            highestPokerRunStage: state.highestPokerRunStage,
            pokerRunsWon: state.pokerRunsWon,
            handsPlayed: state.handsPlayed,
            handsWon: state.handsWon,
            vpipCount: state.vpipCount,
            pfrCount: state.pfrCount,
            totalDecisions: state.totalDecisions,
            optimalDecisions: state.optimalDecisions,
            blundersCount: state.blundersCount,
            handHistory: state.handHistory,
            mistakeLogs: state.mistakeLogs,
            lastAILeakReport: state.lastAILeakReport,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      importProfileJSON: (jsonString) => {
        try {
          const parsed = JSON.parse(jsonString) as {
            profile?: Partial<ProfileStoreState>;
          };
          const prof = parsed?.profile ?? (parsed as Partial<ProfileStoreState>);
          if (!prof || typeof prof !== 'object') {
            return { ok: false, messageTH: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
          }

          set((state) => ({
            playerName:
              typeof prof.playerName === 'string' ? prof.playerName : state.playerName,
            xp: typeof prof.xp === 'number' ? prof.xp : state.xp,
            level: computeLevelFromXP(typeof prof.xp === 'number' ? prof.xp : state.xp),
            completedLessons: Array.isArray(prof.completedLessons)
              ? prof.completedLessons
              : state.completedLessons,
            whoWinsBestStreak:
              typeof prof.whoWinsBestStreak === 'number'
                ? prof.whoWinsBestStreak
                : state.whoWinsBestStreak,
            rangeTrainerBestScore:
              typeof prof.rangeTrainerBestScore === 'number'
                ? prof.rangeTrainerBestScore
                : state.rangeTrainerBestScore,
            highestPokerRunStage:
              typeof prof.highestPokerRunStage === 'number'
                ? prof.highestPokerRunStage
                : state.highestPokerRunStage,
            pokerRunsWon:
              typeof prof.pokerRunsWon === 'number' ? prof.pokerRunsWon : state.pokerRunsWon,
            handsPlayed:
              typeof prof.handsPlayed === 'number' ? prof.handsPlayed : state.handsPlayed,
            handsWon: typeof prof.handsWon === 'number' ? prof.handsWon : state.handsWon,
            vpipCount: typeof prof.vpipCount === 'number' ? prof.vpipCount : state.vpipCount,
            pfrCount: typeof prof.pfrCount === 'number' ? prof.pfrCount : state.pfrCount,
            totalDecisions:
              typeof prof.totalDecisions === 'number'
                ? prof.totalDecisions
                : state.totalDecisions,
            optimalDecisions:
              typeof prof.optimalDecisions === 'number'
                ? prof.optimalDecisions
                : state.optimalDecisions,
            blundersCount:
              typeof prof.blundersCount === 'number'
                ? prof.blundersCount
                : state.blundersCount,
            handHistory: Array.isArray(prof.handHistory)
              ? prof.handHistory.slice(0, MAX_HAND_HISTORY)
              : state.handHistory,
            mistakeLogs: Array.isArray(prof.mistakeLogs)
              ? prof.mistakeLogs.slice(0, MAX_MISTAKE_LOGS)
              : state.mistakeLogs,
          }));

          return { ok: true, messageTH: 'นำเข้าข้อมูลโปรไฟล์และประวัติการเล่นสำเร็จ!' };
        } catch {
          return { ok: false, messageTH: 'ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบไฟล์อีกครั้ง' };
        }
      },

      resetStatsOnly: () =>
        set({
          handsPlayed: 0,
          handsWon: 0,
          vpipCount: 0,
          pfrCount: 0,
          totalDecisions: 0,
          optimalDecisions: 0,
          blundersCount: 0,
          handHistory: [],
          mistakeLogs: [],
          lastAILeakReport: null,
        }),
    }),
    {
      name: 'poker-academy-profile-v2',
    }
  )
);
