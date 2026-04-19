"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Loader2, Send, Sparkles, User, Bot, Check, RotateCcw, X, GripVertical, Minimize2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { useResumeStore } from "@/store/useResumeStore";
import { AI_MODEL_CONFIGS } from "@/config/ai";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface AILayoutChatProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PendingChanges {
  globalSettings?: Record<string, unknown>;
  menuSections?: unknown[];
  basic?: { layout?: "left" | "center" | "right" };
  description?: string;
  originalSnapshot: {
    globalSettings: Record<string, unknown>;
    menuSections: unknown[];
    basic: { layout?: "left" | "center" | "right" };
  };
}

const DEFAULT_WIDTH = 400;
const DEFAULT_HEIGHT = 420;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 280;

export default function AILayoutChat({
  open,
  onOpenChange
}: AILayoutChatProps) {
  const t = useTranslations("aiLayoutChat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<PendingChanges | null>(null);

  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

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
    isConfigured
  } = useAIConfigStore();

  const { activeResume, updateResume, setResumeWithoutHistory } = useResumeStore();

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (open) {
      setMessages([]);
      setInputValue("");
      setPendingChanges(null);
      setPosition({ x: 20, y: 20 });
      setSize({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
    }
  }, [open]);

  useEffect(() => {
    if (pendingChanges && open && activeResume) {
      const updates: {
        globalSettings?: Record<string, unknown>;
        menuSections?: unknown[];
        basic?: { layout?: "left" | "center" | "right" };
      } = {};
      
      if (pendingChanges.menuSections && pendingChanges.menuSections.length > 0) {
        updates.menuSections = pendingChanges.menuSections;
      }
      if (pendingChanges.globalSettings && Object.keys(pendingChanges.globalSettings).length > 0) {
        updates.globalSettings = {
          ...activeResume.globalSettings,
          ...pendingChanges.globalSettings
        };
      }
      if (pendingChanges.basic?.layout) {
        updates.basic = {
          ...activeResume.basic,
          layout: pendingChanges.basic.layout
        };
      }
      
      if (Object.keys(updates).length > 0) {
        try {
          setResumeWithoutHistory(activeResume.id, updates);
        } catch (error) {
          console.error("Failed to apply preview changes:", error);
        }
      }
    }
  }, [pendingChanges, activeResume]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  }, [position]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = Math.max(0, Math.min(e.clientX - dragOffset.x, window.innerWidth - size.width));
      const newY = Math.max(0, Math.min(e.clientY - dragOffset.y, window.innerHeight - 50));
      setPosition({ x: newX, y: newY });
    }
    if (isResizing && panelRef.current) {
      const rect = panelRef.current.getBoundingClientRect();
      const newWidth = Math.max(MIN_WIDTH, e.clientX - rect.left);
      const newHeight = Math.max(MIN_HEIGHT, e.clientY - rect.top);
      setSize({ width: newWidth, height: newHeight });
    }
  }, [isDragging, isResizing, dragOffset, size]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isDragging || isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      return () => {
        if (typeof document !== "undefined") {
          document.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseup", handleMouseUp);
        }
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    if (!isConfigured()) {
      toast.error(t("error.configRequired"));
      return;
    }

    if (!activeResume) {
      toast.error(t("error.noResume"));
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      const config = AI_MODEL_CONFIGS[selectedModel];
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

      const response = await fetch("/api/layout-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userMessage: userMessage.content,
          currentSettings: {
            globalSettings: activeResume.globalSettings,
            menuSections: activeResume.menuSections,
            basic: { layout: activeResume.basic?.layout }
          },
          apiKey,
          apiEndpoint: selectedModel === "openai" ? openaiApiEndpoint : undefined,
          model: config.requiresModelId ? modelId : config.defaultModel,
          modelType: selectedModel
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `请求失败 (${response.status})`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || "请求失败");
      }

      const assistantContent = data.rawContent || "";
      const parsedResult = data.result;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: parsedResult?.description || assistantContent,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (parsedResult && (parsedResult.globalSettings || parsedResult.menuSections || parsedResult.basic)) {
        setPendingChanges({
          globalSettings: parsedResult.globalSettings,
          menuSections: parsedResult.menuSections,
          basic: parsedResult.basic,
          description: parsedResult.description,
          originalSnapshot: {
            globalSettings: { ...activeResume.globalSettings },
            menuSections: [...activeResume.menuSections],
            basic: { ...activeResume.basic }
          }
        });
      }

    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.log("Request aborted");
        return;
      }
      console.error("Layout chat error:", error);
      toast.error(t("error.requestFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!activeResume || !pendingChanges) return;

    try {
      const updates: {
        globalSettings?: Record<string, unknown>;
        menuSections?: unknown[];
        basic?: { layout?: "left" | "center" | "right" };
      } = {};
      
      if (pendingChanges.menuSections && pendingChanges.menuSections.length > 0) {
        updates.menuSections = pendingChanges.menuSections;
      }
      if (pendingChanges.globalSettings && Object.keys(pendingChanges.globalSettings).length > 0) {
        updates.globalSettings = {
          ...activeResume.globalSettings,
          ...pendingChanges.globalSettings
        };
      }
      if (pendingChanges.basic?.layout) {
        updates.basic = {
          ...activeResume.basic,
          layout: pendingChanges.basic.layout
        };
      }
      
      if (Object.keys(updates).length > 0) {
        updateResume(activeResume.id, updates);
      }
      
      toast.success(t("success.applied"));
      setPendingChanges(null);
      onOpenChange(false);
    } catch (error) {
      console.error("Confirm error:", error);
      toast.error(t("error.applyFailed"));
    }
  };

  const handleCancel = () => {
    if (!activeResume || !pendingChanges || !setResumeWithoutHistory) return;

    setResumeWithoutHistory(activeResume.id, {
      globalSettings: pendingChanges.originalSnapshot.globalSettings,
      menuSections: pendingChanges.originalSnapshot.menuSections,
      basic: pendingChanges.originalSnapshot.basic
    });
    setPendingChanges(null);
    toast.info("已取消预览");
  };

  const handleClose = () => {
    if (pendingChanges) {
      handleCancel();
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    onOpenChange(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const resetSize = () => {
    setSize({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  };

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className={cn(
        "fixed z-[9999] flex flex-col",
        "bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm",
        "border border-neutral-200 dark:border-neutral-700",
        "rounded-xl shadow-2xl",
        "select-none",
        pendingChanges && "ring-2 ring-primary/50"
      )}
      style={{
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height
      }}
    >
      <div
        className={cn(
          "flex items-center justify-between px-3 py-2",
          "border-b border-neutral-200 dark:border-neutral-700",
          "cursor-move"
        )}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-neutral-400" />
          <Sparkles className={cn(
            "h-4 w-4",
            pendingChanges ? "text-primary animate-pulse" : "text-primary"
          )} />
          <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
            {t("title")}
          </span>
          {pendingChanges && (
            <span className="text-xs text-primary font-medium">
              预览中
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={resetSize}
            className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            title="重置大小"
          >
            <Minimize2 className="h-3.5 w-3.5 text-neutral-500" />
          </button>
          <button
            onClick={handleClose}
            className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="h-4 w-4 text-neutral-500" />
          </button>
        </div>
      </div>

      <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "flex-1 overflow-y-auto p-3",
            "bg-neutral-50/50 dark:bg-neutral-800/30"
          )}
        >
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-neutral-400 dark:text-neutral-500">
              <p className="text-xs">{t("placeholder.empty")}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-2",
                    message.role === "user" ? "flex-row-reverse" : ""
                  )}
                >
                  <div
                    className={cn(
                      "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center",
                      message.role === "user"
                        ? "bg-primary text-white"
                        : "bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300"
                    )}
                  >
                    {message.role === "user" ? (
                      <User className="h-3 w-3" />
                    ) : (
                      <Bot className="h-3 w-3" />
                    )}
                  </div>
                  <div
                    className={cn(
                      "flex-1 max-w-[85%] rounded-lg p-2",
                      message.role === "user"
                        ? "bg-primary/10 dark:bg-primary/20"
                        : "bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                    )}
                  >
                    <p className="text-xs text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
                      {message.content || "..."}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="p-2 border-t border-neutral-200 dark:border-neutral-700">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("placeholder.input")}
              className={cn(
                "flex-1 resize-none text-xs",
                "bg-white dark:bg-neutral-800",
                "border-neutral-300 dark:border-neutral-600",
                "focus:border-neutral-400 dark:focus:border-neutral-500",
                "focus:ring-1 focus:ring-neutral-200 dark:focus:ring-neutral-700"
              )}
              rows={2}
              disabled={isLoading}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className={cn(
                "self-end h-[44px] px-3",
                "bg-stone-800 hover:bg-stone-700 dark:bg-stone-100 dark:hover:bg-stone-200",
                "text-white dark:text-stone-900 border-none"
              )}
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>

          <div className="flex justify-end gap-2 mt-2">
            {pendingChanges ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  className="h-7 text-xs gap-1"
                >
                  <Undo2 className="h-3 w-3" />
                  取消预览
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirm}
                  className={cn(
                    "h-7 text-xs gap-1",
                    "bg-primary hover:bg-primary/90 text-white"
                  )}
                >
                  <Check className="h-3 w-3" />
                  确认应用
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMessages([]);
                  setPendingChanges(null);
                }}
                className="h-7 text-xs gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                {t("button.reset")}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div
        className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
        onMouseDown={(e) => {
          e.preventDefault();
          setIsResizing(true);
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-3 h-3 text-neutral-400 absolute bottom-1 right-1"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M21 15l-6 6m6-12l-12 12" />
        </svg>
      </div>
    </div>
  );
}
