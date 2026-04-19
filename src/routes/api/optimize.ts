import { createFileRoute } from "@tanstack/react-router";
import { AIModelType } from "@/config/ai";
import {
  callAI,
  extractJSON,
  createErrorResponse,
  createSuccessResponse,
  classifyErrorToCode,
} from "@/lib/server/resumeHelpers";
import { ApiErrorCode } from "@/types/api";
import {
  OptimizeRequestSchema,
  validateRequest,
} from "@/lib/server/validation";

export const Route = createFileRoute("/api/optimize")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          
          const validation = validateRequest(OptimizeRequestSchema, body);
          if (!validation.success) {
            return createErrorResponse(
              ApiErrorCode.INVALID_REQUEST,
              validation.error.message,
              validation.error.details
            );
          }

          const { prompt, apiKey, model, modelType, apiEndpoint } = validation.data;

          const systemPrompt = "你是一个专业的简历优化专家，请根据用户的请求提供专业的分析和建议。请严格按照用户要求的 JSON 格式返回结果，不要添加任何额外的解释或说明。";

          const generatedContent = await callAI(
            { apiKey, model, modelType: modelType as AIModelType, apiEndpoint },
            systemPrompt,
            prompt,
            { temperature: 0.3, maxTokens: 4096 }
          );

          const jsonContent = extractJSON(generatedContent);

          return createSuccessResponse({
            content: jsonContent,
          });

        } catch (error) {
          console.error("Optimize API error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});
