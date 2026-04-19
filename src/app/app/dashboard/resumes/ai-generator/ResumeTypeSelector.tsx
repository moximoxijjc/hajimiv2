"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  BookOpen,
  FileText,
  Rocket,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Translator } from "@/i18n/compat/utils";
import { RESUME_TYPES, type ResumeType } from "./types";

const ICON_MAP = {
  Briefcase,
  GraduationCap,
  BookOpen,
  FileText,
  Rocket,
};

interface ResumeTypeSelectorProps {
  selectedType: ResumeType;
  onTypeChange: (type: ResumeType) => void;
  t: Translator;
}

export const ResumeTypeSelector: React.FC<ResumeTypeSelectorProps> = ({
  selectedType,
  onTypeChange,
  t,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {RESUME_TYPES.map((type) => {
        const Icon = ICON_MAP[type.icon];
        const isSelected = selectedType === type.id;

        return (
          <motion.button
            key={type.id}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onTypeChange(type.id)}
            className={cn(
              "relative p-4 rounded-2xl border-2 text-left transition-all duration-200",
              "focus:outline-none focus:ring-2 focus:ring-primary/50",
              isSelected
                ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10"
                : "border-gray-200 dark:border-gray-700 hover:border-primary/30 hover:bg-gray-50 dark:hover:bg-gray-800/50"
            )}
          >
            <AnimatePresence>
              {isSelected && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className={cn(
                    "absolute top-3 right-3 w-5 h-5 rounded-full",
                    "bg-gradient-to-r from-primary to-primary/80",
                    "flex items-center justify-center shadow-md"
                  )}
                >
                  <Check className="w-3 h-3 text-white" />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-start gap-3">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center",
                "bg-gradient-to-br",
                type.gradient,
                "shadow-lg"
              )}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn(
                  "font-semibold text-sm mb-1",
                  isSelected ? "text-primary" : "text-gray-700 dark:text-gray-300"
                )}>
                  {t(`dashboard.resumes.aiGenerator.types.${type.id}`)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                  {type.description}
                </p>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};

export default ResumeTypeSelector;
