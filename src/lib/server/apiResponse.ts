import {
  ApiResponse,
  ApiSuccessResponse,
  ApiErrorResponse,
  ApiErrorCode,
  getApiErrorMessage,
} from "@/types/api";

export function createSuccessResponse<T>(data: T, message?: string): Response {
  const response: ApiSuccessResponse<T> = {
    success: true,
    data,
    ...(message && { message }),
  };
  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export function createErrorResponse(
  code: ApiErrorCode,
  message?: string,
  details?: unknown,
  status: number = 400
): Response {
  const response: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message: message || getApiErrorMessage(code),
      ...(details !== undefined && { details }),
    },
  };
  return new Response(JSON.stringify(response), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function createInternalErrorResponse(error: unknown): Response {
  const message = error instanceof Error ? error.message : "服务器内部错误";
  return createErrorResponse(ApiErrorCode.INTERNAL_ERROR, message, undefined, 500);
}

export function classifyErrorToCode(error: unknown): ApiErrorCode {
  if (!(error instanceof Error)) {
    return ApiErrorCode.UNKNOWN_ERROR;
  }

  const errorMessage = error.message.toLowerCase();

  if (errorMessage.includes("api key") || errorMessage.includes("unauthorized") || errorMessage.includes("401")) {
    return ApiErrorCode.AI_API_KEY_INVALID;
  }

  if (errorMessage.includes("rate limit") || errorMessage.includes("429")) {
    return ApiErrorCode.AI_RATE_LIMIT;
  }

  if (errorMessage.includes("json") || errorMessage.includes("格式错误")) {
    return ApiErrorCode.AI_RESPONSE_INVALID;
  }

  if (errorMessage.includes("ai") || errorMessage.includes("model")) {
    return ApiErrorCode.AI_SERVICE_ERROR;
  }

  return ApiErrorCode.INTERNAL_ERROR;
}
