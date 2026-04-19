import { ResumeData } from "@/types/resume";
import { 
  ErrorType, 
  classifyError, 
  getErrorInfo,
  withRetry,
  type ErrorInfo 
} from "@/types/errors";
import { AI_CONSTANTS } from "@/constants";
import { performanceMonitor } from "@/lib/performance";

export interface OptimizeItem {
  id: string;
  type: "spelling" | "grammar" | "content" | "layout" | "quantify";
  section: string;
  field: string;
  original: string;
  optimized: string;
  reason: string;
  applied: boolean;
}

export interface OptimizeResult {
  success: boolean;
  items: OptimizeItem[];
  summary: {
    total: number;
    spelling: number;
    grammar: number;
    content: number;
    layout: number;
    quantify: number;
  };
  qualityScore: {
    before: number;
    after: number;
  };
}

export interface QualityScore {
  overall: number;
  dimensions: {
    completeness: number;
    professionalism: number;
    quantification: number;
    keywords: number;
    formatting: number;
  };
  suggestions: string[];
}

export interface KeywordMatchResult {
  matchScore: number;
  matchedKeywords: Array<{
    keyword: string;
    category: string;
    found: boolean;
    location?: string;
  }>;
  missingKeywords: Array<{
    keyword: string;
    category: string;
    suggestion: string;
  }>;
  suggestions: string[];
}

const OPTIMIZE_PROMPT = `你是一个专业的简历优化专家。请分析以下简历内容，并提供优化建议。

简历数据：
{{RESUME_DATA}}

请按照以下格式返回 JSON 结果：
{
  "items": [
    {
      "type": "spelling|grammar|content|layout|quantify",
      "section": "板块名称",
      "field": "字段名称",
      "original": "原始内容",
      "optimized": "优化后内容",
      "reason": "优化原因"
    }
  ],
  "qualityScore": {
    "before": 0-100,
    "after": 0-100
  }
}

优化原则：
1. 修正拼写和语法错误
2. 使用更专业的表达方式
3. 添加量化数据（如百分比、数字）
4. 使用行动动词开头
5. 突出成果和影响
6. 保持简洁有力`;

const QUALITY_SCORE_PROMPT = `你是一个简历质量评估专家。请评估以下简历的质量。

简历数据：
{{RESUME_DATA}}

请按照以下格式返回 JSON 结果：
{
  "overall": 0-100,
  "dimensions": {
    "completeness": 0-100,
    "professionalism": 0-100,
    "quantification": 0-100,
    "keywords": 0-100,
    "formatting": 0-100
  },
  "suggestions": ["建议1", "建议2", ...]
}

评估维度说明：
- completeness: 信息完整性（联系方式、经历、技能等是否完整）
- professionalism: 专业性（用词、表达是否专业）
- quantification: 量化程度（是否有具体数据支撑）
- keywords: 关键词覆盖（是否包含行业关键词）
- formatting: 格式规范（排版、结构是否清晰）`;

const KEYWORD_MATCH_PROMPT = `你是一个 ATS（申请人跟踪系统）专家。请分析简历与职位描述的匹配度。

简历数据：
{{RESUME_DATA}}

职位描述：
{{JOB_DESCRIPTION}}

请按照以下格式返回 JSON 结果：
{
  "matchScore": 0-100,
  "matchedKeywords": [
    {
      "keyword": "关键词",
      "category": "skill|experience|education|certificate|soft_skill",
      "found": true,
      "location": "在简历中的位置"
    }
  ],
  "missingKeywords": [
    {
      "keyword": "关键词",
      "category": "skill|experience|education|certificate|soft_skill",
      "suggestion": "如何添加到简历的建议"
    }
  ],
  "suggestions": ["优化建议1", "优化建议2", ...]
}`;

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export interface AIError extends Error {
  type: ErrorType;
  info: ErrorInfo;
  originalError?: Error;
}

export function createAIError(error: unknown): AIError {
  const errorType = classifyError(error);
  const errorInfo = getErrorInfo(errorType);
  const originalError = error instanceof Error ? error : new Error(String(error));
  
  const aiError = new Error(originalError.message) as AIError;
  aiError.type = errorType;
  aiError.info = errorInfo;
  aiError.originalError = originalError;
  aiError.name = 'AIError';
  
  return aiError;
}

export async function optimizeResume(
  resumeData: ResumeData,
  apiKey: string,
  model: string,
  modelType: string,
  apiEndpoint?: string,
  retryConfig?: { maxRetries?: number; retryDelay?: number }
): Promise<OptimizeResult> {
  try {
    return await performanceMonitor.measureAIResponseAsync(
      "optimize",
      model,
      async () => {
        return await withRetry(
          async () => {
            const prompt = OPTIMIZE_PROMPT.replace("{{RESUME_DATA}}", JSON.stringify(resumeData, null, 2));
            
            const response = await fetch("/api/optimize", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prompt,
                apiKey,
                model,
                modelType,
                apiEndpoint,
              }),
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}));
              const error = new Error(errorData.error || `优化请求失败: ${response.status}`);
              throw createAIError(error);
            }

            const data = await response.json();
            
            if (!data.success) {
              throw createAIError(new Error(data.error || "优化失败"));
            }

            let parsed;
            try {
              parsed = JSON.parse(data.content);
            } catch {
              throw createAIError(new Error("AI 返回的内容格式无效，请重试"));
            }
            
            if (!parsed.items || !Array.isArray(parsed.items)) {
              throw createAIError(new Error("AI 返回的数据结构不正确"));
            }
            
            return {
              success: true,
              items: parsed.items.map((item: Omit<OptimizeItem, 'id' | 'applied'>) => ({
                ...item,
                id: generateUUID(),
                applied: false,
              })),
              summary: {
                total: parsed.items.length,
                spelling: parsed.items.filter((i: OptimizeItem) => i.type === "spelling").length,
                grammar: parsed.items.filter((i: OptimizeItem) => i.type === "grammar").length,
                content: parsed.items.filter((i: OptimizeItem) => i.type === "content").length,
                layout: parsed.items.filter((i: OptimizeItem) => i.type === "layout").length,
                quantify: parsed.items.filter((i: OptimizeItem) => i.type === "quantify").length,
              },
              qualityScore: parsed.qualityScore || { before: 0, after: 0 },
            };
          },
          {
            maxRetries: retryConfig?.maxRetries ?? AI_CONSTANTS.DEFAULT_MAX_RETRIES,
            retryDelay: retryConfig?.retryDelay ?? AI_CONSTANTS.DEFAULT_RETRY_DELAY_MS,
            exponentialBackoff: true,
          }
        );
      },
      { modelType }
    ).then(({ result }) => result);
  } catch (error) {
    console.error("optimizeResume error:", error);
    throw createAIError(error);
  }
}

export async function calculateQualityScore(
  resumeData: ResumeData,
  apiKey: string,
  model: string,
  modelType: string,
  apiEndpoint?: string,
  retryConfig?: { maxRetries?: number; retryDelay?: number }
): Promise<QualityScore> {
  try {
    return await withRetry(
      async () => {
        const prompt = QUALITY_SCORE_PROMPT.replace("{{RESUME_DATA}}", JSON.stringify(resumeData, null, 2));
        
        const response = await fetch("/api/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            apiKey,
            model,
            modelType,
            apiEndpoint,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw createAIError(new Error(errorData.error || `质量评分请求失败: ${response.status}`));
        }

        const data = await response.json();
        
        if (!data.success) {
          throw createAIError(new Error(data.error || "质量评分失败"));
        }

        try {
          return JSON.parse(data.content);
        } catch {
          throw createAIError(new Error("AI 返回的内容格式无效，请重试"));
        }
      },
      {
        maxRetries: retryConfig?.maxRetries ?? AI_CONSTANTS.DEFAULT_MAX_RETRIES,
        retryDelay: retryConfig?.retryDelay ?? AI_CONSTANTS.DEFAULT_RETRY_DELAY_MS,
        exponentialBackoff: true,
      }
    );
  } catch (error) {
    console.error("calculateQualityScore error:", error);
    throw createAIError(error);
  }
}

export async function matchKeywords(
  resumeData: ResumeData,
  jobDescription: string,
  apiKey: string,
  model: string,
  modelType: string,
  apiEndpoint?: string,
  retryConfig?: { maxRetries?: number; retryDelay?: number }
): Promise<KeywordMatchResult> {
  try {
    return await withRetry(
      async () => {
        const prompt = KEYWORD_MATCH_PROMPT
          .replace("{{RESUME_DATA}}", JSON.stringify(resumeData, null, 2))
          .replace("{{JOB_DESCRIPTION}}", jobDescription);
        
        const response = await fetch("/api/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            apiKey,
            model,
            modelType,
            apiEndpoint,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw createAIError(new Error(errorData.error || `关键词匹配请求失败: ${response.status}`));
        }

        const data = await response.json();
        
        if (!data.success) {
          throw createAIError(new Error(data.error || "关键词匹配失败"));
        }

        try {
          return JSON.parse(data.content);
        } catch {
          throw createAIError(new Error("AI 返回的内容格式无效，请重试"));
        }
      },
      {
        maxRetries: retryConfig?.maxRetries ?? AI_CONSTANTS.DEFAULT_MAX_RETRIES,
        retryDelay: retryConfig?.retryDelay ?? AI_CONSTANTS.DEFAULT_RETRY_DELAY_MS,
        exponentialBackoff: true,
      }
    );
  } catch (error) {
    console.error("matchKeywords error:", error);
    throw createAIError(error);
  }
}
