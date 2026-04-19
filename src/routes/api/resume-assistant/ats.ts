import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatGeminiErrorMessage, getGeminiModelInstance } from "@/lib/server/gemini";
import { ResumeData } from "@/types/resume";
import { ATSCheckResult, ATSIssue } from "@/types/assistant";

export const Route = createFileRoute("/api/resume-assistant/ats")({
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

          console.log('ATS check request:', { modelType, hasApiKey: !!apiKey });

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
              startDate: e.startDate,
              endDate: e.endDate,
            })),
            experience: resumeData.experience?.map(e => ({
              company: e.company,
              position: e.position,
              details: e.details,
              startDate: e.startDate,
              endDate: e.endDate,
            })),
            projects: resumeData.projects?.map(p => ({
              name: p.name,
              description: p.description,
              link: p.link,
            })),
            skills: resumeData.skillContent,
            globalSettings: resumeData.globalSettings,
          };

          const prompt = `你是一位ATS(Applicant Tracking System)系统专家和简历优化顾问。请对以下简历进行全面的ATS兼容性检测。

简历数据：
${JSON.stringify(resumeSummary, null, 2)}

请严格按照以下JSON格式返回结果，不要包含任何其他内容：
{
  "overallScore": 0-100的综合评分,
  "issues": [
    {
      "id": "唯一标识符",
      "severity": "error/warning/info",
      "category": "content/format/keyword/structure",
      "title": "问题标题",
      "description": "详细问题描述",
      "location": "问题所在位置",
      "fix": "修复建议"
    }
  ],
  "warnings": [
    "警告信息1",
    "警告信息2"
  ],
  "suggestions": [
    "优化建议1",
    "优化建议2"
  ],
  "parsingTest": {
    "success": true/false,
    "extractedText": "模拟提取的文本内容",
    "missingElements": ["缺失元素1", "缺失元素2"]
  }
}

检测要求：
1. 内容检测：
   - 检查基本信息完整性（姓名、联系方式等）
   - 检查工作经历和教育背景的完整性
   - 检查技能关键词是否充分

2. 格式检测：
   - 检查是否有ATS难以解析的元素（如图片、复杂表格等）
   - 检查日期格式是否规范
   - 检查文本是否清晰可读

3. 关键词检测：
   - 识别简历中的行业关键词
   - 检查关键词密度是否合理
   - 建议补充的关键词

4. 结构检测：
   - 检查简历结构是否清晰
   - 检查各部分是否易于识别
   - 检查信息层次是否合理

5. 模拟ATS解析测试，评估简历被ATS系统正确解析的可能性`;

          const modelConfig = AI_MODEL_CONFIGS[modelType as AIModelType];
          if (!modelConfig) {
            return Response.json({ error: `不支持的模型类型: ${modelType}` }, { status: 400 });
          }

          let parsedResult: ATSCheckResult;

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
          console.error('ATS check error:', error);
          return Response.json(
            { error: `服务器错误: ${error instanceof Error ? error.message : '未知错误'}` },
            { status: 500 }
          );
        }
      }
    }
  }
});
