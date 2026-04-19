import { create } from "zustand";
import { BasicInfo, ResumeData } from "@/types/resume";

interface BasicInfoState {
  updateBasicInfo: (data: Partial<BasicInfo>, activeResumeId: string | null, resumes: Record<string, ResumeData>, updateResume: (id: string, data: Partial<ResumeData>) => void) => void;
}

export const useBasicInfoStore = create<BasicInfoState>(() => ({
  updateBasicInfo: (data, activeResumeId, resumes, updateResume) => {
    if (!activeResumeId) return;
    updateResume(activeResumeId, {
      basic: {
        ...resumes[activeResumeId].basic,
        ...data,
      },
    });
  },
}));
