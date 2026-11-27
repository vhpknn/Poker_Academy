import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type RosterPersona = 'Rock' | 'Calling Station' | 'Maniac' | 'ABC' | 'GTO';

export interface RosterBot {
  id: string;
  emoji: string;
  name: string;
  persona: RosterPersona;
}

export interface HeroProfile {
  name: string;
  emoji: string;
}

type RawSeed = [string, string, RosterPersona];

const SEED_BY_LEVEL: Record<number, RawSeed[]> = {
  1: [
    ['⚽', 'บอล', 'Calling Station'],
    ['🎸', 'ก้อง', 'Maniac'],
    ['🧋', 'พลอยชานม', 'Calling Station'],
    ['🎮', 'ต้นเกมเมอร์', 'ABC'],
    ['🛵', 'พี่วินปากซอย', 'Calling Station'],
    ['🍜', 'ป้าแต๋ว', 'Rock'],
    ['🐶', 'โบ้', 'Calling Station'],
    ['🏀', 'บาส', 'Maniac'],
    ['🍰', 'เนยหวาน', 'Rock'],
    ['🎣', 'ลุงหมาย', 'Calling Station'],
  ],
  2: [
    ['☕', 'มิ้นท์ลาเต้', 'ABC'],
    ['📊', 'พี่เอกบัญชี', 'Rock'],
    ['🍻', 'โจ้สายชิล', 'Calling Station'],
    ['🐱', 'แนนทาสแมว', 'Rock'],
    ['🎧', 'ดีเจปอ', 'Maniac'],
    ['🍕', 'พีทพิซซ่า', 'Calling Station'],
    ['📸', 'กัสตากล้อง', 'ABC'],
    ['🌿', 'เฟิร์น', 'Rock'],
    ['🚗', 'ช่างบอย', 'Maniac'],
    ['🧁', 'แป้งหอม', 'Calling Station'],
  ],
  3: [
    ['🦊', 'ฟ็อกซ์', 'ABC'],
    ['🎯', 'อาร์ตแม่นเป้า', 'ABC'],
    ['🕶️', 'เฮียหมู', 'Rock'],
    ['💃', 'เจ๊เมย์', 'Maniac'],
    ['🥊', 'เข้มมวยไทย', 'Maniac'],
    ['🎲', 'เต๋าไฮโล', 'Calling Station'],
    ['🍺', 'เสี่ยเบียร์', 'Calling Station'],
    ['🌶️', 'พริกแกง', 'Maniac'],
    ['🏄‍♂️', 'ซันเซิร์ฟ', 'ABC'],
    ['🎷', 'แจ๊ส', 'Rock'],
  ],
  4: [
    ['🦉', 'ฮูกดึกดื่น', 'Rock'],
    ['♟️', 'หมากเซียนรุก', 'ABC'],
    ['💼', 'คุณภัทร', 'ABC'],
    ['🧪', 'ดร.วิทย์', 'Rock'],
    ['🎻', 'เกรซ', 'ABC'],
    ['🏹', 'ธนู', 'Maniac'],
    ['🧭', 'กัปตันนัท', 'ABC'],
    ['📚', 'ครูแว่น', 'Rock'],
    ['🍵', 'มัทฉะ', 'Calling Station'],
    ['🛠️', 'วิศวะตั้ม', 'ABC'],
  ],
  5: [
    ['🐯', 'เสือใหญ่', 'Maniac'],
    ['🦅', 'เหยี่ยวเวหา', 'ABC'],
    ['🗡️', 'คมดาบ', 'Maniac'],
    ['🧊', 'ไอซ์เยือกเย็น', 'Rock'],
    ['🌹', 'โรสหนามคม', 'ABC'],
    ['🐺', 'หมาป่าเดียวดาย', 'ABC'],
    ['⚡', 'สายฟ้า', 'Maniac'],
    ['🎭', 'หน้ากากดำ', 'GTO'],
    ['🥃', 'วิสกี้', 'Rock'],
    ['⚓', 'ผู้การเรือ', 'ABC'],
  ],
  6: [
    ['🧮', 'โปรคิดเลข', 'GTO'],
    ['📈', 'กราฟพุ่ง', 'ABC'],
    ['🔬', 'หมอเจ', 'Rock'],
    ['🏦', 'นายแบงก์', 'Rock'],
    ['⏱️', 'นาฬิกาทราย', 'ABC'],
    ['🧬', 'จีโนม', 'GTO'],
    ['🛰️', 'เรดาร์', 'ABC'],
    ['⚖️', 'ทนายอาร์ม', 'Rock'],
    ['💎', 'พลอยน้ำงาม', 'ABC'],
    ['🛡️', 'ขุนศึก', 'Maniac'],
  ],
  7: [
    ['🦈', 'ฉลามขาว', 'GTO'],
    ['🐍', 'งูเห่าสอยพ็อต', 'Maniac'],
    ['🦂', 'แมงป่องพิษ', 'Maniac'],
    ['🔥', 'เพลิงโลกันตร์', 'Maniac'],
    ['🌪️', 'พายุหมุน', 'GTO'],
    ['🎩', 'มายากลคิง', 'GTO'],
    ['⚔️', 'ซามูไรเคน', 'ABC'],
    ['🦇', 'ไนท์แบท', 'Rock'],
    ['💰', 'เสี่ยทองคำ', 'ABC'],
    ['🧿', 'ตาที่สาม', 'GTO'],
  ],
  8: [
    ['👑', 'คิงอาเธอร์', 'GTO'],
    ['🦁', 'สิงห์ทอง', 'ABC'],
    ['🐉', 'มังกรหยก', 'GTO'],
    ['🛥️', 'เสี่ยเรือยอชต์', 'Maniac'],
    ['🥂', 'มาดามเพชร', 'Rock'],
    ['🏎️', 'เรซซิ่งบอย', 'Maniac'],
    ['🦅', 'พญาอินทรี', 'GTO'],
    ['⚜️', 'ดยุคชาร์ลส์', 'ABC'],
    ['🎰', 'เจ้าสัวเฮง', 'GTO'],
    ['🌌', 'กาแล็กซี', 'GTO'],
  ],
  9: [
    ['🧙‍♂️', 'พ่อมดเมอร์ลิน', 'GTO'],
    ['🧠', 'โปรสมองเพชร', 'GTO'],
    ['👁️', 'เนตรวงแหวน', 'GTO'],
    ['🥷', 'ไร้เงา', 'Maniac'],
    ['❄️', 'ราชินีน้ำแข็ง', 'Rock'],
    ['🔮', 'เทพพยากรณ์', 'GTO'],
    ['🏔️', 'เอเวอเรสต์', 'Rock'],
    ['⚡', 'เทพสายฟ้า', 'Maniac'],
    ['🛡️', 'อัศวินโต๊ะกลม', 'GTO'],
    ['☯️', 'อาจารย์เต๋า', 'GTO'],
  ],
  10: [
    ['🤖', 'เอไอ-จีทีโอ', 'GTO'],
    ['👽', 'จักรพรรดิเอเลี่ยน', 'GTO'],
    ['🐲', 'มังกรสวรรค์', 'GTO'],
    ['👑', 'ราชาไร้พ่าย', 'GTO'],
    ['🌌', 'เทพจักรวาล', 'GTO'],
    ['💎', 'โคตรเพชรอมตะ', 'GTO'],
    ['🔥', 'ฟีนิกซ์อมตะ', 'Maniac'],
    ['⚡', 'ซุสจอมเทพ', 'GTO'],
    ['🧠', 'ซูเปอร์ไมนด์', 'GTO'],
    ['🃏', 'โจ๊กเกอร์ราชันย์', 'GTO'],
  ],
};

function buildDefaultLevel(lv: number): RosterBot[] {
  const seeds = SEED_BY_LEVEL[lv] ?? SEED_BY_LEVEL[1];
  return seeds.map(([emoji, name, persona], idx) => ({
    id: `lv${lv}-bot-${idx + 1}`,
    emoji,
    name,
    persona,
  }));
}

function buildAllDefaults(): Record<number, RosterBot[]> {
  const all: Record<number, RosterBot[]> = {};
  for (let lv = 1; lv <= 10; lv++) {
    all[lv] = buildDefaultLevel(lv);
  }
  return all;
}

export interface RosterStoreState {
  heroProfile: HeroProfile;
  rostersByLevel: Record<number, RosterBot[]>;
  selectedBotIdsByLevel: Record<number, string[]>;
  isRosterModalOpen: boolean;
  modalInitialLevel: number;
  openRosterModal: (level?: number) => void;
  closeRosterModal: () => void;
  setHeroProfile: (patch: Partial<HeroProfile>) => void;
  updateBotInLevel: (level: number, botId: string, patch: Partial<RosterBot>) => void;
  addBotToLevel: (level: number) => void;
  removeBotFromLevel: (level: number, botId: string) => void;
  resetLevelRoster: (level: number) => void;
  toggleSelectBot: (level: number, botId: string, maxSelect?: number) => void;
  clearSelectedBots: (level: number) => void;
  drawRandomBots: (level: number, count: number, excludeIds?: string[]) => RosterBot[];
  pickBotsForTable: (level: number, count: number) => RosterBot[];
}

export const useRosterStore = create<RosterStoreState>()(
  persist(
    (set, get) => ({
      heroProfile: {
        name: 'Hero (คุณ)',
        emoji: '😎',
      },
      rostersByLevel: buildAllDefaults(),
      selectedBotIdsByLevel: {},
      isRosterModalOpen: false,
      modalInitialLevel: 1,

      openRosterModal: (level = 1) =>
        set({ isRosterModalOpen: true, modalInitialLevel: Math.max(1, Math.min(10, level)) }),

      closeRosterModal: () => set({ isRosterModalOpen: false }),

      setHeroProfile: (patch) =>
        set((state) => ({
          heroProfile: { ...state.heroProfile, ...patch },
        })),

      updateBotInLevel: (level, botId, patch) =>
        set((state) => {
          const list = state.rostersByLevel[level] ?? buildDefaultLevel(level);
          return {
            rostersByLevel: {
              ...state.rostersByLevel,
              [level]: list.map((b) => (b.id === botId ? { ...b, ...patch } : b)),
            },
          };
        }),

      addBotToLevel: (level) =>
        set((state) => {
          const list = state.rostersByLevel[level] ?? buildDefaultLevel(level);
          if (list.length >= 15) return state;
          const newBot: RosterBot = {
            id: `lv${level}-custom-${Date.now()}`,
            emoji: '🎲',
            name: `ผู้เล่นใหม่ #${list.length + 1}`,
            persona: 'ABC',
          };
          return {
            rostersByLevel: {
              ...state.rostersByLevel,
              [level]: [...list, newBot],
            },
          };
        }),

      removeBotFromLevel: (level, botId) =>
        set((state) => {
          const list = state.rostersByLevel[level] ?? buildDefaultLevel(level);
          if (list.length <= 5) return state;
          const prevSel = state.selectedBotIdsByLevel[level] ?? [];
          return {
            rostersByLevel: {
              ...state.rostersByLevel,
              [level]: list.filter((b: RosterBot) => b.id !== botId),
            },
            selectedBotIdsByLevel: {
              ...state.selectedBotIdsByLevel,
              [level]: prevSel.filter((id: string) => id !== botId),
            },
          };
        }),

      resetLevelRoster: (level) =>
        set((state) => ({
          rostersByLevel: {
            ...state.rostersByLevel,
            [level]: buildDefaultLevel(level),
          },
          selectedBotIdsByLevel: {
            ...state.selectedBotIdsByLevel,
            [level]: [],
          },
        })),

      toggleSelectBot: (level, botId, maxSelect = 5) =>
        set((state) => {
          const current = state.selectedBotIdsByLevel[level] ?? [];
          const exists = current.includes(botId);
          let next: string[];
          if (exists) {
            next = current.filter((id: string) => id !== botId);
          } else if (maxSelect === 1) {
            next = [botId];
          } else if (current.length >= maxSelect) {
            next = [...current.slice(1), botId];
          } else {
            next = [...current, botId];
          }
          return {
            selectedBotIdsByLevel: {
              ...state.selectedBotIdsByLevel,
              [level]: next,
            },
          };
        }),

      clearSelectedBots: (level) =>
        set((state) => ({
          selectedBotIdsByLevel: {
            ...state.selectedBotIdsByLevel,
            [level]: [],
          },
        })),

      drawRandomBots: (level, count, excludeIds = []) => {
        const pool = get().rostersByLevel[level] ?? buildDefaultLevel(level);
        const available = pool.filter((b: RosterBot) => !excludeIds.includes(b.id));
        const source = available.length >= count ? available : pool;
        const shuffled = [...source];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = shuffled[i];
          shuffled[i] = shuffled[j];
          shuffled[j] = tmp;
        }
        return shuffled.slice(0, count);
      },

      pickBotsForTable: (level, count) => {
        const pool = get().rostersByLevel[level] ?? buildDefaultLevel(level);
        const pinnedIds = get().selectedBotIdsByLevel[level] ?? [];
        const pinnedBots = pinnedIds
          .map((id: string) => pool.find((b: RosterBot) => b.id === id))
          .filter((b): b is RosterBot => Boolean(b))
          .slice(0, count);

        if (pinnedBots.length >= count) {
          return pinnedBots;
        }

        const remainCount = count - pinnedBots.length;
        const usedIds = pinnedBots.map((b: RosterBot) => b.id);
        const randomFill = get().drawRandomBots(level, remainCount, usedIds);
        return [...pinnedBots, ...randomFill];
      },
    }),
    {
      name: 'poker-academy-roster-v1',
      partialize: (state) => ({
        heroProfile: state.heroProfile,
        rostersByLevel: state.rostersByLevel,
        selectedBotIdsByLevel: state.selectedBotIdsByLevel,
      }),
    }
  )
);
