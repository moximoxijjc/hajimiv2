import { createFileRoute } from "@tanstack/react-router";
import { AIModelType } from "@/config/ai";
import { 
  QuestionItem,
  parseFiles, 
  callAI, 
  extractJSON,
  createErrorResponse,
  createSuccessResponse,
  classifyErrorToCode,
  RESUME_TYPE_NAMES,
} from "@/lib/server/resumeHelpers";
import { ApiErrorCode } from "@/types/api";

export const Route = createFileRoute("/api/analyze-resume-materials")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { 
            files, 
            prompt, 
            resumeType, 
            apiKey, 
            model, 
            modelType, 
            apiEndpoint,
            jobDescription,
          } = body as {
            files?: Array<{ name: string; type: string; content?: string }>;
            prompt?: string;
            resumeType: string;
            apiKey: string;
            model: string;
            modelType: AIModelType;
            apiEndpoint?: string;
            jobDescription?: string;
          };

          if (!apiKey) {
            return createErrorResponse(ApiErrorCode.MISSING_API_KEY);
          }

          console.log(`[分析API] 收到 ${files?.length || 0} 个文件`);

          const { parsedFiles, fileContents } = await parseFiles(files || []);
          console.log(`[分析API] 文件内容长度: ${fileContents.length}`);

          const systemPrompt = `你是一位简历信息分析专家。分析用户材料，识别已提取的信息和缺失的关键信息。

## 输出格式
返回 JSON 格式：
{
  "extractedInfo": {
    "name": "提取到的姓名或 null",
    "email": "提取到的邮箱或 null",
    "phone": "提取到的电话或 null",
    "skills": ["提取到的技能列表"],
    "companies": ["提取到的公司列表"],
    "schools": ["提取到的学校列表"],
    "projects": ["提取到的项目列表"]
  },
  "missingFields": ["缺失的字段列表"],
  "questions": [
    {
      "id": "question_1",
      "category": "基本信息",
      "question": "您的姓名是什么？",
      "placeholder": "请输入您的姓名",
      "required": true,
      "priority": "high",
      "hint": "请填写您的真实姓名，将显示在简历头部",
      "example": "张三"
    }
  ],
  "suggestions": ["建议补充的信息"]
}

## 规则
1. 只分析用户提供的材料，不要编造
2. questions 数组按优先级排序（high > medium > low），最多 8 个问题
3. 每个问题都要清晰、具体
4. hint 字段提供填写提示，帮助用户理解如何回答
5. example 字段提供一个具体的示例回答，用户可以参考或直接使用
6. required 为 true 的问题必须有 hint 和 example`;

          let userPrompt = '';
          
          if (fileContents) {
            userPrompt += `## 用户提供的材料\n\n${fileContents}\n\n`;
          } else {
            userPrompt += '用户未提供任何材料。\n\n';
          }
          
          userPrompt += `## 简历类型\n${RESUME_TYPE_NAMES[resumeType] || "通用简历"}\n\n`;
          
          if (jobDescription?.trim()) {
            userPrompt += `## 目标职位描述\n${jobDescription}\n\n`;
            userPrompt += "**重要**：请根据目标职位描述，优先询问与职位匹配相关的信息。\n\n";
          }
          
          if (prompt?.trim()) {
            userPrompt += `## 用户额外要求\n${prompt}\n\n`;
          }
          
          userPrompt += `请分析材料并返回 JSON 格式的分析结果。`;

          const generatedContent = await callAI(
            { apiKey, model, modelType, apiEndpoint },
            systemPrompt,
            userPrompt,
            { temperature: 0.3, maxTokens: 2048 }
          );

          const jsonStr = extractJSON(generatedContent);
          let analyzeResult;
          
          try {
            analyzeResult = JSON.parse(jsonStr);
          } catch (e) {
            console.error("Failed to parse analyze result:", e);
            analyzeResult = {
              extractedInfo: {},
              missingFields: ["姓名", "联系方式", "教育背景", "工作经历"],
              questions: generateDefaultQuestions(resumeType)
            };
          }

          if (!analyzeResult.questions?.length) {
            analyzeResult.questions = generateDefaultQuestions(resumeType);
          }

          console.log(`[分析API] 分析完成，生成了 ${analyzeResult.questions?.length || 0} 个问题`);

          return createSuccessResponse({
            extractedInfo: analyzeResult.extractedInfo,
            missingFields: analyzeResult.missingFields,
            questions: analyzeResult.questions,
            suggestions: analyzeResult.suggestions
          });

        } catch (error) {
          console.error("Analyze error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});

function generateDefaultQuestions(resumeType: string): QuestionItem[] {
  const baseQuestions: QuestionItem[] = [
    {
      id: "name",
      category: "基本信息",
      question: "您的姓名是什么？",
      placeholder: "请输入您的姓名",
      required: true,
      priority: "high",
      hint: "请填写您的真实姓名，将显示在简历头部",
      example: "张三"
    },
    {
      id: "phone",
      category: "联系方式",
      question: "您的手机号码是什么？",
      placeholder: "请输入手机号码",
      required: false,
      priority: "high",
      hint: "填写常用手机号，方便招聘方联系您",
      example: "13800138000"
    },
    {
      id: "email",
      category: "联系方式",
      question: "您的电子邮箱是什么？",
      placeholder: "请输入邮箱地址",
      required: false,
      priority: "high",
      hint: "建议使用专业邮箱，避免使用过于随意的邮箱名",
      example: "zhangsan@email.com"
    },
    {
      id: "location",
      category: "基本信息",
      question: "您目前所在的城市是？",
      placeholder: "请输入城市名称",
      required: false,
      priority: "medium",
      hint: "填写您目前居住的城市，有助于匹配本地职位",
      example: "北京"
    },
  ];

  const typeQuestions: Record<string, QuestionItem[]> = {
    work: [
      {
        id: "target_position",
        category: "求职意向",
        question: "您想应聘什么职位？",
        placeholder: "例如：前端工程师、产品经理",
        required: true,
        priority: "high",
        hint: "明确您的目标职位，有助于突出相关经验",
        example: "高级前端工程师"
      },
      {
        id: "work_years",
        category: "工作经验",
        question: "您有多少年工作经验？",
        placeholder: "请输入工作年限",
        required: false,
        priority: "high",
        hint: "填写实际工作年限，应届生可填实习时长",
        example: "5年"
      },
    ],
    graduate: [
      {
        id: "target_school",
        category: "考研意向",
        question: "您想报考哪所学校/专业？",
        placeholder: "请输入目标院校和专业",
        required: true,
        priority: "high",
        hint: "填写您的目标院校和专业方向",
        example: "清华大学计算机科学与技术专业"
      },
    ],
    intern: [
      {
        id: "target_position",
        category: "实习意向",
        question: "您想申请什么实习岗位？",
        placeholder: "例如：软件开发实习生",
        required: true,
        priority: "high",
        hint: "明确您的实习岗位意向",
        example: "前端开发实习生"
      },
    ],
    academic: [
      {
        id: "research_field",
        category: "研究领域",
        question: "您的主要研究领域是什么？",
        placeholder: "请输入研究领域",
        required: true,
        priority: "high",
        hint: "填写您的研究方向或学术兴趣",
        example: "人工智能、机器学习"
      },
    ],
    startup: [
      {
        id: "startup_field",
        category: "创业方向",
        question: "您的创业领域/项目是什么？",
        placeholder: "请描述您的创业项目",
        required: true,
        priority: "high",
        hint: "简要描述您的创业项目或领域",
        example: "企业级SaaS服务、在线教育平台"
      },
    ],
  };

  return [...baseQuestions, ...(typeQuestions[resumeType] || [])];
}
