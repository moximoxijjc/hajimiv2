"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface StyleVariantSelectorProps {
  generateCount: number;
  onGenerateCountChange: (count: number) => void;
}

export const StyleVariantSelector: React.FC<StyleVariantSelectorProps> = ({
  generateCount,
  onGenerateCountChange,
}) => {
  return (
    <div className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            生成数量
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            选择要生成的简历份数（1-5份）
          </p>
        </div>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((count) => (
            <button
              key={count}
              onClick={() => onGenerateCountChange(count)}
              className={cn(
                "w-10 h-10 rounded-lg font-medium text-sm transition-all duration-200",
                generateCount === count
                  ? "bg-primary text-white shadow-lg shadow-primary/30"
                  : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 border border-gray-200 dark:border-gray-600"
              )}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StyleVariantSelector;
