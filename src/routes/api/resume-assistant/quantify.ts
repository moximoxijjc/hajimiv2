import { createFileRoute } from "@tanstack/react-router";
import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { formatGeminiErrorMessage, getGeminiModelInstance } from "@/lib/server/gemini";
import { QuantifiedAchievement, AchievementMetric } from "@/types/assistant";

export const Route = createFileRoute("/api/resume-assistant/quantify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { currentValue, metrics, context, modelType, apiKey, model, apiEndpoint } = body as {
            currentValue: string;
            metrics?: Array<{ type: string; value: string; context: string }>;
            context?: string;
            modelType: AIModelType;
            apiKey: string;
            model?: string;
            apiEndpoint?: string;
          };

          console.log('Quantify request:', { currentValue, modelType, hasApiKey: !!apiKey });

          if (!currentValue) {
            return Response.json({ error: '缺少必要参数：请输入需要量化的描述' }, { status: 400 });
          }

          if (!apiKey) {
            return Response.json({ error: '缺少必要参数：请确保已配置 API Key' }, { status: 400 });
          }

          const prompt = `你是一位专业的简历写作专家，擅长将模糊的工作描述转化为具有说服力的量化成就。

原始描述：
${currentValue}

${metrics && metrics.length > 0 ? `已有的量化数据：
${JSON.stringify(metrics, null, 2)}` : ''}

${context ? `背景信息：${context}` : ''}

请根据原始描述，生成专业、具体、有说服力的量化成就描述。

请严格按照以下JSON格式返回结果，不要包含任何其他内容：
{
  "original": "原始描述",
  "quantified": "量化后的完整描述（应该是一个完整、专业、有说服力的句子或段落）",
  "metrics": [
    {
      "type": "percentage/number/currency/time",
      "value": "具体数值",
      "context": "数值的背景或对比基准"
    }
  ],
  "impact": "这段量化描述对简历的整体影响和优势说明",
  "alternatives": [
    "备选描述1",
    "备选描述2"
  ]
}

量化要求：
1. 如果原始描述已经有具体数字，保留并优化表达方式
2. 如果没有数字，根据描述的上下文推测合理的量化指标
3. 量化指标应该包括：
   - 百分比提升（如：性能提升50%）
   - 绝对数值（如：处理100万条数据）
   - 成本节省（如：节省成本10万元）
   - 时间效率（如：响应时间从500ms降至100ms）
   - 规模指标（如：服务10万用户）
4. 使用强有力的动词开头（如：提升、优化、降低、节省、实现、达成）
5. 提供至少2个备选描述供用户选择
6. metrics数组应包含3-5个具体的量化指标`;

          const modelConfig = AI_MODEL_CONFIGS[modelType as AIModelType];
          if (!modelConfig) {
            return Response.json({ error: `不支持的模型类型: ${modelType}` }, { status: 400 });
          }

          let parsedResult: QuantifiedAchievement & { alternatives?: string[] };

          if (modelType === "gemini") {
            const geminiModel = model || "gemini-flash-latest";
            try {
              const modelInstance = getGeminiModelInstance({
                apiKey,
                model: geminiModel,
                generationConfig: {
                  temperature: 0.7,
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
              temperature: 0.7,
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
          console.error('Quantify error:', error);
          return Response.json(
            { error: `服务器错误: ${error instanceof Error ? error.message : '未知错误'}` },
            { status: 500 }
          );
        }
      }
    }
  }
});
