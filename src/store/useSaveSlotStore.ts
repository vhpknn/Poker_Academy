import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GameVariant } from '../types/poker';

export interface TableSaveSlot {
  id: string;
  title: string;
  updatedAt: number;
  variant: GameVariant;
  botLevel: number;
  seatCount: number;
  heroStackBB: number;
  opponentSummary: string;
  isRoguelike?: boolean;
  runStage?: number;
  relicCount?: number;
  gameSnapshot: Record<string, unknown>;
}

export interface SaveSlotPayload {
  title?: string;
  variant: GameVariant;
  botLevel: number;
  seatCount: number;
  isRoguelike?: boolean;
  runStage?: number;
  rawGameState: Record<string, unknown>;
}

export interface SaveSlotStoreState {
  slotsByUser: Record<string, TableSaveSlot[]>;
  autoSaveByUser: Record<string, TableSaveSlot>;
  isSaveModalOpen: boolean;

  openSaveModal: () => void;
  closeSaveModal: () => void;

  saveAutoSlot: (username: string | null, payload: SaveSlotPayload) => void;
  getAutoSlot: (username: string | null) => TableSaveSlot | null;

  createSlot: (username: string | null, payload: SaveSlotPayload) => TableSaveSlot;
  overwriteSlot: (username: string | null, slotId: string, payload: SaveSlotPayload) => void;
  deleteSlot: (username: string | null, slotId: string) => void;
}

function userKeyOf(username: string | null): string {
  return username ? username.toLowerCase() : '__guest__';
}

export function extractCleanGameSnapshot(
  rawState: Record<string, unknown>
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  Object.keys(rawState).forEach((k: string) => {
    const val = rawState[k];
    if (typeof val !== 'function') {
      clean[k] = val;
    }
  });
  try {
    return JSON.parse(JSON.stringify(clean)) as Record<string, unknown>;
  } catch {
    return clean;
  }
}

export function buildDefaultSlotTitle(
  variant: GameVariant,
  botLevel: number,
  seatCount: number,
  rawGameState: Record<string, unknown>,
  explicitIsRoguelike?: boolean,
  explicitRunStage?: number
): {
  title: string;
  opponentSummary: string;
  heroStackBB: number;
  actualSeats: number;
  isRoguelike: boolean;
  runStage: number;
  relicCount: number;
} {
  const players = Array.isArray(rawGameState.players)
    ? (rawGameState.players as Array<Record<string, unknown>>)
    : [];
  const actualSeats = players.length > 0 ? players.length : seatCount;
  const bb = Math.max(1, Number(rawGameState.bigBlind ?? 20));
  const hero = players.find((p, i) => Boolean(p.isHero ?? i === 0)) ?? players[0];
  const bots = players.filter((p) => p !== hero);

  const heroStackBB = Number((Number(hero?.stack ?? bb * 100) / bb).toFixed(1));
  const botNames = bots
    .map((b) => `${String(b.emoji ?? '')}${String(b.name ?? '')}`.trim())
    .filter(Boolean);

  const opponentSummary =
    botNames.length <= 2
      ? botNames.join(', ')
      : `${botNames.slice(0, 2).join(', ')} +อีก ${botNames.length - 2} คน`;

  const rawRunObj =
    rawGameState.pokerRun && typeof rawGameState.pokerRun === 'object'
      ? (rawGameState.pokerRun as Record<string, unknown>)
      : null;

  const isRoguelike = Boolean(
    explicitIsRoguelike ??
      rawGameState.isRoguelike ??
      rawGameState.roguelikeMode ??
      rawGameState.inRoguelike ??
      rawRunObj?.active ??
      rawRunObj?.isActive
  );
  const runStage = Number(
    explicitRunStage ??
      rawGameState.runStage ??
      rawGameState.towerStage ??
      rawRunObj?.stage ??
      rawRunObj?.currentStage ??
      botLevel
  );
  const relicsArr = Array.isArray(rawGameState.activeRelics)
    ? rawGameState.activeRelics
    : Array.isArray(rawGameState.relics)
    ? rawGameState.relics
    : Array.isArray(rawRunObj?.relics)
    ? (rawRunObj.relics as unknown[])
    : [];
  const relicCount = relicsArr.length;

  const modeShort =
    variant === 'short_deck' ? 'ShortDeck' : variant === 'tournament' ? 'Tourney' : 'Cash';

  const title = isRoguelike
    ? `🔥 Roguelike ชั้น ${runStage}/10 • ${
        actualSeats === 2 && botNames[0]
          ? `ดวลกับ ${botNames[0]}`
          : `${actualSeats} คน (${opponentSummary || 'ก๊วนบอท'})`
      }`
    : actualSeats === 2 && botNames[0]
    ? `${modeShort} Lv.${botLevel} • ดวลกับ ${botNames[0]}`
    : `${modeShort} Lv.${botLevel} • เล่น ${actualSeats} คน (${opponentSummary || 'ก๊วนบอท'})`;

  return { title, opponentSummary, heroStackBB, actualSeats, isRoguelike, runStage, relicCount };
}

export const useSaveSlotStore = create<SaveSlotStoreState>()(
  persist(
    (set, get) => ({
      slotsByUser: {},
      autoSaveByUser: {},
      isSaveModalOpen: false,

      openSaveModal: () => set({ isSaveModalOpen: true }),
      closeSaveModal: () => set({ isSaveModalOpen: false }),

      saveAutoSlot: (username, payload) => {
        const uKey = userKeyOf(username);
        const snapshot = extractCleanGameSnapshot(payload.rawGameState);
        const meta = buildDefaultSlotTitle(
          payload.variant,
          payload.botLevel,
          payload.seatCount,
          snapshot,
          payload.isRoguelike,
          payload.runStage
        );

        const autoSlot: TableSaveSlot = {
          id: 'auto-save',
          title: payload.title?.trim() || meta.title,
          updatedAt: Date.now(),
          variant: payload.variant,
          botLevel: payload.botLevel,
          seatCount: meta.actualSeats,
          heroStackBB: meta.heroStackBB,
          opponentSummary: meta.opponentSummary,
          isRoguelike: meta.isRoguelike,
          runStage: meta.runStage,
          relicCount: meta.relicCount,
          gameSnapshot: snapshot,
        };

        set((state) => ({
          autoSaveByUser: {
            ...state.autoSaveByUser,
            [uKey]: autoSlot,
          },
        }));
      },

      getAutoSlot: (username) => {
        const uKey = userKeyOf(username);
        return get().autoSaveByUser[uKey] ?? null;
      },

      createSlot: (username, payload) => {
        const uKey = userKeyOf(username);
        const snapshot = extractCleanGameSnapshot(payload.rawGameState);
        const meta = buildDefaultSlotTitle(
          payload.variant,
          payload.botLevel,
          payload.seatCount,
          snapshot,
          payload.isRoguelike,
          payload.runStage
        );

        const newSlot: TableSaveSlot = {
          id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: payload.title?.trim() || meta.title,
          updatedAt: Date.now(),
          variant: payload.variant,
          botLevel: payload.botLevel,
          seatCount: meta.actualSeats,
          heroStackBB: meta.heroStackBB,
          opponentSummary: meta.opponentSummary,
          isRoguelike: meta.isRoguelike,
          runStage: meta.runStage,
          relicCount: meta.relicCount,
          gameSnapshot: snapshot,
        };

        set((state) => {
          const prevList = state.slotsByUser[uKey] ?? [];
          return {
            slotsByUser: {
              ...state.slotsByUser,
              [uKey]: [newSlot, ...prevList].slice(0, 20),
            },
          };
        });

        return newSlot;
      },

      overwriteSlot: (username, slotId, payload) => {
        const uKey = userKeyOf(username);
        const snapshot = extractCleanGameSnapshot(payload.rawGameState);
        const meta = buildDefaultSlotTitle(
          payload.variant,
          payload.botLevel,
          payload.seatCount,
          snapshot,
          payload.isRoguelike,
          payload.runStage
        );

        set((state) => {
          const prevList = state.slotsByUser[uKey] ?? [];
          return {
            slotsByUser: {
              ...state.slotsByUser,
              [uKey]: prevList.map((s: TableSaveSlot) =>
                s.id === slotId
                  ? {
                      ...s,
                      title: payload.title?.trim() || s.title,
                      updatedAt: Date.now(),
                      variant: payload.variant,
                      botLevel: payload.botLevel,
                      seatCount: meta.actualSeats,
                      heroStackBB: meta.heroStackBB,
                      opponentSummary: meta.opponentSummary,
                      isRoguelike: meta.isRoguelike,
                      runStage: meta.runStage,
                      relicCount: meta.relicCount,
                      gameSnapshot: snapshot,
                    }
                  : s
              ),
            },
          };
        });
      },

      deleteSlot: (username, slotId) => {
        const uKey = userKeyOf(username);
        set((state) => {
          const prevList = state.slotsByUser[uKey] ?? [];
          return {
            slotsByUser: {
              ...state.slotsByUser,
              [uKey]: prevList.filter((s: TableSaveSlot) => s.id !== slotId),
            },
          };
        });
      },
    }),
    {
      name: 'poker-academy-saves-v1',
      partialize: (state) => ({
        slotsByUser: state.slotsByUser,
        autoSaveByUser: state.autoSaveByUser,
      }),
    }
  )
);
