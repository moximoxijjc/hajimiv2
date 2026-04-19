'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  CheckCircle2,
  XCircle,
  TrendingUp,
  FileSearch,
  Sparkles,
  Clipboard,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Target,
  Lightbulb,
  ArrowRight,
  Plus,
  Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAIConfigStore } from '@/store/useAIConfigStore';
import { ResumeData } from '@/types/resume';

// ==================== Types ====================

export interface Keyword {
  id: string;
  keyword: string;
  type: 'required' | 'preferred' | 'nice-to-have';
  category: 'skill' | 'experience' | 'education' | 'certification' | 'soft-skill';
  frequency: number;
  context?: string;
}

export interface MatchDetail {
  keyword: Keyword;
  found: boolean;
  foundIn?: string[];
  importance: number;
  suggestion?: string;
}

export interface MatchResult {
  matchRate: number;
  totalKeywords: number;
  matchedKeywords: number;
  details: MatchDetail[];
  suggestions: string[];
  summary: string;
}

// ==================== Category & Type Config ====================

const categoryConfig = {
  skill: { label: '技能', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  experience: { label: '经验', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  education: { label: '学历', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  certification: { label: '证书', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  'soft-skill': { label: '软技能', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300' },
};

const typeConfig = {
  required: { label: '必需', color: 'bg-rose-500 text-white', priority: 3 },
  preferred: { label: '优先', color: 'bg-amber-500 text-white', priority: 2 },
  'nice-to-have': { label: '加分', color: 'bg-stone-500 text-white', priority: 1 },
};

// ==================== Sub Components ====================

interface MatchRateDisplayProps {
  matchRate: number;
  matchedCount: number;
  totalCount: number;
}

function MatchRateDisplay({ matchRate, matchedCount, totalCount }: MatchRateDisplayProps) {
  const getScoreColor = (rate: number) => {
    if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
    if (rate >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getScoreGradient = (rate: number) => {
    if (rate >= 70) return 'from-emerald-500 to-green-500';
    if (rate >= 50) return 'from-amber-500 to-orange-500';
    return 'from-rose-500 to-red-500';
  };

  const getScoreLabel = (rate: number) => {
    if (rate >= 80) return '匹配度优秀';
    if (rate >= 70) return '匹配度良好';
    if (rate >= 50) return '匹配度一般';
    return '需要优化';
  };

  return (
    <div className="flex flex-col items-center py-6">
      {/* Circular Progress */}
      <div className="relative mb-4">
        <svg className="w-32 h-32 transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r="56"
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-stone-200 dark:text-stone-700"
          />
          <motion.circle
            cx="64"
            cy="64"
            r="56"
            stroke="url(#gradient)"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            initial={{ strokeDasharray: '0 352' }}
            animate={{ strokeDasharray: `${(matchRate / 100) * 352} 352` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" className={getScoreColor(matchRate)} style={{ stopColor: 'currentColor' }} />
              <stop offset="100%" className={getScoreColor(matchRate)} style={{ stopColor: 'currentColor' }} />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className={cn('text-4xl font-bold', getScoreColor(matchRate))}
          >
            {matchRate}%
          </motion.span>
        </div>
      </div>

      <span className={cn('text-sm font-medium mb-2', getScoreColor(matchRate))}>
        {getScoreLabel(matchRate)}
      </span>
      
      <p className="text-xs text-muted-foreground">
        匹配了 {matchedCount} / {totalCount} 个关键词
      </p>
    </div>
  );
}

interface KeywordCardProps {
  detail: MatchDetail;
  onAddToResume?: (keyword: Keyword) => void;
}

function KeywordCard({ detail, onAddToResume }: KeywordCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const categoryStyle = categoryConfig[detail.keyword.category];
  const typeStyle = typeConfig[detail.keyword.type];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'rounded-xl border overflow-hidden transition-all',
        detail.found
          ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800'
          : 'bg-rose-50/50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-800'
      )}
    >
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger className="w-full">
          <div className="flex items-center gap-3 p-4">
            {/* Status Icon */}
            <div className="shrink-0">
              {detail.found ? (
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center">
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
                  {detail.keyword.keyword}
                </span>
                <Badge className={cn('text-xs', typeStyle.color)}>
                  {typeStyle.label}
                </Badge>
                <Badge className={cn('text-xs', categoryStyle.color)}>
                  {categoryStyle.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                重要度: {detail.importance}/10
                {detail.found && detail.foundIn && ` · 在 ${detail.foundIn.join(', ')} 中找到`}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {!detail.found && onAddToResume && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddToResume(detail.keyword);
                  }}
                  className="h-7 text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  添加
                </Button>
              )}
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="px-4 pb-4 pt-0 space-y-3 border-t border-inherit">
            {/* Context */}
            {detail.keyword.context && (
              <div className="pt-3">
                <p className="text-xs text-muted-foreground italic">
                  "{detail.keyword.context}"
                </p>
              </div>
            )}

            {/* Found Locations */}
            {detail.found && detail.foundIn && detail.foundIn.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {detail.foundIn.map((loc, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {loc}
                  </Badge>
                ))}
              </div>
            )}

            {/* Suggestion */}
            {!detail.found && detail.suggestion && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {detail.suggestion}
                </p>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </motion.div>
  );
}

// ==================== Main Component ====================

interface EnhancedKeywordMatcherProps {
  resumeData: ResumeData | null;
  onAddKeyword?: (keyword: Keyword) => void;
  className?: string;
}

export function EnhancedKeywordMatcher({
  resumeData,
  onAddKeyword,
  className,
}: EnhancedKeywordMatcherProps) {
  const [jdText, setJdText] = useState('');
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [activeTab, setActiveTab] = useState<'matched' | 'missing'>('missing');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { selectedModel, doubaoApiKey, deepseekApiKey, openaiApiKey, geminiApiKey, nvidiaApiKey } = useAIConfigStore();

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

  const handleMatch = useCallback(async () => {
    if (!jdText.trim()) {
      toast.error('请输入职位描述');
      return;
    }

    if (!resumeData) {
      toast.error('请先选择一份简历');
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      setError('请先在 AI 服务商设置中配置 API Key');
      return;
    }

    setIsLoading(true);
    setError(null);
    setMatchResult(null);

    try {
      const response = await fetch('/api/resume-assistant/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jdText,
          resumeData,
          modelType: selectedModel,
          apiKey,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '关键词匹配失败');
      }

      const result = await response.json();
      
      // Transform API result to MatchResult format
      const matchResult: MatchResult = {
        matchRate: result.matchRate || 0,
        totalKeywords: result.totalKeywords || 0,
        matchedKeywords: result.matchedKeywords || 0,
        details: (result.details || []).map((d: any, i: number) => ({
          keyword: {
            id: `kw-${i}`,
            keyword: d.keyword?.keyword || d.keyword || '',
            type: d.keyword?.type || 'preferred',
            category: d.keyword?.category || 'skill',
            frequency: d.keyword?.frequency || 1,
            context: d.keyword?.context,
          },
          found: d.found || false,
          foundIn: d.foundIn || [],
          importance: d.importance || 5,
          suggestion: d.suggestion,
        })),
        suggestions: result.suggestions || [],
        summary: result.summary || '',
      };

      setMatchResult(matchResult);
      toast.success('分析完成');
    } catch (err) {
      setError(err instanceof Error ? err.message : '匹配失败');
    } finally {
      setIsLoading(false);
    }
  }, [jdText, resumeData, selectedModel, getApiKey]);

  const handlePasteFromClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setJdText(text);
        toast.success('已粘贴职位描述');
      }
    } catch (err) {
      toast.error('无法访问剪贴板');
    }
  }, []);

  const handleAddKeyword = useCallback((keyword: Keyword) => {
    onAddKeyword?.(keyword);
    toast.success(`已添加关键词: ${keyword.keyword}`);
  }, [onAddKeyword]);

  // Filtered details
  const filteredDetails = useMemo(() => {
    if (!matchResult) return [];
    return matchResult.details.filter(d => 
      activeTab === 'matched' ? d.found : !d.found
    ).sort((a, b) => {
      // Sort by type priority
      const priorityDiff = typeConfig[b.keyword.type].priority - typeConfig[a.keyword.type].priority;
      if (priorityDiff !== 0) return priorityDiff;
      // Then by importance
      return b.importance - a.importance;
    });
  }, [matchResult, activeTab]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    if (!matchResult) return {};
    
    const breakdown: Record<string, { matched: number; total: number }> = {};
    
    matchResult.details.forEach(d => {
      const cat = d.keyword.category;
      if (!breakdown[cat]) {
        breakdown[cat] = { matched: 0, total: 0 };
      }
      breakdown[cat].total++;
      if (d.found) breakdown[cat].matched++;
    });
    
    return breakdown;
  }, [matchResult]);

  if (!resumeData) {
    return (
      <div className={cn('w-full', className)}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center mb-4">
            <Search className="w-6 h-6 text-stone-400" />
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 text-center">
            请先创建或选择一份简历
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full space-y-5', className)}>
      {/* JD Input */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
            职位描述 (JD)
          </label>
          <Button
            variant="ghost"
            size="sm"
            onClick={handlePasteFromClipboard}
            className="h-7 text-xs"
          >
            <Clipboard className="w-3 h-3 mr-1" />
            粘贴
          </Button>
        </div>
        <Textarea
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="粘贴职位描述内容，AI 将自动提取关键词并分析匹配度..."
          rows={5}
          className="resize-none rounded-xl border-stone-200 dark:border-stone-700 focus:border-violet-400 dark:focus:border-violet-500 transition-all bg-white dark:bg-stone-900"
        />
        <Button
          onClick={handleMatch}
          disabled={!jdText.trim() || isLoading}
          className="w-full rounded-lg h-10 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              正在分析...
            </>
          ) : (
            <>
              <Target className="w-4 h-4 mr-2" />
              开始匹配分析
            </>
          )}
        </Button>
      </div>

      {/* Results */}
      {matchResult && (
        <div className="space-y-5 pt-5">
          {/* Match Rate */}
          <MatchRateDisplay
            matchRate={matchResult.matchRate}
            matchedCount={matchResult.matchedKeywords}
            totalCount={matchResult.totalKeywords}
          />

          {/* Category Breakdown */}
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(categoryBreakdown).map(([cat, data]) => {
              const config = categoryConfig[cat as keyof typeof categoryConfig];
              const rate = data.total > 0 ? Math.round((data.matched / data.total) * 100) : 0;
              return (
                <div key={cat} className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/50">
                  <div className="flex items-center justify-between mb-2">
                    <Badge className={cn('text-xs', config.color)}>
                      {config.label}
                    </Badge>
                    <span className="text-xs font-medium">{rate}%</span>
                  </div>
                  <Progress value={rate} className="h-1.5" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {data.matched}/{data.total} 匹配
                  </p>
                </div>
              );
            })}
          </div>

          {/* Tab Switcher */}
          <div className="flex gap-1 p-1 bg-stone-100 dark:bg-stone-800/50 rounded-xl">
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
          </div>

          {/* Keywords List */}
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            <AnimatePresence mode="popLayout">
              {filteredDetails.map((detail) => (
                <KeywordCard
                  key={detail.keyword.id}
                  detail={detail}
                  onAddToResume={onAddKeyword ? handleAddKeyword : undefined}
                />
              ))}
            </AnimatePresence>
            
            {filteredDetails.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                {activeTab === 'matched' ? '暂无匹配的关键词' : '所有关键词都已匹配'}
              </div>
            )}
          </div>

          {/* Suggestions */}
          {matchResult.suggestions.length > 0 && (
            <div className="space-y-3 pt-4 border-t">
              <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                优化建议
              </h4>
              <div className="space-y-2">
                {matchResult.suggestions.map((suggestion, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-2 text-xs text-stone-600 dark:text-stone-400 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{suggestion}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export default EnhancedKeywordMatcher;
