import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatGeminiErrorMessage, getGeminiModelInstance } from "@/lib/server/gemini";
import { ResumeData } from "@/types/resume";
import { HealthScore, Recommendation } from "@/types/assistant";

export const Route = createFileRoute("/api/resume-assistant/health")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { resumeData, modelType, apiKey, model, apiEndpoint } = body as {
            resumeData: ResumeData;
            modelType: AIModelType;
            apiKey: string;
            model?: string;
            apiEndpoint?: string;
          };

          console.log('Health analysis request:', { modelType, hasApiKey: !!apiKey });

          if (!resumeData) {
            return Response.json({ error: '缺少简历数据' }, { status: 400 });
          }

          if (!apiKey) {
            return Response.json({ error: '缺少必要参数：请确保已配置 API Key' }, { status: 400 });
          }

          // 构建简历摘要
          const resumeSummary = {
            basic: resumeData.basic,
            education: resumeData.education?.map(e => ({
              school: e.school,
              degree: e.degree,
              major: e.major,
            })),
            experience: resumeData.experience?.map(e => ({
              company: e.company,
              position: e.position,
              details: e.details,
            })),
            projects: resumeData.projects?.map(p => ({
              name: p.name,
              description: p.description,
            })),
            skills: resumeData.skillContent,
          };

          const prompt = `你是一位专业的简历顾问和招聘专家。请对以下简历进行全面、专业的健康度分析。

简历数据：
${JSON.stringify(resumeSummary, null, 2)}

请从以下四个维度进行分析，并严格按照以下JSON格式返回结果，不要包含任何其他内容：
{
  "overall": 0-100的综合评分,
  "dimensions": {
    "content": {
      "score": 0-100,
      "label": "优秀/良好/需改进",
      "details": {
        "completeness": 0-100,
        "relevance": 0-100,
        "clarity": 0-100
      }
    },
    "structure": {
      "score": 0-100,
      "label": "优秀/良好/需改进",
      "details": {
        "organization": 0-100,
        "formatting": 0-100,
        "readability": 0-100
      }
    },
    "impact": {
      "score": 0-100,
      "label": "优秀/良好/需改进",
      "details": {
        "quantification": 0-100,
        "actionVerbs": 0-100,
        "achievements": 0-100
      }
    },
    "ats": {
      "score": 0-100,
      "label": "优秀/良好/需改进",
      "details": {
        "keywordMatch": 0-100,
        "formatting": 0-100,
        "parsing": 0-100
      }
    }
  },
  "recommendations": [
    {
      "id": "唯一标识符",
      "category": "content/structure/impact/ats",
      "priority": "high/medium/low",
      "title": "建议标题",
      "description": "详细描述",
      "autoFixAvailable": false
    }
  ]
}

分析要求：
1. content维度：评估内容完整性、与目标职位的相关性、表达清晰度
2. structure维度：评估简历组织结构、格式规范、可读性
3. impact维度：评估量化数据使用、动词使用、成就展示
4. ats维度：评估ATS系统兼容性、关键词匹配、解析友好度
5. recommendations：提供3-5条具体的改进建议，按优先级排序`;

          const modelConfig = AI_MODEL_CONFIGS[modelType as AIModelType];
          if (!modelConfig) {
            return Response.json({ error: `不支持的模型类型: ${modelType}` }, { status: 400 });
          }

          let parsedResult: HealthScore;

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
          console.error('Health analysis error:', error);
          return Response.json(
            { error: `服务器错误: ${error instanceof Error ? error.message : '未知错误'}` },
            { status: 500 }
          );
        }
      }
    }
  }
});
