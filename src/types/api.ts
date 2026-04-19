export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export enum ApiErrorCode {
  INVALID_REQUEST = "INVALID_REQUEST",
  MISSING_API_KEY = "MISSING_API_KEY",
  INVALID_MODEL_TYPE = "INVALID_MODEL_TYPE",
  INVALID_RESUME_TYPE = "INVALID_RESUME_TYPE",
  MISSING_RESUME_DATA = "MISSING_RESUME_DATA",
  MISSING_PROMPT = "MISSING_PROMPT",
  MISSING_CONTENT = "MISSING_CONTENT",
  FILE_VALIDATION_FAILED = "FILE_VALIDATION_FAILED",
  
  AI_SERVICE_ERROR = "AI_SERVICE_ERROR",
  AI_API_KEY_INVALID = "AI_API_KEY_INVALID",
  AI_RATE_LIMIT = "AI_RATE_LIMIT",
  AI_RESPONSE_INVALID = "AI_RESPONSE_INVALID",
  AI_SERVICE_UNAVAILABLE = "AI_SERVICE_UNAVAILABLE",
  
  INTERNAL_ERROR = "INTERNAL_ERROR",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

export const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  [ApiErrorCode.INVALID_REQUEST]: "请求参数无效",
  [ApiErrorCode.MISSING_API_KEY]: "请先在设置中配置 AI 服务 API Key",
  [ApiErrorCode.INVALID_MODEL_TYPE]: "无效的模型类型，请检查设置",
  [ApiErrorCode.INVALID_RESUME_TYPE]: "无效的简历类型",
  [ApiErrorCode.MISSING_RESUME_DATA]: "简历数据不能为空",
  [ApiErrorCode.MISSING_PROMPT]: "缺少必要的 prompt 参数",
  [ApiErrorCode.MISSING_CONTENT]: "缺少必要的内容参数",
  [ApiErrorCode.FILE_VALIDATION_FAILED]: "文件验证失败",
  
  [ApiErrorCode.AI_SERVICE_ERROR]: "AI 服务请求失败",
  [ApiErrorCode.AI_API_KEY_INVALID]: "API Key 无效或已过期，请检查设置",
  [ApiErrorCode.AI_RATE_LIMIT]: "API 请求频率超限，请稍后重试",
  [ApiErrorCode.AI_RESPONSE_INVALID]: "AI 返回的内容格式错误，请重试",
  [ApiErrorCode.AI_SERVICE_UNAVAILABLE]: "AI 服务暂时不可用，请稍后重试",
  
  [ApiErrorCode.INTERNAL_ERROR]: "服务器内部错误",
  [ApiErrorCode.UNKNOWN_ERROR]: "未知错误",
};

export function getApiErrorMessage(code: ApiErrorCode): string {
  return API_ERROR_MESSAGES[code] || API_ERROR_MESSAGES[ApiErrorCode.UNKNOWN_ERROR];
}
