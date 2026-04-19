import type { LucideIcon } from "lucide-react";

export const RESUME_TYPES = [
  {
    id: "work",
    nameKey: "workResume",
    icon: "Briefcase" as const,
    description: "适用于求职应聘，突出工作经历和技能",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: "graduate",
    nameKey: "graduateResume",
    icon: "GraduationCap" as const,
    description: "适用于考研申请，强调学术背景和研究潜力",
    gradient: "from-purple-500 to-pink-500",
  },
  {
    id: "intern",
    nameKey: "internResume",
    icon: "BookOpen" as const,
    description: "适用于实习申请，展示学习能力和项目经验",
    gradient: "from-green-500 to-emerald-500",
  },
  {
    id: "academic",
    nameKey: "academicResume",
    icon: "FileText" as const,
    description: "适用于学术岗位，详述研究成果和发表论文",
    gradient: "from-orange-500 to-amber-500",
  },
  {
    id: "startup",
    nameKey: "startupResume",
    icon: "Rocket" as const,
    description: "适用于创业融资，展示创业经历和商业能力",
    gradient: "from-rose-500 to-red-500",
  },
] as const;

export type ResumeType = typeof RESUME_TYPES[number]["id"];

export interface UserAnswers {
  [key: string]: string;
}

export interface UploadedFile {
  id: string;
  file?: File;
  preview?: string;
  type: "image" | "document";
  uploadStatus?: "pending" | "uploading" | "success" | "error";
  errorMessage?: string;
}

export interface GeneratedResume {
  id: string;
  type: ResumeType;
  thumbnail: string;
  createdAt: Date;
  selected: boolean;
  content?: string;
  resumeData?: ResumeData;
  score?: ScoreData;
}

export interface ScoreData {
  totalScore: number;
  dimensions: {
    completeness: DimensionData;
    professionalism: DimensionData;
    match: DimensionData;
  };
  suggestions: SuggestionData[];
  grade: string;
  summary: string;
}

export interface DimensionData {
  score: number;
  maxScore: number;
  label: string;
  description: string;
  details: string[];
}

export interface SuggestionData {
  category: "completeness" | "professionalism" | "match";
  priority: number;
  content: string;
  field?: string;
}

export interface EducationItem {
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  honors?: string;
  courses?: string;
  description?: string;
}

export interface ExperienceItem {
  company: string;
  position: string;
  department?: string;
  startDate: string;
  endDate: string;
  location?: string;
  type?: string;
  description?: string | string[];
  details?: string | string[];
  achievements?: string[];
  technologies?: string[];
}

export interface ProjectItem {
  name: string;
  role?: string;
  startDate: string;
  endDate: string;
  type?: string;
  description?: string;
  highlights?: string[];
  details?: string;
  achievements?: string[];
  technologies?: string[];
  link?: string;
}

export interface AwardItem {
  name: string;
  level?: string;
  date: string;
  description?: string;
}

export interface CertificationItem {
  name: string;
  issuer?: string;
  date?: string;
  validUntil?: string;
}

export type SkillsData = string | string[];

export interface ResumeData {
  basic: {
    name: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    summary: string;
  };
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillsData;
  awards: AwardItem[];
  certifications: CertificationItem[];
  missingInfo?: {
    hasMissingInfo: boolean;
    missingFields: string[];
    suggestions: string[];
  };
}

export interface ResumeVersion {
  id: string;
  name: string;
  createdAt: Date;
  resumeData: ResumeData;
}

export interface QuestionItem {
  id: string;
  question: string;
  category: string;
  required?: boolean;
  priority: "high" | "medium" | "low";
  placeholder?: string;
  hint?: string;
  example?: string;
}

export interface ExtractedInfo {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  companies?: string[];
  schools?: string[];
  projects?: string[];
}

export const SKILL_CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  technical: { bg: "bg-blue-100 dark:bg-blue-900/40", text: "text-blue-700 dark:text-blue-300", border: "border-blue-300 dark:border-blue-700" },
  tools: { bg: "bg-purple-100 dark:bg-purple-900/40", text: "text-purple-700 dark:text-purple-300", border: "border-purple-300 dark:border-purple-700" },
  languages: { bg: "bg-green-100 dark:bg-green-900/40", text: "text-green-700 dark:text-green-300", border: "border-green-300 dark:border-green-700" },
  certificates: { bg: "bg-amber-100 dark:bg-amber-900/40", text: "text-amber-700 dark:text-amber-300", border: "border-amber-300 dark:border-amber-700" },
  other: { bg: "bg-gray-100 dark:bg-gray-700/40", text: "text-gray-700 dark:text-gray-300", border: "border-gray-300 dark:border-gray-600" },
};
