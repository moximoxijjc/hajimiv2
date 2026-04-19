import { createFileRoute } from "@tanstack/react-router";
import { AIModelType } from "@/config/ai";
import {
  createErrorResponse,
  createSuccessResponse,
  classifyErrorToCode,
} from "@/lib/server/resumeHelpers";
import { calculateScore } from "@/lib/server/scoreHelpers";
import type { ResumeDataInput } from "@/types/resume";
import { ApiErrorCode } from "@/types/api";
import {
  ScoreResumeRequestSchema,
  validateRequest,
} from "@/lib/server/validation";

export const Route = createFileRoute("/api/score-resume")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          
          const validation = validateRequest(ScoreResumeRequestSchema, body);
          if (!validation.success) {
            return createErrorResponse(
              ApiErrorCode.INVALID_REQUEST,
              validation.error.message,
              validation.error.details
            );
          }

          const {
            resumeData,
            jobDescription,
            jdKeywords,
            apiKey,
            model,
            modelType,
            apiEndpoint,
          } = validation.data;

          console.log(`[API] 开始评分简历`);

          const scoreResult = await calculateScore(
            resumeData as ResumeDataInput,
            { apiKey, model, modelType: modelType as AIModelType, apiEndpoint },
            jobDescription,
            jdKeywords
          );

          console.log(`[API] 评分完成: 总分 ${scoreResult.totalScore}`);

          return createSuccessResponse(scoreResult);

        } catch (error) {
          console.error("Score resume API error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});
