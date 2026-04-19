import { create } from "zustand";
import { ResumeData, HistoryEntry } from "@/types/resume";
import { generateUUID } from "@/utils/uuid";

interface HistoryState {
  historyIndex: number;
  
  pushHistory: (
    entry: Omit<HistoryEntry, 'id' | 'timestamp'>,
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    historyIndex: number,
    set: (partial: any) => void
  ) => void;
  
  undo: (
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    historyIndex: number,
    set: (partial: any) => void
  ) => void;
  
  redo: (
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    historyIndex: number,
    set: (partial: any) => void
  ) => void;
  
  canUndo: (activeResume: ResumeData | null, historyIndex: number) => boolean;
  
  canRedo: (activeResume: ResumeData | null, historyIndex: number) => boolean;
  
  restoreToHistory: (
    historyId: string,
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    set: (partial: any) => void
  ) => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  historyIndex: 0,

  pushHistory: (entry, activeResumeId, activeResume, historyIndex, setFn) => {
    if (!activeResumeId || !activeResume) return;

    const newEntry: HistoryEntry = {
      ...entry,
      id: generateUUID(),
      timestamp: new Date().toISOString(),
      snapshot: {
        globalSettings: activeResume.globalSettings,
        menuSections: activeResume.menuSections,
        basic: activeResume.basic,
        education: activeResume.education,
        experience: activeResume.experience,
        projects: activeResume.projects,
        skillContent: activeResume.skillContent,
        customData: activeResume.customData,
      },
    };

    const currentHistory = activeResume.history || [];
    const trimmedHistory = currentHistory.slice(0, historyIndex + 1);
    const updatedHistory = [...trimmedHistory, newEntry].slice(-20);

    setFn((state: any) => ({
      historyIndex: updatedHistory.length - 1,
      resumes: {
        ...state.resumes,
        [activeResumeId]: {
          ...activeResume,
          history: updatedHistory,
        },
      },
      activeResume: {
        ...activeResume,
        history: updatedHistory,
      },
    }));
  },

  undo: (activeResumeId, activeResume, historyIndex, setFn) => {
    if (!activeResumeId || !activeResume || historyIndex <= 0) return;

    const history = activeResume.history || [];
    const newIndex = historyIndex - 1;
    const targetEntry = history[newIndex];
    if (!targetEntry) return;

    setFn((state: any) => ({
      historyIndex: newIndex,
      resumes: {
        ...state.resumes,
        [activeResumeId]: {
          ...activeResume,
          ...targetEntry.snapshot,
        },
      },
      activeResume: {
        ...activeResume,
        ...targetEntry.snapshot,
      },
    }));
  },

  redo: (activeResumeId, activeResume, historyIndex, setFn) => {
    if (!activeResumeId || !activeResume) return;

    const history = activeResume.history || [];
    if (historyIndex >= history.length - 1) return;

    const newIndex = historyIndex + 1;
    const targetEntry = history[newIndex];
    if (!targetEntry) return;

    setFn((state: any) => ({
      historyIndex: newIndex,
      resumes: {
        ...state.resumes,
        [activeResumeId]: {
          ...activeResume,
          ...targetEntry.snapshot,
        },
      },
      activeResume: {
        ...activeResume,
        ...targetEntry.snapshot,
      },
    }));
  },

  canUndo: (activeResume, historyIndex) => {
    if (!activeResume) return false;
    return historyIndex > 0;
  },

  canRedo: (activeResume, historyIndex) => {
    if (!activeResume) return false;
    const history = activeResume.history || [];
    return historyIndex < history.length - 1;
  },

  restoreToHistory: (historyId, activeResumeId, activeResume, setFn) => {
    if (!activeResumeId || !activeResume) return;

    const history = activeResume.history || [];
    const targetIndex = history.findIndex((entry) => entry.id === historyId);
    if (targetIndex === -1) return;

    const targetEntry = history[targetIndex];

    setFn((state: any) => ({
      historyIndex: targetIndex,
      resumes: {
        ...state.resumes,
        [activeResumeId]: {
          ...activeResume,
          ...targetEntry.snapshot,
        },
      },
      activeResume: {
        ...activeResume,
        ...targetEntry.snapshot,
      },
    }));
  },
}));
