import { createFileRoute } from "@tanstack/react-router";
import { formatGeminiErrorMessage, getGeminiModelInstance } from "@/lib/server/gemini";

const JSON_PARSE_LIMITS = {
  MAX_JSON_SIZE: 10 * 1024 * 1024,
  MAX_DEPTH: 20,
  MAX_STRING_LENGTH: 100 * 1024,
  MAX_ARRAY_LENGTH: 1000,
  MAX_OBJECT_KEYS: 500,
};

const PROTOTYPE_POLLUTION_KEYS = ['__proto__', 'prototype', 'constructor'];

function checkDepth(obj: unknown, currentDepth: number = 0): boolean {
  if (currentDepth > JSON_PARSE_LIMITS.MAX_DEPTH) {
    return false;
  }

  if (typeof obj !== 'object' || obj === null) {
    return true;
  }

  if (Array.isArray(obj)) {
    if (obj.length > JSON_PARSE_LIMITS.MAX_ARRAY_LENGTH) {
      return false;
    }
    return obj.every(item => checkDepth(item, currentDepth + 1));
  }

  const keys = Object.keys(obj);
  if (keys.length > JSON_PARSE_LIMITS.MAX_OBJECT_KEYS) {
    return false;
  }

  for (const key of keys) {
    if (PROTOTYPE_POLLUTION_KEYS.includes(key)) {
      return false;
    }
    if (!checkDepth((obj as Record<string, unknown>)[key], currentDepth + 1)) {
      return false;
    }
  }

  return true;
}

function sanitizeObject(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) {
    if (typeof obj === 'string' && obj.length > JSON_PARSE_LIMITS.MAX_STRING_LENGTH) {
      return obj.slice(0, JSON_PARSE_LIMITS.MAX_STRING_LENGTH);
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.slice(0, JSON_PARSE_LIMITS.MAX_ARRAY_LENGTH).map(sanitizeObject);
  }

  const sanitized: Record<string, unknown> = {};
  const keys = Object.keys(obj).slice(0, JSON_PARSE_LIMITS.MAX_OBJECT_KEYS);
  
  for (const key of keys) {
    if (PROTOTYPE_POLLUTION_KEYS.includes(key)) {
      continue;
    }
    sanitized[key] = sanitizeObject((obj as Record<string, unknown>)[key]);
  }

  return sanitized;
}

function safeJsonParse(text: string): { success: true; data: unknown } | { success: false; error: string } {
  if (!text || typeof text !== 'string') {
    return { success: false, error: '无效的 JSON 输入' };
  }

  if (text.length > JSON_PARSE_LIMITS.MAX_JSON_SIZE) {
    return { success: false, error: `JSON 大小超过限制（最大 ${JSON_PARSE_LIMITS.MAX_JSON_SIZE / 1024 / 1024}MB）` };
  }

  try {
    const parsed = JSON.parse(text);

    if (!checkDepth(parsed)) {
      return { success: false, error: `JSON 嵌套深度超过限制（最大 ${JSON_PARSE_LIMITS.MAX_DEPTH} 层）` };
    }

    const sanitized = sanitizeObject(parsed);

    return { success: true, data: sanitized };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { success: false, error: `JSON 语法错误: ${error.message}` };
    }
    return { success: false, error: 'JSON 解析失败' };
  }
}

const parseJsonPayload = (content: string): { success: true; data: unknown } | { success: false; error: string } => {
  const text = content.trim();
  
  const directParse = safeJsonParse(text);
  if (directParse.success) {
    return directParse;
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    const fencedParse = safeJsonParse(fenced[1].trim());
    if (fencedParse.success) {
      return fencedParse;
    }
  }

  const objectBlock = text.match(/\{[\s\S]*\}/);
  if (objectBlock?.[0]) {
    const blockParse = safeJsonParse(objectBlock[0]);
    if (blockParse.success) {
      return blockParse;
    }
  }

  return { success: false, error: '无法解析 JSON 内容' };
};

const extractBase64Payload = (value: string) => {
  const matched = value.match(/^data:(.*?);base64,(.*)$/);
  if (matched) {
    return {
      mimeType: matched[1] || "image/jpeg",
      data: matched[2] || "",
    };
  }

  return {
    mimeType: "image/jpeg",
    data: value,
  };
};

export const Route = createFileRoute("/api/resume-import")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { apiKey, model, content, images, locale } = body as {
            apiKey: string;
            model?: string;
            content?: string;
            images?: string[];
            locale?: string;
          };

          if (!apiKey || (!content && (!images || images.length === 0))) {
            return Response.json(
              { error: "Missing API key or resume content/images" },
              { status: 400 }
            );
          }

          const language = locale === "en" ? "English" : "Chinese";
          const geminiModel = model || "gemini-flash-latest";
          const imageParts = Array.isArray(images)
            ? images.map((image) => {
                const payload = extractBase64Payload(image);
                return {
                  inlineData: {
                    mimeType: payload.mimeType,
                    data: payload.data,
                  },
                };
              })
            : [];
          const modelInstance = getGeminiModelInstance({
            apiKey,
            model: geminiModel,
            systemInstruction: `你是一个专业的简历结构化助手。根据用户提供的简历内容，提取信息并只输出一个合法 JSON 对象。

输出约束：
1. 只允许输出 JSON，不要输出 Markdown，不要输出解释。
2. 如果某个字段不确定，使用空字符串或空数组。
3. 请使用 ${language} 输出内容文本。
4. description/details 字段输出字符串数组，每一项为一句可读内容。

JSON 结构：
{
  "title": "简历标题",
  "basic": {
    "name": "",
    "title": "",
    "email": "",
    "phone": "",
    "location": "",
    "employementStatus": "",
    "birthDate": ""
  },
  "education": [
    {
      "school": "",
      "major": "",
      "degree": "",
      "startDate": "",
      "endDate": "",
      "gpa": "",
      "description": ["", ""]
    }
  ],
  "experience": [
    {
      "company": "",
      "position": "",
      "date": "",
      "details": ["", ""]
    }
  ],
  "projects": [
    {
      "name": "",
      "role": "",
      "date": "",
      "description": ["", ""],
      "link": ""
    }
  ],
  "skills": ["", ""]
}`,
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          });

          const inputParts = [
            {
              text:
                content ||
                "请识别以下简历页面图片中的信息，并严格按 JSON 结构输出。",
            },
            ...imageParts,
          ];

          const result = await modelInstance.generateContent(inputParts);
          const aiContent = result.response.text();

          if (!aiContent || typeof aiContent !== "string") {
            return Response.json(
              { error: "AI did not return structured content" },
              { status: 500 }
            );
          }

          const parsedResult = parseJsonPayload(aiContent);
          if (!parsedResult.success) {
            return Response.json(
              { error: `JSON 解析失败: ${parsedResult.error}` },
              { status: 500 }
            );
          }

          return Response.json({ resume: parsedResult.data });
        } catch (error) {
          console.error("Error in resume import:", error);
          const status =
            typeof (error as any)?.status === "number"
              ? (error as any).status
              : 500;
          return Response.json(
            { error: formatGeminiErrorMessage(error) },
            { status }
          );
        }
      },
    },
  },
});
