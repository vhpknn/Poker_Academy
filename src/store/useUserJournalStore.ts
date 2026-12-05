import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useRosterStore } from './useRosterStore';
import { hashPassword, isHashingSupported, safeEqual, verifyPassword } from '../core/passwordHash';

export interface UserAccount {
  username: string;
  passwordHash?: string;
  /** ของเดิม (ข้อความธรรมดา) จะถูกลบเมื่อล็อกอินสำเร็จครั้งถัดไป */
  password?: string;
  emoji: string;
  createdAt: number;
}

export interface HandJournalEntry {
  id: string;
  timestamp: number;
  mode: 'cash' | 'tournament' | 'short_deck' | 'roguelike';
  botLevel: number;
  seatCount: number;
  position: string;
  heroCards: string[];
  boardCards: string[];
  outcome: 'win' | 'loss' | 'even';
  netChips: number;
  netBB: number;
  summaryTH: string;
  note: string;
}

export interface TowerFloorLog {
  stage: number;
  opponents: string[];
  relicPicked?: string;
}

export interface TowerRunEntry {
  id: string;
  runNumber: number;
  startedAt: number;
  endedAt: number;
  highestStage: number;
  result: 'victory' | 'defeat' | 'abandoned';
  finalBB: number;
  relics: string[];
  floors: TowerFloorLog[];
  note: string;
}

export interface TowerRunDraft {
  startedAt: number;
  highestStage: number;
  relics: string[];
  floors: TowerFloorLog[];
}

export interface UserJournalStoreState {
  accounts: UserAccount[];
  currentUser: string | null;
  handsByUser: Record<string, HandJournalEntry[]>;
  towerRunsByUser: Record<string, TowerRunEntry[]>;
  activeRunDraftByUser: Record<string, TowerRunDraft | null>;
  levelNotesByUser: Record<string, Record<string, string>>;
  isModalOpen: boolean;
  modalTab: 'stats' | 'auth';

  openModal: (tab?: 'stats' | 'auth') => void;
  closeModal: () => void;

  signUp: (username: string, password: string, emoji?: string) => Promise<{ ok: boolean; msg: string }>;
  signIn: (username: string, password: string) => Promise<{ ok: boolean; msg: string }>;  signOut: () => void;

  recordHand: (entry: Omit<HandJournalEntry, 'id' | 'timestamp'>) => string;
  updateHandNote: (handId: string, note: string) => void;
  deleteHandEntry: (handId: string) => void;
  clearUserHistory: () => void;
  verifyCurrentUserPassword: (password: string) => Promise<boolean>;
  importJournalData: (rawJson: unknown) => { ok: boolean; msg: string };

  setLevelNote: (modeKey: string, note: string) => void;

  syncTowerFloorDraft: (stage: number, opponents: string[], relics: string[]) => void;
  attachRelicToDraftFloor: (stage: number, relicLabel: string) => void;
  finalizeTowerRun: (
    result: 'victory' | 'defeat' | 'abandoned',
    finalBB: number,
    initialNote?: string,
    keepDraftForEndless?: boolean
  ) => TowerRunEntry | null;
  resetTowerDraft: () => void;
  updateTowerRunNote: (runId: string, note: string) => void;
  deleteTowerRun: (runId: string) => void;
}

async function checkAccountPassword(acc: UserAccount, password: string): Promise<boolean> {
  if (acc.passwordHash) {
    if (!isHashingSupported()) return false;
    return verifyPassword(password, acc.passwordHash);
  }
  return typeof acc.password === 'string' && safeEqual(acc.password, password);
}

function getActiveKey(currentUser: string | null): string {
  return currentUser ? currentUser.toLowerCase() : '__guest__';
}

export const useUserJournalStore = create<UserJournalStoreState>()(
  persist(
    (set, get) => ({
      accounts: [],
      currentUser: null,
      handsByUser: {},
      towerRunsByUser: {},
      activeRunDraftByUser: {},
      levelNotesByUser: {},
      isModalOpen: false,
      modalTab: 'stats',

      openModal: (tab) => {
        const hasUser = Boolean(get().currentUser);
        set({
          isModalOpen: true,
          modalTab: tab ?? (hasUser ? 'stats' : 'auth'),
        });
      },

      closeModal: () => set({ isModalOpen: false }),

      signUp: async (username, password, emoji = '😎') => {
        const cleanName = username.trim();
        if (cleanName.length < 2) {
          return { ok: false, msg: 'กรุณาตั้งชื่อผู้ใช้อย่างน้อย 2 ตัวอักษรครับ' };
        }
        if (password.length < 3) {
          return { ok: false, msg: 'กรุณาตั้งรหัสผ่านอย่างน้อย 3 ตัวอักษรครับ' };
        }

        const exists = get().accounts.some(
          (acc: UserAccount) => acc.username.toLowerCase() === cleanName.toLowerCase()
        );
        if (exists) {
          return { ok: false, msg: 'ชื่อผู้ใช้นี้มีอยู่แล้ว กรุณากดเข้าสู่ระบบหรือใช้ชื่ออื่นครับ' };
        }

        if (!isHashingSupported()) {
          return {
            ok: false,
            msg: 'เบราว์เซอร์นี้ไม่รองรับการเข้ารหัส (ต้องเปิดผ่าน http://localhost หรือ https) ครับ',
          };
        }
        const passwordHash = await hashPassword(password);

        const takenNow = get().accounts.some(
          (acc: UserAccount) => acc.username.toLowerCase() === cleanName.toLowerCase()
        );
        if (takenNow) {
          return { ok: false, msg: 'ชื่อผู้ใช้นี้มีอยู่แล้ว กรุณากดเข้าสู่ระบบหรือใช้ชื่ออื่นครับ' };
        }

        const newAcc: UserAccount = {
          username: cleanName,
          passwordHash,
          emoji: emoji || '😎',
          createdAt: Date.now(),
        };

        set((state) => ({
          accounts: [...state.accounts, newAcc],
          currentUser: cleanName,
          modalTab: 'stats',
        }));

        useRosterStore.getState().setHeroProfile({
          name: cleanName,
          emoji: newAcc.emoji,
        });

        return { ok: true, msg: `สมัครสมาชิกสำเร็จ! ยินดีต้อนรับคุณ ${cleanName}` };
      },

      signIn: async (username, password) => {
        const cleanName = username.trim();
        const found = get().accounts.find(
          (acc: UserAccount) => acc.username.toLowerCase() === cleanName.toLowerCase()
        );

        if (found && found.passwordHash && !isHashingSupported()) {
          return {
            ok: false,
            msg: 'เบราว์เซอร์นี้ตรวจรหัสผ่านไม่ได้ (ต้องเปิดผ่าน http://localhost หรือ https) ครับ',
          };
        }

        const passwordOk = found ? await checkAccountPassword(found, password) : false;
        if (!found || !passwordOk) {
          return { ok: false, msg: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้องครับ' };
        }

        const matched: UserAccount = found;

        // Migrate บัญชีเก่า: เปลี่ยนรหัสข้อความธรรมดาเป็น hash หลังล็อกอินสำเร็จ
        if (!matched.passwordHash && isHashingSupported()) {
          try {
            const upgradedHash = await hashPassword(password);
            set((state) => ({
              accounts: state.accounts.map((a: UserAccount) =>
                a.username === matched.username
                  ? { ...a, passwordHash: upgradedHash, password: undefined }
                  : a
              ),
            }));
          } catch {
            // ถ้า hash ไม่สำเร็จ ยังล็อกอินได้ตามเดิม และลองใหม่รอบหน้า
          }
        }

        set({ currentUser: matched.username, modalTab: 'stats' });
        useRosterStore.getState().setHeroProfile({
          name: matched.username,
          emoji: matched.emoji,
        });

        return { ok: true, msg: `เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับกลับมาคุณ ${matched.username}` };
      },

      signOut: () => {
        set({ currentUser: null, modalTab: 'auth' });
        useRosterStore.getState().setHeroProfile({
          name: 'Hero (คุณ)',
          emoji: '😎',
        });
      },

      recordHand: (entryData) => {
        const userKey = getActiveKey(get().currentUser);
        const newId = `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const fullEntry: HandJournalEntry = {
          ...entryData,
          id: newId,
          timestamp: Date.now(),
        };

        set((state) => {
          const prevList = state.handsByUser[userKey] ?? [];
          return {
            handsByUser: {
              ...state.handsByUser,
              [userKey]: [fullEntry, ...prevList].slice(0, 300),
            },
          };
        });

        return newId;
      },

      updateHandNote: (handId, note) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const prevList = state.handsByUser[userKey] ?? [];
          return {
            handsByUser: {
              ...state.handsByUser,
              [userKey]: prevList.map((h: HandJournalEntry) =>
                h.id === handId ? { ...h, note } : h
              ),
            },
          };
        });
      },

      deleteHandEntry: (handId) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const prevList = state.handsByUser[userKey] ?? [];
          return {
            handsByUser: {
              ...state.handsByUser,
              [userKey]: prevList.filter((h: HandJournalEntry) => h.id !== handId),
            },
          };
        });
      },

      clearUserHistory: () => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => ({
          handsByUser: {
            ...state.handsByUser,
            [userKey]: [],
          },
          towerRunsByUser: {
            ...state.towerRunsByUser,
            [userKey]: [],
          },
        }));
      },

     verifyCurrentUserPassword: async (password) => {
        const curr = get().currentUser;
        if (!curr) return true;
        const acc = get().accounts.find(
          (a: UserAccount) => a.username.toLowerCase() === curr.toLowerCase()
        );
        if (!acc) return false;
        return checkAccountPassword(acc, password);
      },

      importJournalData: (rawJson) => {
        if (!rawJson || typeof rawJson !== 'object') {
          return { ok: false, msg: 'รูปแบบไฟล์ไม่ถูกต้องครับ' };
        }

        const obj = rawJson as Record<string, unknown>;
        const rawHands = Array.isArray(obj.hands) ? obj.hands : [];
        const rawNotes =
          obj.levelNotes && typeof obj.levelNotes === 'object'
            ? (obj.levelNotes as Record<string, string>)
            : {};

        const validHands: HandJournalEntry[] = rawHands
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            id: String(item.id ?? `imp-${Date.now()}-${idx}`),
            timestamp: Number(item.timestamp ?? Date.now()),
            mode: (['cash', 'tournament', 'short_deck', 'roguelike'].includes(String(item.mode))
              ? item.mode
              : 'cash') as HandJournalEntry['mode'],
            botLevel: Math.max(1, Math.min(10, Number(item.botLevel ?? 1))),
            seatCount: Number(item.seatCount ?? 6),
            position: String(item.position ?? 'BTN'),
            heroCards: Array.isArray(item.heroCards) ? item.heroCards.map(String) : [],
            boardCards: Array.isArray(item.boardCards) ? item.boardCards.map(String) : [],
            outcome: (['win', 'loss', 'even'].includes(String(item.outcome))
              ? item.outcome
              : 'even') as HandJournalEntry['outcome'],
            netChips: Number(item.netChips ?? 0),
            netBB: Number(item.netBB ?? 0),
            summaryTH: String(item.summaryTH ?? 'นำเข้าประวัติ'),
            note: String(item.note ?? ''),
          }));

        const rawRuns = Array.isArray(obj.towerRuns) ? obj.towerRuns : [];
        const validRuns: TowerRunEntry[] = rawRuns
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map((r, idx) => ({
            id: String(r.id ?? `run-imp-${Date.now()}-${idx}`),
            runNumber: Number(r.runNumber ?? idx + 1),
            startedAt: Number(r.startedAt ?? Date.now()),
            endedAt: Number(r.endedAt ?? Date.now()),
            highestStage: Number(r.highestStage ?? 1),
            result: (['victory', 'defeat', 'abandoned'].includes(String(r.result))
              ? r.result
              : 'abandoned') as TowerRunEntry['result'],
            finalBB: Number(r.finalBB ?? 0),
            relics: Array.isArray(r.relics) ? r.relics.map(String) : [],
            floors: Array.isArray(r.floors) ? (r.floors as TowerFloorLog[]) : [],
            note: String(r.note ?? ''),
          }));

        if (
          validHands.length === 0 &&
          validRuns.length === 0 &&
          Object.keys(rawNotes).length === 0
        ) {
          return { ok: false, msg: 'ไม่พบข้อมูลประวัติหรือสมุดโน้ตในไฟล์นี้ครับ' };
        }

        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const existing = state.handsByUser[userKey] ?? [];
          const mapById = new Map<string, HandJournalEntry>();
          existing.forEach((h: HandJournalEntry) => mapById.set(h.id, h));
          validHands.forEach((h: HandJournalEntry) => mapById.set(h.id, h));

          const mergedHands = Array.from(mapById.values())
            .sort((a, b) => b.timestamp - a.timestamp)
            .slice(0, 500);

          const existingRuns = state.towerRunsByUser[userKey] ?? [];
          const runMap = new Map<string, TowerRunEntry>();
          existingRuns.forEach((r: TowerRunEntry) => runMap.set(r.id, r));
          validRuns.forEach((r: TowerRunEntry) => runMap.set(r.id, r));
          const mergedRuns = Array.from(runMap.values())
            .sort((a, b) => b.endedAt - a.endedAt)
            .slice(0, 100);

          const existingNotes = state.levelNotesByUser[userKey] ?? {};

          return {
            handsByUser: {
              ...state.handsByUser,
              [userKey]: mergedHands,
            },
            towerRunsByUser: {
              ...state.towerRunsByUser,
              [userKey]: mergedRuns,
            },
            levelNotesByUser: {
              ...state.levelNotesByUser,
              [userKey]: {
                ...existingNotes,
                ...rawNotes,
              },
            },
          };
        });

        return {
          ok: true,
          msg: `นำเข้าข้อมูลสำเร็จ! (รายตา ${validHands.length} รายการ • ไต่หอคอย ${validRuns.length} รอบ)`,
        };
      },

      setLevelNote: (modeKey, note) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const prevNotes = state.levelNotesByUser[userKey] ?? {};
          return {
            levelNotesByUser: {
              ...state.levelNotesByUser,
              [userKey]: {
                ...prevNotes,
                [modeKey]: note,
              },
            },
          };
        });
      },

      syncTowerFloorDraft: (stage, opponents, relics) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const existing = state.activeRunDraftByUser[userKey];
          const base: TowerRunDraft = existing ?? {
            startedAt: Date.now(),
            highestStage: stage,
            relics: [],
            floors: [],
          };

          const hasFloor = base.floors.some((f: TowerFloorLog) => f.stage === stage);
          const nextFloors = hasFloor
            ? base.floors.map((f: TowerFloorLog) =>
                f.stage === stage && opponents.length > 0 ? { ...f, opponents } : f
              )
            : [...base.floors, { stage, opponents }];

          return {
            activeRunDraftByUser: {
              ...state.activeRunDraftByUser,
              [userKey]: {
                ...base,
                highestStage: Math.max(base.highestStage, stage),
                relics,
                floors: nextFloors.sort((a, b) => a.stage - b.stage),
              },
            },
          };
        });
      },

      attachRelicToDraftFloor: (stage, relicLabel) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const existing = state.activeRunDraftByUser[userKey];
          if (!existing) return state;
          const nextRelics = Array.from(new Set([...existing.relics, relicLabel]));
          const nextFloors = existing.floors.map((f: TowerFloorLog) =>
            f.stage === stage ? { ...f, relicPicked: relicLabel } : f
          );
          return {
            activeRunDraftByUser: {
              ...state.activeRunDraftByUser,
              [userKey]: {
                ...existing,
                relics: nextRelics,
                floors: nextFloors,
              },
            },
          };
        });
      },

      finalizeTowerRun: (result, finalBB, initialNote = '', keepDraftForEndless = false) => {
        const userKey = getActiveKey(get().currentUser);
        const draft = get().activeRunDraftByUser[userKey];
        if (!draft || draft.floors.length === 0) return null;

        const prevRuns = get().towerRunsByUser[userKey] ?? [];
        const maxRunNum = prevRuns.reduce(
          (mx: number, r: TowerRunEntry) => Math.max(mx, r.runNumber),
          0
        );

        const newRun: TowerRunEntry = {
          id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          runNumber: maxRunNum + 1,
          startedAt: draft.startedAt,
          endedAt: Date.now(),
          highestStage: draft.highestStage,
          result,
          finalBB: Number(finalBB.toFixed(1)),
          relics: draft.relics,
          floors: draft.floors,
          note: initialNote,
        };

        set((state) => ({
          towerRunsByUser: {
            ...state.towerRunsByUser,
            [userKey]: [newRun, ...(state.towerRunsByUser[userKey] ?? [])].slice(0, 100),
          },
          activeRunDraftByUser: {
            ...state.activeRunDraftByUser,
            [userKey]: keepDraftForEndless ? draft : null,
          },
        }));

        return newRun;
      },

      resetTowerDraft: () => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => ({
          activeRunDraftByUser: {
            ...state.activeRunDraftByUser,
            [userKey]: null,
          },
        }));
      },

      updateTowerRunNote: (runId, note) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const prevRuns = state.towerRunsByUser[userKey] ?? [];
          return {
            towerRunsByUser: {
              ...state.towerRunsByUser,
              [userKey]: prevRuns.map((r: TowerRunEntry) =>
                r.id === runId ? { ...r, note } : r
              ),
            },
          };
        });
      },

      deleteTowerRun: (runId) => {
        const userKey = getActiveKey(get().currentUser);
        set((state) => {
          const prevRuns = state.towerRunsByUser[userKey] ?? [];
          return {
            towerRunsByUser: {
              ...state.towerRunsByUser,
              [userKey]: prevRuns.filter((r: TowerRunEntry) => r.id !== runId),
            },
          };
        });
      },
    }),
    {
      name: 'poker-academy-user-journal-v1',
      partialize: (state) => ({
        accounts: state.accounts,
        currentUser: state.currentUser,
        handsByUser: state.handsByUser,
        towerRunsByUser: state.towerRunsByUser,
        activeRunDraftByUser: state.activeRunDraftByUser,
        levelNotesByUser: state.levelNotesByUser,
      }),
    }
  )
);
