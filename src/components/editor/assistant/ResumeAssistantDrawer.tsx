'use client';

import { useState, useEffect } from 'react';
import { ResumeAssistantPanel } from '@/components/resume-assistant';
import { useResumeStore } from '@/store/useResumeStore';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet-no-overlay';
import { Button } from '@/components/ui/button';
import { X, Bot } from 'lucide-react';
import { ResumeData } from '@/types/resume';
import { Recommendation } from '@/types/assistant';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

export function ResumeAssistantDrawer() {
  const { activeResume, updateResume } = useResumeStore();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOpenDrawer = () => setIsOpen(true);
    document.addEventListener('open-resume-assistant-drawer', handleOpenDrawer);
    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('open-resume-assistant-drawer', handleOpenDrawer);
      }
    };
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
  };

  const handleApplyExpander = (expanded: string) => {
    toast.success('经历扩展已应用');
  };

  const handleApplyQuantifier = (quantified: string) => {
    toast.success('量化建议已应用');
  };

  const handleApplyFix = (recommendation: Recommendation) => {
    toast.success(`已应用修复建议: ${recommendation.title}`);
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange} modal={false}>
      <SheetContent
        side="left"
        className="w-[420px] sm:w-[480px] p-0 flex flex-col gap-0 border-r border-border/50 bg-background"
      >
        {/* 头部 - 简洁 Claude 风格 */}
        <div className="border-b border-border/40 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-stone-600 dark:text-stone-400" />
              <SheetTitle className="text-base font-medium text-foreground">
                AI 简历助手
              </SheetTitle>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* 内容区域 */}
        <ScrollArea className="flex-1 h-full">
          <div className="p-4">
            <ResumeAssistantPanel
              resumeData={activeResume}
              onApplyExpander={handleApplyExpander}
              onApplyQuantifier={handleApplyQuantifier}
              onApplyFix={handleApplyFix}
            />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
