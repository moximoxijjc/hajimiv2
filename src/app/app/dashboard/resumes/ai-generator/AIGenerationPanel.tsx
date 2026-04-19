"use client";

import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Search } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Translator } from "@/i18n/compat/utils";

interface AIGenerationPanelProps {
  progress: number;
  status: string;
  t: Translator;
  mode?: "generating" | "analyzing";
}

export const AIGenerationPanel: React.FC<AIGenerationPanelProps> = ({
  progress,
  status,
  t,
  mode = "generating",
}) => {
  const Icon = mode === "analyzing" ? Search : Sparkles;
  const title = mode === "analyzing" 
    ? "正在分析材料..."
    : t("dashboard.resumes.aiGenerator.generating");
  const description = mode === "analyzing"
    ? "AI 正在提取关键信息并准备问题"
    : status;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center py-12"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/30"
      >
        <Icon className="w-8 h-8 text-white" />
      </motion.div>
      
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        {description}
      </p>
      
      {mode === "generating" && (
        <div className="max-w-xs mx-auto">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-gray-400 mt-2">{Math.round(progress)}%</p>
        </div>
      )}
    </motion.div>
  );
};

export default AIGenerationPanel;
