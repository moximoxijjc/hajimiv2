import { createFileRoute } from "@tanstack/react-router";
import { AIModelType } from "@/config/ai";
import {
  callAI,
  createErrorResponse,
  createSuccessResponse,
  classifyErrorToCode,
} from "@/lib/server/resumeHelpers";
import { ApiErrorCode } from "@/types/api";

export const Route = createFileRoute("/api/generate-cover-letter")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const {
            resumeData,
            jobDescription,
            apiKey,
            model,
            modelType,
            apiEndpoint,
            tone,
          } = body as {
            resumeData: {
              basic?: {
                name?: string;
                email?: string;
                phone?: string;
                location?: string;
                summary?: string;
              };
              education?: Array<{
                school?: string;
                major?: string;
                degree?: string;
                startDate?: string;
                endDate?: string;
              }>;
              experience?: Array<{
                company?: string;
                position?: string;
                startDate?: string;
                endDate?: string;
                description?: string[] | string;
                details?: string[] | string;
                achievements?: string[];
              }>;
              projects?: Array<{
                name?: string;
                role?: string;
                description?: string[] | string;
                highlights?: string[];
              }>;
              skills?: {
                technical?: string[];
                tools?: string[];
                languages?: string[];
                certificates?: string[];
                other?: string[];
              } | string | string[];
            };
            jobDescription: string;
            apiKey: string;
            model: string;
            modelType: AIModelType;
            apiEndpoint?: string;
            tone?: "professional" | "enthusiastic" | "confident";
          };

          if (!apiKey) {
            return createErrorResponse(ApiErrorCode.MISSING_API_KEY);
          }

          if (!resumeData) {
            return createErrorResponse(ApiErrorCode.MISSING_RESUME_DATA);
          }

          if (!jobDescription?.trim()) {
            return createErrorResponse(ApiErrorCode.MISSING_CONTENT, "缺少职位描述");
          }

          const toneSettings = {
            professional: {
              name: "专业严谨",
              style: "正式商务语言，措辞得体，展现专业素养",
              emphasis: "专业能力、工作经验、职业发展",
            },
            enthusiastic: {
              name: "热情积极",
              style: "充满热情和活力，展现对职位的强烈兴趣",
              emphasis: "学习能力、成长潜力、团队协作",
            },
            confident: {
              name: "自信坚定",
              style: "自信但不自负，强调成就和贡献",
              emphasis: "业绩成果、领导能力、解决问题",
            },
          };

          const currentTone = toneSettings[tone || "professional"];

          const systemPrompt = `你是一位资深的求职顾问和职业规划专家，拥有15年的HR和招聘经验。你擅长撰写专业、有说服力的求职信，帮助求职者脱颖而出。

## 核心原则

### 1. 内容构建原则
- **精准匹配**：将候选人经历与职位要求精准对接
- **亮点突出**：强调与目标职位最相关的技能和成就
- **真实可信**：所有内容必须基于简历真实信息，不编造
- **逻辑清晰**：结构分明，层次递进，易于阅读

### 2. 写作风格
- 使用${currentTone.style}
- 重点突出${currentTone.emphasis}
- 语言简洁有力，避免空洞表述
- 段落分明，每段聚焦一个主题

### 3. 结构要求
求职信应包含以下四个核心部分：

**第一部分：自我介绍（约150字）**
- 简洁介绍个人背景和当前状态
- 说明申请的职位和获知渠道
- 用一句话概括核心优势

**第二部分：能力匹配（约300字）**
- 提取职位描述中的核心要求
- 对应展示相关的技能和经验
- 用具体案例和数据支撑能力
- 突出2-3个最匹配的亮点

**第三部分：求职动机（约150字）**
- 表达对公司和职位的了解
- 说明选择该职位的原因
- 展望职业发展与公司发展的契合

**第四部分：结尾（约50字）**
- 表达面试意愿
- 感谢阅读
- 署名

## 当前任务
根据候选人简历和目标职位描述，生成一封${currentTone.name}风格的求职信。

## 返回JSON格式

\`\`\`json
{
  "subject": "求职信标题（应聘XX职位-姓名）",
  "greeting": "尊敬的招聘负责人：",
  "introduction": "自我介绍段落内容...",
  "qualification": "能力匹配段落内容...",
  "motivation": "求职动机段落内容...",
  "closing": "结尾段落内容...",
  "signature": "此致\\n敬礼！\\n\\n[姓名]\\n[日期]",
  "fullContent": "完整的求职信全文（可直接使用）",
  "highlights": ["核心亮点1", "核心亮点2", "核心亮点3"],
  "matchScore": 85
}
\`\`\`

## 质量检查清单
生成前请确认：
- [ ] 所有信息都来自简历真实内容
- [ ] 能力匹配部分有具体案例支撑
- [ ] 语言风格符合设定
- [ ] 结构完整，逻辑清晰
- [ ] 没有错别字和语病`;

          const formatSkills = (skills: typeof resumeData.skills) => {
            if (!skills) return "";
            if (typeof skills === "string") return skills;
            if (Array.isArray(skills)) return skills.join("、");
            const allSkills = [
              ...(skills.technical || []),
              ...(skills.tools || []),
              ...(skills.languages || []),
              ...(skills.certificates || []),
              ...(skills.other || []),
            ];
            return allSkills.filter(Boolean).join("、");
          };

          const formatExperience = (exp: NonNullable<typeof resumeData.experience>[0]) => {
            const desc = Array.isArray(exp.description) 
              ? exp.description.join("；") 
              : exp.description || "";
            const details = Array.isArray(exp.details)
              ? exp.details.join("；")
              : exp.details || "";
            const achievements = exp.achievements?.join("；") || "";
            return `${exp.company} - ${exp.position} (${exp.startDate} ~ ${exp.endDate || "至今"}): ${desc || details}${achievements ? "；主要成就：" + achievements : ""}`;
          };

          const formatProject = (proj: NonNullable<typeof resumeData.projects>[0]) => {
            const desc = Array.isArray(proj.description)
              ? proj.description.join("；")
              : proj.description || "";
            const highlights = proj.highlights?.join("；") || "";
            return `${proj.name}${proj.role ? ` - ${proj.role}` : ""}: ${desc}${highlights ? "；" + highlights : ""}`;
          };

          const formatEducation = (edu: NonNullable<typeof resumeData.education>[0]) => {
            return `${edu.school} - ${edu.major} (${edu.degree}) (${edu.startDate} ~ ${edu.endDate})`;
          };

          let userPrompt = `## 候选人简历信息

### 基本信息
- 姓名：${resumeData.basic?.name || "未提供"}
- 邮箱：${resumeData.basic?.email || "未提供"}
- 电话：${resumeData.basic?.phone || "未提供"}
- 所在地：${resumeData.basic?.location || "未提供"}
${resumeData.basic?.summary ? `- 个人简介：${resumeData.basic.summary}` : ""}

### 教育背景
${resumeData.education?.map(formatEducation).join("\n") || "未提供"}

### 工作经历
${resumeData.experience?.map(formatExperience).join("\n\n") || "未提供"}

### 项目经验
${resumeData.projects?.map(formatProject).join("\n\n") || "未提供"}

### 专业技能
${formatSkills(resumeData.skills) || "未提供"}

---

## 目标职位描述

${jobDescription}

---

请根据以上简历信息和职位描述，生成一封${currentTone.name}风格的求职信。确保：
1. 精准匹配职位要求和候选人经历
2. 突出候选人的核心优势和亮点
3. 语言风格符合设定
4. 内容真实，不编造信息`;

          const generatedContent = await callAI(
            { apiKey, model, modelType, apiEndpoint },
            systemPrompt,
            userPrompt,
            { temperature: 0.7, maxTokens: 4096 }
          );

          const jsonMatch = generatedContent.match(/```json\s*([\s\S]*?)\s*```/);
          let coverLetterData;
          
          if (jsonMatch) {
            try {
              coverLetterData = JSON.parse(jsonMatch[1]);
            } catch (e) {
              console.error("[API] JSON 解析失败:", e);
              coverLetterData = {
                fullContent: generatedContent,
                subject: `应聘职位 - ${resumeData.basic?.name || "求职者"}`,
              };
            }
          } else {
            try {
              coverLetterData = JSON.parse(generatedContent);
            } catch (e) {
              coverLetterData = {
                fullContent: generatedContent,
                subject: `应聘职位 - ${resumeData.basic?.name || "求职者"}`,
              };
            }
          }

          console.log(`[API] 求职信生成完成`);

          return createSuccessResponse({
            coverLetter: coverLetterData,
            tone: currentTone.name,
          });

        } catch (error) {
          console.error("Generate cover letter API error:", error);
          const errorCode = classifyErrorToCode(error);
          const message = error instanceof Error ? error.message : undefined;
          return createErrorResponse(errorCode, message, undefined, 500);
        }
      },
    },
  },
});
