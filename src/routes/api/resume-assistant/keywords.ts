import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatGeminiErrorMessage, getGeminiModelInstance } from "@/lib/server/gemini";
import { ResumeData } from "@/types/resume";
import { KeywordMatchResult, JDKeyword, KeywordMatchDetail } from "@/types/assistant";

export const Route = createFileRoute("/api/resume-assistant/keywords")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { jdText, resumeData, modelType, apiKey, model, apiEndpoint } = body as {
            jdText: string;
            resumeData: ResumeData;
            modelType: AIModelType;
            apiKey: string;
            model?: string;
            apiEndpoint?: string;
          };

          console.log('Keywords matching request:', { modelType, hasApiKey: !!apiKey });

          if (!jdText || !resumeData) {
            return Response.json({ error: '缺少必要参数：职位描述和简历数据' }, { status: 400 });
          }

          if (!apiKey) {
            return Response.json({ error: '缺少必要参数：请确保已配置 API Key' }, { status: 400 });
          }

          // 构建简历摘要
          const resumeSummary = {
            skills: resumeData.skillContent,
            experience: resumeData.experience?.map(e => ({
              position: e.position,
              company: e.company,
              details: e.details,
            })),
            projects: resumeData.projects?.map(p => ({
              name: p.name,
              description: p.description,
            })),
          };

          const prompt = `你是一位专业的招聘专家和简历分析师。请分析职位描述中的关键词，并与简历内容进行匹配。

职位描述：
${jdText}

简历内容：
${JSON.stringify(resumeSummary, null, 2)}

请严格按照以下JSON格式返回结果，不要包含任何其他内容：
{
  "totalKeywords": 关键词总数,
  "matchedKeywords": 匹配的关键词数量,
  "matchRate": 匹配率(0-100),
  "details": [
    {
      "keyword": {
        "keyword": "关键词名称",
        "type": "required/preferred/optional",
        "category": "skill/tool/methodology/domain",
        "frequency": 出现次数
      },
      "found": true/false,
      "importance": 1-10的重要性评分
    }
  ],
  "suggestions": [
    "具体的改进建议1",
    "具体的改进建议2"
  ]
}

分析要求：
1. 从职位描述中提取所有重要的关键词，包括：技术技能、工具、方法论、领域知识等
2. 将关键词分类为：required(必须)、preferred(优先)、optional(可选)
3. 检查每个关键词是否在简历中出现
4. 根据关键词的重要性和出现频率计算importance评分
5. 提供具体的改进建议，帮助提高匹配度
6. 提取至少10-20个关键词`;

          const modelConfig = AI_MODEL_CONFIGS[modelType as AIModelType];
          if (!modelConfig) {
            return Response.json({ error: `不支持的模型类型: ${modelType}` }, { status: 400 });
          }

          let parsedResult: KeywordMatchResult;

          if (modelType === "gemini") {
            const geminiModel = model || "gemini-flash-latest";
            try {
              const modelInstance = getGeminiModelInstance({
                apiKey,
                model: geminiModel,
                generationConfig: {
                  temperature: 0.3,
                  responseMimeType: "application/json",
                },
              });

              const result = await modelInstance.generateContent(prompt);
              const text = result.response.text() || "";

              const jsonMatch = text.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                parsedResult = JSON.parse(jsonMatch[0]);
                return Response.json(parsedResult);
              }

              throw new Error('无法解析AI返回的结果');
            } catch (geminiError) {
              console.error('Gemini error:', geminiError);
              return Response.json({
                error: `Gemini API 错误: ${formatGeminiErrorMessage(geminiError)}`
              }, { status: 500 });
            }
          }

          const apiUrl = modelConfig.url(apiEndpoint);
          console.log('Calling API:', apiUrl);

          const response = await fetch(apiUrl, {
            method: "POST",
            headers: modelConfig.headers(apiKey),
            body: JSON.stringify({
              model: modelConfig.requiresModelId ? (model || modelConfig.defaultModel) : modelConfig.defaultModel,
              response_format: { type: "json_object" },
              messages: [{ role: "user", content: prompt }],
              temperature: 0.3,
            })
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('API error:', response.status, errorData);
            return Response.json({
              error: `AI API 错误 (${response.status}): ${errorData.error?.message || '调用失败，请检查 API Key 是否正确'}`
            }, { status: response.status });
          }

          const data = await response.json();
          const content = data.choices?.[0]?.message?.content || '';

          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            parsedResult = JSON.parse(jsonMatch[0]);
            return Response.json(parsedResult);
          }

          throw new Error('无法解析AI返回的结果');
        } catch (error) {
          console.error('Keyword matching error:', error);
          return Response.json(
            { error: `服务器错误: ${error instanceof Error ? error.message : '未知错误'}` },
            { status: 500 }
          );
        }
      }
    }
  }
});
