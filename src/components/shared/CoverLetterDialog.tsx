"use client";

import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sparkles,
  X,
  FileText,
  Copy,
  Download,
  Loader2,
  Check,
  RefreshCw,
  Briefcase,
  Heart,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
} from "docx";

interface CoverLetterData {
  subject?: string;
  greeting?: string;
  introduction?: string;
  qualification?: string;
  motivation?: string;
  closing?: string;
  signature?: string;
  fullContent?: string;
  highlights?: string[];
  matchScore?: number;
}

const TONE_OPTIONS = [
  {
    id: "professional",
    name: "专业严谨",
    icon: Briefcase,
    description: "正式商务语言，展现专业素养",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: "enthusiastic",
    name: "热情积极",
    icon: Heart,
    description: "充满热情，展现强烈兴趣",
    gradient: "from-pink-500 to-rose-500",
  },
  {
    id: "confident",
    name: "自信坚定",
    icon: Zap,
    description: "自信有力，强调成就贡献",
    gradient: "from-amber-500 to-orange-500",
  },
] as const;

type ToneType = typeof TONE_OPTIONS[number]["id"];

interface CoverLetterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CoverLetterDialog({
  open,
  onOpenChange,
}: CoverLetterDialogProps) {
  const [step, setStep] = useState<"input" | "generating" | "result">("input");
  const [jobDescription, setJobDescription] = useState("");
  const [selectedTone, setSelectedTone] = useState<ToneType>("professional");
  const [coverLetter, setCoverLetter] = useState<CoverLetterData | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const { activeResume } = useResumeStore();

  const handleGenerate = useCallback(async () => {
    if (!jobDescription.trim()) {
      toast.error("请输入职位描述");
      return;
    }

    setIsGenerating(true);
    setStep("generating");

    try {
      const { useAIConfigStore } = await import("@/store/useAIConfigStore");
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
      } = useAIConfigStore.getState();

      const apiKey =
        selectedModel === "doubao"
          ? doubaoApiKey
          : selectedModel === "openai"
            ? openaiApiKey
            : selectedModel === "gemini"
              ? geminiApiKey
              : selectedModel === "nvidia"
                ? nvidiaApiKey
                : deepseekApiKey;

      if (!apiKey) {
        toast.error("请先配置 AI 服务");
        setStep("input");
        setIsGenerating(false);
        return;
      }

      const modelId =
        selectedModel === "doubao"
          ? doubaoModelId
          : selectedModel === "openai"
            ? openaiModelId
            : selectedModel === "gemini"
              ? geminiModelId
              : selectedModel === "nvidia"
                ? nvidiaModelId
                : deepseekModelId;

      const resumeData = {
        basic: activeResume?.basic,
        education: activeResume?.education,
        experience: activeResume?.experience,
        projects: activeResume?.projects,
        skills: activeResume?.skills,
      };

      const response = await fetch("/api/generate-cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeData,
          jobDescription,
          apiKey,
          model: modelId,
          modelType: selectedModel,
          apiEndpoint: openaiApiEndpoint,
          tone: selectedTone,
        }),
      });

      const data = await response.json();

      if (data.success && data.coverLetter) {
        setCoverLetter(data.coverLetter);
        setEditedContent(data.coverLetter.fullContent || "");
        setStep("result");
        toast.success("求职信生成成功");
      } else {
        throw new Error(data.error || "生成失败");
      }
    } catch (error) {
      console.error("Generate cover letter error:", error);
      toast.error(error instanceof Error ? error.message : "生成失败，请重试");
      setStep("input");
    } finally {
      setIsGenerating(false);
    }
  }, [jobDescription, selectedTone, activeResume]);

  const handleCopy = useCallback(async () => {
    if (!editedContent) return;

    try {
      await navigator.clipboard.writeText(editedContent);
      setCopied(true);
      toast.success("已复制到剪贴板");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("复制失败");
    }
  }, [editedContent]);

  const handleExportWord = useCallback(async () => {
    if (!coverLetter || !editedContent) return;

    try {
      const name = activeResume?.basic?.name || "求职者";
      const date = new Date().toLocaleDateString("zh-CN");

      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: convertInchesToTwip(1),
                  right: convertInchesToTwip(1),
                  bottom: convertInchesToTwip(1),
                  left: convertInchesToTwip(1),
                },
              },
            },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: coverLetter.subject || `求职信 - ${name}`,
                    bold: true,
                    size: 32,
                  }),
                ],
                heading: HeadingLevel.TITLE,
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: coverLetter.greeting || "尊敬的招聘负责人：",
                    size: 24,
                  }),
                ],
                spacing: { after: 200 },
              }),
              ...editedContent
                .split("\n")
                .filter((line) => line.trim())
                .map(
                  (line) =>
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: line.trim(),
                          size: 24,
                        }),
                      ],
                      spacing: { after: 200 },
                    })
                ),
              new Paragraph({
                children: [
                  new TextRun({
                    text: `日期：${date}`,
                    size: 24,
                    italics: true,
                  }),
                ],
                alignment: AlignmentType.RIGHT,
                spacing: { before: 400 },
              }),
            ],
          },
        ],
      });

      const buffer = await Packer.toBuffer(doc);
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `求职信-${name}-${new Date().toISOString().split("T")[0]}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("导出成功");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("导出失败");
    }
  }, [coverLetter, editedContent, activeResume]);

  const handleReset = useCallback(() => {
    setStep("input");
    setCoverLetter(null);
    setEditedContent("");
  }, []);

  const handleClose = useCallback(
    (newOpen: boolean) => {
      if (!newOpen) {
        setTimeout(() => {
          setStep("input");
          setJobDescription("");
          setCoverLetter(null);
          setEditedContent("");
          setSelectedTone("professional");
        }, 300);
      }
      onOpenChange(newOpen);
    },
    [onOpenChange]
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        hideClose
        className="max-w-[900px] w-[95vw] max-h-[90vh] p-0 overflow-hidden bg-white/95 dark:bg-gray-950/95 backdrop-blur-2xl border-white/20 dark:border-white/10 shadow-2xl rounded-[2rem] flex flex-col"
      >
        <DialogTitle className="sr-only">生成求职信</DialogTitle>

        <div className="relative w-full h-full min-h-0 flex flex-col">
          <div className="flex-none px-6 py-4 flex items-center justify-between z-10 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              {step === "result" && (
                <Button
                  variant="ghost"
                  size="iconSm"
                  onClick={handleReset}
                  className="mr-2"
                >
                  <X className="w-4 h-4 rotate-180" />
                </Button>
              )}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-500 dark:from-white dark:to-gray-400">
                    求职信生成器
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    根据简历和职位描述自动生成求职信
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="p-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="flex-1 min-h-0 relative w-full overflow-hidden">
            <ScrollArea className="h-full w-full">
              <AnimatePresence mode="wait">
                {step === "input" && (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="px-6 py-6 max-w-2xl mx-auto space-y-6"
                  >
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        目标职位描述
                      </label>
                      <Textarea
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="粘贴目标职位的JD内容，AI将根据职位要求生成匹配的求职信..."
                        className="min-h-[200px] rounded-xl border-gray-200 dark:border-gray-700 focus:border-violet-500 resize-none"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        输入完整的职位描述，包括职位名称、职责要求、任职资格等
                      </p>
                    </div>

                    <div className="space-y-3">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        写作风格
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {TONE_OPTIONS.map((tone) => {
                          const Icon = tone.icon;
                          const isSelected = selectedTone === tone.id;

                          return (
                            <motion.button
                              key={tone.id}
                              whileHover={{ scale: 1.02, y: -2 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => setSelectedTone(tone.id)}
                              className={cn(
                                "relative p-4 rounded-xl border-2 text-left transition-all duration-200",
                                "focus:outline-none focus:ring-2 focus:ring-violet-500/50",
                                isSelected
                                  ? "border-violet-500 bg-violet-50 dark:bg-violet-950/30 shadow-lg shadow-violet-500/10"
                                  : "border-gray-200 dark:border-gray-700 hover:border-violet-500/30 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                              )}
                            >
                              <AnimatePresence>
                                {isSelected && (
                                  <motion.div
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0, opacity: 0 }}
                                    className={cn(
                                      "absolute top-2 right-2 w-5 h-5 rounded-full",
                                      "bg-gradient-to-r",
                                      tone.gradient,
                                      "flex items-center justify-center shadow-md"
                                    )}
                                  >
                                    <Check className="w-3 h-3 text-white" />
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              <div className="flex items-start gap-3">
                                <div
                                  className={cn(
                                    "w-8 h-8 rounded-lg flex items-center justify-center",
                                    "bg-gradient-to-br",
                                    tone.gradient,
                                    "shadow-lg"
                                  )}
                                >
                                  <Icon className="w-4 h-4 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p
                                    className={cn(
                                      "font-semibold text-sm mb-1",
                                      isSelected
                                        ? "text-violet-600 dark:text-violet-400"
                                        : "text-gray-700 dark:text-gray-300"
                                    )}
                                  >
                                    {tone.name}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                                    {tone.description}
                                  </p>
                                </div>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {activeResume?.basic?.name && (
                      <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-medium">当前简历：</span>
                          {activeResume.basic.name}
                          {activeResume.basic.title && (
                            <span className="text-gray-500">
                              {" "}
                              - {activeResume.basic.title}
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {step === "generating" && (
                  <motion.div
                    key="generating"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-6 py-16 flex flex-col items-center justify-center"
                  >
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30 mb-6"
                    >
                      <Sparkles className="w-8 h-8 text-white" />
                    </motion.div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      正在生成求职信...
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      AI 正在分析简历和职位描述，生成个性化求职信
                    </p>
                  </motion.div>
                )}

                {step === "result" && coverLetter && (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="px-6 py-6 space-y-6"
                  >
                    {coverLetter.highlights && coverLetter.highlights.length > 0 && (
                      <div className="p-4 rounded-xl bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950/20 dark:to-purple-950/20 border border-violet-200 dark:border-violet-800">
                        <div className="flex items-center gap-2 mb-3">
                          <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                          <span className="text-sm font-medium text-violet-800 dark:text-violet-200">
                            核心亮点
                          </span>
                          {coverLetter.matchScore && (
                            <Badge
                              variant="secondary"
                              className="ml-auto bg-violet-100 text-violet-700 dark:bg-violet-800 dark:text-violet-200"
                            >
                              匹配度 {coverLetter.matchScore}%
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {coverLetter.highlights.map((highlight, index) => (
                            <Badge
                              key={index}
                              variant="outline"
                              className="px-3 py-1 bg-white dark:bg-gray-800 border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300"
                            >
                              {highlight}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          求职信内容
                        </label>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCopy}
                            className="gap-2"
                          >
                            {copied ? (
                              <>
                                <Check className="w-4 h-4 text-green-500" />
                                已复制
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                复制
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleExportWord}
                            className="gap-2"
                          >
                            <Download className="w-4 h-4" />
                            导出Word
                          </Button>
                        </div>
                      </div>
                      <Textarea
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        className="min-h-[400px] rounded-xl border-gray-200 dark:border-gray-700 focus:border-violet-500 resize-none font-medium leading-relaxed"
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        可以直接编辑内容，然后复制或导出
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </ScrollArea>
          </div>

          <div className="flex-none px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {step === "input" && (
                  <span>
                    {jobDescription.length > 0
                      ? `${jobDescription.length} 字`
                      : "准备开始生成"}
                  </span>
                )}
                {step === "result" && (
                  <span>
                    {editedContent.length} 字 · 可直接编辑
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {step === "input" && (
                  <Button
                    onClick={handleGenerate}
                    disabled={!jobDescription.trim() || isGenerating}
                    className="gap-2 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 shadow-lg shadow-violet-500/25"
                  >
                    <Sparkles className="w-4 h-4" />
                    生成求职信
                  </Button>
                )}
                {step === "result" && (
                  <>
                    <Button
                      variant="outline"
                      onClick={handleReset}
                      className="gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      重新生成
                    </Button>
                    <Button
                      onClick={() => handleClose(false)}
                      className="gap-2"
                    >
                      <Check className="w-4 h-4" />
                      完成
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CoverLetterDialog;
