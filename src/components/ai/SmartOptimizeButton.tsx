'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Loader2, 
  Check, 
  ChevronDown, 
  FileText,
  Target,
  Zap,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAIConfigStore } from '@/store/useAIConfigStore';
import { ResumeData } from '@/types/resume';
import { AI_MODEL_CONFIGS } from '@/config/ai';
import { useTranslations } from '@/i18n/compat/client';

export interface OptimizationResult {
  success: boolean;
  score: number;
  improvements: OptimizationItem[];
  summary: string;
}

export interface OptimizationItem {
  id: string;
  type: 'content' | 'structure' | 'keyword' | 'grammar';
  title: string;
  description: string;
  before?: string;
  after?: string;
  applied: boolean;
}

interface SmartOptimizeButtonProps {
  resumeData: ResumeData | null;
  onOptimize?: (result: OptimizationResult) => void;
  onApplyItem?: (item: OptimizationItem) => void;
  className?: string;
  variant?: 'default' | 'compact' | 'minimal';
}

type OptimizeMode = 'quick' | 'full' | 'targeted';

export function SmartOptimizeButton({
  resumeData,
  onOptimize,
  onApplyItem,
  className,
  variant = 'default',
}: SmartOptimizeButtonProps) {
  const t = useTranslations("smartOptimize");
  
  const optimizeModes = [
    {
      id: 'quick' as const,
      label: t('modes.quick.label'),
      description: t('modes.quick.description'),
      icon: Zap,
      estimatedTime: t('modes.quick.estimatedTime'),
    },
    {
      id: 'full' as const,
      label: t('modes.full.label'),
      description: t('modes.full.description'),
      icon: FileText,
      estimatedTime: t('modes.full.estimatedTime'),
    },
    {
      id: 'targeted' as const,
      label: t('modes.targeted.label'),
      description: t('modes.targeted.description'),
      icon: Target,
      estimatedTime: t('modes.targeted.estimatedTime'),
    },
  ];
  
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [currentMode, setCurrentMode] = useState<OptimizeMode>('quick');
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);

  const {
    selectedModel,
    doubaoApiKey,
    deepseekApiKey,
    openaiApiKey,
    geminiApiKey,
    nvidiaApiKey,
    isConfigured,
  } = useAIConfigStore();
  
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const getApiKey = useCallback(() => {
    switch (selectedModel) {
      case 'doubao': return doubaoApiKey;
      case 'deepseek': return deepseekApiKey;
      case 'openai': return openaiApiKey;
      case 'gemini': return geminiApiKey;
      case 'nvidia': return nvidiaApiKey;
      default: return '';
    }
  }, [selectedModel, doubaoApiKey, deepseekApiKey, openaiApiKey, geminiApiKey, nvidiaApiKey]);

  const simulateProgress = useCallback((mode: OptimizeMode) => {
    const steps = mode === 'quick' ? 3 : mode === 'full' ? 5 : 4;
    const texts = {
      quick: [t('progress.quick.0'), t('progress.quick.1'), t('progress.quick.2')],
      full: [t('progress.full.0'), t('progress.full.1'), t('progress.full.2'), t('progress.full.3'), t('progress.full.4')],
      targeted: [t('progress.targeted.0'), t('progress.targeted.1'), t('progress.targeted.2'), t('progress.targeted.3')],
    };

    let currentStep = 0;
    setProgress(0);
    setProgressText(texts[mode][0]);

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    intervalRef.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        return;
      }
      
      currentStep++;
      if (currentStep < steps) {
        setProgress((currentStep / steps) * 100);
        setProgressText(texts[mode][currentStep]);
      } else {
        setProgress(100);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    }, mode === 'quick' ? 3000 : mode === 'full' ? 6000 : 4000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const handleOptimize = useCallback(async (mode: OptimizeMode) => {
    if (!resumeData) {
      toast.error(t('errors.noResume'));
      return;
    }

    if (!isConfigured()) {
      toast.error(t('errors.noAIConfig'));
      return;
    }

    setIsLoading(true);
    setProgress(0);
    setResult(null);
    setCurrentMode(mode);

    const cleanup = simulateProgress(mode);

    try {
      const apiKey = getApiKey();
      const config = AI_MODEL_CONFIGS[selectedModel];

      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `请分析以下简历并提供优化建议:\n\n${JSON.stringify(resumeData, null, 2)}`,
          apiKey,
          model: config.defaultModel,
          modelType: selectedModel,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || t('errors.optimizeFailed'));
      }

      const data = await response.json();
      
      if (!isMountedRef.current) return;
      
      const optimizationResult: OptimizationResult = {
        success: true,
        score: 85,
        improvements: [
          {
            id: '1',
            type: 'content',
            title: t('suggestions.title'),
            description: data.content?.substring(0, 200) || t('suggestions.defaultDescription'),
            applied: false,
          }
        ],
        summary: t('suggestions.summary'),
      };
      
      setResult(optimizationResult);
      setShowResult(true);
      onOptimize?.(optimizationResult);

      toast.success(t('success.optimizeComplete'));
    } catch (error) {
      console.error('Optimization error:', error);
      if (isMountedRef.current) {
        toast.error(error instanceof Error ? error.message : t('errors.optimizeFailedRetry'));
      }
    } finally {
      cleanup();
      if (isMountedRef.current) {
        setIsLoading(false);
        setProgress(0);
        setProgressText('');
      }
    }
  }, [resumeData, isConfigured, getApiKey, selectedModel, simulateProgress, onOptimize]);

  const handleApplyItem = useCallback((item: OptimizationItem) => {
    onApplyItem?.(item);
    setResult(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        improvements: prev.improvements.map(i => 
          i.id === item.id ? { ...i, applied: true } : i
        ),
      };
    });
    toast.success(t('success.applied', { title: item.title }));
  }, [onApplyItem, t]);

  const handleApplyAll = useCallback(() => {
    if (!result) return;
    result.improvements.forEach(item => {
      if (!item.applied) {
        onApplyItem?.(item);
      }
    });
    setResult(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        improvements: prev.improvements.map(i => ({ ...i, applied: true })),
      };
    });
    toast.success(t('success.appliedAll'));
  }, [result, onApplyItem, t]);

  const getTypeIcon = (type: OptimizationItem['type']) => {
    switch (type) {
      case 'content': return <FileText className="w-4 h-4" />;
      case 'structure': return <Target className="w-4 h-4" />;
      case 'keyword': return <Zap className="w-4 h-4" />;
      case 'grammar': return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: OptimizationItem['type']) => {
    switch (type) {
      case 'content': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
      case 'structure': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300';
      case 'keyword': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
      case 'grammar': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300';
    }
  };

  const getTypeLabel = (type: OptimizationItem['type']) => {
    switch (type) {
      case 'content': return t('types.content');
      case 'structure': return t('types.structure');
      case 'keyword': return t('types.keyword');
      case 'grammar': return t('types.grammar');
    }
  };

  if (variant === 'minimal') {
    return (
      <>
        <Button
          onClick={() => handleOptimize('quick')}
          disabled={isLoading || !resumeData}
          className={cn('relative overflow-hidden', className)}
          size="iconSm"
        >
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
              >
                <Loader2 className="w-4 h-4 animate-spin" />
              </motion.div>
            ) : (
              <motion.div
                key="sparkles"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
              >
                <Sparkles className="w-4 h-4" />
              </motion.div>
            )}
          </AnimatePresence>
        </Button>

        <OptimizationResultDialog
          open={showResult}
          onOpenChange={setShowResult}
          result={result}
          onApplyItem={handleApplyItem}
          onApplyAll={handleApplyAll}
        />
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <Button
          onClick={() => handleOptimize('quick')}
          disabled={isLoading || !resumeData}
          className={cn(
            'relative overflow-hidden gap-2',
            'bg-gradient-to-r from-violet-600 to-indigo-600',
            'hover:from-violet-700 hover:to-indigo-700',
            'text-white shadow-lg shadow-violet-500/25',
            className
          )}
          size="sm"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('result.optimizing')}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{t('result.smartOptimize')}</span>
            </>
          )}
        </Button>

        <OptimizationResultDialog
          open={showResult}
          onOpenChange={setShowResult}
          result={result}
          onApplyItem={handleApplyItem}
          onApplyAll={handleApplyAll}
        />
      </>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            disabled={isLoading || !resumeData}
            className={cn(
              'relative overflow-hidden gap-2',
              'bg-gradient-to-r from-violet-600 to-indigo-600',
              'hover:from-violet-700 hover:to-indigo-700',
              'text-white shadow-lg shadow-violet-500/25',
              className
            )}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('result.optimizingProgress', { progress: Math.round(progress) })}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t('result.smartOptimize')}</span>
                <ChevronDown className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {optimizeModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <DropdownMenuItem
                key={mode.id}
                onClick={() => handleOptimize(mode.id)}
                className="flex items-start gap-3 p-3"
              >
                <div className="p-2 rounded-lg bg-violet-100 dark:bg-violet-900/30">
                  <Icon className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{mode.label}</div>
                  <div className="text-xs text-muted-foreground">{mode.description}</div>
                  <div className="text-xs text-muted-foreground mt-1">{mode.estimatedTime}</div>
                </div>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Loading Progress Overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-neutral-900 rounded-2xl p-8 shadow-2xl max-w-sm w-full mx-4"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-6">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-16 h-16 rounded-full border-4 border-violet-200 dark:border-violet-900"
                  />
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-t-violet-600"
                  />
                  <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-violet-600" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{t('result.title')}</h3>
                <p className="text-sm text-muted-foreground mb-4">{progressText}</p>
                <Progress value={progress} className="w-full h-2" />
                <p className="text-xs text-muted-foreground mt-2">{Math.round(progress)}%</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <OptimizationResultDialog
        open={showResult}
        onOpenChange={setShowResult}
        result={result}
        onApplyItem={handleApplyItem}
        onApplyAll={handleApplyAll}
      />
    </>
  );
}

interface OptimizationResultDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: OptimizationResult | null;
  onApplyItem: (item: OptimizationItem) => void;
  onApplyAll: () => void;
}

function OptimizationResultDialog({
  open,
  onOpenChange,
  result,
  onApplyItem,
  onApplyAll,
}: OptimizationResultDialogProps) {
  const t = useTranslations("smartOptimize");
  
  if (!result) return null;

  const appliedCount = result.improvements.filter(i => i.applied).length;
  const totalCount = result.improvements.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-600" />
            {t('result.reportTitle')}
          </DialogTitle>
          <DialogDescription>{result.summary}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 py-4">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">{t('result.progressLabel')}</span>
              <span className="text-sm text-muted-foreground">
                {t('result.appliedCount', { applied: appliedCount, total: totalCount })}
              </span>
            </div>
            <Progress value={(appliedCount / totalCount) * 100} className="h-2" />
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-violet-600">{result.score}</div>
            <div className="text-xs text-muted-foreground">优化评分</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {result.improvements.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'p-4 rounded-xl border transition-all',
                item.applied
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800'
                  : 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700'
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn('p-2 rounded-lg', getTypeColor(item.type))}>
                  {getTypeIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{item.title}</span>
                    <Badge variant="outline" className="text-xs">
                      {getTypeLabel(item.type)}
                    </Badge>
                    {item.applied && (
                      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                        <Check className="w-3 h-3 mr-1" />
                        已应用
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{item.description}</p>
                  
                  {item.before && item.after && (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-xs">
                        <div className="text-rose-600 dark:text-rose-400 font-medium mb-1">修改前</div>
                        <p className="text-rose-700 dark:text-rose-300 line-through">{item.before}</p>
                      </div>
                      <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-xs">
                        <div className="text-emerald-600 dark:text-emerald-400 font-medium mb-1">修改后</div>
                        <p className="text-emerald-700 dark:text-emerald-300">{item.after}</p>
                      </div>
                    </div>
                  )}
                </div>
                {!item.applied && (
                  <Button
                    size="sm"
                    onClick={() => onApplyItem(item)}
                    className="shrink-0"
                  >
                    应用
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
          {appliedCount < totalCount && (
            <Button onClick={onApplyAll}>
              应用全部 ({totalCount - appliedCount})
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default SmartOptimizeButton;
