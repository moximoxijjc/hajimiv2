import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  HealthScore,
  KeywordMatchResult,
  ATSCheckResult,
} from '@/types/assistant';

interface AssistantState {
  healthScore: HealthScore | null;
  setHealthScore: (score: HealthScore | null) => void;

  keywordMatchResult: KeywordMatchResult | null;
  setKeywordMatchResult: (result: KeywordMatchResult | null) => void;

  atsCheckResult: ATSCheckResult | null;
  setATSCheckResult: (result: ATSCheckResult | null) => void;

  activePanel: 'expander' | 'health' | 'keyword' | 'quantifier' | 'ats' | null;
  setActivePanel: (panel: 'expander' | 'health' | 'keyword' | 'quantifier' | 'ats' | null) => void;

  analysisHistory: Array<{
    id: string;
    type: string;
    timestamp: string;
    data: unknown;
  }>;
  addAnalysisHistory: (entry: { type: string; data: unknown }) => void;
  clearHistory: () => void;
}

export const useAssistantStore = create<AssistantState>()(
  persist(
    (set) => ({
      healthScore: null,
      setHealthScore: (score) => set({ healthScore: score }),

      keywordMatchResult: null,
      setKeywordMatchResult: (result) => set({ keywordMatchResult: result }),

      atsCheckResult: null,
      setATSCheckResult: (result) => set({ atsCheckResult: result }),

      activePanel: null,
      setActivePanel: (panel) => set({ activePanel: panel }),

      analysisHistory: [],
      addAnalysisHistory: (entry) => set((state) => ({
        analysisHistory: [
          ...state.analysisHistory,
          {
            ...entry,
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
          },
        ].slice(-50),
      })),
      clearHistory: () => set({ analysisHistory: [] }),
    }),
    {
      name: 'assistant-storage',
      partialize: (state) => ({
        analysisHistory: state.analysisHistory,
      }),
    }
  )
);
