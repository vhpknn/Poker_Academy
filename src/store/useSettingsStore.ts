// Path: POKER_ACADEMY/src/store/useSettingsStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  AIProviderId,
  DEFAULT_MODEL_BY_PROVIDER,
} from '../services/aiPrompts';
import { MultiProviderClientConfig } from '../services/openRouterService';

export type PresetMode = 'guided' | 'test_yourself' | 'custom';
export type ThemeMode = 'dark' | 'light';
export type DealSpeed = 'normal' | 'fast' | 'instant';

export interface FeatureTogglesState {
  // AI Coach Helpers
  coachAdvice: boolean;
  guardrails: boolean;
  strategyAlerts: boolean;

  // Math & HUD
  equityMeter: boolean;
  potOddsEV: boolean;
  proHUD: boolean;

  // Visual Helpers
  highlightWinningCards: boolean;
  cheatSheetButton: boolean;
  showStackInBB: boolean;
}

export interface AIRoleSwitches {
  askCoach: boolean;
  leakReviewer: boolean;
  tableTalk: boolean;
  quizGenerator: boolean;
}

export interface SettingsStoreState {
  preset: PresetMode;
  toggles: FeatureTogglesState;
  theme: ThemeMode;
  dealSpeed: DealSpeed;
  soundEnabled: boolean;
  soundVolume: number;

  // Multi-Provider Hybrid AI Configuration
  aiEnabled: boolean;
  activeProvider: AIProviderId;
  autoFallbackProvider: boolean;
  apiKeys: Record<AIProviderId, string>;
  models: Record<AIProviderId, string>;
  customEndpoint: string;
  aiRoles: AIRoleSwitches;

  // UI Drawers & Modals (Transient-friendly)
  isQuickDrawerOpen: boolean;
  isCheatSheetOpen: boolean;

  // Actions
  toggleFeature: (key: keyof FeatureTogglesState) => void;
  setFeature: (key: keyof FeatureTogglesState, value: boolean) => void;
  applyPreset: (preset: PresetMode) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDealSpeed: (speed: DealSpeed) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;

  // AI Actions
  setAIEnabled: (enabled: boolean) => void;
  setActiveProvider: (provider: AIProviderId) => void;
  setAutoFallbackProvider: (enabled: boolean) => void;
  setProviderApiKey: (provider: AIProviderId, apiKey: string) => void;
  setProviderModel: (provider: AIProviderId, modelId: string) => void;
  setCustomEndpoint: (endpoint: string) => void;
  toggleAIRole: (role: keyof AIRoleSwitches) => void;
  getAIClientConfig: (role?: keyof AIRoleSwitches) => MultiProviderClientConfig;

  // Backward-compatible aliases
  setApiKey: (apiKey: string) => void;
  setModelId: (modelId: string) => void;

  // Drawer Controls
  setQuickDrawerOpen: (open: boolean) => void;
  setCheatSheetOpen: (open: boolean) => void;
}

const GUIDED_TOGGLES: FeatureTogglesState = {
  coachAdvice: true,
  guardrails: true,
  strategyAlerts: true,
  equityMeter: true,
  potOddsEV: true,
  proHUD: true,
  highlightWinningCards: true,
  cheatSheetButton: true,
  showStackInBB: true,
};

const TEST_YOURSELF_TOGGLES: FeatureTogglesState = {
  coachAdvice: false,
  guardrails: false,
  strategyAlerts: false,
  equityMeter: false,
  potOddsEV: false,
  proHUD: true,
  highlightWinningCards: false,
  cheatSheetButton: false,
  showStackInBB: true,
};

function syncDocumentTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export const useSettingsStore = create<SettingsStoreState>()(
  persist(
    (set, get) => ({
      preset: 'guided',
      toggles: { ...GUIDED_TOGGLES },
      theme: 'dark',
      dealSpeed: 'normal',
      soundEnabled: true,
      soundVolume: 0.65,

      aiEnabled: true,
      activeProvider: 'gemini',
      autoFallbackProvider: true,
      apiKeys: {
        gemini: '',
        openrouter: '',
        groq: '',
        custom: '',
      },
      models: {
        ...DEFAULT_MODEL_BY_PROVIDER,
      },
      customEndpoint: 'http://localhost:11434/v1/chat/completions',
      aiRoles: {
        askCoach: true,
        leakReviewer: true,
        tableTalk: true,
        quizGenerator: true,
      },

      isQuickDrawerOpen: false,
      isCheatSheetOpen: false,

      toggleFeature: (key) =>
        set((state) => ({
          preset: 'custom',
          toggles: {
            ...state.toggles,
            [key]: !state.toggles[key],
          },
        })),

      setFeature: (key, value) =>
        set((state) => ({
          preset: 'custom',
          toggles: {
            ...state.toggles,
            [key]: value,
          },
        })),

      applyPreset: (preset) =>
        set((state) => {
          if (preset === 'guided') {
            return { preset, toggles: { ...GUIDED_TOGGLES } };
          }
          if (preset === 'test_yourself') {
            return { preset, toggles: { ...TEST_YOURSELF_TOGGLES } };
          }
          return { preset, toggles: { ...state.toggles } };
        }),

      setTheme: (theme) => {
        syncDocumentTheme(theme);
        set({ theme });
      },

      toggleTheme: () => {
        const nextTheme: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
        syncDocumentTheme(nextTheme);
        set({ theme: nextTheme });
      },

      setDealSpeed: (dealSpeed) => set({ dealSpeed }),

      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

      setSoundVolume: (soundVolume) =>
        set({ soundVolume: Math.max(0, Math.min(1, soundVolume)) }),

      setAIEnabled: (aiEnabled) => set({ aiEnabled }),

      setActiveProvider: (activeProvider) => set({ activeProvider }),

      setAutoFallbackProvider: (autoFallbackProvider) => set({ autoFallbackProvider }),

      setProviderApiKey: (provider, apiKey) =>
        set((state) => ({
          apiKeys: {
            ...state.apiKeys,
            [provider]: apiKey,
          },
        })),

      setProviderModel: (provider, modelId) =>
        set((state) => ({
          models: {
            ...state.models,
            [provider]: modelId,
          },
        })),

      setCustomEndpoint: (customEndpoint) => set({ customEndpoint }),

      toggleAIRole: (role) =>
        set((state) => ({
          aiRoles: {
            ...state.aiRoles,
            [role]: !state.aiRoles[role],
          },
        })),

      getAIClientConfig: (role) => {
        const state = get();
        const roleAllowed = role ? state.aiRoles[role] : true;
        return {
          enabled: state.aiEnabled && roleAllowed,
          provider: state.activeProvider,
          autoFallbackProvider: state.autoFallbackProvider,
          apiKeys: state.apiKeys,
          models: state.models,
          customEndpoint: state.customEndpoint,
        };
      },

      setApiKey: (apiKey) => {
        const current = get().activeProvider;
        get().setProviderApiKey(current, apiKey);
      },

      setModelId: (modelId) => {
        const current = get().activeProvider;
        get().setProviderModel(current, modelId);
      },

      setQuickDrawerOpen: (isQuickDrawerOpen) => set({ isQuickDrawerOpen }),

      setCheatSheetOpen: (isCheatSheetOpen) => set({ isCheatSheetOpen }),
    }),
    {
      name: 'poker-academy-settings-v2',
      partialize: (state) => ({
        preset: state.preset,
        toggles: state.toggles,
        theme: state.theme,
        dealSpeed: state.dealSpeed,
        soundEnabled: state.soundEnabled,
        soundVolume: state.soundVolume,
        aiEnabled: state.aiEnabled,
        activeProvider: state.activeProvider,
        autoFallbackProvider: state.autoFallbackProvider,
        apiKeys: state.apiKeys,
        models: state.models,
        customEndpoint: state.customEndpoint,
        aiRoles: state.aiRoles,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          syncDocumentTheme(state.theme);
        } else {
          syncDocumentTheme('dark');
        }
      },
    }
  )
);

export function getDealDelayMs(speed: DealSpeed): number {
  if (speed === 'instant') return 80;
  if (speed === 'fast') return 320;
  return 680;
}