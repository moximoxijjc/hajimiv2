'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  TrendingUp,
  Lightbulb,
  ArrowRight,
  Plus,
  X,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { QuantifiedAchievement, AchievementMetric } from '@/types/assistant';
import { useAIConfigStore } from '@/store/useAIConfigStore';

interface AchievementQuantifierProps {
  category?: 'experience' | 'project' | 'education';
  currentValue?: string;
  onApply: (quantified: string) => void;
  className?: string;
}

const promptQuestions: Record<string, string[]> = {
  experience: [
    '团队规模是多少？',
    '项目周期多长？',
    '提升了多少效率或性能？',
    '节省了多少成本？',
    '达成了什么具体的业务指标？',
  ],
  project: [
    '项目有多少用户？',
    '处理了多少数据量？',
    '性能提升了多少？',
    '解决了什么关键问题？',
    '获得了什么成果或奖项？',
  ],
  education: [
    'GPA是多少？',
    '排名多少？',
    '获得了什么奖学金？',
    '发表了多少论文？',
    '参与了什么重要项目？',
  ],
};

const metricTypeLabels: Record<string, string> = {
  percentage: '百分比',
  number: '数字',
  currency: '金额',
  time: '时间',
  rating: '评分',
};

export function AchievementQuantifier({
  category = 'experience',
  currentValue = '',
  onApply,
  className,
}: AchievementQuantifierProps) {
  const [inputValue, setInputValue] = useState(currentValue);
  const [metrics, setMetrics] = useState<Array<{
    type: AchievementMetric['type'];
    value: string;
    context: string;
  }>>([]);
  const [quantifiedResult, setQuantifiedResult] = useState<QuantifiedAchievement | null>(null);
  const [showPrompt, setShowPrompt] = useState(true);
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

  const handleAddMetric = () => {
    setMetrics([...metrics, { type: 'number', value: '', context: '' }]);
  };

  const handleRemoveMetric = (index: number) => {
    setMetrics(metrics.filter((_, i) => i !== index));
  };

  const handleMetricChange = (index: number, field: string, value: string) => {
    const newMetrics = [...metrics];
    newMetrics[index] = { ...newMetrics[index], [field]: value };
    setMetrics(newMetrics);
  };

  const handleQuantify = useCallback(async () => {
    if (!inputValue.trim()) return;
    
    const apiKey = getApiKey();
    if (!apiKey) {
      setError('请先在 AI 服务商设置中配置 API Key');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/resume-assistant/quantify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          currentValue: inputValue, 
          metrics: metrics.filter(m => m.value),
          context: category,
          modelType: selectedModel, 
          apiKey 
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '量化失败');
      }

      const result: QuantifiedAchievement = await response.json();
      setQuantifiedResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '量化失败');
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, metrics, category, selectedModel]);

  const handleApply = () => {
    if (quantifiedResult) {
      onApply(quantifiedResult.quantified);
    }
  };

  return (
    <div className={cn('w-full space-y-5', className)}>
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
            当前描述
          </label>
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="例如：优化了系统性能"
            className="rounded-xl border-stone-200 dark:border-stone-700 focus:border-stone-400 dark:focus:border-stone-500 focus:ring-stone-200 dark:focus:ring-stone-800 transition-all bg-white dark:bg-stone-900"
          />
        </div>

        {showPrompt && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  量化引导问题
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPrompt(false)}
                className="h-6 w-6 p-0 rounded-md"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="space-y-2">
              {promptQuestions[category]?.map((question, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{question}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
              量化指标（可选）
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddMetric}
              className="rounded-lg h-7 text-xs"
            >
              <Plus className="w-3 h-3 mr-1" />
              添加指标
            </Button>
          </div>

          {metrics.length > 0 && (
            <div className="space-y-2">
              {metrics.map((metric, i) => (
                <div key={i} className="flex items-center gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50">
                  <select
                    value={metric.type}
                    onChange={(e) => handleMetricChange(i, 'type', e.target.value as AchievementMetric['type'])}
                    className="px-2.5 py-1.5 text-xs border border-stone-200 dark:border-stone-700 rounded-lg bg-white dark:bg-stone-900 focus:border-stone-400 dark:focus:border-stone-500 transition-colors"
                  >
                    {Object.entries(metricTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <Input
                    value={metric.value}
                    onChange={(e) => handleMetricChange(i, 'value', e.target.value)}
                    placeholder="数值"
                    className="w-20 rounded-lg border-stone-200 dark:border-stone-700 focus:border-stone-400 dark:focus:border-stone-500 h-8 text-xs bg-white dark:bg-stone-900"
                  />
                  <Input
                    value={metric.context}
                    onChange={(e) => handleMetricChange(i, 'context', e.target.value)}
                    placeholder="上下文说明"
                    className="flex-1 rounded-lg border-stone-200 dark:border-stone-700 focus:border-stone-400 dark:focus:border-stone-500 h-8 text-xs bg-white dark:bg-stone-900"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveMetric(i)}
                    className="h-8 w-8 p-0 rounded-lg shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button
          onClick={handleQuantify}
          disabled={!inputValue.trim() || isLoading}
          className="w-full rounded-lg h-10 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              AI正在量化...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              智能量化
            </>
          )}
        </Button>
      </div>

      {quantifiedResult && (
        <div className="space-y-5 pt-5">
          {/* 转换对比 */}
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <p className="text-xs text-stone-500 dark:text-stone-400 mb-2 font-medium">原始描述</p>
              <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{quantifiedResult.original}</p>
            </div>
            
            <div className="flex justify-center">
              <div className="p-1.5 rounded-full bg-amber-100 dark:bg-amber-900/30">
                <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 ring-1 ring-amber-200 dark:ring-amber-800">
              <p className="text-xs text-amber-600 dark:text-amber-400 mb-2 font-medium">量化后描述</p>
              <p className="text-sm text-stone-800 dark:text-stone-200 font-medium leading-relaxed">
                {quantifiedResult.quantified}
              </p>
            </div>
          </div>

          {/* 提取的量化指标 */}
          {quantifiedResult.metrics.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs text-stone-500 dark:text-stone-400">
                提取的量化指标
              </label>
              <div className="flex flex-wrap gap-2">
                {quantifiedResult.metrics.map((metric, i) => (
                  <Badge
                    key={i}
                    variant="secondary"
                    className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs font-medium"
                  >
                    {metric.value} ({metric.context})
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* 影响说明 */}
          {quantifiedResult.impact && (
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-800/50">
              <p className="text-xs text-stone-500 dark:text-stone-400 mb-2 font-medium">影响说明</p>
              <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{quantifiedResult.impact}</p>
            </div>
          )}

          <Button
            onClick={handleApply}
            className="w-full rounded-lg h-10 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900"
          >
            <Check className="w-4 h-4 mr-2" />
            应用到简历
          </Button>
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
