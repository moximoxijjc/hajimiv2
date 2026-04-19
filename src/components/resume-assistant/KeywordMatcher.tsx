'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  CheckCircle2,
  XCircle,
  TrendingUp,
  FileSearch,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { KeywordMatchResult, JDKeyword } from '@/types/assistant';
import { ResumeData } from '@/types/resume';
import { useAIConfigStore } from '@/store/useAIConfigStore';

interface KeywordMatcherProps {
  resumeData: ResumeData | null;
  className?: string;
}

export function KeywordMatcher({
  resumeData,
  className,
}: KeywordMatcherProps) {
  const [jdText, setJdText] = useState('');
  const [matchResult, setMatchResult] = useState<KeywordMatchResult | null>(null);
  const [activeTab, setActiveTab] = useState<'matched' | 'missing'>('matched');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleMatch = useCallback(async () => {
    if (!jdText.trim() || !resumeData) return;
    
    const apiKey = getApiKey();
    if (!apiKey) {
      setError('请先在 AI 服务商设置中配置 API Key');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/resume-assistant/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jdText, resumeData, modelType: selectedModel, apiKey }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '关键词匹配失败');
      }

      const result: KeywordMatchResult = await response.json();
      setMatchResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '匹配失败');
    } finally {
      setIsLoading(false);
    }
  }, [jdText, resumeData, selectedModel]);

  const getMatchRateColor = (rate: number) => {
    if (rate >= 70) return 'text-amber-600 dark:text-amber-400';
    if (rate >= 50) return 'text-orange-500 dark:text-orange-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  const getMatchRateBg = (rate: number) => {
    if (rate >= 70) return 'bg-amber-400';
    if (rate >= 50) return 'bg-orange-400';
    return 'bg-rose-400';
  };

  const getKeywordTypeStyle = (type: JDKeyword['type']) => {
    switch (type) {
      case 'required':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300';
      case 'preferred':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
      case 'nice-to-have':
        return 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300';
    }
  };

  const getTypeLabel = (type: JDKeyword['type']) => {
    switch (type) {
      case 'required': return '必需';
      case 'preferred': return '优先';
      case 'nice-to-have': return '加分';
    }
  };

  const getCategoryLabel = (category: JDKeyword['category']) => {
    const labels: Record<string, string> = {
      skill: '技能',
      experience: '经验',
      education: '学历',
      certification: '证书',
    };
    return labels[category] || category;
  };

  if (!resumeData) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
            <Search className="w-6 h-6 text-stone-400" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center">请先创建或选择一份简历</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-5', className)}>
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
            职位描述 (JD)
          </label>
          <Textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="粘贴职位描述内容，AI 将自动提取关键词并分析匹配度..."
            rows={5}
            className="resize-none rounded-xl border-stone-200 dark:border-stone-700 focus:border-stone-400 dark:focus:border-stone-500 focus:ring-stone-200 dark:focus:ring-stone-800 transition-all bg-white dark:bg-stone-900"
          />
        </div>

        <Button
          onClick={handleMatch}
          disabled={!jdText.trim() || isLoading}
          className="w-full rounded-lg h-10 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
        >
          {isLoading ? (
            <>
              <FileSearch className="w-4 h-4 mr-2 animate-pulse" />
              正在分析...
            </>
          ) : (
            <>
              <Search className="w-4 h-4 mr-2" />
              开始匹配
            </>
          )}
        </Button>
      </div>

      {matchResult && (
        <div className="space-y-5 pt-5">
          {/* 匹配率展示 */}
          <div className="flex flex-col items-center py-6">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className={cn('w-5 h-5', getMatchRateColor(matchResult.matchRate))} />
              <span className={cn('text-3xl font-bold', getMatchRateColor(matchResult.matchRate))}>
                {matchResult.matchRate}%
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">
              匹配了 {matchResult.matchedKeywords} / {matchResult.totalKeywords} 个关键词
            </p>
            <div className="w-full max-w-xs bg-stone-200 dark:bg-stone-700 rounded-full h-2 overflow-hidden">
              <div
                className={cn('h-2 rounded-full transition-all duration-500', getMatchRateBg(matchResult.matchRate))}
                style={{ width: `${matchResult.matchRate}%` }}
              />
            </div>
          </div>

          {/* 切换标签 */}
          <div className="flex gap-1 p-1 bg-stone-100 dark:bg-stone-800/50 rounded-xl">
            <button
              onClick={() => setActiveTab('matched')}
              className={cn(
                'flex-1 py-2.5 text-xs font-medium rounded-lg transition-all',
                activeTab === 'matched'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
              )}
            >
              <div className="flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                已匹配 ({matchResult.details.filter(d => d.found).length})
              </div>
            </button>
            <button
              onClick={() => setActiveTab('missing')}
              className={cn(
                'flex-1 py-2.5 text-xs font-medium rounded-lg transition-all',
                activeTab === 'missing'
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-sm'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
              )}
            >
              <div className="flex items-center justify-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-500" />
                未匹配 ({matchResult.details.filter(d => !d.found).length})
              </div>
            </button>
          </div>

          {/* 关键词列表 */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {matchResult.details
              .filter(d => activeTab === 'matched' ? d.found : !d.found)
              .map((detail, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <div className="shrink-0 mt-0.5">
                    {detail.found ? (
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
                        <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-medium text-stone-800 dark:text-stone-200">{detail.keyword.keyword}</span>
                      <Badge className={cn('text-xs rounded-md', getKeywordTypeStyle(detail.keyword.type))}>
                        {getTypeLabel(detail.keyword.type)}
                      </Badge>
                      <Badge variant="outline" className="text-xs rounded-md bg-transparent">
                        {getCategoryLabel(detail.keyword.category)}
                      </Badge>
                    </div>
                    
                    {detail.context && (
                      <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 leading-relaxed">
                        {detail.context}
                      </p>
                    )}
                  </div>

                  <div className="text-xs text-stone-400 dark:text-stone-500 shrink-0 bg-stone-100 dark:bg-stone-700 px-2 py-1 rounded-md">
                    重要度: {detail.importance}
                  </div>
                </div>
              ))}
          </div>

          {/* 优化建议 */}
          {matchResult.suggestions.length > 0 && (
            <div className="space-y-3 pt-4">
              <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                优化建议
              </h4>
              <div className="space-y-2">
                {matchResult.suggestions.map((suggestion, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400 p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
