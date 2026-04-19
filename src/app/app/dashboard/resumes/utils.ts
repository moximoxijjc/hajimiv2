import { generateUUID } from "@/utils/uuid";
import { initialResumeState } from "@/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "@/config";

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export const toString = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export const toStringArray = (value: unknown) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => toString(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(Boolean);
  }

  return [] as string[];
};

export const toListHtml = (value: unknown) => {
  const items = toStringArray(value);
  if (items.length === 0) return "";
  return `<ul class="custom-list">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
};

export const extractJsonContent = (content: string) => {
  const direct = content.trim();
  try {
    return JSON.parse(direct);
  } catch (error) { }

  const fencedMatch = direct.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch (error) { }
  }

  const objectMatch = direct.match(/\{[\s\S]*\}/);
  if (objectMatch?.[0]) {
    try {
      return JSON.parse(objectMatch[0]);
    } catch (error) { }
  }

  throw new Error("Invalid AI JSON content");
};

// 将技能对象转换为 HTML 字符串
const skillsToHtml = (skills: any): string => {
  if (!skills) return "";
  
  // 如果是字符串，直接处理
  if (typeof skills === "string") {
    return toListHtml(skills);
  }
  
  // 如果是数组，转换为列表
  if (Array.isArray(skills)) {
    return toListHtml(skills);
  }
  
  // 如果是对象，按类别处理
  if (typeof skills === "object") {
    const sections: string[] = [];
    
    const categoryNames: Record<string, string> = {
      technical: "技术技能",
      tools: "工具软件",
      languages: "编程语言",
      certificates: "证书资质",
      other: "其他技能",
    };
    
    for (const [key, value] of Object.entries(skills)) {
      if (Array.isArray(value) && value.length > 0) {
        const items = value.map(item => toString(item)).filter(Boolean);
        if (items.length > 0) {
          const categoryName = categoryNames[key] || key;
          sections.push(`<div class="skill-category"><strong>${categoryName}：</strong>${items.join("、")}</div>`);
        }
      }
    }
    
    if (sections.length > 0) {
      return `<div class="skills-section">${sections.join("")}</div>`;
    }
  }
  
  return "";
};

// 格式化日期
const formatDate = (startDate?: string, endDate?: string): string => {
  const start = toString(startDate);
  const end = toString(endDate);
  if (start && end) {
    return `${start} - ${end}`;
  }
  if (start) {
    return `${start} - 至今`;
  }
  return "";
};

export const createResumeFromAIResult = (result: any, fileName: string) => {
  const now = new Date().toISOString();
  const id = generateUUID();

  const education = Array.isArray(result?.education) ? result.education : [];
  const experience = Array.isArray(result?.experience) ? result.experience : [];
  const projects = Array.isArray(result?.projects) ? result.projects : [];
  const awards = Array.isArray(result?.awards) ? result.awards : [];
  const certifications = Array.isArray(result?.certifications) ? result.certifications : [];

  // 处理技能
  const skillSource = result?.skills;
  const skillContent = skillsToHtml(skillSource);

  // 处理个人简介
  const summary = toString(result?.basic?.summary);
  const summaryHtml = summary ? `<p>${escapeHtml(summary)}</p>` : "";

  return {
    ...initialResumeState,
    id,
    title: toString(result?.title) || fileName || `AI生成简历 ${id.slice(0, 6)}`,
    createdAt: now,
    updatedAt: now,
    templateId: DEFAULT_TEMPLATES[0]?.id,
    basic: {
      ...initialResumeState.basic,
      name: toString(result?.basic?.name),
      title: toString(result?.basic?.title),
      email: toString(result?.basic?.email),
      phone: toString(result?.basic?.phone),
      location: toString(result?.basic?.location),
      website: toString(result?.basic?.website),
      employementStatus: toString(result?.basic?.employementStatus),
      birthDate: toString(result?.basic?.birthDate),
      customFields: [],
      photo: "",
      githubKey: "",
      githubUseName: "",
      githubContributionsVisible: false,
    },
    education: education
      .map((item: any) => ({
        id: generateUUID(),
        school: toString(item?.school),
        major: toString(item?.major),
        degree: toString(item?.degree),
        startDate: toString(item?.startDate),
        endDate: toString(item?.endDate),
        gpa: toString(item?.gpa),
        description: toListHtml(item?.description || item?.courses || item?.honors),
        visible: true,
      }))
      .filter((item: any) => item.school || item.major || item.degree),
    experience: experience
      .map((item: any) => ({
        id: generateUUID(),
        company: toString(item?.company),
        position: toString(item?.position),
        date: formatDate(item?.startDate, item?.endDate),
        location: toString(item?.location),
        department: toString(item?.department),
        details: toListHtml(item?.details || item?.achievements || item?.description),
        technologies: Array.isArray(item?.technologies) ? item.technologies : [],
        visible: true,
      }))
      .filter((item: any) => item.company || item.position || item.date || item.details),
    projects: projects
      .map((item: any) => ({
        id: generateUUID(),
        name: toString(item?.name),
        role: toString(item?.role),
        date: formatDate(item?.startDate, item?.endDate),
        description: toListHtml(item?.description || item?.details || item?.achievements),
        link: toString(item?.link),
        technologies: Array.isArray(item?.technologies) ? item.technologies : [],
        visible: true,
      }))
      .filter((item: any) => item.name || item.role || item.date || item.description),
    skillContent,
    customData: {
      summary: summaryHtml,
      awards: awards.map((item: any) => ({
        name: toString(item?.name),
        level: toString(item?.level),
        date: toString(item?.date),
        description: toString(item?.description),
      })),
      certifications: certifications.map((item: any) => ({
        name: toString(item?.name),
        issuer: toString(item?.issuer),
        date: toString(item?.date),
        validUntil: toString(item?.validUntil),
      })),
    },
  };
};
