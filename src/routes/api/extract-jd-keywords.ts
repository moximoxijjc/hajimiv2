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

export const Route = createFileRoute("/api/extract-jd-keywords")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const {
            jobDescription,
            apiKey,
            model,
            modelType,
            apiEndpoint,
          } = body as {
            jobDescription: string;
            apiKey: string;
            model: string;
            modelType: AIModelType;
            apiEndpoint?: string;
          };

          if (!apiKey) {
            return createErrorResponse(ApiErrorCode.MISSING_API_KEY);
          }

          if (!jobDescription?.trim()) {
            return createErrorResponse(ApiErrorCode.MISSING_CONTENT, "职位描述不能为空");
          }

          console.log(`[API] 开始提取JD关键词，JD长度: ${jobDescription.length}`);

          const systemPrompt = `你是一位专业的招聘分析师，擅长从职位描述中提取关键信息。

## 任务
从用户提供的职位描述中提取关键信息，用于简历优化。

## 输出格式
返回 JSON 数组格式，包含以下类型的关键词：
["关键词1", "关键词2", "关键词3", ...]

## 提取规则
1. **技能关键词**：技术栈、编程语言、工具软件、专业能力
2. **经验要求**：工作年限、行业经验、项目经验
3. **学历要求**：学历层次、专业要求
4. **软技能**：沟通能力、团队协作、领导力等
5. **行业术语**：领域专业术语、方法论

## 要求
- 提取8-15个最核心的关键词
- 优先提取硬技能和具体要求
- 避免提取过于泛泛的词汇（如"认真负责"、"积极主动"）
- 保持关键词的原始表述或标准术语
- 按重要性排序`;

          const userPrompt = `请从以下职位描述中提取关键信息：

---
${jobDescription}
---

请返回JSON数组格式的关键词列表。`;

          const generatedContent = await callAI(
            { apiKey, model, modelType, apiEndpoint },
            systemPrompt,
            userPrompt,
            { temperature: 0.3, maxTokens: 1024 }
          );

          const jsonStr = extractJSON(generatedContent);
          let keywords: string[];
          
          try {
            keywords = JSON.parse(jsonStr);
            if (!Array.isArray(keywords)) {
              throw new Error("返回格式错误");
            }
          } catch (e) {
            console.error("[API] 关键词解析失败:", e);
            const match = generatedContent.match(/\[[\s\S]*?\]/);
            if (match) {
              try {
                keywords = JSON.parse(match[0]);
              } catch {
                keywords = extractKeywordsFromText(generatedContent);
              }
            } else {
              keywords = extractKeywordsFromText(generatedContent);
            }
          }

          keywords = keywords
            .filter(k => typeof k === 'string' && k.trim())
            .map(k => k.trim())
            .slice(0, 15);

          console.log(`[API] 提取到 ${keywords.length} 个关键词`);

          return createSuccessResponse({
            keywords,
          });

        } catch (error) {
          console.error("Extract JD keywords API error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});

function extractKeywordsFromText(text: string): string[] {
  const keywords: string[] = [];
  const quotedPattern = new RegExp('["\']([^"\']+)["\']', "g");
  
  let match;
  while ((match = quotedPattern.exec(text)) !== null) {
    const keyword = match[1]?.trim();
    if (keyword && keyword.length >= 2 && keyword.length <= 20) {
      keywords.push(keyword);
    }
  }
  
  return Array.from(new Set(keywords)).slice(0, 15);
}
