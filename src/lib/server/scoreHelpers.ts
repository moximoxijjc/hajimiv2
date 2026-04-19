import { AIModelType } from "@/config/ai";
import { callAI, extractJSON } from "@/lib/server/resumeHelpers";
import type {
  ResumeDataInput,
  DimensionScore,
  Suggestion,
  DimensionResult,
  ScoreResult,
  ResumeDataInputSkills,
} from "@/types/resume";

export type {
  ResumeDataInput,
  DimensionScore,
  Suggestion,
  DimensionResult,
  ScoreResult,
};

export function calculateCompletenessScore(resume: ResumeDataInput): DimensionScore {
  const suggestions: Suggestion[] = [];
  const details: string[] = [];
  let score = 0;
  const weights: Record<string, number> = {
    basicName: 15,
    basicEmail: 10,
    basicPhone: 10,
    basicLocation: 5,
    basicSummary: 10,
    education: 15,
    experience: 20,
    skills: 10,
    projects: 5,
  };

  if (resume.basic?.name?.trim()) {
    score += weights.basicName;
    details.push("✓ 姓名已填写");
  } else {
    suggestions.push({
      category: "completeness",
      priority: 10,
      content: "请填写姓名",
      field: "basic.name",
    });
  }

  if (resume.basic?.email?.trim()) {
    score += weights.basicEmail;
    details.push("✓ 邮箱已填写");
  } else {
    suggestions.push({
      category: "completeness",
      priority: 9,
      content: "请填写邮箱地址",
      field: "basic.email",
    });
  }

  if (resume.basic?.phone?.trim()) {
    score += weights.basicPhone;
    details.push("✓ 电话已填写");
  } else {
    suggestions.push({
      category: "completeness",
      priority: 9,
      content: "请填写联系电话",
      field: "basic.phone",
    });
  }

  if (resume.basic?.location?.trim()) {
    score += weights.basicLocation;
    details.push("✓ 居住地已填写");
  } else {
    suggestions.push({
      category: "completeness",
      priority: 5,
      content: "建议填写居住城市",
      field: "basic.location",
    });
  }

  if (resume.basic?.summary?.trim() && resume.basic.summary.length >= 50) {
    score += weights.basicSummary;
    details.push("✓ 个人简介已填写");
  } else {
    suggestions.push({
      category: "completeness",
      priority: 7,
      content: "建议补充个人简介（至少50字）",
      field: "basic.summary",
    });
  }

  if (resume.education && resume.education.length > 0) {
    const hasValidEducation = resume.education.some(
      (edu) => edu.school?.trim() && edu.major?.trim() && edu.degree?.trim()
    );
    if (hasValidEducation) {
      score += weights.education;
      details.push(`✓ 教育背景已填写（${resume.education.length}条）`);
    } else {
      suggestions.push({
        category: "completeness",
        priority: 8,
        content: "教育背景信息不完整，请补充学校、专业和学历",
        field: "education",
      });
    }
  } else {
    suggestions.push({
      category: "completeness",
      priority: 8,
      content: "请添加教育背景",
      field: "education",
    });
  }

  if (resume.experience && resume.experience.length > 0) {
    const hasValidExperience = resume.experience.some(
      (exp) => exp.company?.trim() && exp.position?.trim()
    );
    if (hasValidExperience) {
      score += weights.experience;
      details.push(`✓ 工作经历已填写（${resume.experience.length}条）`);
    } else {
      suggestions.push({
        category: "completeness",
        priority: 8,
        content: "工作经历信息不完整，请补充公司和职位",
        field: "experience",
      });
    }
  } else {
    suggestions.push({
      category: "completeness",
      priority: 8,
      content: "请添加工作经历",
      field: "experience",
    });
  }

  if (resume.skills) {
    const skillsArray = getSkillsArray(resume.skills);
    if (skillsArray.length >= 3) {
      score += weights.skills;
      details.push(`✓ 技能已填写（${skillsArray.length}项）`);
    } else {
      suggestions.push({
        category: "completeness",
        priority: 6,
        content: "建议补充更多专业技能（至少3项）",
        field: "skills",
      });
    }
  } else {
    suggestions.push({
      category: "completeness",
      priority: 6,
      content: "请添加专业技能",
      field: "skills",
    });
  }

  if (resume.projects && resume.projects.length > 0) {
    score += weights.projects;
    details.push(`✓ 项目经验已填写（${resume.projects.length}条）`);
  }

  return { score: Math.min(100, score), suggestions, details };
}

export async function calculateProfessionalismScore(
  resume: ResumeDataInput,
  aiConfig: { apiKey: string; model: string; modelType: AIModelType; apiEndpoint?: string }
): Promise<DimensionScore> {
  const suggestions: Suggestion[] = [];
  const details: string[] = [];
  let score = 50;

  const hasQuantitativeData = checkQuantitativeData(resume);
  if (hasQuantitativeData.count > 0) {
    score += Math.min(25, hasQuantitativeData.count * 5);
    details.push(`✓ 包含${hasQuantitativeData.count}处量化数据`);
  } else {
    suggestions.push({
      category: "professionalism",
      priority: 8,
      content: "建议添加量化数据，如业绩增长百分比、管理团队人数等",
    });
  }

  const descriptionQuality = checkDescriptionQuality(resume);
  score += descriptionQuality.bonus;
  details.push(...descriptionQuality.details);

  if (descriptionQuality.issues.length > 0) {
    suggestions.push(
      ...descriptionQuality.issues.map((issue) => ({
        category: "professionalism" as const,
        priority: 6,
        content: issue,
      }))
    );
  }

  try {
    const aiScore = await getAIProfessionalismScore(resume, aiConfig);
    if (aiScore > 0) {
      score = Math.round((score + aiScore) / 2);
      details.push("✓ AI评估专业表达良好");
    }
  } catch (error) {
    console.log("[API] AI专业性评估失败，使用基础评分");
  }

  return { score: Math.min(100, Math.max(0, score)), suggestions, details };
}

export function calculateMatchScore(
  resume: ResumeDataInput,
  jobDescription?: string,
  jdKeywords?: string[]
): DimensionScore {
  const suggestions: Suggestion[] = [];
  const details: string[] = [];

  if (!jobDescription && (!jdKeywords || jdKeywords.length === 0)) {
    details.push("未提供职位描述，跳过匹配度评分");
    return { score: 70, suggestions: [], details };
  }

  const keywords = jdKeywords || extractKeywordsFromJD(jobDescription || "");
  if (keywords.length === 0) {
    return { score: 70, suggestions: [], details: ["无法提取职位关键词"] };
  }

  const resumeText = extractResumeText(resume).toLowerCase();
  let matchCount = 0;
  const matchedKeywords: string[] = [];
  const unmatchedKeywords: string[] = [];

  keywords.forEach((keyword) => {
    if (resumeText.includes(keyword.toLowerCase())) {
      matchCount++;
      matchedKeywords.push(keyword);
    } else {
      unmatchedKeywords.push(keyword);
    }
  });

  const matchRatio = matchCount / keywords.length;
  const score = Math.round(matchRatio * 100);

  details.push(`关键词匹配: ${matchCount}/${keywords.length} (${Math.round(matchRatio * 100)}%)`);

  if (matchedKeywords.length > 0) {
    details.push(`✓ 已匹配: ${matchedKeywords.slice(0, 5).join(", ")}${matchedKeywords.length > 5 ? "..." : ""}`);
  }

  if (unmatchedKeywords.length > 0) {
    suggestions.push({
      category: "match",
      priority: 7,
      content: `建议在简历中体现以下关键词: ${unmatchedKeywords.slice(0, 5).join(", ")}`,
    });
  }

  if (matchRatio < 0.5) {
    suggestions.push({
      category: "match",
      priority: 9,
      content: "简历与目标职位匹配度较低，建议根据JD调整简历内容",
    });
  }

  return { score, suggestions, details };
}

export function getScoreGrade(score: number): string {
  if (score >= 90) return "优秀";
  if (score >= 80) return "良好";
  if (score >= 70) return "中等";
  if (score >= 60) return "及格";
  return "待改进";
}

export function generateSummary(
  total: number,
  completeness: DimensionScore,
  professionalism: DimensionScore,
  match: DimensionScore
): string {
  const grade = getScoreGrade(total);
  let summary = `简历质量评分：${grade}（${total}分）。`;

  if (completeness.score >= 80) {
    summary += "基本信息完整，";
  } else {
    summary += "基本信息有待完善，";
  }

  if (professionalism.score >= 80) {
    summary += "专业表达优秀";
  } else if (professionalism.score >= 60) {
    summary += "专业表达良好";
  } else {
    summary += "专业表达需要改进";
  }

  if (match.score >= 80) {
    summary += "，与目标职位高度匹配。";
  } else if (match.score >= 60) {
    summary += "，与目标职位基本匹配。";
  } else {
    summary += "，建议根据目标职位优化内容。";
  }

  return summary;
}

export function calculateScore(
  resume: ResumeDataInput,
  aiConfig: { apiKey: string; model: string; modelType: AIModelType; apiEndpoint?: string },
  jobDescription?: string,
  jdKeywords?: string[]
): Promise<ScoreResult> {
  return calculateScoreAsync(resume, aiConfig, jobDescription, jdKeywords);
}

async function calculateScoreAsync(
  resume: ResumeDataInput,
  aiConfig: { apiKey: string; model: string; modelType: AIModelType; apiEndpoint?: string },
  jobDescription?: string,
  jdKeywords?: string[]
): Promise<ScoreResult> {
  const completenessScore = calculateCompletenessScore(resume);
  const professionalismScore = await calculateProfessionalismScore(resume, aiConfig);
  const matchScore = calculateMatchScore(resume, jobDescription, jdKeywords);

  const totalScore = Math.round(
    completenessScore.score * 0.3 +
    professionalismScore.score * 0.4 +
    matchScore.score * 0.3
  );

  const allSuggestions = [
    ...completenessScore.suggestions,
    ...professionalismScore.suggestions,
    ...matchScore.suggestions,
  ].sort((a, b) => b.priority - a.priority);

  return {
    totalScore,
    dimensions: {
      completeness: {
        score: completenessScore.score,
        maxScore: 100,
        label: "完整性",
        description: "基本信息、教育、工作经历是否完整",
        details: completenessScore.details,
      },
      professionalism: {
        score: professionalismScore.score,
        maxScore: 100,
        label: "专业性",
        description: "描述是否专业、是否有量化成果",
        details: professionalismScore.details,
      },
      match: {
        score: matchScore.score,
        maxScore: 100,
        label: "匹配度",
        description: "与目标职位关键词匹配程度",
        details: matchScore.details,
      },
    },
    suggestions: allSuggestions.slice(0, 10),
    grade: getScoreGrade(totalScore),
    summary: generateSummary(totalScore, completenessScore, professionalismScore, matchScore),
  };
}

function checkQuantitativeData(resume: ResumeDataInput): { count: number } {
  let count = 0;
  const patterns = [
    /\d+(\.\d+)?\s*%/g,
    /\d+(\.\d+)?\s*(万|亿|千|百)/g,
    /\d+\s*(人|个|名|位|次|项|件|套|台|款)/g,
    /(提升|增长|提高|增加|节省|降低|减少)\s*\d+/g,
    /\d+\s*(万|千)?(元|美元|EUR)/g,
  ];

  const allText = extractResumeText(resume);

  patterns.forEach((pattern) => {
    const matches = allText.match(pattern);
    if (matches) {
      count += matches.length;
    }
  });

  return { count };
}

function checkDescriptionQuality(resume: ResumeDataInput): {
  bonus: number;
  details: string[];
  issues: string[];
} {
  let bonus = 0;
  const details: string[] = [];
  const issues: string[] = [];

  const actionVerbs = [
    "负责", "主导", "带领", "开发", "设计", "实现", "优化", "管理",
    "协调", "完成", "创建", "建立", "改进", "提升", "推动", "策划",
    "组织", "分析", "解决", "构建", "部署", "维护", "测试", "培训",
  ];

  const weakPhrases = [
    "参与", "协助", "了解", "熟悉", "学习", "负责日常工作",
    "参与项目开发", "完成领导交办", "日常工作",
  ];

  if (resume.experience) {
    let actionVerbCount = 0;
    let weakPhraseCount = 0;

    resume.experience.forEach((exp) => {
      const desc = exp.description || exp.details || [];
      const descText = Array.isArray(desc) ? desc.join(" ") : desc;

      actionVerbs.forEach((verb) => {
        if (descText.includes(verb)) actionVerbCount++;
      });

      weakPhrases.forEach((phrase) => {
        if (descText.includes(phrase)) weakPhraseCount++;
      });
    });

    if (actionVerbCount >= 3) {
      bonus += 10;
      details.push("✓ 工作经历使用了专业的行为动词");
    }

    if (weakPhraseCount > 2) {
      issues.push("工作经历中存在较弱的表述，建议使用更具体的描述");
    }
  }

  if (resume.projects) {
    const hasTechStack = resume.projects.some(
      (p) => p.technologies && p.technologies.length > 0
    );
    if (hasTechStack) {
      bonus += 5;
      details.push("✓ 项目经验包含技术栈信息");
    }
  }

  if (resume.basic?.summary) {
    if (resume.basic.summary.length >= 100) {
      bonus += 5;
      details.push("✓ 个人简介内容充实");
    } else if (resume.basic.summary.length < 30) {
      issues.push("个人简介过于简短，建议补充更多内容");
    }
  }

  return { bonus, details, issues };
}

async function getAIProfessionalismScore(
  resume: ResumeDataInput,
  aiConfig: { apiKey: string; model: string; modelType: AIModelType; apiEndpoint?: string }
): Promise<number> {
  const systemPrompt = `你是一位资深HR和简历评审专家。请评估简历的专业性，返回0-100的分数。

评分标准：
- 语言表达是否专业、简洁
- 描述是否具体、有说服力
- 是否有明确的成果和贡献
- 整体结构是否清晰

只返回JSON格式：{"score": 分数, "reason": "简短评价"}`;

  const resumeText = extractResumeText(resume);
  const userPrompt = `请评估以下简历的专业性（0-100分）：

${resumeText.slice(0, 2000)}

只返回JSON格式评分结果。`;

  try {
    const response = await callAI(aiConfig, systemPrompt, userPrompt, {
      temperature: 0.3,
      maxTokens: 256,
    });

    const jsonStr = extractJSON(response);
    const result = JSON.parse(jsonStr);
    return typeof result.score === "number" ? result.score : 0;
  } catch {
    return 0;
  }
}

function extractKeywordsFromJD(jd: string): string[] {
  const keywords: string[] = [];

  const techPatterns = [
    /[A-Z][a-zA-Z]+(?:\.js|\.ts|\.py|\.go|\.java)?/g,
    /[A-Z]{2,}/g,
  ];

  techPatterns.forEach((pattern) => {
    const matches = jd.match(pattern);
    if (matches) {
      keywords.push(...matches.filter((m) => m.length >= 2 && m.length <= 20));
    }
  });

  const skillKeywords = [
    "前端", "后端", "全栈", "移动端", "iOS", "Android", "React", "Vue",
    "Angular", "Node", "Python", "Java", "Go", "TypeScript", "JavaScript",
    "数据库", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Docker", "Kubernetes",
    "AWS", "Azure", "GCP", "CI/CD", "敏捷", "Scrum", "DevOps", "微服务",
    "架构", "算法", "机器学习", "深度学习", "AI", "大数据", "云计算",
  ];

  skillKeywords.forEach((skill) => {
    if (jd.toLowerCase().includes(skill.toLowerCase())) {
      keywords.push(skill);
    }
  });

  return Array.from(new Set(keywords)).slice(0, 15);
}

function extractResumeText(resume: ResumeDataInput): string {
  const parts: string[] = [];

  if (resume.basic) {
    parts.push(resume.basic.summary || "");
  }

  if (resume.experience) {
    resume.experience.forEach((exp) => {
      parts.push(exp.company || "");
      parts.push(exp.position || "");
      const desc = exp.description || exp.details;
      if (Array.isArray(desc)) {
        parts.push(...desc);
      } else if (desc) {
        parts.push(desc);
      }
      if (exp.achievements) parts.push(...exp.achievements);
      if (exp.technologies) parts.push(...exp.technologies);
    });
  }

  if (resume.projects) {
    resume.projects.forEach((proj) => {
      parts.push(proj.name || "");
      parts.push(proj.role || "");
      const desc = proj.description;
      if (Array.isArray(desc)) {
        parts.push(...desc);
      } else if (desc) {
        parts.push(desc);
      }
      if (proj.highlights) parts.push(...proj.highlights);
      if (proj.technologies) parts.push(...proj.technologies);
    });
  }

  if (resume.skills) {
    const skillsArray = getSkillsArray(resume.skills);
    parts.push(...skillsArray);
  }

  if (resume.education) {
    resume.education.forEach((edu) => {
      parts.push(edu.school || "");
      parts.push(edu.major || "");
      parts.push(edu.degree || "");
    });
  }

  return parts.filter(Boolean).join(" ");
}

function getSkillsArray(skills: ResumeDataInput["skills"]): string[] {
  if (!skills) return [];
  if (typeof skills === "string") {
    return skills.split(/[,，、\n]/).map((s) => s.trim()).filter(Boolean);
  }
  if (Array.isArray(skills)) {
    return skills.filter((s) => typeof s === "string").map((s) => s.trim()).filter(Boolean);
  }
  return [
    ...(skills.technical || []),
    ...(skills.tools || []),
    ...(skills.languages || []),
    ...(skills.certificates || []),
    ...(skills.other || []),
  ].filter(Boolean);
}
