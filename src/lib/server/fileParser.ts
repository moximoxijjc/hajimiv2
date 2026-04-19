import mammoth from "mammoth";

export interface ParsedFileContent {
  fileName: string;
  fileType: string;
  content: string;
  extractedInfo: {
    names?: string[];
    emails?: string[];
    phones?: string[];
    companies?: string[];
    schools?: string[];
    skills?: string[];
  };
}

const extractEmails = (text: string): string[] => {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  return Array.from(new Set(text.match(emailRegex) || []));
};

const extractPhones = (text: string): string[] => {
  const patterns = [
    /1[3-9]\d{9}/g,
    /\+?86[-\s]?1[3-9]\d{9}/g,
    /\d{3,4}[-\s]?\d{7,8}/g,
    /\d{2,3}[-\s]?\d{3,4}[-\s]?\d{4}/g,
  ];
  
  const phones: string[] = [];
  for (const pattern of patterns) {
    const matches = text.match(pattern) || [];
    phones.push(...matches);
  }
  
  return Array.from(new Set(phones.map(p => p.replace(/[-\s]/g, '').replace(/^86/, ''))));
};

const extractNames = (text: string): string[] => {
  const lines = text.split('\n').slice(0, 30);
  const names: string[] = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length >= 2 && trimmed.length <= 10 && /^[\u4e00-\u9fa5]+$/.test(trimmed)) {
      names.push(trimmed);
    }
    if (trimmed.length >= 2 && trimmed.length <= 20 && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(trimmed)) {
      names.push(trimmed);
    }
  }
  
  return Array.from(new Set(names)).slice(0, 3);
};

const extractSkills = (text: string): string[] => {
  const skillKeywords = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C\\+\\+', 'C#', 'Go', 'Rust', 'PHP', 'Ruby',
    'React', 'Vue', 'Angular', 'Node\\.js', 'Express', 'Next\\.js', 'Nuxt',
    'Spring', 'Django', 'Flask', 'FastAPI', 'Laravel',
    'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Oracle', 'SQL Server',
    'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'CI/CD', 'Jenkins',
    'Git', 'Linux', 'Nginx', 'Apache',
    'HTML', 'CSS', 'Sass', 'Less', 'Tailwind', 'Bootstrap',
    'TensorFlow', 'PyTorch', 'Machine Learning', 'AI', 'Deep Learning',
    'Agile', 'Scrum', '项目管理', '团队协作',
  ];
  
  const foundSkills: string[] = [];
  for (const skill of skillKeywords) {
    const regex = new RegExp(skill, 'gi');
    if (regex.test(text)) {
      foundSkills.push(skill.replace(/\\/g, ''));
    }
  }
  
  return Array.from(new Set(foundSkills));
};

export async function parsePDFContent(base64Data: string): Promise<string> {
  try {
    const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(base64, 'base64');
    const bytes = new Uint8Array(buffer);

    const loadingTask = pdfjsLib.getDocument({ data: bytes });
    const pdf = await loadingTask.promise;
    
    let fullText = '';
    const numPages = pdf.numPages;
    
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n';
    }
    
    if (fullText.trim().length < 50) {
      throw new Error('PDF 可能是扫描版，无法提取文本');
    }
    
    return fullText.trim();
  } catch (error) {
    console.error('[PDF解析] 解析失败:', error);
    throw new Error('PDF解析失败: ' + (error instanceof Error ? error.message : '未知错误'));
  }
}

export async function parseWordContent(base64Data: string): Promise<string> {
  try {
    const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(base64, 'base64');
    
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value;
    
    if (text.trim().length < 10) {
      throw new Error('Word 文档内容过少');
    }
    
    return text.trim();
  } catch (error) {
    console.error('[Word解析] 解析失败:', error);
    throw new Error('Word解析失败: ' + (error instanceof Error ? error.message : '未知错误'));
  }
}

export async function parseTextContent(base64Data: string): Promise<string> {
  try {
    const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    return Buffer.from(base64, 'base64').toString('utf-8');
  } catch (error) {
    console.error('[文本解析] 解析失败:', error);
    throw new Error('文本解析失败');
  }
}

export async function parseFileContent(
  fileName: string,
  mimeType: string,
  content: string
): Promise<ParsedFileContent> {
  let extractedText = '';
  let fileType = '未知文件';
  const errors: string[] = [];

  const lowerFileName = fileName.toLowerCase();
  
  if (mimeType === 'text/plain' || lowerFileName.endsWith('.txt')) {
    fileType = '文本文件';
    try {
      if (content.startsWith('data:')) {
        extractedText = await parseTextContent(content);
      } else {
        extractedText = content;
      }
    } catch (e) {
      errors.push('文本解析失败');
      extractedText = '';
    }
  } else if (mimeType === 'application/pdf' || lowerFileName.endsWith('.pdf')) {
    fileType = 'PDF文档';
    try {
      extractedText = await parsePDFContent(content);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : 'PDF解析失败');
      extractedText = `[PDF解析失败: ${fileName}]`;
    }
  } else if (
    mimeType === 'application/msword' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerFileName.endsWith('.doc') ||
    lowerFileName.endsWith('.docx')
  ) {
    fileType = 'Word文档';
    try {
      extractedText = await parseWordContent(content);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : 'Word解析失败');
      extractedText = `[Word解析失败: ${fileName}]`;
    }
  } else if (mimeType.startsWith('image/')) {
    fileType = '图片文件';
    extractedText = `[图片文件: ${fileName}]`;
  } else {
    fileType = '文档文件';
    extractedText = `[不支持的文件类型: ${fileName} (${mimeType})]`;
  }

  const extractedInfo = {
    names: extractNames(extractedText),
    emails: extractEmails(extractedText),
    phones: extractPhones(extractedText),
    skills: extractSkills(extractedText),
  };

  console.log(`[文件解析] ${fileName} (${fileType}):`);
  console.log(`  - 内容长度: ${extractedText.length}`);
  if (errors.length > 0) {
    console.log(`  - 错误: ${errors.join(', ')}`);
  }
  console.log(`  - 提取信息:`, extractedInfo);

  return {
    fileName,
    fileType,
    content: extractedText,
    extractedInfo,
  };
}

export function formatParsedFilesForPrompt(files: ParsedFileContent[]): string {
  if (files.length === 0) return '';

  const sections = files.map((file, index) => {
    const info = file.extractedInfo;
    let section = `### 文件 ${index + 1}: ${file.fileName} (${file.fileType})\n\n`;
    
    if (info.names?.length) {
      section += `**识别的姓名**: ${info.names.join(', ')}\n`;
    }
    if (info.emails?.length) {
      section += `**识别的邮箱**: ${info.emails.join(', ')}\n`;
    }
    if (info.phones?.length) {
      section += `**识别的电话**: ${info.phones.join(', ')}\n`;
    }
    if (info.skills?.length) {
      section += `**识别的技能**: ${info.skills.join(', ')}\n`;
    }
    
    section += `\n**文件内容**:\n\`\`\`\n${file.content}\n\`\`\`\n`;
    
    return section;
  });

  return `## 📁 用户上传的文件内容（共 ${files.length} 个文件）\n\n${sections.join('\n---\n\n')}`;
}
