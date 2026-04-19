'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ExperienceExpander } from './ExperienceExpander';
import { HealthReport } from './HealthReport';
import { KeywordMatcher } from './KeywordMatcher';
import { AchievementQuantifier } from './AchievementQuantifier';
import { ATSChecker } from './ATSChecker';
import { ResumeData } from '@/types/resume';
import { Recommendation } from '@/types/assistant';
import { cn } from '@/lib/utils';
import {
  Activity,
  Search,
  TrendingUp,
  FileCheck,
  Sparkles,
} from 'lucide-react';

interface ResumeAssistantPanelProps {
  resumeData: ResumeData | null;
  onApplyExpander?: (expanded: string) => void;
  onApplyQuantifier?: (quantified: string) => void;
  onApplyFix?: (recommendation: Recommendation) => void;
  className?: string;
}

const tabs = [
  {
    id: 'health',
    icon: Activity,
    label: '健康度',
  },
  {
    id: 'expander',
    icon: Sparkles,
    label: '经历扩展',
  },
  {
    id: 'keyword',
    icon: Search,
    label: '关键词',
  },
  {
    id: 'quantifier',
    icon: TrendingUp,
    label: '量化助手',
  },
  {
    id: 'ats',
    icon: FileCheck,
    label: 'ATS检测',
  },
];

export function ResumeAssistantPanel({
  resumeData,
  onApplyExpander,
  onApplyQuantifier,
  onApplyFix,
  className,
}: ResumeAssistantPanelProps) {
  const [activeTab, setActiveTab] = useState('health');

  return (
    <div className={cn('w-full', className)}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* 标签页导航 - 极简 pill/chip 风格 */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                  'h-8',
                  isActive
                    ? 'bg-stone-200 dark:bg-stone-700 text-stone-900 dark:text-stone-100'
                    : 'bg-transparent text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 标签页内容 */}
        <div className="space-y-4">
          <TabsContent value="health" className="mt-0">
            <HealthReport resumeData={resumeData} onApplyFix={onApplyFix} />
          </TabsContent>

          <TabsContent value="expander" className="mt-0">
            <ExperienceExpander onApply={onApplyExpander || (() => {})} />
          </TabsContent>

          <TabsContent value="keyword" className="mt-0">
            <KeywordMatcher resumeData={resumeData} />
          </TabsContent>

          <TabsContent value="quantifier" className="mt-0">
            <AchievementQuantifier onApply={onApplyQuantifier || (() => {})} />
          </TabsContent>

          <TabsContent value="ats" className="mt-0">
            <ATSChecker resumeData={resumeData} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

export { ExperienceExpander } from './ExperienceExpander';
export { HealthReport } from './HealthReport';
export { KeywordMatcher } from './KeywordMatcher';
export { AchievementQuantifier } from './AchievementQuantifier';
export { ATSChecker } from './ATSChecker';
