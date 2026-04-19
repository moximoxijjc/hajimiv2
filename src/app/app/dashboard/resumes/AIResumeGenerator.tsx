"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import {
  Sparkles,
  X,
  Search,
  Check,
  Loader2,
  GitBranch,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Translator } from "@/i18n/compat/utils";
import {
  FileUploadSection,
  ResumeTypeSelector,
  QuestionCollector,
  AIGenerationPanel,
  ResumePreviewCard,
  VersionManager,
  StyleVariantSelector,
} from "./ai-generator";
import type {
  UploadedFile,
  GeneratedResume,
  ResumeType,
  UserAnswers,
  QuestionItem,
  ExtractedInfo,
  ResumeVersion,
} from "./ai-generator";

interface AIResumeGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: Translator;
  onConfirm: (selectedResumes: GeneratedResume[]) => void;
}

export const AIResumeGenerator: React.FC<AIResumeGeneratorProps> = ({
  open,
  onOpenChange,
  t,
  onConfirm,
}) => {
  const [step, setStep] = useState<"input" | "analyzing" | "questions" | "generating" | "result">("input");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [selectedType, setSelectedType] = useState<ResumeType>("work");
  const [prompt, setPrompt] = useState("");
  const [generatedResumes, setGeneratedResumes] = useState<GeneratedResume[]>([]);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [generateCount, setGenerateCount] = useState(3);
  
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswers>({});
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo>({});
  
  const [jobDescription, setJobDescription] = useState("");
  const [jdKeywords, setJdKeywords] = useState<string[]>([]);
  const [isExtractingKeywords, setIsExtractingKeywords] = useState(false);
  
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [currentVersionIndex, setCurrentVersionIndex] = useState<number>(-1);
  const [showSaveVersionDialog, setShowSaveVersionDialog] = useState(false);
  const [versionName, setVersionName] = useState("");
  const [showVersionList, setShowVersionList] = useState(false);

  const extractJDKeywords = useCallback(async (jd: string) => {
    if (!jd.trim()) {
      setJdKeywords([]);
      return;
    }

    setIsExtractingKeywords(true);
    try {
      const { useAIConfigStore } = await import("@/store/useAIConfigStore");
      const { selectedModel, doubaoApiKey, doubaoModelId, deepseekApiKey, deepseekModelId, openaiApiKey, openaiModelId, openaiApiEndpoint, geminiApiKey, geminiModelId, nvidiaApiKey, nvidiaModelId } = useAIConfigStore.getState();
      
      const apiKey = selectedModel === "doubao" ? doubaoApiKey
        : selectedModel === "openai" ? openaiApiKey
        : selectedModel === "gemini" ? geminiApiKey
        : selectedModel === "nvidia" ? nvidiaApiKey
        : deepseekApiKey;
      
      if (!apiKey) {
        toast.error("请先配置 AI 服务");
        return;
      }
      
      const modelId = selectedModel === "doubao" ? doubaoModelId
        : selectedModel === "openai" ? openaiModelId
        : selectedModel === "gemini" ? geminiModelId
        : selectedModel === "nvidia" ? nvidiaModelId
        : deepseekModelId;

      const response = await fetch("/api/extract-jd-keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: jd,
          apiKey,
          model: modelId,
          modelType: selectedModel,
          apiEndpoint: openaiApiEndpoint,
        }),
      });

      const data = await response.json();

      if (data.success && data.keywords) {
        setJdKeywords(data.keywords);
      } else {
        throw new Error(data.error || "关键词提取失败");
      }
    } catch (error) {
      console.error("Extract keywords error:", error);
      toast.error(error instanceof Error ? error.message : "关键词提取失败");
    } finally {
      setIsExtractingKeywords(false);
    }
  }, []);

  const analyzeMaterials = useCallback(async () => {
    if (uploadedFiles.length === 0 && !prompt.trim()) {
      toast.error("请上传文件或输入提示词");
      return;
    }

    setStep("analyzing");
    setStatusText("正在分析材料...");

    try {
      const { useAIConfigStore } = await import("@/store/useAIConfigStore");
      const { selectedModel, doubaoApiKey, doubaoModelId, deepseekApiKey, deepseekModelId, openaiApiKey, openaiModelId, openaiApiEndpoint, geminiApiKey, geminiModelId, nvidiaApiKey, nvidiaModelId } = useAIConfigStore.getState();
      
      const apiKey = selectedModel === "doubao" ? doubaoApiKey
        : selectedModel === "openai" ? openaiApiKey
        : selectedModel === "gemini" ? geminiApiKey
        : selectedModel === "nvidia" ? nvidiaApiKey
        : deepseekApiKey;
      
      if (!apiKey) {
        toast.error("请先配置 AI 服务");
        setStep("input");
        return;
      }
      
      const modelId = selectedModel === "doubao" ? doubaoModelId
        : selectedModel === "openai" ? openaiModelId
        : selectedModel === "gemini" ? geminiModelId
        : selectedModel === "nvidia" ? nvidiaModelId
        : deepseekModelId;

      const response = await fetch("/api/analyze-resume-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          files: uploadedFiles.filter(f => f.file).map(f => ({
            name: f.file!.name,
            type: f.file!.type,
            content: f.preview,
          })),
          prompt,
          resumeType: selectedType,
          apiKey,
          model: modelId,
          modelType: selectedModel,
          apiEndpoint: openaiApiEndpoint,
          jobDescription,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setQuestions(data.questions || []);
        setExtractedInfo(data.extractedInfo || {});
        setStep("questions");
      } else {
        throw new Error(data.error || "分析失败");
      }
    } catch (error) {
      console.error("Analyze error:", error);
      toast.error(error instanceof Error ? error.message : "分析失败，请重试");
      setStep("input");
    }
  }, [uploadedFiles, prompt, selectedType, jobDescription]);

  const handleGenerate = useCallback(async () => {
    setStep("generating");
    setProgress(0);
    setStatusText("正在准备生成...");

    try {
      const { useAIConfigStore } = await import("@/store/useAIConfigStore");
      const { selectedModel, doubaoApiKey, doubaoModelId, deepseekApiKey, deepseekModelId, openaiApiKey, openaiModelId, openaiApiEndpoint, geminiApiKey, geminiModelId, nvidiaApiKey, nvidiaModelId } = useAIConfigStore.getState();
      
      const apiKey = selectedModel === "doubao" ? doubaoApiKey
        : selectedModel === "openai" ? openaiApiKey
        : selectedModel === "gemini" ? geminiApiKey
        : selectedModel === "nvidia" ? nvidiaApiKey
        : deepseekApiKey;
      
      if (!apiKey) {
        toast.error("请先配置 AI 服务");
        setStep("questions");
        return;
      }
      
      const modelId = selectedModel === "doubao" ? doubaoModelId
        : selectedModel === "openai" ? openaiModelId
        : selectedModel === "gemini" ? geminiModelId
        : selectedModel === "nvidia" ? nvidiaModelId
        : deepseekModelId;

      let enhancedPrompt = prompt;
      if (Object.keys(userAnswers).length > 0) {
        const answersText = Object.entries(userAnswers)
          .filter(([_, value]) => value.trim())
          .map(([key, value]) => {
            const question = questions.find(q => q.id === key);
            return `${question?.question || key}: ${value}`;
          })
          .join('\n');
        
        if (answersText) {
          enhancedPrompt = `${prompt}\n\n## 用户补充信息\n${answersText}`;
        }
      }

      const totalResumes = generateCount;
      const startTime = Date.now();
      const completedCount = { value: 0 };

      setStatusText(`正在并行生成 ${totalResumes} 份简历...`);

      const generatePromises = Array.from({ length: totalResumes }, async (_, i) => {
        const response = await fetch("/api/generate-resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files: uploadedFiles.filter(f => f.file).map(f => ({
              name: f.file!.name,
              type: f.file!.type,
              content: f.preview,
            })),
            resumeType: selectedType,
            prompt: enhancedPrompt,
            apiKey,
            model: modelId,
            modelType: selectedModel,
            apiEndpoint: openaiApiEndpoint,
            variantIndex: i,
            jobDescription,
            jdKeywords,
          }),
        });

        const data = await response.json();

        if (!data.success || !data.content) {
          throw new Error(data.error || `生成第 ${i + 1} 份简历失败`);
        }

        completedCount.value++;
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        setProgress(Math.min(95, (completedCount.value / totalResumes) * 100));
        setStatusText(`已完成 ${completedCount.value}/${totalResumes} 份简历 (已用时 ${elapsed}秒)`);

        let resumeContent;
        try {
          resumeContent = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
        } catch (e) {
          resumeContent = {
            title: `AI生成简历 - ${data.variantName || `风格${i + 1}`}`,
            basic: { summary: typeof data.content === 'string' ? data.content.substring(0, 200) : '生成的内容' }
          };
        }

        return {
          id: `resume-${Date.now()}-${i}`,
          type: selectedType,
          thumbnail: "",
          createdAt: new Date(),
          selected: false,
          content: JSON.stringify(resumeContent),
          resumeData: resumeContent,
          score: data.score,
        };
      });

      const resumes = await Promise.all(generatePromises);

      const totalTime = Math.round((Date.now() - startTime) / 1000);
      setStatusText(`生成完成！共耗时 ${totalTime} 秒`);
      setProgress(100);
      setGeneratedResumes(resumes);
      setStep("result");
    } catch (error) {
      console.error("Generate error:", error);
      toast.error(error instanceof Error ? error.message : "生成失败，请重试");
      setStep("questions");
      setProgress(0);
    }
  }, [uploadedFiles, prompt, selectedType, userAnswers, questions, generateCount, jobDescription, jdKeywords]);

  const handleRegenerate = useCallback(async () => {
    setIsRegenerating(true);
    
    try {
      const { useAIConfigStore } = await import("@/store/useAIConfigStore");
      const { selectedModel, doubaoApiKey, doubaoModelId, deepseekApiKey, deepseekModelId, openaiApiKey, openaiModelId, openaiApiEndpoint, geminiApiKey, geminiModelId, nvidiaApiKey, nvidiaModelId } = useAIConfigStore.getState();
      
      const apiKey = selectedModel === "doubao" ? doubaoApiKey
        : selectedModel === "openai" ? openaiApiKey
        : selectedModel === "gemini" ? geminiApiKey
        : selectedModel === "nvidia" ? nvidiaApiKey
        : deepseekApiKey;
      
      const modelId = selectedModel === "doubao" ? doubaoModelId
        : selectedModel === "openai" ? openaiModelId
        : selectedModel === "gemini" ? geminiModelId
        : selectedModel === "nvidia" ? nvidiaModelId
        : deepseekModelId;

      const totalResumes = generateCount;
      const resumes: GeneratedResume[] = [];

      for (let i = 0; i < totalResumes; i++) {
        const response = await fetch("/api/generate-resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            files: uploadedFiles.filter(f => f.file).map(f => ({
              name: f.file!.name,
              type: f.file!.type,
              content: f.preview,
            })),
            resumeType: selectedType,
            prompt: prompt + ` (请生成第${i + 1}份不同风格的变体，确保每份简历内容有明显差异)`,
            apiKey,
            model: modelId,
            modelType: selectedModel,
            apiEndpoint: openaiApiEndpoint,
            variantIndex: i,
            jobDescription,
            jdKeywords,
          }),
        });

        const data = await response.json();

        if (data.success && data.content) {
          let resumeContent;
          try {
            resumeContent = typeof data.content === 'string' ? JSON.parse(data.content) : data.content;
          } catch (e) {
            resumeContent = { rawContent: data.content };
          }

          if (resumeContent.missingInfo?.hasMissingInfo && resumeContent.missingInfo?.missingFields?.length > 0) {
            toast.info(
              `简历缺少以下信息：${resumeContent.missingInfo.missingFields.join('、')}`,
              { duration: 5000 }
            );
          }

          resumes.push({
            id: `resume-${Date.now()}-${i}`,
            type: selectedType,
            thumbnail: "",
            createdAt: new Date(),
            selected: false,
            content: JSON.stringify(resumeContent),
            resumeData: resumeContent,
            score: data.score,
          });
        } else {
          throw new Error(data.error || `生成第 ${i + 1} 份简历失败`);
        }
      }

      setGeneratedResumes(resumes);
    } catch (error) {
      console.error("Regenerate error:", error);
      toast.error(error instanceof Error ? error.message : "重新生成失败");
    } finally {
      setIsRegenerating(false);
    }
  }, [selectedType, uploadedFiles, prompt, generateCount, jobDescription, jdKeywords]);

  const handleConfirm = useCallback(() => {
    const selected = generatedResumes.filter(r => r.selected);
    if (selected.length > 0) {
      onConfirm(selected);
      onOpenChange(false);
      setStep("input");
      setUploadedFiles([]);
      setPrompt("");
      setGeneratedResumes([]);
    }
  }, [generatedResumes, onConfirm, onOpenChange]);
  
  const handleSaveVersion = useCallback(() => {
    if (generatedResumes.filter(r => r.selected).length === 0) {
      toast.error("请先选择一份简历");
      return;
    }
    if (versions.length >= 10) {
      toast.error("已达到版本上限（10个），请先删除部分版本");
      return;
    }
    setVersionName(`版本 ${versions.length + 1} - ${new Date().toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`);
    setShowSaveVersionDialog(true);
  }, [generatedResumes, versions.length]);
  
  const handleConfirmSaveVersion = useCallback(() => {
    if (!versionName.trim()) {
      toast.error("请输入版本名称");
      return;
    }
    
    const selectedResume = generatedResumes.find(r => r.selected);
    if (!selectedResume?.resumeData) {
      toast.error("无法获取简历数据");
      return;
    }
    
    const newVersion: ResumeVersion = {
      id: `version-${Date.now()}`,
      name: versionName.trim(),
      createdAt: new Date(),
      resumeData: selectedResume.resumeData,
    };
    
    setVersions(prev => [...prev, newVersion]);
    setCurrentVersionIndex(versions.length);
    setShowSaveVersionDialog(false);
    setVersionName("");
    toast.success("版本保存成功");
  }, [versionName, generatedResumes, versions.length]);
  
  const handleSwitchVersion = useCallback((index: number) => {
    if (index < 0 || index >= versions.length) return;
    
    const version = versions[index];
    const newResume: GeneratedResume = {
      id: `resume-${Date.now()}`,
      type: selectedType,
      thumbnail: "",
      createdAt: new Date(),
      selected: true,
      content: JSON.stringify(version.resumeData),
      resumeData: version.resumeData,
    };
    
    setGeneratedResumes([newResume]);
    setCurrentVersionIndex(index);
    setShowVersionList(false);
    toast.success(`已切换到: ${version.name}`);
  }, [versions, selectedType]);
  
  const handleDeleteVersion = useCallback((index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const versionToDelete = versions[index];
    setVersions(prev => prev.filter((_, i) => i !== index));
    
    if (currentVersionIndex === index) {
      setCurrentVersionIndex(-1);
    } else if (currentVersionIndex > index) {
      setCurrentVersionIndex(prev => prev - 1);
    }
    
    toast.success(`已删除: ${versionToDelete.name}`);
  }, [versions, currentVersionIndex]);

  const handleBack = useCallback(() => {
    if (step === "result") {
      setStep("input");
    }
  }, [step]);

  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      setTimeout(() => {
        setStep("input");
        setUploadedFiles([]);
        setPrompt("");
        setGeneratedResumes([]);
        setProgress(0);
      }, 300);
    }
    onOpenChange(newOpen);
  }, [onOpenChange]);

  const handleSelectResume = useCallback((id: string) => {
    setGeneratedResumes(
      generatedResumes.map(r => ({ ...r, selected: r.id === id ? !r.selected : r.selected }))
    );
  }, [generatedResumes]);

  const selectedCount = generatedResumes.filter(r => r.selected).length;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent hideClose className="max-w-[1200px] w-[95vw] h-[90vh] sm:h-[85vh] p-0 overflow-hidden bg-white/95 dark:bg-gray-950/95 backdrop-blur-2xl border-white/20 dark:border-white/10 shadow-2xl rounded-[2rem] flex flex-col">
        <DialogTitle className="sr-only">
          {t("dashboard.resumes.aiGenerator.title")}
        </DialogTitle>

        <ErrorBoundary>
          <div className="relative w-full h-full min-h-0 flex flex-col">
          <div className="flex-none px-8 py-6 flex items-center justify-between z-10 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-4">
              {step === "result" && (
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={handleBack}
                  className="mr-2"
                >
                  <X className="w-4 h-4 rotate-180" />
                </Button>
              )}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-500 dark:from-white dark:to-gray-400">
                    {t("dashboard.resumes.aiGenerator.title")}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t("dashboard.resumes.aiGenerator.subtitle")}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="p-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="flex-1 min-h-0 relative w-full">
            <ScrollArea className="h-full w-full">
              <AnimatePresence mode="wait">
                {step === "input" && (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="px-8 py-8 max-w-4xl mx-auto space-y-8"
                  >
                    <section>
                      <div className="flex items-center mb-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm mr-3">
                          1
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {t("dashboard.resumes.aiGenerator.step1.title")}
                        </h3>
                      </div>
                      <FileUploadSection
                        files={uploadedFiles}
                        onFilesChange={setUploadedFiles}
                        t={t}
                      />
                    </section>

                    <section>
                      <div className="flex items-center mb-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm mr-3">
                          2
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {t("dashboard.resumes.aiGenerator.step2.title")}
                        </h3>
                      </div>
                      <ResumeTypeSelector
                        selectedType={selectedType}
                        onTypeChange={setSelectedType}
                        t={t}
                      />
                      <StyleVariantSelector
                        generateCount={generateCount}
                        onGenerateCountChange={setGenerateCount}
                      />
                    </section>

                    <section>
                      <div className="flex items-center mb-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm mr-3">
                          3
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {t("dashboard.resumes.aiGenerator.step3.title")}
                        </h3>
                      </div>
                      <Textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder={t("dashboard.resumes.aiGenerator.step3.placeholder")}
                        className="min-h-[120px] rounded-xl border-gray-200 dark:border-gray-700 focus:border-primary resize-none"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        {t("dashboard.resumes.aiGenerator.step3.hint")}
                      </p>
                    </section>

                    <section>
                      <div className="flex items-center mb-4">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm mr-3">
                          4
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          目标职位描述（可选）
                        </h3>
                      </div>
                      <Textarea
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="粘贴目标职位的JD内容，AI将提取关键词并优化简历匹配度..."
                        className="min-h-[150px] rounded-xl border-gray-200 dark:border-gray-700 focus:border-primary resize-none"
                      />
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          输入JD后点击提取关键词，AI将根据关键词优化简历内容
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => extractJDKeywords(jobDescription)}
                          disabled={!jobDescription.trim() || isExtractingKeywords}
                          className="gap-2"
                        >
                          {isExtractingKeywords ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              提取中...
                            </>
                          ) : (
                            <>
                              <Search className="w-4 h-4" />
                              提取关键词
                            </>
                          )}
                        </Button>
                      </div>
                      
                      {jdKeywords.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 p-4 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-blue-800"
                        >
                          <div className="flex items-center gap-2 mb-3">
                            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                              提取的关键词
                            </span>
                            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-200">
                              {jdKeywords.length} 个
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {jdKeywords.map((keyword, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="px-3 py-1 bg-white dark:bg-gray-800 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                              >
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                          <p className="text-xs text-blue-600 dark:text-blue-400 mt-3">
                            AI将根据这些关键词优化您的简历内容，提高与目标职位的匹配度
                          </p>
                        </motion.div>
                      )}
                    </section>
                  </motion.div>
                )}

                {step === "analyzing" && (
                  <motion.div
                    key="analyzing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-8 py-12 flex flex-col items-center justify-center"
                  >
                    <AIGenerationPanel
                      progress={0}
                      status=""
                      t={t}
                      mode="analyzing"
                    />
                  </motion.div>
                )}

                {step === "questions" && (
                  <motion.div
                    key="questions"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="px-8 py-8 max-w-2xl mx-auto"
                  >
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        补充关键信息
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        请回答以下问题，帮助 AI 生成更准确的简历
                      </p>
                    </div>
                    
                    <QuestionCollector
                      questions={questions}
                      answers={userAnswers}
                      onAnswersChange={setUserAnswers}
                      extractedInfo={extractedInfo}
                      t={t}
                    />
                  </motion.div>
                )}

                {step === "generating" && (
                  <motion.div
                    key="generating"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-8 py-8"
                  >
                    <AIGenerationPanel progress={progress} status={statusText} t={t} />
                  </motion.div>
                )}

                {step === "result" && (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="px-8 py-8"
                  >
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                            {t("dashboard.resumes.aiGenerator.generatedResults")}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {t("dashboard.resumes.aiGenerator.selectHint")}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {selectedCount > 0 && (
                            <Badge variant="secondary" className="bg-primary/10 text-primary">
                              {t("dashboard.resumes.aiGenerator.selectedCount", { count: selectedCount })}
                            </Badge>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRegenerate}
                            disabled={isRegenerating}
                            className="gap-2"
                          >
                            {isRegenerating ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M21 12a9 9 0 11-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                                <path d="M21 3v5h-5" />
                              </svg>
                            )}
                            {t("dashboard.resumes.aiGenerator.regenerate")}
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        {generatedResumes.map((resume, index) => (
                          <ResumePreviewCard
                            key={resume.id}
                            resume={resume}
                            index={index}
                            onSelect={() => handleSelectResume(resume.id)}
                            t={t}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </ScrollArea>
          </div>

          <div className="flex-none px-8 py-4 border-t border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {step === "input" && (
                  <span>
                    {uploadedFiles.length > 0 && (
                      <>{uploadedFiles.length} 个文件已上传 · </>
                    )}
                    准备开始生成
                  </span>
                )}
                {step === "questions" && (
                  <span>
                    {questions.filter(q => q.required).length} 个必填问题
                  </span>
                )}
                {step === "result" && (
                  <span className="flex items-center gap-3">
                    {selectedCount} / 5 已选择
                    {versions.length > 0 && (
                      <Badge variant="outline" className="gap-1">
                        <GitBranch className="w-3 h-3" />
                        {versions.length} 个版本
                      </Badge>
                    )}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (step === "questions") {
                      setStep("input");
                    } else if (step === "result") {
                      setStep("questions");
                    } else {
                      handleOpenChange(false);
                    }
                  }}
                >
                  {step === "questions" ? "返回上一步" : step === "result" ? "重新回答问题" : "取消"}
                </Button>
                {step === "input" && (
                  <Button
                    onClick={analyzeMaterials}
                    className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
                  >
                    <Sparkles className="w-4 h-4" />
                    开始分析
                  </Button>
                )}
                {step === "questions" && (
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      onClick={() => setStep("input")}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      返回修改文件
                    </Button>
                    <Button
                      onClick={handleGenerate}
                      className="gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/25"
                    >
                      <Sparkles className="w-4 h-4" />
                      {Object.values(userAnswers).some(v => v.trim()) ? "生成简历" : "跳过问答，直接生成"}
                    </Button>
                  </div>
                )}
                {step === "result" && (
                  <div className="flex items-center gap-2">
                    <VersionManager
                      versions={versions}
                      currentVersionIndex={currentVersionIndex}
                      showSaveVersionDialog={showSaveVersionDialog}
                      showVersionList={showVersionList}
                      versionName={versionName}
                      hasSelectedResume={generatedResumes.filter(r => r.selected).length > 0}
                      onShowSaveVersionDialogChange={setShowSaveVersionDialog}
                      onShowVersionListChange={setShowVersionList}
                      onVersionNameChange={setVersionName}
                      onSaveVersion={handleConfirmSaveVersion}
                      onSwitchVersion={handleSwitchVersion}
                      onDeleteVersion={handleDeleteVersion}
                    />
                    <Button
                      onClick={handleConfirm}
                      disabled={selectedCount === 0}
                      className="gap-2"
                    >
                      <Check className="w-4 h-4" />
                      确认选择
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        </ErrorBoundary>
      </DialogContent>
    </Dialog>
  );
};

export default AIResumeGenerator;
