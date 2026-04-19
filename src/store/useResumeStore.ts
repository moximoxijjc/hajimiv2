import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  BasicInfo,
  Education,
  Experience,
  GlobalSettings,
  Project,
  CustomItem,
  ResumeData,
  MenuSection,
  HistoryEntry,
} from "@/types/resume";
import { DEFAULT_TEMPLATES } from "@/config";
import {
  initialResumeState,
  initialResumeStateEn,
  blankResumeState,
  blankResumeStateEn,
} from "@/config/initialResumeData";
import { generateUUID } from "@/utils/uuid";
import { syncResumeToFile, deleteResumeFile } from "./syncUtils";
import { useBasicInfoStore } from "./useBasicInfoStore";
import { useEducationStore } from "./useEducationStore";
import { useExperienceStore } from "./useExperienceStore";
import { useHistoryStore } from "./useHistoryStore";
import { useBackupStore } from "./useBackupStore";
import { useGlobalSettingsStore } from "./useGlobalSettingsStore";
import { compressedStorage } from "@/utils/compressedStorage";
import { checkAndMigrate, CURRENT_VERSION } from "@/utils/dataMigration";
import { STORAGE_CONSTANTS } from "@/constants";

interface ResumeStore {
  resumes: Record<string, ResumeData>;
  activeResumeId: string | null;
  activeResume: ResumeData | null;
  historyIndex: number;

  createResume: (templateId: string | null, isBlank?: boolean) => string;
  deleteResume: (resume: ResumeData) => void;
  duplicateResume: (resumeId: string) => string;
  updateResume: (resumeId: string, data: Partial<ResumeData>) => void;
  setResumeWithoutHistory: (resumeId: string, data: Partial<ResumeData>) => void;
  setActiveResume: (resumeId: string) => void;
  updateResumeFromFile: (resume: ResumeData) => void;
  addResume: (resume: ResumeData) => string;

  updateResumeTitle: (title: string) => void;
  updateBasicInfo: (data: Partial<BasicInfo>) => void;
  updateEducation: (data: Education) => void;
  updateEducationBatch: (educations: Education[]) => void;
  deleteEducation: (id: string) => void;
  updateExperience: (data: Experience) => void;
  updateExperienceBatch: (experiences: Experience[]) => void;
  deleteExperience: (id: string) => void;
  updateProjects: (project: Project) => void;
  updateProjectsBatch: (projects: Project[]) => void;
  deleteProject: (id: string) => void;
  setDraggingProjectId: (id: string | null) => void;
  updateSkillContent: (skillContent: string) => void;
  reorderSections: (newOrder: ResumeData["menuSections"]) => void;
  toggleSectionVisibility: (sectionId: string) => void;
  setActiveSection: (sectionId: string) => void;
  updateMenuSections: (sections: ResumeData["menuSections"]) => void;
  addCustomData: (sectionId: string) => void;
  updateCustomData: (sectionId: string, items: CustomItem[]) => void;
  removeCustomData: (sectionId: string) => void;
  addCustomItem: (sectionId: string) => void;
  updateCustomItem: (
    sectionId: string,
    itemId: string,
    updates: Partial<CustomItem>
  ) => void;
  removeCustomItem: (sectionId: string, itemId: string) => void;
  updateGlobalSettings: (settings: Partial<GlobalSettings>) => void;
  setThemeColor: (color: string) => void;
  setTemplate: (templateId: string) => void;

  pushHistory: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  restoreToHistory: (historyId: string) => void;

  createBackup: () => Promise<void>;
  listBackups: () => Promise<string[]>;
  restoreFromBackup: (backupFileName: string) => Promise<void>;
}

/**
 * Detects which fields have actually changed between current and new data
 * Used to avoid creating history entries for unchanged fields
 */
function detectChanges(
  activeResume: ResumeData,
  data: Partial<ResumeData>
): Partial<ResumeData> {
  const changes: Partial<ResumeData> = {};
  
  Object.keys(data).forEach(key => {
    const k = key as keyof ResumeData;
    if (JSON.stringify(activeResume[k]) !== JSON.stringify(data[k])) {
      changes[k] = data[k];
    }
  });
  
  return changes;
}

/**
 * Creates a new history entry and updates the history array
 * Maintains a maximum history size defined by MAX_HISTORY_PER_RESUME
 */
function createUpdatedHistory(
  activeResume: ResumeData,
  historyIndex: number
): HistoryEntry[] {
  const newEntry: HistoryEntry = {
    id: generateUUID(),
    timestamp: new Date().toISOString(),
    type: "manual",
    description: "手动修改",
    snapshot: {
      templateId: activeResume.templateId,
      title: activeResume.title,
      activeSection: activeResume.activeSection,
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
  return [...trimmedHistory, newEntry].slice(-STORAGE_CONSTANTS.MAX_HISTORY_PER_RESUME);
}

/**
 * Updates resume data without creating a history entry
 * Used for updates that should not be undoable (e.g., file sync)
 */
function updateResumeWithoutHistory(
  resumeId: string,
  resume: ResumeData,
  data: Partial<ResumeData>,
  set: (partial: any) => void
): void {
  const updatedResume = {
    ...resume,
    ...data,
  };

  syncResumeToFile(updatedResume, resume);

  set((state: any) => ({
    resumes: {
      ...state.resumes,
      [resumeId]: updatedResume,
    },
    activeResume:
      state.activeResumeId === resumeId
        ? updatedResume
        : state.activeResume,
  }));
}

export const useResumeStore = create(
  persist<ResumeStore>(
    (set, get) => ({
      resumes: {},
      activeResumeId: null,
      activeResume: null,
      historyIndex: 0,

      createResume: (templateId = null, isBlank = false) => {
        const { resumes } = get();
        
        if (Object.keys(resumes).length >= STORAGE_CONSTANTS.MAX_RESUMES) {
          console.warn(`Maximum resume limit (${STORAGE_CONSTANTS.MAX_RESUMES}) reached`);
          return "";
        }

        const locale =
          typeof document !== "undefined"
            ? document.cookie
                .split("; ")
                .find((row) => row.startsWith("NEXT_LOCALE="))
                ?.split("=")[1] || "zh"
            : "zh";

        let initialResumeData: Partial<ResumeData>;
        if (isBlank) {
          initialResumeData =
            locale === "en" ? blankResumeStateEn : blankResumeState;
        } else {
          initialResumeData =
            locale === "en" ? initialResumeStateEn : initialResumeState;
        }

        const id = generateUUID();
        const template = templateId
          ? DEFAULT_TEMPLATES.find((t) => t.id === templateId)
          : DEFAULT_TEMPLATES[0];

        const newResume: ResumeData = {
          ...initialResumeData,
          id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          templateId: template?.id,
          title: `${locale === "en" ? "New Resume" : "新建简历"} ${id.slice(
            0,
            6
          )}`,
        };

        set((state) => ({
          resumes: {
            ...state.resumes,
            [id]: newResume,
          },
          activeResumeId: id,
          activeResume: newResume,
        }));

        syncResumeToFile(newResume);

        return id;
      },

      updateResume: (resumeId, data) => {
        const { activeResume, historyIndex } = get();
        const resume = get().resumes[resumeId];
        if (!resume) return;

        const isActiveResume = activeResume && activeResume.id === resumeId;
        
        if (!isActiveResume) {
          updateResumeWithoutHistory(resumeId, resume, data, set);
          return;
        }

        const changes = detectChanges(activeResume, data);
        if (Object.keys(changes).length === 0) return;

        const updatedHistory = createUpdatedHistory(activeResume, historyIndex);
        const updatedResume = {
          ...resume,
          ...data,
          history: updatedHistory,
        };

        syncResumeToFile(updatedResume, resume);

        set((state) => ({
          historyIndex: updatedHistory.length - 1,
          resumes: {
            ...state.resumes,
            [resumeId]: updatedResume,
          },
          activeResume:
            state.activeResumeId === resumeId
              ? updatedResume
              : state.activeResume,
        }));
      },

      setResumeWithoutHistory: (resumeId, data) => {
        set((state) => {
          const resume = state.resumes[resumeId];
          if (!resume) return state;

          const updatedResume = {
            ...resume,
            ...data,
          };

          syncResumeToFile(updatedResume, resume);

          return {
            resumes: {
              ...state.resumes,
              [resumeId]: updatedResume,
            },
            activeResume:
              state.activeResumeId === resumeId
                ? updatedResume
                : state.activeResume,
          };
        });
      },

      updateResumeFromFile: (resume) => {
        set((state) => ({
          resumes: {
            ...state.resumes,
            [resume.id]: resume,
          },
        }));
      },

      updateResumeTitle: (title) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { title });
        }
      },

      deleteResume: (resume) => {
        const resumeId = resume.id;
        set((state) => {
          const { [resumeId]: _, activeResume, ...rest } = state.resumes;
          return {
            resumes: rest,
            activeResumeId: null,
            activeResume: null,
          };
        });

        deleteResumeFile(resume);
      },

      duplicateResume: (resumeId) => {
        const newId = generateUUID();
        const originalResume = get().resumes[resumeId];

        const locale =
          typeof document !== "undefined"
            ? document.cookie
                .split("; ")
                .find((row) => row.startsWith("NEXT_LOCALE="))
                ?.split("=")[1] || "zh"
            : "zh";

        const duplicatedResume = {
          ...originalResume,
          id: newId,
          title: `${originalResume.title} (${
            locale === "en" ? "Copy" : "复制"
          })`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          resumes: {
            ...state.resumes,
            [newId]: duplicatedResume,
          },
          activeResumeId: newId,
          activeResume: duplicatedResume,
        }));

        return newId;
      },

      setActiveResume: (resumeId) => {
        const resume = get().resumes[resumeId];
        if (resume) {
          const history = resume.history || [];
          set({ 
            activeResume: resume, 
            activeResumeId: resumeId,
            historyIndex: history.length - 1
          });
        }
      },

      addResume: (resume: ResumeData) => {
        set((state) => ({
          resumes: {
            ...state.resumes,
            [resume.id]: resume,
          },
          activeResumeId: resume.id,
        }));

        syncResumeToFile(resume);
        return resume.id;
      },

      updateBasicInfo: (data) => {
        const { activeResumeId, resumes, updateResume } = get();
        useBasicInfoStore.getState().updateBasicInfo(data, activeResumeId, resumes, updateResume);
      },

      updateEducation: (education) => {
        const { activeResumeId, resumes, updateResume } = get();
        useEducationStore.getState().updateEducation(education, activeResumeId, resumes, updateResume);
      },

      updateEducationBatch: (educations) => {
        const { activeResumeId, updateResume } = get();
        useEducationStore.getState().updateEducationBatch(educations, activeResumeId, updateResume);
      },

      deleteEducation: (id) => {
        const { activeResumeId, resumes, updateResume } = get();
        useEducationStore.getState().deleteEducation(id, activeResumeId, resumes, updateResume);
      },

      updateExperience: (experience) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().updateExperience(experience, activeResumeId, resumes, updateResume);
      },

      updateExperienceBatch: (experiences) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().updateExperienceBatch(experiences, activeResumeId, updateResume);
      },

      deleteExperience: (id) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().deleteExperience(id, activeResumeId, resumes, updateResume);
      },

      updateProjects: (project) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().updateProjects(project, activeResumeId, resumes, updateResume);
      },

      updateProjectsBatch: (projects) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().updateProjectsBatch(projects, activeResumeId, updateResume);
      },

      deleteProject: (id) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().deleteProject(id, activeResumeId, resumes, updateResume);
      },

      setDraggingProjectId: (id) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().setDraggingProjectId(id, activeResumeId, updateResume);
      },

      updateSkillContent: (skillContent) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().updateSkillContent(skillContent, activeResumeId, updateResume);
      },

      reorderSections: (newOrder) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().reorderSections(newOrder, activeResumeId, resumes, updateResume);
      },

      toggleSectionVisibility: (sectionId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().toggleSectionVisibility(sectionId, activeResumeId, resumes, updateResume);
      },

      setActiveSection: (sectionId) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().setActiveSection(sectionId, activeResumeId, updateResume);
      },

      updateMenuSections: (sections) => {
        const { activeResumeId, updateResume } = get();
        useExperienceStore.getState().updateMenuSections(sections, activeResumeId, updateResume);
      },

      addCustomData: (sectionId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().addCustomData(sectionId, activeResumeId, resumes, updateResume);
      },

      updateCustomData: (sectionId, items) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().updateCustomData(sectionId, items, activeResumeId, resumes, updateResume);
      },

      removeCustomData: (sectionId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().removeCustomData(sectionId, activeResumeId, resumes, updateResume);
      },

      addCustomItem: (sectionId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().addCustomItem(sectionId, activeResumeId, resumes, updateResume);
      },

      updateCustomItem: (sectionId, itemId, updates) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().updateCustomItem(sectionId, itemId, updates, activeResumeId, resumes, updateResume);
      },

      removeCustomItem: (sectionId, itemId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useExperienceStore.getState().removeCustomItem(sectionId, itemId, activeResumeId, resumes, updateResume);
      },

      updateGlobalSettings: (settings) => {
        const { activeResumeId, activeResume, updateResume } = get();
        useGlobalSettingsStore.getState().updateGlobalSettings(settings, activeResumeId, activeResume, updateResume);
      },

      setThemeColor: (color) => {
        const { activeResumeId, activeResume, updateResume } = get();
        useGlobalSettingsStore.getState().setThemeColor(color, activeResumeId, activeResume, updateResume);
      },

      setTemplate: (templateId) => {
        const { activeResumeId, resumes, updateResume } = get();
        useGlobalSettingsStore.getState().setTemplate(templateId, activeResumeId, resumes, updateResume);
      },

      pushHistory: (entry) => {
        const { activeResumeId, activeResume, historyIndex } = get();
        useHistoryStore.getState().pushHistory(entry, activeResumeId, activeResume, historyIndex, set);
      },

      undo: () => {
        const { activeResumeId, activeResume, historyIndex } = get();
        useHistoryStore.getState().undo(activeResumeId, activeResume, historyIndex, set);
      },

      redo: () => {
        const { activeResumeId, activeResume, historyIndex } = get();
        useHistoryStore.getState().redo(activeResumeId, activeResume, historyIndex, set);
      },

      canUndo: () => {
        const { activeResume, historyIndex } = get();
        return useHistoryStore.getState().canUndo(activeResume, historyIndex);
      },

      canRedo: () => {
        const { activeResume, historyIndex } = get();
        return useHistoryStore.getState().canRedo(activeResume, historyIndex);
      },

      restoreToHistory: (historyId) => {
        const { activeResumeId, activeResume } = get();
        useHistoryStore.getState().restoreToHistory(historyId, activeResumeId, activeResume, set);
      },

      createBackup: async () => {
        const { activeResume } = get();
        await useBackupStore.getState().createBackup(activeResume, set);
      },

      listBackups: async () => {
        const { activeResume } = get();
        return useBackupStore.getState().listBackups(activeResume);
      },

      restoreFromBackup: async (backupFileName) => {
        const { activeResumeId, resumes } = get();
        await useBackupStore.getState().restoreFromBackup(backupFileName, activeResumeId, resumes, set, syncResumeToFile);
      },
    }),
    {
      name: "resume-storage",
      version: CURRENT_VERSION,
      storage: compressedStorage,
      onRehydrateStorage: () => () => {
        checkAndMigrate();
      },
      partialize: (state) => ({
        resumes: state.resumes,
        activeResumeId: state.activeResumeId,
        activeResume: state.activeResume,
        historyIndex: state.historyIndex,
      }),
    }
  )
);

export { useBasicInfoStore } from "./useBasicInfoStore";
export { useEducationStore } from "./useEducationStore";
export { useExperienceStore } from "./useExperienceStore";
export { useHistoryStore } from "./useHistoryStore";
export { useBackupStore } from "./useBackupStore";
export { useGlobalSettingsStore } from "./useGlobalSettingsStore";
