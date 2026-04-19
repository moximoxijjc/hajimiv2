"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Save,
  History,
  GitBranch,
  Trash2,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResumeVersion, GeneratedResume, ResumeType } from "./types";

interface VersionManagerProps {
  versions: ResumeVersion[];
  currentVersionIndex: number;
  showSaveVersionDialog: boolean;
  showVersionList: boolean;
  versionName: string;
  hasSelectedResume: boolean;
  onShowSaveVersionDialogChange: (show: boolean) => void;
  onShowVersionListChange: (show: boolean) => void;
  onVersionNameChange: (name: string) => void;
  onSaveVersion: () => void;
  onSwitchVersion: (index: number) => void;
  onDeleteVersion: (index: number, e: React.MouseEvent) => void;
}

export const VersionManager: React.FC<VersionManagerProps> = ({
  versions,
  currentVersionIndex,
  showSaveVersionDialog,
  showVersionList,
  versionName,
  hasSelectedResume,
  onShowSaveVersionDialogChange,
  onShowVersionListChange,
  onVersionNameChange,
  onSaveVersion,
  onSwitchVersion,
  onDeleteVersion,
}) => {
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onShowSaveVersionDialogChange(true)}
        disabled={!hasSelectedResume}
        className="gap-2"
      >
        <Save className="w-4 h-4" />
        保存版本
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onShowVersionListChange(true)}
        disabled={versions.length === 0}
        className="gap-2"
      >
        <History className="w-4 h-4" />
        版本列表
        {versions.length > 0 && (
          <Badge variant="secondary" className="ml-1 h-5 px-1.5">
            {versions.length}
          </Badge>
        )}
      </Button>

      <Dialog open={showSaveVersionDialog} onOpenChange={onShowSaveVersionDialogChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Save className="w-5 h-5" />
              保存简历版本
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                版本名称
              </label>
              <input
                type="text"
                value={versionName}
                onChange={(e) => onVersionNameChange(e.target.value)}
                placeholder="输入版本名称..."
                className={cn(
                  "w-full px-3 py-2 text-sm rounded-lg border transition-colors",
                  "bg-white dark:bg-gray-800",
                  "border-gray-200 dark:border-gray-700",
                  "focus:border-primary focus:ring-1 focus:ring-primary",
                  "placeholder:text-gray-400 dark:placeholder:text-gray-500"
                )}
              />
            </div>
            <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
              <span>当前版本数: {versions.length} / 10</span>
              {versions.length >= 10 && (
                <span className="text-red-500">已达上限</span>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onShowSaveVersionDialogChange(false)}>
              取消
            </Button>
            <Button onClick={onSaveVersion} className="gap-2">
              <Save className="w-4 h-4" />
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showVersionList} onOpenChange={onShowVersionListChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5" />
              已保存的版本
              <Badge variant="secondary" className="ml-2">
                {versions.length} / 10
              </Badge>
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {versions.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <History className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>暂无保存的版本</p>
                <p className="text-sm mt-1">选择简历后点击"保存版本"按钮</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <div className="space-y-2 pr-4">
                  {versions.map((version, index) => (
                    <motion.div
                      key={version.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => onSwitchVersion(index)}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all",
                        "border-2",
                        currentVersionIndex === index
                          ? "border-primary bg-primary/5 dark:bg-primary/10"
                          : "border-gray-200 dark:border-gray-700 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      )}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                          currentVersionIndex === index
                            ? "bg-primary text-white"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        )}>
                          {currentVersionIndex === index ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <GitBranch className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={cn(
                            "font-medium text-sm truncate",
                            currentVersionIndex === index
                              ? "text-primary"
                              : "text-gray-700 dark:text-gray-300"
                          )}>
                            {version.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {version.createdAt.toLocaleString('zh-CN', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="iconSm"
                        onClick={(e) => onDeleteVersion(index, e)}
                        className="text-gray-400 hover:text-red-500 flex-shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onShowVersionListChange(false)}>
              关闭
            </Button>
            {versions.length >= 10 && (
              <p className="text-xs text-red-500 mr-auto">
                已达版本上限，请删除部分版本后再保存
              </p>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VersionManager;
