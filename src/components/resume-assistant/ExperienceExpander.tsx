'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RefreshCw, Check, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ExpandedExperience } from '@/types/assistant';
import { useAIConfigStore } from '@/store/useAIConfigStore';

interface ExperienceExpanderProps {
  position?: string;
  company?: string;
  currentDescription?: string;
  onApply: (expandedDescription: string) => void;
  className?: string;
}

export function ExperienceExpander({
  position = '',
  company = '',
  currentDescription = '',
  onApply,
  className,
}: ExperienceExpanderProps) {
  const [briefInput, setBriefInput] = useState(currentDescription);
  const [expandedResult, setExpandedResult] = useState<ExpandedExperience | null>(null);
  const [selectedBulletPoints, setSelectedBulletPoints] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInput, setShowInput] = useState(true);

  const { selectedModel, doubaoApiKey, deepseekApiKey, openaiApiKey, geminiApiKey, nvidiaApiKey } = useAIConfigStore();

  const getApiKey = () => {
    switch (selectedModel) {
      case 'doubao': return doubaoApiKey;
      case 'deepseek': return deepseekApiKey;
      case 'openai': return openaiApiKey;
      case 'gemini': return geminiApiKey;
      case 'nvidia': return nvidiaApiKey;
      default: return '';
    }
  };

  const handleExpand = useCallback(async () => {
    if (!briefInput.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const apiKey = getApiKey();
      if (!apiKey) {
        setError('请先在 AI 服务商设置中配置 API Key');
        setIsLoading(false);
        return;
      }

      const response = await fetch('/api/resume-assistant/expand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefDescription: briefInput,
          position,
          company,
          modelType: selectedModel,
          apiKey,
        }),
      });

      if (!response.ok) {
        throw new Error('AI 扩展失败');
      }

      const result: ExpandedExperience = await response.json();
      setExpandedResult(result);
      setSelectedBulletPoints(new Set(result.bulletPoints.map((_, i) => i)));
      setShowInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '扩展经历失败');
    } finally {
      setIsLoading(false);
    }
  }, [briefInput, position, company, selectedModel]);

  const toggleBulletPoint = (index: number) => {
    const newSelected = new Set(selectedBulletPoints);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedBulletPoints(newSelected);
  };

  const handleApply = () => {
    if (!expandedResult) return;
    
    const selectedPoints = Array.from(selectedBulletPoints)
      .map(i => expandedResult.bulletPoints[i])
      .filter(Boolean)
      .join('\n');
    
    onApply(selectedPoints);
  };

  const handleReset = () => {
    setExpandedResult(null);
    setSelectedBulletPoints(new Set());
    setShowInput(true);
    setError(null);
  };

  return (
    <div className={cn('w-full space-y-5', className)}>
      {showInput && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
              简短描述
            </label>
            <Textarea
              value={briefInput}
              onChange={(e) => setBriefInput(e.target.value)}
              placeholder="例如：负责公司官网的开发和维护工作，使用 Vue.js 和 Node.js 技术栈..."
              rows={4}
              className="resize-none rounded-xl border-stone-200 dark:border-stone-700 focus:border-stone-400 dark:focus:border-stone-500 focus:ring-stone-200 dark:focus:ring-stone-800 transition-all bg-white dark:bg-stone-900"
            />
          </div>

          <Button
            onClick={handleExpand}
            disabled={!briefInput.trim() || isLoading}
            className="w-full rounded-lg h-10 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                AI 正在扩展...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                开始扩展
              </>
            )}
          </Button>
        </div>
      )}

      {expandedResult && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              扩展结果
            </span>
            <Button variant="ghost" size="sm" onClick={handleReset} className="rounded-lg h-8 text-xs text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              重新输入
            </Button>
          </div>

          {/* 关键词标签 */}
          <div className="space-y-2">
            <label className="text-xs text-stone-500 dark:text-stone-400">
              提取的关键词
            </label>
            <div className="flex flex-wrap gap-2">
              {expandedResult.keywords.map((keyword, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs font-medium hover:bg-stone-200 dark:hover:bg-stone-700"
                >
                  {keyword}
                </Badge>
              ))}
            </div>
          </div>

          {/* 生成的要点 */}
          <div className="space-y-2">
            <label className="text-xs text-stone-500 dark:text-stone-400">
              生成的要点（点击选择要应用的内容）
            </label>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {expandedResult.bulletPoints.map((point, i) => (
                <div
                  key={i}
                  onClick={() => toggleBulletPoint(i)}
                  className={cn(
                    'p-4 rounded-xl cursor-pointer transition-all',
                    selectedBulletPoints.has(i)
                      ? 'bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-200 dark:ring-amber-800'
                      : 'bg-stone-50 dark:bg-stone-800/50 hover:bg-stone-100 dark:hover:bg-stone-800'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 transition-all',
                      selectedBulletPoints.has(i)
                        ? 'bg-amber-500 text-white'
                        : 'bg-stone-200 dark:bg-stone-700'
                    )}>
                      {selectedBulletPoints.has(i) && (
                        <Check className="w-3 h-3" />
                      )}
                    </div>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{point}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 优化建议 */}
          {expandedResult.suggestions.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs text-stone-500 dark:text-stone-400">
                优化建议
              </label>
              <div className="space-y-2">
                {expandedResult.suggestions.map((suggestion, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400 p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50">
                    <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handleExpand}
              disabled={isLoading}
              className="flex-1 rounded-lg h-9 text-sm"
            >
              <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', isLoading && 'animate-spin')} />
              重新生成
            </Button>
            <Button
              onClick={handleApply}
              disabled={selectedBulletPoints.size === 0}
              className="flex-1 rounded-lg h-9 text-sm bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
            >
              <Check className="w-3.5 h-3.5 mr-1.5" />
              应用到简历
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}
