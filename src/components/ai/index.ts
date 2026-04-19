// AI Components Index
// 一键智能优化按钮
export { SmartOptimizeButton, default as SmartOptimizeButtonDefault } from './SmartOptimizeButton';
export type { OptimizationResult, OptimizationItem } from './SmartOptimizeButton';

// 智能引导系统
export { 
  SmartGuideSystem, 
  default as SmartGuideSystemDefault,
  EmptyContentTooltip,
  QualityScoreDisplay,
  SmartSuggestionFloat,
} from './SmartGuideSystem';
export type { 
  ContentIssue, 
  QualityScore, 
  SmartSuggestion,
} from './SmartGuideSystem';

// 增强版 AI 布局助手
export { default as EnhancedAILayoutChat } from './EnhancedAILayoutChat';

// AI 命令面板
export { 
  AICommandPalette, 
  default as AICommandPaletteDefault,
  useAICommandPalette,
  AICommandTrigger,
} from './AICommandPalette';
export type { AICommand } from './AICommandPalette';

// 增强版关键词匹配
export { 
  EnhancedKeywordMatcher, 
  default as EnhancedKeywordMatcherDefault,
} from './EnhancedKeywordMatcher';
export type { 
  Keyword, 
  MatchDetail, 
  MatchResult,
} from './EnhancedKeywordMatcher';
