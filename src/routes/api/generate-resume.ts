import { createFileRoute } from "@tanstack/react-router";
import { AIModelType } from "@/config/ai";
import {
  parseFiles,
  callAI,
  extractJSON,
  createErrorResponse,
  createSuccessResponse,
  classifyErrorToCode,
  RESUME_TYPE_NAMES,
} from "@/lib/server/resumeHelpers";
import { calculateScore } from "@/lib/server/scoreHelpers";
import type { ResumeDataInput } from "@/types/resume";
import { ApiErrorCode } from "@/types/api";
import {
  GenerateResumeRequestSchema,
  validateRequest,
} from "@/lib/server/validation";

export const Route = createFileRoute("/api/generate-resume")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          
          const validation = validateRequest(GenerateResumeRequestSchema, body);
          if (!validation.success) {
            return createErrorResponse(
              ApiErrorCode.INVALID_REQUEST,
              validation.error.message,
              validation.error.details
            );
          }

          const {
            files,
            resumeType,
            prompt,
            apiKey,
            model,
            modelType,
            apiEndpoint,
            variantIndex,
            jobDescription,
            jdKeywords,
          } = validation.data;

          if (!RESUME_TYPE_NAMES[resumeType]) {
            return createErrorResponse(ApiErrorCode.INVALID_RESUME_TYPE);
          }

          const currentVariant = { name: "专业严谨型", style: "正式商务语言", emphasis: "专业深度" };

          console.log(`[API] 收到 ${files?.length || 0} 个文件`);
          const { fileContents } = await parseFiles(files || []);
          console.log(`[API] 文件内容长度: ${fileContents.length}`);

          const systemPrompt = `你是一位资深简历撰写专家，拥有10年HR和招聘经验。你擅长将零散信息整合成专业、有吸引力的简历。

## 核心原则

### 1. 信息处理原则
- **只使用用户提供的信息**：绝不编造任何内容
- **智能整合**：将分散的信息整合成连贯的描述
- **专业表达**：用行业术语和专业语言描述经历
- **突出亮点**：强调成就和结果，而非简单罗列职责

### 2. 内容质量标准
- 每段工作经历至少3-5条具体描述
- 每条描述25-50字，包含具体行动和结果
- 使用STAR法则：情境-任务-行动-结果
- 尽量包含量化数据（如提升效率30%、管理10人团队）

### 3. 语言风格
- 使用动词开头：主导、负责、开发、优化、管理等
- 避免空洞表述：如"负责日常工作"、"参与项目开发"
- 具体而非笼统：说"设计并实现用户认证系统"而非"做开发工作"

## 当前任务
生成一份${RESUME_TYPE_NAMES[resumeType]}
风格：${currentVariant.name}
特点：${currentVariant.style}
重点：${currentVariant.emphasis}

请返回JSON格式的简历内容。`;

          let userPrompt = "";

          if (fileContents) {
            userPrompt += `## 用户提供的原始材料\n\n${fileContents}\n\n`;
          }

          if (jobDescription?.trim()) {
            userPrompt += `## 目标职位描述\n${jobDescription}\n\n`;
          }

          if (jdKeywords && jdKeywords.length > 0) {
            userPrompt += `## 职位关键词\n${jdKeywords.map(k => `- ${k}`).join('\n')}\n\n`;
          }

          if (prompt?.trim()) {
            userPrompt += `## 用户额外要求\n${prompt}\n\n`;
          }

          userPrompt += "请生成专业简历JSON。";

          const generatedContent = await callAI(
            { apiKey, model, modelType: modelType as AIModelType, apiEndpoint },
            systemPrompt,
            userPrompt,
            { temperature: 0.4, maxTokens: 8192 }
          );

          const resumeJson = extractJSON(generatedContent);

          let resumeContent;
          try {
            resumeContent = JSON.parse(resumeJson);
          } catch (e) {
            console.error("[API] JSON 解析失败:", e);
            return createErrorResponse(ApiErrorCode.AI_RESPONSE_INVALID);
          }

          console.log(`[API] 生成完成，开始评分...`);

          const scoreResult = await calculateScore(
            resumeContent as ResumeDataInput,
            { apiKey, model, modelType: modelType as AIModelType, apiEndpoint },
            jobDescription,
            jdKeywords
          );

          console.log(`[API] 评分完成: ${scoreResult.totalScore}分`);

          return createSuccessResponse({
            content: JSON.stringify(resumeContent),
            variantName: currentVariant.name,
            score: scoreResult,
          });

        } catch (error) {
          console.error("Generate resume API error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});
