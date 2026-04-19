import { create } from "zustand";
import { GlobalSettings, ResumeData } from "@/types/resume";
import { DEFAULT_TEMPLATES } from "@/config";

interface GlobalSettingsState {
  updateGlobalSettings: (
    settings: Partial<GlobalSettings>,
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    updateResume: (id: string, data: Partial<ResumeData>) => void
  ) => void;
  
  setThemeColor: (
    color: string,
    activeResumeId: string | null,
    activeResume: ResumeData | null,
    updateResume: (id: string, data: Partial<ResumeData>) => void
  ) => void;
  
  setTemplate: (
    templateId: string,
    activeResumeId: string | null,
    resumes: Record<string, ResumeData>,
    updateResume: (id: string, data: Partial<ResumeData>) => void
  ) => void;
}

export const useGlobalSettingsStore = create<GlobalSettingsState>(() => ({
  updateGlobalSettings: (settings, activeResumeId, activeResume, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, {
        globalSettings: {
          ...activeResume?.globalSettings,
          ...settings,
        },
      });
    }
  },

  setThemeColor: (color, activeResumeId, activeResume, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, {
        globalSettings: {
          ...activeResume?.globalSettings,
          themeColor: color,
        },
      });
    }
  },

  setTemplate: (templateId, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;

    const template = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;

    updateResume(activeResumeId, {
      templateId,
      globalSettings: {
        ...resumes[activeResumeId].globalSettings,
        themeColor: template.colorScheme.primary,
        sectionSpacing: template.spacing.sectionGap,
        paragraphSpacing: template.spacing.itemGap,
        pagePadding: template.spacing.contentPadding,
      },
      basic: {
        ...resumes[activeResumeId].basic,
        layout: template.basic.layout,
      },
    });
  },
}));
