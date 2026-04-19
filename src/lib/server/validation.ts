import { z } from "zod";
import { AIModelType } from "@/config/ai";

export const FileInfoSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.string(),
  content: z.string().optional(),
});

const validModelTypes: [AIModelType, ...AIModelType[]] = ["doubao", "deepseek", "openai", "gemini", "nvidia"];

export const GenerateResumeRequestSchema = z.object({
  files: z.array(FileInfoSchema).optional(),
  resumeType: z.string().min(1),
  prompt: z.string().optional(),
  apiKey: z.string().min(1),
  model: z.string().min(1),
  modelType: z.enum(validModelTypes),
  apiEndpoint: z.string().url().optional(),
  variantIndex: z.number().int().min(0).optional(),
  jobDescription: z.string().optional(),
  jdKeywords: z.array(z.string()).optional(),
});

export const PolishRequestSchema = z.object({
  apiKey: z.string().min(1),
  model: z.string().min(1),
  content: z.string().min(1),
  modelType: z.enum(validModelTypes),
  apiEndpoint: z.string().url().optional(),
});

export const ScoreResumeRequestSchema = z.object({
  resumeData: z.record(z.string(), z.unknown()),
  jobDescription: z.string().optional(),
  jdKeywords: z.array(z.string()).optional(),
  apiKey: z.string().min(1),
  model: z.string().min(1),
  modelType: z.enum(validModelTypes),
  apiEndpoint: z.string().url().optional(),
});

export const OptimizeRequestSchema = z.object({
  prompt: z.string().min(1),
  apiKey: z.string().min(1),
  model: z.string().min(1),
  modelType: z.enum(validModelTypes),
  apiEndpoint: z.string().url().optional(),
});

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; details?: unknown } };

export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  const errorMessages = result.error.issues.map((e) => {
    const path = e.path.join(".");
    return path ? `${path}: ${e.message}` : e.message;
  });
  
  return {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: `请求参数验证失败: ${errorMessages.join("; ")}`,
      details: result.error.issues,
    },
  };
}
