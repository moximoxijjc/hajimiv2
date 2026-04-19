import { useState, useCallback, useEffect } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { useResumeStore } from "@/store/useResumeStore";
import { AI_MODEL_CONFIGS } from "@/config/ai";
import {
  optimizeResume,
  calculateQualityScore,
  matchKeywords,
  type OptimizeResult,
  type QualityScore,
  type KeywordMatchResult,
  type AIError,
  createAIError,
} from "@/services/aiOptimize";
import { 
  ErrorType, 
  getErrorInfo,
  type ErrorInfo 
} from "@/types/errors";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { AI_CONSTANTS } from "@/constants";

export function useAIOptimize() {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [result, setResult] = useState<OptimizeResult | null>(null);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const t = useTranslations("errors");

  const {
    selectedModel,
    doubaoApiKey,
    doubaoModelId,
    deepseekApiKey,
    deepseekModelId,
    openaiApiKey,
    openaiModelId,
    openaiApiEndpoint,
    geminiApiKey,
    geminiModelId,
    nvidiaApiKey,
    nvidiaModelId,
    isConfigured,
  } = useAIConfigStore();

  const { activeResume, updateResume } = useResumeStore();

  const getApiKeyForModel = useCallback((): string | undefined => {
    const apiKeyMap: Record<string, string | undefined> = {
      doubao: doubaoApiKey,
      openai: openaiApiKey,
      gemini: geminiApiKey,
      nvidia: nvidiaApiKey,
      deepseek: deepseekApiKey,
    };
    return apiKeyMap[selectedModel];
  }, [selectedModel, doubaoApiKey, openaiApiKey, geminiApiKey, nvidiaApiKey, deepseekApiKey]);

  const getModelIdForModel = useCallback((): string | undefined => {
    const modelIdMap: Record<string, string | undefined> = {
      doubao: doubaoModelId,
      openai: openaiModelId,
      gemini: geminiModelId,
      nvidia: nvidiaModelId,
      deepseek: deepseekModelId,
    };
    return modelIdMap[selectedModel];
  }, [selectedModel, doubaoModelId, openaiModelId, geminiModelId, nvidiaModelId, deepseekModelId]);

  const getConfig = useCallback(() => {
    const apiKey = getApiKeyForModel();
    const modelId = getModelIdForModel();
    const defaultModel = AI_MODEL_CONFIGS[selectedModel].defaultModel || "";
    const model = modelId || defaultModel;

    return {
      apiKey: apiKey || "",
      model,
      modelType: selectedModel,
      apiEndpoint: selectedModel === "openai" ? openaiApiEndpoint : undefined,
    };
  }, [
    selectedModel,
    openaiApiEndpoint,
    getApiKeyForModel,
    getModelIdForModel,
  ]);

  const showErrorToast = useCallback((error: AIError) => {
    const info = error.info;
    const message = t(info.message);
    const suggestion = t(info.suggestion);
    
    toast.error(message, {
      description: suggestion,
      action: info.retryable ? {
        label: t("retry"),
        onClick: () => handleOptimize(),
      } : undefined,
    });
    
    setErrorInfo(info);
  }, [t]);

  const handleOptimize = useCallback(async () => {
    if (!activeResume || !isConfigured()) {
      toast.error(t("ai.apiKeyInvalid"), {
        description: t("ai.apiKeyInvalidSuggestion"),
        action: {
          label: t("goToSettings"),
          onClick: () => window.location.href = "/dashboard/settings",
        },
      });
      return;
    }

    setIsOptimizing(true);
    setErrorInfo(null);
    
    try {
      const config = getConfig();
      const optimizeResult = await optimizeResume(
        activeResume,
        config.apiKey,
        config.model,
        config.modelType,
        config.apiEndpoint
      );
      setResult(optimizeResult);
      toast.success(`发现 ${optimizeResult.items.length} 个优化点`);
    } catch (error) {
      console.error("Optimize error:", error);
      const aiError = error as AIError;
      showErrorToast(aiError);
    } finally {
      setIsOptimizing(false);
    }
  }, [activeResume, isConfigured, getConfig, t, showErrorToast]);

  const applyOptimization = useCallback(
    (itemId: string) => {
      if (!result || !activeResume) return;

      const item = result.items.find((i) => i.id === itemId);
      if (!item) return;

      const section = item.section.toLowerCase();
      const field = item.field;

      if (section === "basic") {
        updateResume(activeResume.id, {
          basic: {
            ...activeResume.basic,
            [field]: item.optimized,
          },
        });
      } else if (section === "education") {
        const sectionData = activeResume.education;
        const updatedSection = sectionData.map((eduItem: Education) => {
          if (eduItem.id === field) {
            return { ...eduItem, [field]: item.optimized };
          }
          return eduItem;
        });
        updateResume(activeResume.id, {
          education: updatedSection,
        });
      } else if (section === "experience") {
        const sectionData = activeResume.experience;
        const updatedSection = sectionData.map((expItem: Experience) => {
          if (expItem.id === field) {
            return { ...expItem, [field]: item.optimized };
          }
          return expItem;
        });
        updateResume(activeResume.id, {
          experience: updatedSection,
        });
      } else if (section === "projects") {
        const sectionData = activeResume.projects;
        const updatedSection = sectionData.map((projItem: Project) => {
          if (projItem.id === field) {
            return { ...projItem, [field]: item.optimized };
          }
          return projItem;
        });
        updateResume(activeResume.id, {
          projects: updatedSection,
        });
      }

      setResult((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((i) =>
                i.id === itemId ? { ...i, applied: true } : i
              ),
            }
          : null
      );

      toast.success("已应用优化");
    },
    [result, activeResume, updateResume]
  );

  const applyAllOptimizations = useCallback(() => {
    if (!result || !activeResume) return;

    const updates: Record<string, unknown> = {};
    result.items.forEach((item) => {
      if (!item.applied) {
        const section = item.section.toLowerCase();
        if (!updates[section]) {
          updates[section] = activeResume[section as keyof ResumeData];
        }
      }
    });

    if (Object.keys(updates).length > 0) {
      updateResume(activeResume.id, updates);
      setResult((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((i) => ({ ...i, applied: true })),
            }
          : null
      );
      toast.success("已应用所有优化");
    }
  }, [result, activeResume, updateResume]);

  return {
    isOptimizing,
    result,
    errorInfo,
    optimize: handleOptimize,
    applyOptimization,
    applyAllOptimizations,
    clearResult: () => setResult(null),
    clearError: () => setErrorInfo(null),
  };
}

export function useQualityScore() {
  const [score, setScore] = useState<QualityScore | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const t = useTranslations("errors");

  const { activeResume } = useResumeStore();
  const {
    selectedModel,
    doubaoApiKey,
    doubaoModelId,
    deepseekApiKey,
    deepseekModelId,
    openaiApiKey,
    openaiModelId,
    openaiApiEndpoint,
    geminiApiKey,
    geminiModelId,
    nvidiaApiKey,
    nvidiaModelId,
    isConfigured,
  } = useAIConfigStore();

  const debouncedResume = useDebounce(activeResume, AI_CONSTANTS.DEBOUNCE_DELAY_MS);

  const calculate = useCallback(async () => {
    if (!debouncedResume || !isConfigured()) return;

    setIsCalculating(true);
    setErrorInfo(null);
    
    try {
      const apiKey = getApiKeyForModel();
      const modelId = getModelIdForModel();

      const defaultModel = AI_MODEL_CONFIGS[selectedModel].defaultModel || "";
      const model = modelId || defaultModel;

      const result = await calculateQualityScore(
        debouncedResume,
        apiKey || "",
        model,
        selectedModel,
        selectedModel === "openai" ? openaiApiEndpoint : undefined
      );
      setScore(result);
    } catch (error) {
      console.error("Quality score error:", error);
      const aiError = error as AIError;
      setErrorInfo(aiError.info);
    } finally {
      setIsCalculating(false);
    }
  }, [
    debouncedResume,
    isConfigured,
    selectedModel,
    openaiApiEndpoint,
    getApiKeyForModel,
    getModelIdForModel,
  ]);

  useEffect(() => {
    if (debouncedResume && isConfigured()) {
      calculate();
    }
  }, [debouncedResume, isConfigured, calculate]);

  return {
    score,
    isCalculating,
    errorInfo,
    recalculate: calculate,
    clearError: () => setErrorInfo(null),
  };
}

export function useKeywordMatch() {
  const [result, setResult] = useState<KeywordMatchResult | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const t = useTranslations("errors");

  const { activeResume } = useResumeStore();
  const {
    selectedModel,
    doubaoApiKey,
    doubaoModelId,
    deepseekApiKey,
    deepseekModelId,
    openaiApiKey,
    openaiModelId,
    openaiApiEndpoint,
    geminiApiKey,
    geminiModelId,
    nvidiaApiKey,
    nvidiaModelId,
    isConfigured,
  } = useAIConfigStore();

  const getApiKeyForModel = useCallback((): string | undefined => {
    const apiKeyMap: Record<string, string | undefined> = {
      doubao: doubaoApiKey,
      openai: openaiApiKey,
      gemini: geminiApiKey,
      nvidia: nvidiaApiKey,
      deepseek: deepseekApiKey,
    };
    return apiKeyMap[selectedModel];
  }, [selectedModel, doubaoApiKey, openaiApiKey, geminiApiKey, nvidiaApiKey, deepseekApiKey]);

  const getModelIdForModel = useCallback((): string | undefined => {
    const modelIdMap: Record<string, string | undefined> = {
      doubao: doubaoModelId,
      openai: openaiModelId,
      gemini: geminiModelId,
      nvidia: nvidiaModelId,
      deepseek: deepseekModelId,
    };
    return modelIdMap[selectedModel];
  }, [selectedModel, doubaoModelId, openaiModelId, geminiModelId, nvidiaModelId, deepseekModelId]);

  const match = useCallback(
    async (jobDescription: string) => {
      if (!activeResume || !isConfigured()) {
        toast.error(t("ai.apiKeyInvalid"), {
          description: t("ai.apiKeyInvalidSuggestion"),
          action: {
            label: t("goToSettings"),
            onClick: () => window.location.href = "/dashboard/settings",
          },
        });
        return;
      }

      setIsMatching(true);
      setErrorInfo(null);
      
      try {
        const apiKey = getApiKeyForModel();
        const modelId = getModelIdForModel();

        const defaultModel = AI_MODEL_CONFIGS[selectedModel].defaultModel || "";
        const model = modelId || defaultModel;

        const matchResult = await matchKeywords(
          activeResume,
          jobDescription,
          apiKey || "",
          model,
          selectedModel,
          selectedModel === "openai" ? openaiApiEndpoint : undefined
        );
        setResult(matchResult);
        toast.success(`匹配度: ${matchResult.matchScore}%`);
      } catch (error) {
        console.error("Keyword match error:", error);
        const aiError = error as AIError;
        const info = aiError.info;
        
        toast.error(t(info.message), {
          description: t(info.suggestion),
          action: info.retryable ? {
            label: t("retry"),
            onClick: () => match(jobDescription),
          } : undefined,
        });
        
        setErrorInfo(info);
      } finally {
        setIsMatching(false);
      }
    },
    [
      activeResume,
      isConfigured,
      selectedModel,
      openaiApiEndpoint,
      t,
      getApiKeyForModel,
      getModelIdForModel,
    ]
  );

  return {
    result,
    isMatching,
    errorInfo,
    match,
    clearResult: () => setResult(null),
    clearError: () => setErrorInfo(null),
  };
}

import { ResumeData, Education, Experience, Project } from "@/types/resume";
