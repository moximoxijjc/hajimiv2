'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lightbulb,
  X,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  FileText,
  Target,
  MessageSquare,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ResumeData } from '@/types/resume';

// ==================== Types ====================

export interface ContentIssue {
  id: string;
  type: 'empty' | 'weak' | 'missing' | 'format';
  section: string;
  field: string;
  message: string;
  suggestion: string;
  severity: 'high' | 'medium' | 'low';
  autoFixAvailable?: boolean;
}

export interface QualityScore {
  overall: number;
  dimensions: {
    completeness: number;
    clarity: number;
    impact: number;
    keywords: number;
  };
}

export interface SmartSuggestion {
  id: string;
  type: 'tip' | 'warning' | 'success';
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// ==================== Empty Content Tooltip ====================

interface EmptyContentTooltipProps {
  section: string;
  field: string;
  onDismiss: () => void;
  onFill: () => void;
  position?: { x: number; y: number };
}

export function EmptyContentTooltip({
  section,
  field,
  onDismiss,
  onFill,
  position,
}: EmptyContentTooltipProps) {
  const [isVisible, setIsVisible] = useState(true);

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss();
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          className={cn(
            'absolute z-50 w-72 p-4 rounded-xl',
            'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20',
            'border border-amber-200 dark:border-amber-800',
            'shadow-lg shadow-amber-500/10'
          )}
          style={{
            left: position?.x ?? 0,
            top: position?.y ?? 0,
          }}
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">
                发现空白内容
              </h4>
              <p className="text-xs text-amber-700 dark:text-amber-300 mb-3">
                「{section}」部分的「{field}」还未填写，完善这部分内容可以提高简历质量。
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={onFill}
                  className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                >
                  立即填写
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDismiss}
                  className="h-7 text-xs text-amber-700 dark:text-amber-300"
                >
                  稍后处理
                </Button>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 rounded hover:bg-amber-100 dark:hover:bg-amber-900/30"
            >
              <X className="w-3 h-3 text-amber-500" />
            </button>
          </div>
          
          {/* Arrow */}
          <div className="absolute -left-2 top-4 w-0 h-0 border-t-8 border-t-transparent border-r-8 border-r-amber-200 dark:border-r-amber-800 border-b-8 border-b-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ==================== Quality Score Display ====================

interface QualityScoreDisplayProps {
  score: QualityScore;
  className?: string;
  compact?: boolean;
}

export function QualityScoreDisplay({
  score,
  className,
  compact = false,
}: QualityScoreDisplayProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getScoreColor = (value: number) => {
    if (value >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (value >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getScoreBg = (value: number) => {
    if (value >= 80) return 'bg-emerald-500';
    if (value >= 60) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getScoreLabel = (value: number) => {
    if (value >= 80) return '优秀';
    if (value >= 60) return '良好';
    return '需改进';
  };

  const dimensionLabels: Record<keyof QualityScore['dimensions'], { label: string; icon: React.ReactNode }> = {
    completeness: { label: '完整度', icon: <FileText className="w-3 h-3" /> },
    clarity: { label: '清晰度', icon: <Target className="w-3 h-3" /> },
    impact: { label: '影响力', icon: <TrendingUp className="w-3 h-3" /> },
    keywords: { label: '关键词', icon: <Sparkles className="w-3 h-3" /> },
  };

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <div className={cn('text-lg font-bold', getScoreColor(score.overall))}>
          {score.overall}
        </div>
        <div className="w-16 h-1.5 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${score.overall}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={cn('h-full rounded-full', getScoreBg(score.overall))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Main Score */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <svg className="w-14 h-14 transform -rotate-90">
              <circle
                cx="28"
                cy="28"
                r="24"
                stroke="currentColor"
                strokeWidth="3"
                fill="none"
                className="text-stone-200 dark:text-stone-700"
              />
              <motion.circle
                cx="28"
                cy="28"
                r="24"
                stroke="currentColor"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                initial={{ strokeDasharray: '0 150.8' }}
                animate={{ strokeDasharray: `${(score.overall / 100) * 150.8} 150.8` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className={getScoreColor(score.overall)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={cn('text-lg font-bold', getScoreColor(score.overall))}>
                {score.overall}
              </span>
            </div>
          </div>
          <div>
            <div className={cn('text-sm font-medium', getScoreColor(score.overall))}>
              {getScoreLabel(score.overall)}
            </div>
            <div className="text-xs text-muted-foreground">内容质量评分</div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-7 text-xs"
        >
          {isExpanded ? '收起' : '详情'}
        </Button>
      </div>

      {/* Dimensions */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-3 pt-2 border-t">
              {Object.entries(score.dimensions).map(([key, value]) => {
                const dimension = dimensionLabels[key as keyof QualityScore['dimensions']];
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">{dimension.icon}</span>
                        <span className="text-xs text-muted-foreground">{dimension.label}</span>
                      </div>
                      <span className={cn('text-xs font-medium', getScoreColor(value))}>
                        {value}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${value}%` }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className={cn('h-full rounded-full', getScoreBg(value))}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ==================== Smart Suggestion Float ====================

interface SmartSuggestionFloatProps {
  suggestions: SmartSuggestion[];
  onDismiss: (id: string) => void;
  className?: string;
}

export function SmartSuggestionFloat({
  suggestions,
  onDismiss,
  className,
}: SmartSuggestionFloatProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentSuggestion = suggestions[currentIndex];

  const handleNext = () => {
    if (currentIndex < suggestions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleDismiss = () => {
    if (currentSuggestion) {
      onDismiss(currentSuggestion.id);
      if (currentIndex >= suggestions.length - 1) {
        setCurrentIndex(Math.max(0, currentIndex - 1));
      }
    }
  };

  if (!currentSuggestion || suggestions.length === 0) return null;

  const getTypeStyles = (type: SmartSuggestion['type']) => {
    switch (type) {
      case 'tip':
        return {
          bg: 'bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20',
          border: 'border-blue-200 dark:border-blue-800',
          icon: 'text-blue-600 dark:text-blue-400',
          iconBg: 'bg-blue-100 dark:bg-blue-900/30',
        };
      case 'warning':
        return {
          bg: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20',
          border: 'border-amber-200 dark:border-amber-800',
          icon: 'text-amber-600 dark:text-amber-400',
          iconBg: 'bg-amber-100 dark:bg-amber-900/30',
        };
      case 'success':
        return {
          bg: 'bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20',
          border: 'border-emerald-200 dark:border-emerald-800',
          icon: 'text-emerald-600 dark:text-emerald-400',
          iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
        };
    }
  };

  const getTypeIcon = (type: SmartSuggestion['type']) => {
    switch (type) {
      case 'tip': return <Lightbulb className="w-4 h-4" />;
      case 'warning': return <AlertCircle className="w-4 h-4" />;
      case 'success': return <CheckCircle2 className="w-4 h-4" />;
    }
  };

  const styles = getTypeStyles(currentSuggestion.type);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 20, scale: 0.95 }}
      className={cn(
        'w-72 p-4 rounded-xl border shadow-lg',
        styles.bg,
        styles.border,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('p-2 rounded-lg', styles.iconBg)}>
          <span className={styles.icon}>{getTypeIcon(currentSuggestion.type)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium mb-1">{currentSuggestion.title}</h4>
          <p className="text-xs text-muted-foreground mb-3">
            {currentSuggestion.description}
          </p>
          {currentSuggestion.action && (
            <Button
              size="sm"
              onClick={currentSuggestion.action.onClick}
              className="h-7 text-xs"
            >
              {currentSuggestion.action.label}
            </Button>
          )}
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800"
        >
          <X className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>

      {/* Pagination */}
      {suggestions.length > 1 && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-inherit">
          <div className="flex gap-1">
            {suggestions.map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-1.5 h-1.5 rounded-full transition-colors',
                  i === currentIndex
                    ? 'bg-primary'
                    : 'bg-stone-300 dark:bg-stone-600'
                )}
              />
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleNext}
            disabled={currentIndex >= suggestions.length - 1}
            className="h-6 text-xs"
          >
            下一条
            <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      )}
    </motion.div>
  );
}

// ==================== Smart Guide System (Main Component) ====================

interface SmartGuideSystemProps {
  resumeData: ResumeData | null;
  onNavigateToSection?: (section: string, field?: string) => void;
  onApplySuggestion?: (suggestion: SmartSuggestion) => void;
  className?: string;
}

export function SmartGuideSystem({
  resumeData,
  onNavigateToSection,
  onApplySuggestion,
  className,
}: SmartGuideSystemProps) {
  const [issues, setIssues] = useState<ContentIssue[]>([]);
  const [qualityScore, setQualityScore] = useState<QualityScore>({
    overall: 0,
    dimensions: {
      completeness: 0,
      clarity: 0,
      impact: 0,
      keywords: 0,
    },
  });
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([]);
  const [dismissedIssues, setDismissedIssues] = useState<Set<string>>(new Set());
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());

  // Analyze resume content
  const analyzeContent = useCallback(() => {
    if (!resumeData) return;

    const newIssues: ContentIssue[] = [];
    let completeness = 100;
    let clarity = 80;
    let impact = 70;
    let keywords = 75;

    // Check basic info
    if (!resumeData.basic?.name?.trim()) {
      newIssues.push({
        id: 'basic-name-empty',
        type: 'empty',
        section: '基本信息',
        field: '姓名',
        message: '姓名是必填项',
        suggestion: '请填写您的姓名',
        severity: 'high',
      });
      completeness -= 10;
    }

    if (!resumeData.basic?.email?.trim()) {
      newIssues.push({
        id: 'basic-email-empty',
        type: 'empty',
        section: '基本信息',
        field: '邮箱',
        message: '邮箱是必填项',
        suggestion: '请填写您的邮箱地址',
        severity: 'high',
      });
      completeness -= 10;
    }

    if (!resumeData.basic?.phone?.trim()) {
      newIssues.push({
        id: 'basic-phone-empty',
        type: 'empty',
        section: '基本信息',
        field: '电话',
        message: '电话号码缺失',
        suggestion: '添加电话号码方便招聘方联系您',
        severity: 'medium',
      });
      completeness -= 5;
    }

    // Check experiences
    const experiences = resumeData.experience || [];
    if (experiences.length === 0) {
      newIssues.push({
        id: 'experience-empty',
        type: 'empty',
        section: '工作经历',
        field: '经历列表',
        message: '工作经历为空',
        suggestion: '添加您的工作经历，展示您的职业发展',
        severity: 'high',
      });
      completeness -= 15;
    } else {
      experiences.forEach((exp, index) => {
        if (!exp.description?.trim()) {
          newIssues.push({
            id: `experience-${index}-desc-empty`,
            type: 'weak',
            section: '工作经历',
            field: exp.company || `经历 ${index + 1}`,
            message: '工作描述缺失',
            suggestion: '添加工作描述，说明您的职责和成就',
            severity: 'medium',
          });
          completeness -= 5;
          impact -= 10;
        }
      });
    }

    // Check education
    const education = resumeData.education || [];
    if (education.length === 0) {
      newIssues.push({
        id: 'education-empty',
        type: 'empty',
        section: '教育背景',
        field: '学历列表',
        message: '教育背景为空',
        suggestion: '添加您的教育背景',
        severity: 'medium',
      });
      completeness -= 10;
    }

    // Check skills
    const skills = resumeData.skills || [];
    if (skills.length === 0) {
      newIssues.push({
        id: 'skills-empty',
        type: 'empty',
        section: '技能特长',
        field: '技能列表',
        message: '技能列表为空',
        suggestion: '添加您的专业技能',
        severity: 'medium',
      });
      completeness -= 10;
      keywords -= 20;
    }

    // Generate suggestions based on analysis
    const newSuggestions: SmartSuggestion[] = [];
    
    if (completeness < 80) {
      newSuggestions.push({
        id: 'suggest-complete-profile',
        type: 'warning',
        title: '完善简历信息',
        description: '您的简历完整度较低，建议补充缺失的信息以提高简历质量。',
        action: {
          label: '查看缺失项',
          onClick: () => onNavigateToSection?.('basic'),
        },
      });
    }

    if (impact < 70) {
      newSuggestions.push({
        id: 'suggest-add-metrics',
        type: 'tip',
        title: '添加量化成果',
        description: '在工作经历中添加具体数字和成果，如"提升销售额30%"，能让简历更有说服力。',
        action: {
          label: '优化经历',
          onClick: () => onNavigateToSection?.('experience'),
        },
      });
    }

    if (keywords < 70) {
      newSuggestions.push({
        id: 'suggest-add-keywords',
        type: 'tip',
        title: '优化关键词',
        description: '根据目标职位添加相关技能关键词，提高简历匹配度。',
        action: {
          label: '添加技能',
          onClick: () => onNavigateToSection?.('skills'),
        },
      });
    }

    // Update state
    setIssues(newIssues.filter(i => !dismissedIssues.has(i.id)));
    setQualityScore({
      overall: Math.round((completeness + clarity + impact + keywords) / 4),
      dimensions: {
        completeness: Math.max(0, completeness),
        clarity,
        impact: Math.max(0, impact),
        keywords: Math.max(0, keywords),
      },
    });
    setSuggestions(newSuggestions.filter(s => !dismissedSuggestions.has(s.id)));
  }, [resumeData, dismissedIssues, dismissedSuggestions, onNavigateToSection]);

  useEffect(() => {
    analyzeContent();
  }, [analyzeContent]);

  const handleDismissIssue = (id: string) => {
    setDismissedIssues(prev => new Set([...prev, id]));
  };

  const handleDismissSuggestion = (id: string) => {
    setDismissedSuggestions(prev => new Set([...prev, id]));
  };

  const handleIssueClick = (issue: ContentIssue) => {
    onNavigateToSection?.(issue.section.toLowerCase(), issue.field);
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Quality Score */}
      <div className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
        <QualityScoreDisplay score={qualityScore} />
      </div>

      {/* Issues List */}
      {issues.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-stone-700 dark:text-stone-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            待改进项 ({issues.length})
          </h3>
          <div className="space-y-2">
            {issues.slice(0, 5).map((issue) => (
              <motion.div
                key={issue.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  'p-3 rounded-lg cursor-pointer transition-all',
                  'hover:shadow-md',
                  issue.severity === 'high'
                    ? 'bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800'
                    : issue.severity === 'medium'
                    ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                    : 'bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700'
                )}
                onClick={() => handleIssueClick(issue)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-xs',
                        issue.severity === 'high'
                          ? 'border-rose-300 text-rose-600'
                          : issue.severity === 'medium'
                          ? 'border-amber-300 text-amber-600'
                          : 'border-stone-300 text-stone-600'
                      )}
                    >
                      {issue.section}
                    </Badge>
                    <span className="text-sm font-medium">{issue.field}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{issue.suggestion}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Suggestions */}
      {suggestions.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40">
          <SmartSuggestionFloat
            suggestions={suggestions}
            onDismiss={handleDismissSuggestion}
          />
        </div>
      )}
    </div>
  );
}

export default SmartGuideSystem;
