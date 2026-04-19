import { GoogleGenerativeAI } from "@google/generative-ai";
import { ProxyAgent, setGlobalDispatcher } from "undici";

let proxyDispatcherInitialized = false;

export const ensureGeminiProxyDispatcher = () => {
  if (proxyDispatcherInitialized) return;

  const proxyUrl =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy;

  if (!proxyUrl) {
    proxyDispatcherInitialized = true;
    return;
  }

  try {
    setGlobalDispatcher(new ProxyAgent(proxyUrl));
  } catch (error) {
    console.warn("Failed to initialize proxy dispatcher for Gemini:", error);
  } finally {
    proxyDispatcherInitialized = true;
  }
};

export const getGeminiModelInstance = (params: {
  apiKey: string;
  model: string;
  systemInstruction?: string;
  generationConfig?: Record<string, unknown>;
}) => {
  ensureGeminiProxyDispatcher();
  const genAI = new GoogleGenerativeAI(params.apiKey);

  return genAI.getGenerativeModel({
    model: params.model,
    systemInstruction: params.systemInstruction,
    generationConfig: params.generationConfig,
  });
};

interface GeminiError {
  message?: string;
  errorDetails?: unknown;
}

function isGeminiError(error: unknown): error is GeminiError {
  return typeof error === 'object' && error !== null;
}

export const formatGeminiErrorMessage = (error: unknown) => {
  let baseMessage = "Gemini request failed";
  let details: unknown = undefined;

  if (isGeminiError(error)) {
    if (typeof error.message === "string" && error.message) {
      baseMessage = error.message;
    }
    details = error.errorDetails;
  }

  if (!details) return baseMessage;

  try {
    const detailText = Array.isArray(details)
      ? JSON.stringify(details)
      : String(details);
    return `${baseMessage} | details: ${detailText}`;
  } catch (stringifyError) {
    return baseMessage;
  }
};
