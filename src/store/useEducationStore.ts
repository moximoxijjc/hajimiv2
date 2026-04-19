import { create } from "zustand";
import { Education, ResumeData } from "@/types/resume";

interface EducationState {
  updateEducation: (education: Education, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  updateEducationBatch: (educations: Education[], activeResumeId: string | null, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
  deleteEducation: (id: string, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
}

export const useEducationStore = create<EducationState>(() => ({
  updateEducation: (education, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;

    const currentResume = resumes[activeResumeId];
    const newEducation = currentResume.education.some(
      (e) => e.id === education.id
    )
      ? currentResume.education.map((e) =>
          e.id === education.id ? education : e
        )
      : [...currentResume.education, education];

    updateResume(activeResumeId, { education: newEducation });
  },

  updateEducationBatch: (educations, activeResumeId, updateResume) => {
    if (activeResumeId) {
      updateResume(activeResumeId, { education: educations });
    }
  },

  deleteEducation: (id, activeResumeId, resumes, updateResume) => {
    if (activeResumeId) {
      const resume = resumes[activeResumeId];
      const updatedEducation = resume.education.filter((e) => e.id !== id);
      updateResume(activeResumeId, { education: updatedEducation });
    }
  },
}));
