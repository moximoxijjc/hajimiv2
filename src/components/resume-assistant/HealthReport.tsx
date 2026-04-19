'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Target,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Heart,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { HealthScore, Recommendation } from '@/types/assistant';
import { ResumeData } from '@/types/resume';
import { useAIConfigStore } from '@/store/useAIConfigStore';

interface HealthReportProps {
  resumeData: ResumeData | null;
  onApplyFix?: (recommendation: Recommendation) => void;
  className?: string;
}

export function HealthReport({
  resumeData,
  onApplyFix,
  className,
}: HealthReportProps) {
  const [healthScore, setHealthScore] = useState<HealthScore | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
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

  const performAnalysis = useCallback(async () => {
    if (!resumeData) return;
    
    const apiKey = getApiKey();
    if (!apiKey) {
      setError('请先在 AI 服务商设置中配置 API Key');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/resume-assistant/health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData, modelType: selectedModel, apiKey }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '健康度分析失败');
      }

      const result: HealthScore = await response.json();
      setHealthScore(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析失败');
    } finally {
      setIsLoading(false);
    }
  }, [resumeData, selectedModel]);

  useEffect(() => {
    if (resumeData && !healthScore) {
      performAnalysis();
    }
  }, [resumeData, healthScore, performAnalysis]);

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-amber-600 dark:text-amber-400';
    if (score >= 60) return 'text-orange-500 dark:text-orange-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return '优秀';
    if (score >= 60) return '良好';
    return '需改进';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-amber-100 dark:bg-amber-900/30';
    if (score >= 60) return 'bg-orange-100 dark:bg-orange-900/30';
    return 'bg-rose-100 dark:bg-rose-900/30';
  };

  const getPriorityIcon = (priority: Recommendation['priority']) => {
    switch (priority) {
      case 'high':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      case 'medium':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'low':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    }
  };

  if (!resumeData) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
            <Heart className="w-6 h-6 text-stone-400" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center">请先创建或选择一份简历</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center mb-4">
            <RefreshCw className="w-6 h-6 text-amber-500 animate-spin" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center">正在分析简历健康度...</p>
        </div>
      </div>
    );
  }

  if (!healthScore) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
            <Sparkles className="w-6 h-6 text-stone-400" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center mb-4">点击下方按钮开始分析</p>
          <Button
            onClick={performAnalysis}
            className="rounded-lg h-9 px-5 text-sm bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200"
          >
            开始分析
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-6', className)}>
      {/* 总分展示 */}
      <div className="flex flex-col items-center py-6">
        <div className="relative mb-4">
          <svg className="w-28 h-28 transform -rotate-90">
            <circle
              cx="56"
              cy="56"
              r="48"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              className="text-stone-200 dark:text-stone-700"
            />
            <circle
              cx="56"
              cy="56"
              r="48"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${healthScore.overall * 3.01} 301`}
              className={cn('transition-all duration-1000 ease-out', getScoreColor(healthScore.overall))}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={cn('text-3xl font-bold', getScoreColor(healthScore.overall))}>
              {healthScore.overall}
            </span>
            <span className="text-xs text-stone-400 mt-0.5">总分</span>
          </div>
        </div>
        
        <span className={cn('text-sm font-medium mb-4', getScoreColor(healthScore.overall))}>
          {getScoreLabel(healthScore.overall)}
        </span>
        
        <Button
          variant="outline"
          size="sm"
          onClick={performAnalysis}
          disabled={isLoading}
          className="rounded-lg h-8 text-xs"
        >
          <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', isLoading && 'animate-spin')} />
          重新检测
        </Button>
      </div>

      {/* 维度卡片 */}
      <div className="grid grid-cols-2 gap-3">
        <DimensionCard
          icon={<FileText className="w-4 h-4" />}
          title="内容质量"
          score={healthScore.dimensions.content.score}
          details={healthScore.dimensions.content.details}
          isExpanded={expandedSections.has('content')}
          onToggle={() => toggleSection('content')}
          color="amber"
        />

        <DimensionCard
          icon={<Target className="w-4 h-4" />}
          title="结构布局"
          score={healthScore.dimensions.structure.score}
          details={healthScore.dimensions.structure.details}
          isExpanded={expandedSections.has('structure')}
          onToggle={() => toggleSection('structure')}
          color="orange"
        />

        <DimensionCard
          icon={<Sparkles className="w-4 h-4" />}
          title="影响力"
          score={healthScore.dimensions.impact.score}
          details={healthScore.dimensions.impact.details}
          isExpanded={expandedSections.has('impact')}
          onToggle={() => toggleSection('impact')}
          color="rose"
        />

        <DimensionCard
          icon={<CheckCircle2 className="w-4 h-4" />}
          title="ATS友好度"
          score={healthScore.dimensions.ats.score}
          details={healthScore.dimensions.ats.details}
          isExpanded={expandedSections.has('ats')}
          onToggle={() => toggleSection('ats')}
          color="emerald"
        />
      </div>

      {/* 优化建议 */}
      {healthScore.recommendations.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-stone-700 dark:text-stone-300">
            优化建议
          </h3>
          <div className="space-y-2">
            {healthScore.recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5">
                    {getPriorityIcon(rec.priority)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs rounded-md bg-stone-200 dark:bg-stone-700">
                        {rec.category}
                      </Badge>
                      <span className="text-sm font-medium text-stone-800 dark:text-stone-200">{rec.title}</span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                      {rec.description}
                    </p>
                  </div>
                  {rec.autoFixAvailable && onApplyFix && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onApplyFix(rec)}
                      className="shrink-0 rounded-lg h-7 text-xs"
                    >
                      自动修复
                    </Button>
                  )}
                </div>
              </div>
            ))}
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

interface DimensionCardProps {
  icon: React.ReactNode;
  title: string;
  score: number;
  details: Record<string, number>;
  isExpanded: boolean;
  onToggle: () => void;
  color: string;
}

function DimensionCard({
  icon,
  title,
  score,
  details,
  isExpanded,
  onToggle,
  color,
}: DimensionCardProps) {
  const getScoreColor = (s: number) => {
    if (s >= 80) return 'text-amber-600 dark:text-amber-400';
    if (s >= 60) return 'text-orange-500 dark:text-orange-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  const getScoreBg = (s: number) => {
    if (s >= 80) return 'bg-amber-400';
    if (s >= 60) return 'bg-orange-400';
    return 'bg-rose-400';
  };

  const labelMap: Record<string, string> = {
    completeness: '完整度',
    relevance: '相关性',
    clarity: '清晰度',
    organization: '组织性',
    formatting: '格式规范',
    readability: '可读性',
    quantification: '量化程度',
    actionVerbs: '行动动词',
    achievements: '成就展示',
    keywordMatch: '关键词匹配',
    parsing: '解析友好',
  };

  return (
    <div className="rounded-xl bg-stone-50 dark:bg-stone-800/50 overflow-hidden">
      <div
        onClick={onToggle}
        className="p-4 cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="text-stone-400">
              {icon}
            </div>
            <span className="text-xs font-medium text-stone-600 dark:text-stone-300">{title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={cn('text-lg font-bold', getScoreColor(score))}>
              {score}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-stone-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-400" />
            )}
          </div>
        </div>
        <div className="w-full bg-stone-200 dark:bg-stone-700 rounded-full h-1.5 overflow-hidden">
          <div
            className={cn('h-1.5 rounded-full transition-all duration-500', getScoreBg(score))}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 space-y-2 bg-stone-100/50 dark:bg-stone-800/50">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-stone-400">
                {labelMap[key] || key}
              </span>
              <span className={cn('font-medium', getScoreColor(value))}>
                {value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
