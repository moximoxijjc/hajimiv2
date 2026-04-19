'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  RefreshCw,
  Sparkles,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ATSCheckResult, ATSIssue } from '@/types/assistant';
import { ResumeData } from '@/types/resume';
import { useAIConfigStore } from '@/store/useAIConfigStore';
import { SCORE_THRESHOLDS, UI_CONSTANTS } from '@/constants';

interface ATSCheckerProps {
  resumeData: ResumeData | null;
  className?: string;
}

export function ATSChecker({
  resumeData,
  className,
}: ATSCheckerProps) {
  const [checkResult, setCheckResult] = useState<ATSCheckResult | null>(null);
  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());
  const [showPreview, setShowPreview] = useState(false);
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

  const handleCheck = useCallback(async () => {
    if (!resumeData) return;
    
    const apiKey = getApiKey();
    if (!apiKey) {
      setError('请先在 AI 服务商设置中配置 API Key');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/resume-assistant/ats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData, modelType: selectedModel, apiKey }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'ATS检测失败');
      }

      const result: ATSCheckResult = await response.json();
      setCheckResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '检测失败');
    } finally {
      setIsLoading(false);
    }
  }, [resumeData, selectedModel]);

  const toggleIssue = (issueId: string) => {
    const newExpanded = new Set(expandedIssues);
    if (newExpanded.has(issueId)) {
      newExpanded.delete(issueId);
    } else {
      newExpanded.add(issueId);
    }
    setExpandedIssues(newExpanded);
  };

  const getSeverityStyle = (severity: ATSIssue['severity']) => {
    switch (severity) {
      case 'error':
        return {
          bg: 'bg-rose-50 dark:bg-rose-900/20',
          icon: 'text-rose-500',
        };
      case 'warning':
        return {
          bg: 'bg-amber-50 dark:bg-amber-900/20',
          icon: 'text-amber-500',
        };
      case 'info':
        return {
          bg: 'bg-stone-50 dark:bg-stone-800/50',
          icon: 'text-stone-400',
        };
    }
  };

  const getSeverityIcon = (severity: ATSIssue['severity']) => {
    const style = getSeverityStyle(severity);
    switch (severity) {
      case 'error':
        return <XCircle className={cn('w-4 h-4', style.icon)} />;
      case 'warning':
        return <AlertTriangle className={cn('w-4 h-4', style.icon)} />;
      case 'info':
        return <CheckCircle2 className={cn('w-4 h-4', style.icon)} />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= SCORE_THRESHOLDS.EXCELLENT) return 'text-amber-600 dark:text-amber-400';
    if (score >= SCORE_THRESHOLDS.GOOD) return 'text-orange-500 dark:text-orange-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= SCORE_THRESHOLDS.EXCELLENT) return 'bg-amber-400';
    if (score >= SCORE_THRESHOLDS.GOOD) return 'bg-orange-400';
    return 'bg-rose-400';
  };

  if (!resumeData) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
            <Shield className="w-6 h-6 text-stone-400" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center">请先创建或选择一份简历</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-5', className)}>
      <Button
        onClick={handleCheck}
        disabled={isLoading}
        className="w-full rounded-lg h-10 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
      >
        {isLoading ? (
          <>
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            正在检测...
          </>
        ) : (
          <>
            <FileCheck className="w-4 h-4 mr-2" />
            开始检测
          </>
        )}
      </Button>

      {checkResult && (
        <div className="space-y-5 pt-5">
          {/* 总分展示 */}
          <div className="flex flex-col items-center py-6">
            <span className={cn('text-4xl font-bold mb-2', getScoreColor(checkResult.overallScore))}>
              {checkResult.overallScore}%
            </span>
            <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">ATS友好度评分</p>
            <div className="w-full max-w-xs bg-stone-200 dark:bg-stone-700 rounded-full h-2 overflow-hidden">
              <div
                className={cn('h-2 rounded-full transition-all duration-500', getScoreBg(checkResult.overallScore))}
                style={{ width: `${checkResult.overallScore}%` }}
              />
            </div>
          </div>

          {/* 统计卡片 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-4 rounded-xl bg-rose-50 dark:bg-rose-900/20">
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400 mb-1">
                {checkResult.issues.filter(i => i.severity === 'error').length}
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">错误</div>
            </div>
            <div className="text-center p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20">
              <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mb-1">
                {checkResult.issues.filter(i => i.severity === 'warning').length}
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">警告</div>
            </div>
            <div className="text-center p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <div className="text-xl font-bold text-stone-600 dark:text-stone-400 mb-1">
                {checkResult.issues.filter(i => i.severity === 'info').length}
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">建议</div>
            </div>
          </div>

          {/* 解析测试 */}
          <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-stone-400" />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">解析测试</span>
              </div>
              <Badge
                className={cn(
                  'rounded-md text-xs',
                  checkResult.parsingTest.success
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                )}
              >
                {checkResult.parsingTest.success ? '通过' : '失败'}
              </Badge>
            </div>
            
            {checkResult.parsingTest.missingElements.length > 0 && (
              <div className="space-y-2 mb-3">
                <p className="text-xs text-stone-500 dark:text-stone-400">缺失元素:</p>
                <div className="flex flex-wrap gap-2">
                  {checkResult.parsingTest.missingElements.map((element, i) => (
                    <Badge key={i} variant="outline" className="text-xs rounded-md bg-transparent">
                      {element}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="w-full rounded-lg h-8 text-xs text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200"
            >
              <Eye className="w-3.5 h-3.5 mr-1.5" />
              {showPreview ? '隐藏解析预览' : '查看解析预览'}
            </Button>

            {showPreview && (
              <div className="mt-3 p-3 rounded-lg bg-white dark:bg-stone-900 max-h-40 overflow-y-auto">
                <pre className="text-xs text-stone-500 dark:text-stone-400 whitespace-pre-wrap leading-relaxed">
                  {checkResult.parsingTest.extractedText}
                </pre>
              </div>
            )}
          </div>

          {/* 问题列表 */}
          {checkResult.issues.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                检测到的问题 ({checkResult.issues.length})
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {checkResult.issues.map((issue) => {
                  const style = getSeverityStyle(issue.severity);
                  return (
                    <div
                      key={issue.id}
                      className={cn('rounded-xl overflow-hidden', style.bg)}
                    >
                      <div
                        onClick={() => toggleIssue(issue.id)}
                        className="p-4 cursor-pointer hover:bg-stone-100/50 dark:hover:bg-stone-800/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            {getSeverityIcon(issue.severity)}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
                                  {issue.title}
                                </span>
                                <Badge variant="outline" className="text-xs rounded-md bg-transparent">
                                  {issue.category}
                                </Badge>
                              </div>
                              <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2 leading-relaxed">
                                {issue.description}
                              </p>
                            </div>
                          </div>
                          {expandedIssues.has(issue.id) ? (
                            <ChevronUp className="w-4 h-4 text-stone-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                          )}
                        </div>
                      </div>

                      {expandedIssues.has(issue.id) && (
                        <div className="px-4 pb-4 space-y-3">
                          {issue.location && (
                            <div className="text-xs text-stone-500 dark:text-stone-400">
                              <span className="font-medium">位置:</span> {issue.location}
                            </div>
                          )}
                          
                          {issue.fix && (
                            <div className="p-3 rounded-lg bg-white dark:bg-stone-900 text-xs">
                              <span className="font-medium text-stone-700 dark:text-stone-300">修复方法:</span>{' '}
                              <span className="text-stone-500 dark:text-stone-400">{issue.fix}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 优化建议 */}
          {checkResult.suggestions.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                优化建议
              </h3>
              <div className="space-y-2">
                {checkResult.suggestions.map((suggestion, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400 p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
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
