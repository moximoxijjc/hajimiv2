'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Command,
  Search,
  Sparkles,
  FileText,
  Wand2,
  Target,
  Languages,
  Layout,
  Palette,
  Download,
  Settings,
  HelpCircle,
  Keyboard,
  ArrowRight,
  Check,
  Loader2,
  FileSearch,
  TrendingUp,
  MessageSquare,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// ==================== Types ====================

export interface AICommand {
  id: string;
  label: string;
  description: string;
  category: 'optimize' | 'content' | 'layout' | 'export' | 'settings';
  icon: React.ReactNode;
  shortcut?: string;
  action: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  badge?: string;
}

interface AICommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOptimize?: () => void;
  onPolish?: () => void;
  onKeywordMatch?: () => void;
  onHealthCheck?: () => void;
  onLayoutAssist?: () => void;
  onExport?: () => void;
  onSettings?: () => void;
  customCommands?: AICommand[];
}

// ==================== Default Commands ====================

const defaultCommands: Omit<AICommand, 'action'>[] = [
  {
    id: 'optimize-resume',
    label: '智能优化简历',
    description: '一键优化简历内容和结构',
    category: 'optimize',
    icon: <Sparkles className="w-4 h-4" />,
    shortcut: '⌘⇧O',
    badge: '推荐',
  },
  {
    id: 'polish-content',
    label: '润色当前内容',
    description: '优化选中的文本内容',
    category: 'content',
    icon: <Wand2 className="w-4 h-4" />,
    shortcut: '⌘⇧P',
  },
  {
    id: 'keyword-match',
    label: '关键词匹配分析',
    description: '分析简历与职位描述的匹配度',
    category: 'optimize',
    icon: <Target className="w-4 h-4" />,
    shortcut: '⌘⇧K',
  },
  {
    id: 'health-check',
    label: '简历健康度检测',
    description: '全面检测简历质量',
    category: 'optimize',
    icon: <FileSearch className="w-4 h-4" />,
    shortcut: '⌘⇧H',
  },
  {
    id: 'quantify-achievements',
    label: '量化成就助手',
    description: '将描述转化为量化成果',
    category: 'content',
    icon: <TrendingUp className="w-4 h-4" />,
  },
  {
    id: 'expand-experience',
    label: '扩展工作经历',
    description: 'AI 帮助扩展工作描述',
    category: 'content',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'translate-content',
    label: '翻译内容',
    description: '将简历翻译为其他语言',
    category: 'content',
    icon: <Languages className="w-4 h-4" />,
  },
  {
    id: 'layout-assist',
    label: '布局助手',
    description: 'AI 辅助调整简历布局',
    category: 'layout',
    icon: <Layout className="w-4 h-4" />,
    shortcut: '⌘⇧L',
  },
  {
    id: 'theme-suggest',
    label: '主题推荐',
    description: '根据职位推荐配色方案',
    category: 'layout',
    icon: <Palette className="w-4 h-4" />,
  },
  {
    id: 'export-pdf',
    label: '导出 PDF',
    description: '将简历导出为 PDF 文件',
    category: 'export',
    icon: <Download className="w-4 h-4" />,
    shortcut: '⌘⇧E',
  },
  {
    id: 'ai-settings',
    label: 'AI 服务设置',
    description: '配置 AI 模型和 API',
    category: 'settings',
    icon: <Settings className="w-4 h-4" />,
    shortcut: '⌘,',
  },
  {
    id: 'keyboard-shortcuts',
    label: '快捷键帮助',
    description: '查看所有快捷键',
    category: 'settings',
    icon: <Keyboard className="w-4 h-4" />,
    shortcut: '⌘/',
  },
];

// ==================== Category Config ====================

const categoryConfig = {
  optimize: {
    label: '优化',
    order: 1,
    color: 'text-violet-500',
    bgColor: 'bg-violet-100 dark:bg-violet-900/30',
  },
  content: {
    label: '内容',
    order: 2,
    color: 'text-blue-500',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
  },
  layout: {
    label: '布局',
    order: 3,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-100 dark:bg-emerald-900/30',
  },
  export: {
    label: '导出',
    order: 4,
    color: 'text-amber-500',
    bgColor: 'bg-amber-100 dark:bg-amber-900/30',
  },
  settings: {
    label: '设置',
    order: 5,
    color: 'text-stone-500',
    bgColor: 'bg-stone-100 dark:bg-stone-800',
  },
};

// ==================== Main Component ====================

export function AICommandPalette({
  open,
  onOpenChange,
  onOptimize,
  onPolish,
  onKeywordMatch,
  onHealthCheck,
  onLayoutAssist,
  onExport,
  onSettings,
  customCommands,
}: AICommandPaletteProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loadingCommands, setLoadingCommands] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  // Build commands with actions
  const commands = useMemo<AICommand[]>(() => {
    const baseCommands = defaultCommands.map((cmd) => {
      let action: () => void | Promise<void> = () => {};

      switch (cmd.id) {
        case 'optimize-resume':
          action = onOptimize || (() => toast.info('智能优化功能'));
          break;
        case 'polish-content':
          action = onPolish || (() => toast.info('润色功能'));
          break;
        case 'keyword-match':
          action = onKeywordMatch || (() => toast.info('关键词匹配功能'));
          break;
        case 'health-check':
          action = onHealthCheck || (() => toast.info('健康度检测功能'));
          break;
        case 'layout-assist':
          action = onLayoutAssist || (() => toast.info('布局助手功能'));
          break;
        case 'export-pdf':
          action = onExport || (() => toast.info('导出功能'));
          break;
        case 'ai-settings':
          action = onSettings || (() => toast.info('设置功能'));
          break;
        default:
          action = () => toast.info(`执行: ${cmd.label}`);
      }

      return {
        ...cmd,
        action,
        loading: loadingCommands.has(cmd.id),
      };
    });

    if (customCommands) {
      return [...baseCommands, ...customCommands];
    }

    return baseCommands;
  }, [
    onOptimize,
    onPolish,
    onKeywordMatch,
    onHealthCheck,
    onLayoutAssist,
    onExport,
    onSettings,
    customCommands,
    loadingCommands,
  ]);

  // Filter commands
  const filteredCommands = useMemo(() => {
    let result = commands;

    if (selectedCategory) {
      result = result.filter((cmd) => cmd.category === selectedCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (cmd) =>
          cmd.label.toLowerCase().includes(query) ||
          cmd.description.toLowerCase().includes(query)
      );
    }

    return result;
  }, [commands, selectedCategory, searchQuery]);

  // Group commands by category
  const groupedCommands = useMemo(() => {
    const groups: Record<string, AICommand[]> = {};

    filteredCommands.forEach((cmd) => {
      if (!groups[cmd.category]) {
        groups[cmd.category] = [];
      }
      groups[cmd.category].push(cmd);
    });

    return Object.entries(groups)
      .sort((a, b) => categoryConfig[a[0] as keyof typeof categoryConfig].order - categoryConfig[b[0] as keyof typeof categoryConfig].order);
  }, [filteredCommands]);

  // Handle command execution
  const handleCommand = useCallback(async (command: AICommand) => {
    if (command.disabled || command.loading) return;

    setLoadingCommands((prev) => new Set([...prev, command.id]));

    try {
      await command.action();
      onOpenChange(false);
    } catch (error) {
      console.error('Command execution error:', error);
      toast.error(`执行失败: ${command.label}`);
    } finally {
      setLoadingCommands((prev) => {
        const next = new Set(prev);
        next.delete(command.id);
        return next;
      });
    }
  }, [onOpenChange]);

  // Reset state on close
  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setSelectedCategory(null);
    }
  }, [open]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [open]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command className="rounded-xl overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center border-b px-3 bg-stone-50 dark:bg-stone-900">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <CommandInput
            ref={inputRef}
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder="搜索 AI 功能..."
            className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
          <Badge variant="outline" className="ml-2 text-xs">
            ESC
          </Badge>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1 px-3 py-2 border-b overflow-x-auto">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
              !selectedCategory
                ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
            )}
          >
            全部
          </button>
          {Object.entries(categoryConfig).map(([key, config]) => {
            const count = commands.filter((c) => c.category === key).length;
            if (count === 0) return null;
            return (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
                  selectedCategory === key
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
                )}
              >
                {config.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Command List */}
        <CommandList className="max-h-[400px] overflow-y-auto">
          <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <Search className="w-8 h-8 opacity-30" />
              <span>未找到相关功能</span>
            </div>
          </CommandEmpty>

          {groupedCommands.map(([category, cmds], groupIndex) => {
            const config = categoryConfig[category as keyof typeof categoryConfig];
            return (
              <CommandGroup key={category} heading={config.label}>
                {cmds.map((cmd) => (
                  <CommandItem
                    key={cmd.id}
                    value={`${cmd.label} ${cmd.description}`}
                    onSelect={() => handleCommand(cmd)}
                    disabled={cmd.disabled}
                    className={cn(
                      'flex items-center gap-3 px-3 py-3 cursor-pointer',
                      'aria-selected:bg-stone-100 dark:aria-selected:bg-stone-800',
                      cmd.disabled && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    <div className={cn('p-2 rounded-lg', config.bgColor)}>
                      <span className={config.color}>
                        {cmd.loading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          cmd.icon
                        )}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{cmd.label}</span>
                        {cmd.badge && (
                          <Badge className="text-xs bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                            {cmd.badge}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {cmd.description}
                      </p>
                    </div>
                    {cmd.shortcut && (
                      <CommandShortcut className="text-xs">
                        {cmd.shortcut}
                      </CommandShortcut>
                    )}
                    <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </CommandItem>
                ))}
                {groupIndex < groupedCommands.length - 1 && (
                  <CommandSeparator className="my-1" />
                )}
              </CommandGroup>
            );
          })}
        </CommandList>

        {/* Footer */}
        <div className="flex items-center justify-between px-3 py-2 border-t bg-stone-50 dark:bg-stone-900 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Keyboard className="w-3 h-3" />
              <span>↑↓ 导航</span>
            </span>
            <span className="flex items-center gap-1">
              <span>↵ 选择</span>
            </span>
          </div>
          <span className="flex items-center gap-1">
            <HelpCircle className="w-3 h-3" />
            <span>输入关键词搜索功能</span>
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}

// ==================== Hook for Keyboard Shortcut ====================

export function useAICommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('keydown', down);
      }
    };
  }, []);

  return { open, setOpen };
}

// ==================== Floating Trigger Button ====================

interface AICommandTriggerProps {
  onClick: () => void;
  className?: string;
}

export function AICommandTrigger({ onClick, className }: AICommandTriggerProps) {
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        'fixed bottom-6 right-6 z-40',
        'flex items-center gap-2 px-4 py-3',
        'bg-gradient-to-r from-violet-600 to-indigo-600',
        'hover:from-violet-700 hover:to-indigo-700',
        'text-white rounded-full shadow-lg shadow-violet-500/25',
        'transition-all duration-200',
        className
      )}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <Sparkles className="w-5 h-5" />
      <span className="text-sm font-medium">AI 助手</span>
      <Badge className="bg-white/20 text-white text-xs px-1.5 py-0.5 ml-1">
        ⌘K
      </Badge>
    </motion.button>
  );
}

export default AICommandPalette;
