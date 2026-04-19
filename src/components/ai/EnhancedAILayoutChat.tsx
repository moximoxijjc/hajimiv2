'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2,
  Send,
  Sparkles,
  User,
  Bot,
  Check,
  RotateCcw,
  X,
  GripVertical,
  Minimize2,
  Undo2,
  ArrowRightLeft,
  Eye,
  EyeOff,
  ChevronDown,
  Lightbulb,
  Wand2,
  Layout,
  Palette,
  Type,
  AlignLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAIConfigStore } from '@/store/useAIConfigStore';
import { useResumeStore } from '@/store/useResumeStore';
import { AI_MODEL_CONFIGS } from '@/config/ai';
import { cn } from '@/lib/utils';

// ==================== Types ====================

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  changes?: LayoutChanges;
}

interface LayoutChanges {
  globalSettings?: Record<string, unknown>;
  menuSections?: unknown[];
  basic?: { layout?: 'left' | 'center' | 'right' };
  description?: string;
}

interface PendingChanges {
  changes: LayoutChanges;
  originalSnapshot: {
    globalSettings: Record<string, unknown>;
    menuSections: unknown[];
    basic: { layout?: 'left' | 'center' | 'right' };
  };
}

interface QuickCommand {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  prompt: string;
}

// ==================== Quick Commands ====================

const quickCommands: QuickCommand[] = [
  {
    id: 'optimize-layout',
    label: '优化布局',
    description: '自动调整最佳布局',
    icon: <Layout className="w-4 h-4" />,
    prompt: '请帮我优化简历的整体布局，让它看起来更专业',
  },
  {
    id: 'adjust-spacing',
    label: '调整间距',
    description: '优化内容间距',
    icon: <AlignLeft className="w-4 h-4" />,
    prompt: '请调整简历的间距，让内容更加紧凑但易读',
  },
  {
    id: 'change-theme',
    label: '更换主题',
    description: '推荐合适的配色',
    icon: <Palette className="w-4 h-4" />,
    prompt: '请推荐一个适合技术岗位的简历配色方案',
  },
  {
    id: 'adjust-font',
    label: '调整字体',
    description: '优化字体大小',
    icon: <Type className="w-4 h-4" />,
    prompt: '请调整简历的字体大小，确保层次分明',
  },
];

// ==================== Comparison View ====================

interface ComparisonViewProps {
  original: {
    globalSettings: Record<string, unknown>;
    menuSections: unknown[];
    basic: { layout?: 'left' | 'center' | 'right' };
  };
  modified: LayoutChanges;
  onConfirm: () => void;
  onCancel: () => void;
}

function ComparisonView({ original, modified, onConfirm, onCancel }: ComparisonViewProps) {
  const [showDiff, setShowDiff] = useState(true);

  const changes: { key: string; before: unknown; after: unknown }[] = [];

  if (modified.globalSettings) {
    Object.entries(modified.globalSettings).forEach(([key, value]) => {
      if (original.globalSettings[key] !== value) {
        changes.push({
          key: `全局设置 / ${key}`,
          before: original.globalSettings[key],
          after: value,
        });
      }
    });
  }

  if (modified.basic?.layout && original.basic.layout !== modified.basic.layout) {
    changes.push({
      key: '基本信息 / 布局',
      before: original.basic.layout || 'center',
      after: modified.basic.layout,
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-violet-500" />
          <span className="text-sm font-medium">变更对比</span>
          <Badge variant="secondary" className="text-xs">
            {changes.length} 项变更
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDiff(!showDiff)}
          className="h-7 text-xs"
        >
          {showDiff ? <EyeOff className="w-3 h-3 mr-1" /> : <Eye className="w-3 h-3 mr-1" />}
          {showDiff ? '隐藏详情' : '显示详情'}
        </Button>
      </div>

      <AnimatePresence>
        {showDiff && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {changes.map((change, i) => (
                <div
                  key={i}
                  className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-stone-50 dark:bg-stone-800/50"
                >
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">{change.key}</div>
                    <div className="text-xs p-1.5 rounded bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 line-through">
                      {String(change.before)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">&nbsp;</div>
                    <div className="text-xs p-1.5 rounded bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400">
                      {String(change.after)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="flex-1 h-8 text-xs"
        >
          <Undo2 className="w-3 h-3 mr-1" />
          取消预览
        </Button>
        <Button
          size="sm"
          onClick={onConfirm}
          className="flex-1 h-8 text-xs bg-violet-600 hover:bg-violet-700"
        >
          <Check className="w-3 h-3 mr-1" />
          确认应用
        </Button>
      </div>
    </div>
  );
}

// ==================== Main Component ====================

interface EnhancedAILayoutChatProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEFAULT_WIDTH = 420;
const DEFAULT_HEIGHT = 500;
const MIN_WIDTH = 360;
const MIN_HEIGHT = 320;

export default function EnhancedAILayoutChat({
  open,
  onOpenChange,
}: EnhancedAILayoutChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<PendingChanges | null>(null);
  const [showQuickCommands, setShowQuickCommands] = useState(true);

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
    isConfigured,
  } = useAIConfigStore();

  const { activeResume, updateResume, setResumeWithoutHistory } = useResumeStore();

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (open) {
      setMessages([]);
      setInputValue('');
      setPendingChanges(null);
      setPosition({ x: 20, y: 20 });
      setSize({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
    }
  }, [open]);

  // Apply pending changes preview
  useEffect(() => {
    if (pendingChanges && open && activeResume) {
      const updates: Record<string, unknown> = {};
      
      if (pendingChanges.changes.menuSections && pendingChanges.changes.menuSections.length > 0) {
        updates.menuSections = pendingChanges.changes.menuSections;
      }
      if (pendingChanges.changes.globalSettings && Object.keys(pendingChanges.changes.globalSettings).length > 0) {
        updates.globalSettings = {
          ...activeResume.globalSettings,
          ...pendingChanges.changes.globalSettings,
        };
      }
      if (pendingChanges.changes.basic?.layout) {
        updates.basic = {
          ...activeResume.basic,
          layout: pendingChanges.changes.basic.layout,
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

  // Drag handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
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
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);
        }
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || inputValue.trim();
    if (!text || isLoading) return;

    if (!isConfigured()) {
      toast.error('请先配置 AI 服务');
      return;
    }

    if (!activeResume) {
      toast.error('请先选择一份简历');
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);
    setShowQuickCommands(false);

    abortControllerRef.current = new AbortController();

    try {
      const config = AI_MODEL_CONFIGS[selectedModel];
      const apiKey =
        selectedModel === 'doubao'
          ? doubaoApiKey
          : selectedModel === 'openai'
            ? openaiApiKey
            : selectedModel === 'gemini'
              ? geminiApiKey
              : selectedModel === 'nvidia'
                ? nvidiaApiKey
                : deepseekApiKey;
      const modelId =
        selectedModel === 'doubao'
          ? doubaoModelId
          : selectedModel === 'openai'
            ? openaiModelId
            : selectedModel === 'gemini'
              ? geminiModelId
              : selectedModel === 'nvidia'
                ? nvidiaModelId
                : deepseekModelId;

      const response = await fetch('/api/layout-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userMessage: text,
          currentSettings: {
            globalSettings: activeResume.globalSettings,
            menuSections: activeResume.menuSections,
            basic: { layout: activeResume.basic?.layout },
          },
          apiKey,
          apiEndpoint: selectedModel === 'openai' ? openaiApiEndpoint : undefined,
          model: config.requiresModelId ? modelId : config.defaultModel,
          modelType: selectedModel,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `请求失败 (${response.status})`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || '请求失败');
      }

      const assistantContent = data.rawContent || '';
      const parsedResult = data.result;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: parsedResult?.description || assistantContent,
        timestamp: new Date(),
        changes: parsedResult,
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (parsedResult && (parsedResult.globalSettings || parsedResult.menuSections || parsedResult.basic)) {
        setPendingChanges({
          changes: parsedResult,
          originalSnapshot: {
            globalSettings: { ...activeResume.globalSettings },
            menuSections: [...activeResume.menuSections],
            basic: { ...activeResume.basic },
          },
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
      console.error('Layout chat error:', error);
      toast.error('请求失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!activeResume || !pendingChanges) return;

    try {
      const updates: Record<string, unknown> = {};
      
      if (pendingChanges.changes.menuSections && pendingChanges.changes.menuSections.length > 0) {
        updates.menuSections = pendingChanges.changes.menuSections;
      }
      if (pendingChanges.changes.globalSettings && Object.keys(pendingChanges.changes.globalSettings).length > 0) {
        updates.globalSettings = {
          ...activeResume.globalSettings,
          ...pendingChanges.changes.globalSettings,
        };
      }
      if (pendingChanges.changes.basic?.layout) {
        updates.basic = {
          ...activeResume.basic,
          layout: pendingChanges.changes.basic.layout,
        };
      }
      
      if (Object.keys(updates).length > 0) {
        updateResume(activeResume.id, updates);
      }
      
      toast.success('已应用更改');
      setPendingChanges(null);
      onOpenChange(false);
    } catch (error) {
      console.error('Confirm error:', error);
      toast.error('应用失败');
    }
  };

  const handleCancel = () => {
    if (!activeResume || !pendingChanges) return;

    try {
      setResumeWithoutHistory(activeResume.id, {
        globalSettings: pendingChanges.originalSnapshot.globalSettings,
        menuSections: pendingChanges.originalSnapshot.menuSections,
        basic: pendingChanges.originalSnapshot.basic,
      });
    } catch (error) {
      console.error("Failed to cancel preview:", error);
    }
    setPendingChanges(null);
    toast.info('已取消预览');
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
    if (e.key === 'Enter' && !e.shiftKey) {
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
        'fixed z-[9999] flex flex-col',
        'bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm',
        'border border-neutral-200 dark:border-neutral-700',
        'rounded-xl shadow-2xl',
        'select-none',
        pendingChanges && 'ring-2 ring-violet-500/50'
      )}
      style={{
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height,
      }}
    >
      {/* Header */}
      <div
        className={cn(
          'flex items-center justify-between px-3 py-2',
          'border-b border-neutral-200 dark:border-neutral-700',
          'cursor-move'
        )}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-neutral-400" />
          <Sparkles className={cn(
            'h-4 w-4',
            pendingChanges ? 'text-violet-500 animate-pulse' : 'text-violet-500'
          )} />
          <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
            AI 布局助手
          </span>
          {pendingChanges && (
            <Badge className="text-xs bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
              预览中
            </Badge>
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

      {/* Content */}
      <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
        {/* Messages */}
        <ScrollArea className="flex-1 p-3">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-neutral-400 dark:text-neutral-500 py-8">
              <Wand2 className="w-8 h-8 mb-3 opacity-50" />
              <p className="text-xs text-center mb-4">描述您想要的布局效果</p>
              
              {/* Quick Commands */}
              {showQuickCommands && (
                <div className="w-full space-y-2">
                  <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                    <Lightbulb className="w-3 h-3" />
                    快捷指令
                  </div>
                  {quickCommands.map((cmd) => (
                    <button
                      key={cmd.id}
                      onClick={() => handleSendMessage(cmd.prompt)}
                      className={cn(
                        'w-full flex items-center gap-3 p-3 rounded-lg',
                        'bg-stone-50 dark:bg-stone-800/50',
                        'hover:bg-stone-100 dark:hover:bg-stone-800',
                        'border border-stone-200 dark:border-stone-700',
                        'transition-all text-left'
                      )}
                    >
                      <div className="p-2 rounded-lg bg-violet-100 dark:bg-violet-900/30">
                        <span className="text-violet-600 dark:text-violet-400">{cmd.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-stone-700 dark:text-stone-300">
                          {cmd.label}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          {cmd.description}
                        </div>
                      </div>
                      <ChevronDown className="w-4 h-4 text-stone-400 rotate-[-90deg]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    'flex gap-2',
                    message.role === 'user' ? 'flex-row-reverse' : ''
                  )}
                >
                  <div
                    className={cn(
                      'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center',
                      message.role === 'user'
                        ? 'bg-violet-500 text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                    )}
                  >
                    {message.role === 'user' ? (
                      <User className="h-3 w-3" />
                    ) : (
                      <Bot className="h-3 w-3" />
                    )}
                  </div>
                  <div
                    className={cn(
                      'flex-1 max-w-[85%] rounded-lg p-3',
                      message.role === 'user'
                        ? 'bg-violet-50 dark:bg-violet-900/20'
                        : 'bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700'
                    )}
                  >
                    <p className="text-xs text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap leading-relaxed">
                      {message.content || '...'}
                    </p>
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Comparison View */}
        {pendingChanges && (
          <div className="p-3 border-t border-neutral-200 dark:border-neutral-700 bg-violet-50/50 dark:bg-violet-900/10">
            <ComparisonView
              original={pendingChanges.originalSnapshot}
              modified={pendingChanges.changes}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          </div>
        )}

        {/* Input */}
        <div className="p-3 border-t border-neutral-200 dark:border-neutral-700">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="描述您想要的布局效果..."
              className={cn(
                'flex-1 resize-none text-xs',
                'bg-white dark:bg-neutral-800',
                'border-neutral-300 dark:border-neutral-600',
                'focus:border-violet-400 dark:focus:border-violet-500',
                'focus:ring-1 focus:ring-violet-200 dark:focus:ring-violet-800'
              )}
              rows={2}
              disabled={isLoading}
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isLoading}
              className={cn(
                'self-end h-[52px] px-4',
                'bg-violet-600 hover:bg-violet-700',
                'text-white border-none'
              )}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Quick Actions */}
          {!pendingChanges && (
            <div className="flex items-center justify-between mt-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-7 text-xs">
                    <Lightbulb className="w-3 h-3 mr-1" />
                    快捷指令
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  {quickCommands.map((cmd) => (
                    <DropdownMenuItem
                      key={cmd.id}
                      onClick={() => handleSendMessage(cmd.prompt)}
                      className="flex items-center gap-2"
                    >
                      <span className="text-violet-500">{cmd.icon}</span>
                      <div>
                        <div className="text-sm">{cmd.label}</div>
                        <div className="text-xs text-muted-foreground">{cmd.description}</div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMessages([]);
                  setPendingChanges(null);
                  setShowQuickCommands(true);
                }}
                className="h-7 text-xs"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                重置
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Resize Handle */}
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
