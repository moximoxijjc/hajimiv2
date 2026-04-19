import { AIModelType, AI_MODEL_CONFIGS } from "@/config/ai";
import { getGeminiModelInstance } from "@/lib/server/gemini";
import { parseFileContent, formatParsedFilesForPrompt, type ParsedFileContent } from "@/lib/server/fileParser";
import { AI_CONSTANTS, FILE_CONSTANTS, HTTP_STATUS } from "@/constants";

export interface QuestionItem {
  id: string;
  category: string;
  question: string;
  placeholder: string;
  required: boolean;
  priority: "high" | "medium" | "low";
  hint?: string;
  example?: string;
}

export interface AIConfig {
  apiKey: string;
  model: string;
  modelType: AIModelType;
  apiEndpoint?: string;
}

export interface FileInfo {
  name: string;
  type: string;
  content?: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export const FILE_CONSTRAINTS = {
  MAX_FILE_SIZE: FILE_CONSTANTS.MAX_FILE_SIZE,
  MAX_TOTAL_FILES: FILE_CONSTANTS.MAX_TOTAL_FILES,
  MAX_TOTAL_SIZE: FILE_CONSTANTS.MAX_TOTAL_SIZE,
  MAX_FILENAME_LENGTH: FILE_CONSTANTS.MAX_FILENAME_LENGTH,
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
  ],
};

const FILE_MAGIC_NUMBERS: Record<string, { patterns: Buffer[]; mimeTypes: string[] }> = {
  pdf: {
    patterns: [Buffer.from([0x25, 0x50, 0x44, 0x46])],
    mimeTypes: ['application/pdf'],
  },
  jpeg: {
    patterns: [Buffer.from([0xFF, 0xD8, 0xFF])],
    mimeTypes: ['image/jpeg'],
  },
  png: {
    patterns: [Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])],
    mimeTypes: ['image/png'],
  },
  gif: {
    patterns: [Buffer.from([0x47, 0x49, 0x46, 0x38])],
    mimeTypes: ['image/gif'],
  },
  webp: {
    patterns: [Buffer.from([0x52, 0x49, 0x46, 0x46])],
    mimeTypes: ['image/webp'],
  },
  doc: {
    patterns: [Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])],
    mimeTypes: ['application/msword'],
  },
  docx: {
    patterns: [Buffer.from([0x50, 0x4B, 0x03, 0x04])],
    mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
};

const DANGEROUS_FILENAME_PATTERNS = [
  /\.\./,
  /[<>:"|?*\x00-\x1f]/,
  /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i,
  /^\./,
  /\/|\\/,
];

function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[<>:"|?*\x00-\x1f]/g, '_')
    .replace(/\.\./g, '')
    .replace(/^\.+/, '')
    .slice(0, FILE_CONSTRAINTS.MAX_FILENAME_LENGTH);
}

function isValidFilename(filename: string): boolean {
  if (!filename || filename.length === 0) {
    return false;
  }

  if (filename.length > FILE_CONSTRAINTS.MAX_FILENAME_LENGTH) {
    return false;
  }

  for (const pattern of DANGEROUS_FILENAME_PATTERNS) {
    if (pattern.test(filename)) {
      return false;
    }
  }

  return true;
}

/**
 * Detects file type by checking magic numbers (file signatures) in the binary header
 * This provides more reliable type detection than relying on file extensions
 */
function detectFileTypeFromMagicNumbers(buffer: Buffer): string | null {
  for (const [fileType, config] of Object.entries(FILE_MAGIC_NUMBERS)) {
    for (const pattern of config.patterns) {
      if (buffer.length >= pattern.length) {
        const header = buffer.slice(0, pattern.length);
        if (header.equals(pattern)) {
          return fileType;
        }
      }
    }
  }
  return null;
}

/**
 * Validates that the actual file type matches the claimed MIME type
 * Prevents malicious files from being disguised with incorrect extensions
 */
function validateFileMagicNumbers(content: string, claimedMimeType: string): ValidationResult {
  try {
    const buffer = Buffer.from(content, 'base64');
    
    if (buffer.length === 0) {
      return { valid: true };
    }

    const detectedType = detectFileTypeFromMagicNumbers(buffer);
    
    if (!detectedType) {
      if (claimedMimeType === 'text/plain') {
        return { valid: true };
      }
      return { valid: false, error: '无法识别文件类型，文件可能已损坏或格式不正确' };
    }

    const detectedConfig = FILE_MAGIC_NUMBERS[detectedType];
    if (!detectedConfig.mimeTypes.includes(claimedMimeType)) {
      if (claimedMimeType === 'text/plain' && detectedType !== 'pdf' && detectedType !== 'doc' && detectedType !== 'docx') {
        return { valid: true };
      }
      return { 
        valid: false, 
        error: `文件类型不匹配：声明的类型为 ${claimedMimeType}，但实际检测到 ${detectedType} 类型` 
      };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: '文件内容验证失败' };
  }
}

/**
 * Validates file content for size limits and security risks
 * Checks for suspicious patterns like script tags and JavaScript protocols
 */
function validateFileContent(content: string): ValidationResult {
  try {
    const buffer = Buffer.from(content, 'base64');
    
    if (buffer.length > FILE_CONSTRAINTS.MAX_FILE_SIZE) {
      return { 
        valid: false, 
        error: `文件大小超过限制（最大 ${FILE_CONSTRAINTS.MAX_FILE_SIZE / 1024 / 1024}MB）` 
      };
    }

    const suspiciousPatterns = [
      { pattern: /<script[\s\S]*?>/gi, name: 'script标签' },
      { pattern: /javascript\s*:/gi, name: 'JavaScript协议' },
      { pattern: /data\s*:\s*text\/html/gi, name: 'data:text/html' },
      { pattern: /vbscript\s*:/gi, name: 'VBScript协议' },
    ];

    const contentStr = buffer.toString('utf-8', 0, Math.min(buffer.length, 8192));
    for (const { pattern, name } of suspiciousPatterns) {
      if (pattern.test(contentStr)) {
        return { valid: false, error: `检测到可疑内容：${name}` };
      }
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: '文件内容验证失败' };
  }
}

export const RESUME_TYPE_NAMES: Record<string, string> = {
  work: "求职简历",
  graduate: "考研简历",
  intern: "实习简历",
  academic: "学术简历",
  startup: "创业简历",
};

export const STYLE_VARIANTS = [
  { name: "专业严谨型", style: "正式商务语言，强调专业资质和职业成就", emphasis: "专业深度、项目经验、技术能力" },
  { name: "结果导向型", style: "强调量化成果和业绩数据，用数字说话", emphasis: "KPI达成、业绩增长、效率提升" },
  { name: "创新活力型", style: "展现创新思维和学习能力，语言活泼", emphasis: "创新项目、技术探索、快速学习" },
  { name: "稳重可靠型", style: "强调稳定性和责任感，突出长期贡献", emphasis: "长期任职、团队管理、项目主导" },
  { name: "综合平衡型", style: "平衡展示各方面能力，全面但不冗长", emphasis: "专业技能、项目经验、团队协作" },
];

export function validateAIRequest(
  apiKey: string | undefined,
  modelType: AIModelType
): ValidationResult {
  if (!apiKey) {
    return { valid: false, error: "请先在设置中配置 AI 服务 API Key" };
  }

  const modelConfig = AI_MODEL_CONFIGS[modelType];
  if (!modelConfig) {
    return { valid: false, error: "无效的模型类型，请检查设置" };
  }

  return { valid: true };
}

/**
 * Validates a single file for name, type, content size, and magic numbers
 * Returns validation result with error details if validation fails
 */
function validateSingleFile(file: FileInfo): ValidationResult {
  if (!isValidFilename(file.name)) {
    return { valid: false, error: `无效的文件名: ${file.name}` };
  }

  if (!FILE_CONSTRAINTS.ALLOWED_MIME_TYPES.includes(file.type)) {
    const ext = file.name.match(/\.(txt|pdf|doc|docx|jpg|jpeg|png|gif|webp)$/i);
    if (!ext) {
      return { valid: false, error: `不支持的文件类型: ${file.name}` };
    }
  }

  if (file.content) {
    const sizeValidation = validateFileContent(file.content);
    if (!sizeValidation.valid) {
      return { valid: false, error: `${file.name}: ${sizeValidation.error}` };
    }

    const magicValidation = validateFileMagicNumbers(file.content, file.type);
    if (!magicValidation.valid) {
      return { valid: false, error: `${file.name}: ${magicValidation.error}` };
    }
  }

  return { valid: true };
}

/**
 * Validates an array of files for total count, size, and individual file validity
 * Returns early on first validation failure for better performance
 */
export function validateFiles(files: FileInfo[]): ValidationResult {
  if (!files || files.length === 0) {
    return { valid: true };
  }

  if (files.length > FILE_CONSTRAINTS.MAX_TOTAL_FILES) {
    return { valid: false, error: `最多上传 ${FILE_CONSTRAINTS.MAX_TOTAL_FILES} 个文件` };
  }

  const totalSize = files.reduce((sum, f) => {
    const contentSize = f.content ? Buffer.byteLength(f.content, 'base64') : 0;
    return sum + contentSize;
  }, 0);

  if (totalSize > FILE_CONSTRAINTS.MAX_TOTAL_SIZE) {
    return { valid: false, error: `文件总大小不能超过 ${FILE_CONSTRAINTS.MAX_TOTAL_SIZE / 1024 / 1024}MB` };
  }

  for (const file of files) {
    const validation = validateSingleFile(file);
    if (!validation.valid) {
      return validation;
    }
  }

  return { valid: true };
}

export function validateAndSanitizeFiles(files: FileInfo[]): { files: FileInfo[]; errors: string[] } {
  const errors: string[] = [];
  const sanitizedFiles: FileInfo[] = [];

  for (const file of files) {
    const sanitizedName = sanitizeFilename(file.name);
    if (sanitizedName !== file.name) {
      errors.push(`文件名已清理: ${file.name} -> ${sanitizedName}`);
    }

    sanitizedFiles.push({
      ...file,
      name: sanitizedName,
    });
  }

  return { files: sanitizedFiles, errors };
}

export async function parseFiles(files: FileInfo[]): Promise<{
  parsedFiles: ParsedFileContent[];
  fileContents: string;
}> {
  if (!files || files.length === 0) {
    return { parsedFiles: [], fileContents: "" };
  }

  const parsedFiles = await Promise.all(
    files.map((f) => parseFileContent(f.name, f.type, f.content || ''))
  );

  const fileContents = formatParsedFilesForPrompt(parsedFiles);

  return { parsedFiles, fileContents };
}

export async function callAI(
  config: AIConfig,
  systemPrompt: string,
  userPrompt: string,
  options?: {
    temperature?: number;
    maxTokens?: number;
  }
): Promise<string> {
  const { apiKey, model, modelType, apiEndpoint } = config;
  const temperature = options?.temperature ?? AI_CONSTANTS.DEFAULT_TEMPERATURE;
  const maxTokens = options?.maxTokens ?? AI_CONSTANTS.LARGE_MAX_TOKENS;

  if (modelType === "gemini") {
    const geminiModel = model || "gemini-flash-latest";
    const modelInstance = getGeminiModelInstance({
      apiKey,
      model: geminiModel,
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
      },
    });

    const result = await modelInstance.generateContent(userPrompt);
    const response = await result.response;
    return response.text();
  }

  const modelConfig = AI_MODEL_CONFIGS[modelType];
  const response = await fetch(modelConfig.url(apiEndpoint), {
    method: "POST",
    headers: modelConfig.headers(apiKey),
    body: JSON.stringify({
      model: modelConfig.requiresModelId ? model : modelConfig.defaultModel,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: false,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    if (response.status === HTTP_STATUS.UNAUTHORIZED) {
      throw new Error("API Key 无效或已过期，请检查设置");
    } else if (response.status === HTTP_STATUS.TOO_MANY_REQUESTS) {
      throw new Error("API 请求频率超限，请稍后重试");
    } else if (response.status === HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      throw new Error("AI 服务暂时不可用，请稍后重试");
    }
    
    const errorText = await response.text();
    throw new Error(`AI 服务错误 (${response.status}): ${errorText.slice(0, 100)}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

export function extractJSON(text: string): string {
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    return jsonMatch[1];
  }
  
  const braceMatch = text.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    return braceMatch[0];
  }
  
  return text;
}

export {
  createSuccessResponse,
  createErrorResponse,
  createInternalErrorResponse,
  classifyErrorToCode,
} from "@/lib/server/apiResponse";
import { ApiErrorCode } from "@/types/api";
