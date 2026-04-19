export interface PhotoConfig {
  width: number;
  height: number;
  aspectRatio: "1:1" | "4:3" | "3:4" | "16:9" | "custom";
  borderRadius: "none" | "medium" | "full" | "custom";
  customBorderRadius: number;
  visible?: boolean;
}

export const DEFAULT_CONFIG: PhotoConfig = {
  width: 90,
  height: 120,
  aspectRatio: "1:1",
  borderRadius: "none",
  customBorderRadius: 0,
  visible: true,
};

export const getRatioMultiplier = (ratio: PhotoConfig["aspectRatio"]) => {
  switch (ratio) {
    case "4:3":
      return 3 / 4;
    case "3:4":
      return 4 / 3;
    case "16:9":
      return 9 / 16;
    default:
      return 1;
  }
};

export const getBorderRadiusValue = (config?: PhotoConfig) => {
  if (!config) return "0";

  switch (config.borderRadius) {
    case "medium":
      return "0.5rem";
    case "full":
      return "9999px";
    case "custom":
      return `${config.customBorderRadius}px`;
    default:
      return "0";
  }
};

export interface BasicFieldType {
  id: string;
  key: keyof BasicInfo;
  label: string;
  type?: "date" | "textarea" | "text" | "editor";
  visible: boolean;
  custom?: boolean;
}

export interface CustomFieldType {
  id: string;
  label: string;
  value: string;
  icon?: string;
  visible?: boolean;
  custom?: boolean;
}
export interface BasicInfo {
  birthDate: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  icons: Record<string, string>;
  employementStatus: string;
  photo: string;
  photoConfig: PhotoConfig;
  fieldOrder?: BasicFieldType[];
  customFields: CustomFieldType[];
  githubKey: string;
  githubUseName: string;
  githubContributionsVisible: boolean;
  layout?: "left" | "center" | "right";
}

export interface Education {
  id: string;
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  description?: string;
  visible?: boolean;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  date: string;
  details: string;
  visible?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  level: number;
}

export interface Project {
  id: string;
  name: string;
  role: string;
  date: string;
  description: string;
  visible: boolean;
  link?: string;
}

export type GlobalSettings = {
  themeColor?: string | undefined;
  fontFamily?: string | undefined;
  baseFontSize?: number | undefined;
  pagePadding?: number | undefined;
  paragraphSpacing?: number | undefined;
  lineHeight?: number | undefined;
  sectionSpacing?: number | undefined;
  headerSize?: number | undefined;
  subheaderSize?: number | undefined;
  useIconMode?: boolean | undefined;
  centerSubtitle?: boolean | undefined;
  flexibleHeaderLayout?: boolean | undefined;
  autoOnePage?: boolean | undefined;
  autoBeautifyScore?: number;
  lastBeautifyTime?: string;
};

export interface ResumeTheme {
  id: string;
  name: string;
  color: string;
}

export interface CustomItem {
  id: string;
  title: string;
  subtitle: string;
  dateRange: string;
  description: string;
  visible: boolean;
}

export const THEME_COLORS = [
  "#000000",
  "#1A1A1A",
  "#333333",
  "#4D4D4D",
  "#666666",
  "#808080",
  "#999999",
  "#0047AB",
  "#8B0000",
  "#FF4500",
  "#4B0082",
  "#2E8B57",
];

export interface MenuSection {
  id: string;
  title: string;
  icon: string;
  enabled: boolean;
  order: number;
}

export type HistoryEntryType = 'auto-beautify' | 'ai-layout' | 'manual';

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: HistoryEntryType;
  description: string;
  snapshot: Partial<ResumeData>;
}

export interface BackupInfo {
  lastBackupTime: string;
  backupCount: number;
  backupFiles: string[];
}

export interface ResumeData {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  version?: number;
  templateId: string | null | undefined;
  basic: BasicInfo;
  education: Education[];
  experience: Experience[];
  projects: Project[];
  customData: Record<string, CustomItem[]>;
  skillContent: string;
  competitionContent?: string;
  researchContent?: string;
  academicContent?: string;
  researchCompetitionContent?: string;
  campusExperienceContent?: string;
  activeSection: string;
  draggingProjectId: string | null;
  menuSections: MenuSection[];
  globalSettings: GlobalSettings;
  history?: HistoryEntry[];
  backupInfo?: BackupInfo;
}

export interface ResumeStore {
  resumes: ResumeData[];
  currentResumeId: string | null;
  currentResume: ResumeData | null;
  addResume: (resume: Omit<ResumeData, "id">) => void;
  updateResume: (id: string, data: Partial<ResumeData>) => void;
  deleteResume: (id: string) => void;
  setCurrentResume: (id: string) => void;
  updateBasicInfo: (info: Partial<ResumeData["basic"]>) => void;
  addEducation: (education: Omit<ResumeData["education"][0], "id">) => void;
  updateEducation: (
    educationId: string,
    data: Partial<ResumeData["education"][0]>
  ) => void;
  removeEducation: (educationId: string) => void;
  addExperience: (experience: Omit<ResumeData["experience"][0], "id">) => void;
  updateExperience: (
    experienceId: string,
    data: Partial<ResumeData["experience"][0]>
  ) => void;
  removeExperience: (experienceId: string) => void;
  updateSkillContent: (skillContent: string) => void;
}

export interface ResumeDataInputBasic {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  website?: string;
  summary?: string;
}

export interface ResumeDataInputEducation {
  school?: string;
  major?: string;
  degree?: string;
  startDate?: string;
  endDate?: string;
  gpa?: string;
  honors?: string;
  courses?: string;
  description?: string;
}

export interface ResumeDataInputExperience {
  company?: string;
  position?: string;
  department?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  type?: string;
  description?: string | string[];
  details?: string | string[];
  achievements?: string[];
  technologies?: string[];
}

export interface ResumeDataInputProject {
  name?: string;
  role?: string;
  startDate?: string;
  endDate?: string;
  description?: string | string[];
  highlights?: string[];
  technologies?: string[];
  link?: string;
}

export interface ResumeDataInputSkills {
  technical?: string[];
  tools?: string[];
  languages?: string[];
  certificates?: string[];
  other?: string[];
}

export interface ResumeDataInputAward {
  name?: string;
  level?: string;
  date?: string;
  description?: string;
}

export interface ResumeDataInput {
  basic?: ResumeDataInputBasic;
  education?: ResumeDataInputEducation[];
  experience?: ResumeDataInputExperience[];
  projects?: ResumeDataInputProject[];
  skills?: ResumeDataInputSkills | string | string[];
  awards?: ResumeDataInputAward[];
}

export interface DimensionScore {
  score: number;
  suggestions: Suggestion[];
  details: string[];
}

export interface Suggestion {
  category: "completeness" | "professionalism" | "match";
  priority: number;
  content: string;
  field?: string;
}

export interface DimensionResult {
  score: number;
  maxScore: number;
  label: string;
  description: string;
  details: string[];
}

export interface ScoreResult {
  totalScore: number;
  dimensions: {
    completeness: DimensionResult;
    professionalism: DimensionResult;
    match: DimensionResult;
  };
  suggestions: Suggestion[];
  grade: string;
  summary: string;
}
