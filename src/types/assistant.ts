export interface AIRequest {
  prompt: string;
  context?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIResponse {
  content: string;
  suggestions?: string[];
  confidence?: number;
}

export interface ExperienceExpanderInput {
  briefDescription: string;
  position: string;
  company: string;
  industry?: string;
}

export interface ExpandedExperience {
  original: string;
  expanded: string;
  bulletPoints: string[];
  keywords: string[];
  suggestions: string[];
}

export interface HealthScore {
  overall: number;
  dimensions: {
    content: ContentScore;
    structure: StructureScore;
    impact: ImpactScore;
    ats: ATSScore;
  };
  recommendations: Recommendation[];
}

export interface ContentScore {
  score: number;
  label: string;
  details: {
    completeness: number;
    relevance: number;
    clarity: number;
  };
}

export interface StructureScore {
  score: number;
  label: string;
  details: {
    organization: number;
    formatting: number;
    readability: number;
  };
}

export interface ImpactScore {
  score: number;
  label: string;
  details: {
    quantification: number;
    actionVerbs: number;
    achievements: number;
  };
}

export interface ATSScore {
  score: number;
  label: string;
  details: {
    keywordMatch: number;
    formatting: number;
    parsing: number;
  };
}

export interface Recommendation {
  id: string;
  category: 'content' | 'structure' | 'impact' | 'ats';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action?: string;
  autoFixAvailable?: boolean;
}

export interface JDKeyword {
  keyword: string;
  type: 'required' | 'preferred' | 'nice-to-have';
  category: 'skill' | 'experience' | 'education' | 'certification';
  frequency: number;
}

export interface KeywordMatchResult {
  totalKeywords: number;
  matchedKeywords: number;
  matchRate: number;
  details: KeywordMatchDetail[];
  suggestions: string[];
}

export interface KeywordMatchDetail {
  keyword: JDKeyword;
  found: boolean;
  context?: string;
  importance: number;
}

export interface QuantificationPrompt {
  category: 'experience' | 'project' | 'education';
  field: string;
  currentValue: string;
  questions: string[];
  examples: string[];
}

export interface QuantifiedAchievement {
  original: string;
  quantified: string;
  metrics: AchievementMetric[];
  impact: string;
}

export interface AchievementMetric {
  type: 'percentage' | 'number' | 'currency' | 'time' | 'rating';
  value: string;
  context: string;
}

export interface ATSCheckResult {
  overallScore: number;
  issues: ATSIssue[];
  warnings: ATSWarning[];
  suggestions: string[];
  parsingTest: {
    success: boolean;
    extractedText: string;
    missingElements: string[];
  };
}

export interface ATSIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'formatting' | 'content' | 'structure';
  title: string;
  description: string;
  location?: string;
  fix?: string;
}

export interface ATSWarning {
  type: string;
  message: string;
  suggestion: string;
}

export interface BaseAssistantProps {
  className?: string;
}

export interface LoadingState {
  isLoading: boolean;
  message?: string;
  progress?: number;
}
