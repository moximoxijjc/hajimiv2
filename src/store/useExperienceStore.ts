import { create } from "zustand";
import { Experience, Project, ResumeData, MenuSection, CustomItem } from "@/types/resume";
import { generateUUID } from "@/utils/uuid";

interface ExperienceState {
  updateExperience: (experience: Experience, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateExperienceBatch: (experiences: Experience[], activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  deleteExperience: (id: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateProjects: (project: Project, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateProjectsBatch: (projects: Project[], activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  deleteProject: (id: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  setDraggingProjectId: (id: string | null, activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateSkillContent: (skillContent: string, activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  reorderSections: (newOrder: ResumeData["menuSections"], activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  toggleSectionVisibility: (sectionId: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  setActiveSection: (sectionId: string, activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateMenuSections: (sections: ResumeData["menuSections"], activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  addCustomData: (sectionId: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateCustomData: (sectionId: string, items: CustomItem[], activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  removeCustomData: (sectionId: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  addCustomItem: (sectionId: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateCustomItem: (sectionId: string, itemId: string, updates: Partial<CustomItem>, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  removeCustomItem: (sectionId: string, itemId: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
}

export const useExperienceStore = create<ExperienceState>(() => ({
  updateExperience: (experience, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;

    const currentResume = resumes[activeResumeId];
    const newExperience = currentResume.experience.find(
      (e) => e.id === experience.id
    )
      ? currentResume.experience.map((e) =>
          e.id === experience.id ? experience : e
        )
      : [...currentResume.experience, experience];

    updateResume(activeResumeId, { experience: newExperience });
  },

  updateExperienceBatch: (experiences, activeResumeId, updateResume) => {
    if (activeResumeId) {
      const updateData = { experience: experiences };
      updateResume(activeResumeId, updateData);
    }
  },

  deleteExperience: (id, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;

    const currentResume = resumes[activeResumeId];
    const updatedExperience = currentResume.experience.filter(
      (e) => e.id !== id
    );

    updateResume(activeResumeId, { experience: updatedExperience });
  },

  updateProjects: (project, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;
    const currentResume = resumes[activeResumeId];
    const newProjects = currentResume.projects.some(
      (p) => p.id === project.id
    )
      ? currentResume.projects.map((p) =>
          p.id === project.id ? project : p
        )
      : [...currentResume.projects, project];

    updateResume(activeResumeId, { projects: newProjects });
  },

  updateProjectsBatch: (projects, activeResumeId, updateResume) => {
    if (activeResumeId) {
      const updateData = { projects };
      updateResume(activeResumeId, updateData);
    }
  },

  deleteProject: (id, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;
    const currentResume = resumes[activeResumeId];
    const updatedProjects = currentResume.projects.filter(
      (p) => p.id !== id
    );
    updateResume(activeResumeId, { projects: updatedProjects });
  },

  setDraggingProjectId: (id, activeResumeId, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, { draggingProjectId: id });
    }
  },

  updateSkillContent: (skillContent, activeResumeId, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, { skillContent });
    }
  },

  reorderSections: (newOrder, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const basicInfoSection = currentResume.menuSections.find(
        (section) => section.id === "basic"
      );
      const reorderedSections = [
        basicInfoSection,
        ...newOrder.filter((section) => section.id !== "basic"),
      ].map((section, index) => ({
        ...section,
        order: index,
      }));
      updateResume(activeResumeId, {
        menuSections: reorderedSections as MenuSection[],
      });
    }
  },

  toggleSectionVisibility: (sectionId, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedSections = currentResume.menuSections.map((section) =>
        section.id === sectionId
          ? { ...section, enabled: !section.enabled }
          : section
      );
      updateResume(activeResumeId, { menuSections: updatedSections });
    }
  },

  setActiveSection: (sectionId, activeResumeId, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, { activeSection: sectionId });
    }
  },

  updateMenuSections: (sections, activeResumeId, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, { menuSections: sections });
    }
  },

  addCustomData: (sectionId, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedCustomData = {
        ...currentResume.customData,
        [sectionId]: [
          {
            id: generateUUID(),
            title: "未命名模块",
            subtitle: "",
            dateRange: "",
            description: "",
            visible: true,
          },
        ],
      };
      updateResume(activeResumeId, { customData: updatedCustomData });
    }
  },

  updateCustomData: (sectionId, items, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedCustomData = {
        ...currentResume.customData,
        [sectionId]: items,
      };
      updateResume(activeResumeId, { customData: updatedCustomData });
    }
  },

  removeCustomData: (sectionId, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const { [sectionId]: _, ...rest } = currentResume.customData;
      updateResume(activeResumeId, { customData: rest });
    }
  },

  addCustomItem: (sectionId, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedCustomData = {
        ...currentResume.customData,
        [sectionId]: [
          ...(currentResume.customData[sectionId] || []),
          {
            id: generateUUID(),
            title: "未命名模块",
            subtitle: "",
            dateRange: "",
            description: "",
            visible: true,
          },
        ],
      };
      updateResume(activeResumeId, { customData: updatedCustomData });
    }
  },

  updateCustomItem: (sectionId, itemId, updates, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedCustomData = {
        ...currentResume.customData,
        [sectionId]: currentResume.customData[sectionId].map((item) =>
          item.id === itemId ? { ...item, ...updates } : item
        ),
      };
      updateResume(activeResumeId, { customData: updatedCustomData });
    }
  },

  removeCustomItem: (sectionId, itemId, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const currentResume = resumes[activeResumeId];
      const updatedCustomData = {
        ...currentResume.customData,
        [sectionId]: currentResume.customData[sectionId].filter(
          (item) => item.id !== itemId
        ),
      };
      updateResume(activeResumeId, { customData: updatedCustomData });
    }
  },
}));
