"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Translator } from "@/i18n/compat/utils";
import type { QuestionItem, UserAnswers, ExtractedInfo } from "./types";

interface QuestionCollectorProps {
  questions: QuestionItem[];
  answers: UserAnswers;
  onAnswersChange: (answers: UserAnswers) => void;
  extractedInfo?: ExtractedInfo;
  t: Translator;
}

export const QuestionCollector: React.FC<QuestionCollectorProps> = ({
  questions,
  answers,
  onAnswersChange,
  extractedInfo,
  t,
}) => {
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  
  const sortedQuestions = [...questions].sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  const groupedQuestions = sortedQuestions.reduce((acc, q) => {
    if (!acc[q.category]) acc[q.category] = [];
    acc[q.category].push(q);
    return acc;
  }, {} as Record<string, QuestionItem[]>);

  const handleExampleClick = (questionId: string, example: string) => {
    onAnswersChange({ ...answers, [questionId]: example });
  };

  return (
    <div className="space-y-6">
      {extractedInfo && Object.keys(extractedInfo).some(k => extractedInfo[k as keyof typeof extractedInfo]) && (
        <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <h4 className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">
            ✓ 从文件中提取到的信息
          </h4>
          <div className="flex flex-wrap gap-2">
            {extractedInfo.name && (
              <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200">
                姓名: {extractedInfo.name}
              </Badge>
            )}
            {extractedInfo.email && (
              <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200">
                邮箱: {extractedInfo.email}
              </Badge>
            )}
            {extractedInfo.phone && (
              <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200">
                电话: {extractedInfo.phone}
              </Badge>
            )}
            {extractedInfo.skills?.length && (
              <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-200">
                技能: {extractedInfo.skills.slice(0, 3).join(', ')}{extractedInfo.skills.length > 3 && '...'}
              </Badge>
            )}
          </div>
        </div>
      )}

      {Object.entries(groupedQuestions).map(([category, categoryQuestions]) => (
        <div key={category} className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <div className="w-1.5 h-4 bg-primary rounded-full" />
            {category}
          </h4>
          <div className="space-y-3 pl-3.5">
            {categoryQuestions.map((q) => (
              <div key={q.id} className="space-y-1.5">
                <label className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                  {q.question}
                  {q.required && <span className="text-red-500 font-bold">*</span>}
                </label>
                
                {q.hint && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1">
                    <span className="text-primary mt-0.5">💡</span>
                    <span>{q.hint}</span>
                  </p>
                )}
                
                <input
                  type="text"
                  value={answers[q.id] || ''}
                  onChange={(e) => onAnswersChange({ ...answers, [q.id]: e.target.value })}
                  placeholder={q.placeholder}
                  className={cn(
                    "w-full px-3 py-2 text-sm rounded-lg border transition-colors",
                    "bg-white dark:bg-gray-800",
                    "border-gray-200 dark:border-gray-700",
                    "focus:border-primary focus:ring-1 focus:ring-primary",
                    "placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  )}
                />
                
                {q.example && (
                  <button
                    type="button"
                    onClick={() => handleExampleClick(q.id, q.example!)}
                    className={cn(
                      "text-xs px-2 py-1 rounded-md transition-all duration-200",
                      "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
                      "hover:bg-blue-100 dark:hover:bg-blue-900/50",
                      "border border-blue-200 dark:border-blue-800",
                      "flex items-center gap-1"
                    )}
                  >
                    <span>📝</span>
                    <span>示例: {q.example}</span>
                    <span className="text-blue-400 dark:text-blue-500">点击填入</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <p className="text-xs text-gray-500 dark:text-gray-400 pt-2">
        带 <span className="text-red-500">*</span> 的为必填项，其他可选。这些信息将用于生成更准确的简历。
      </p>
    </div>
  );
};

export default QuestionCollector;
