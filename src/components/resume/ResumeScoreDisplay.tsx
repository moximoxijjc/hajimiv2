"use client";

import React from "react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  TrendingUp,
  FileCheck,
  Target,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScoreData {
  totalScore: number;
  dimensions: {
    completeness: DimensionData;
    professionalism: DimensionData;
    match: DimensionData;
  };
  suggestions: SuggestionData[];
  grade: string;
  summary: string;
}

export interface DimensionData {
  score: number;
  maxScore: number;
  label: string;
  description: string;
  details: string[];
}

export interface SuggestionData {
  category: "completeness" | "professionalism" | "match";
  priority: number;
  content: string;
  field?: string;
}

interface ResumeScoreDisplayProps {
  score: ScoreData;
  showDetails?: boolean;
  compact?: boolean;
  className?: string;
}

const getScoreColor = (score: number): string => {
  if (score >= 80) return "text-green-600 dark:text-green-400";
  if (score >= 60) return "text-yellow-600 dark:text-yellow-400";
  if (score >= 40) return "text-orange-600 dark:text-orange-400";
  return "text-red-600 dark:text-red-400";
};

const getScoreBgColor = (score: number): string => {
  if (score >= 80) return "bg-green-500";
  if (score >= 60) return "bg-yellow-500";
  if (score >= 40) return "bg-orange-500";
  return "bg-red-500";
};

const getGradeBadgeStyle = (grade: string): string => {
  switch (grade) {
    case "优秀":
      return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 border-green-300 dark:border-green-700";
    case "良好":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-300 dark:border-blue-700";
    case "中等":
      return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700";
    case "及格":
      return "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border-orange-300 dark:border-orange-700";
    default:
      return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 border-red-300 dark:border-red-700";
  }
};

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "completeness":
      return <FileCheck className="w-4 h-4" />;
    case "professionalism":
      return <TrendingUp className="w-4 h-4" />;
    case "match":
      return <Target className="w-4 h-4" />;
    default:
      return <Info className="w-4 h-4" />;
  }
};

const getCategoryColor = (category: string): string => {
  switch (category) {
    case "completeness":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
    case "professionalism":
      return "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300";
    case "match":
      return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
};

export const ResumeScoreDisplay: React.FC<ResumeScoreDisplayProps> = ({
  score,
  showDetails = true,
  compact = false,
  className,
}) => {
  if (compact) {
    return (
      <div className={cn("flex items-center gap-3", className)}>
        <div className="relative w-12 h-12">
          <svg className="w-12 h-12 transform -rotate-90">
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              className="text-gray-200 dark:text-gray-700"
            />
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
              strokeDasharray={`${score.totalScore * 1.256} 125.6`}
              className={getScoreColor(score.totalScore)}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn("text-xs font-bold", getScoreColor(score.totalScore))}>
              {score.totalScore}
            </span>
          </div>
        </div>
        <div>
          <Badge variant="outline" className={getGradeBadgeStyle(score.grade)}>
            {score.grade}
          </Badge>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("space-y-6", className)}
    >
      <div className="text-center">
        <div className="relative w-32 h-32 mx-auto mb-4">
          <svg className="w-32 h-32 transform -rotate-90">
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-gray-200 dark:text-gray-700"
            />
            <motion.circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              initial={{ strokeDasharray: "0 351.86" }}
              animate={{ strokeDasharray: `${score.totalScore * 3.5186} 351.86` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={getScoreColor(score.totalScore)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
              className={cn("text-3xl font-bold", getScoreColor(score.totalScore))}
            >
              {score.totalScore}
            </motion.span>
            <span className="text-xs text-gray-500 dark:text-gray-400">总分</span>
          </div>
        </div>

        <Badge variant="outline" className={cn("text-sm px-4 py-1", getGradeBadgeStyle(score.grade))}>
          {score.grade}
        </Badge>

        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto">
          {score.summary}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.entries(score.dimensions).map(([key, dimension]) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {dimension.label}
              </span>
              <span className={cn("text-lg font-bold", getScoreColor(dimension.score))}>
                {dimension.score}
              </span>
            </div>
            <Progress
              value={dimension.score}
              className="h-2 mb-2"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {dimension.description}
            </p>
          </motion.div>
        ))}
      </div>

      {showDetails && score.suggestions.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            优化建议
          </h4>
          <ScrollArea className="max-h-48">
            <div className="space-y-2">
              {score.suggestions.map((suggestion, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-800/30"
                >
                  <div
                    className={cn(
                      "p-1 rounded-md shrink-0 mt-0.5",
                      getCategoryColor(suggestion.category)
                    )}
                  >
                    {getCategoryIcon(suggestion.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {suggestion.content}
                    </p>
                    {suggestion.field && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        字段: {suggestion.field}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {showDetails && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            详细分析
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Object.entries(score.dimensions).map(([key, dimension]) => (
              <div
                key={key}
                className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/30 border border-gray-200 dark:border-gray-700"
              >
                <h5 className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                  {dimension.label}
                </h5>
                <div className="space-y-1">
                  {dimension.details.slice(0, 5).map((detail, i) => (
                    <p
                      key={i}
                      className={cn(
                        "text-xs",
                        detail.startsWith("✓")
                          ? "text-green-600 dark:text-green-400"
                          : "text-gray-600 dark:text-gray-400"
                      )}
                    >
                      {detail}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

interface ScoreRadarChartProps {
  score: ScoreData;
  className?: string;
}

export const ScoreRadarChart: React.FC<ScoreRadarChartProps> = ({ score, className }) => {
  const dimensions = Object.values(score.dimensions);
  const centerX = 100;
  const centerY = 100;
  const radius = 70;

  const getPoint = (index: number, value: number) => {
    const angle = (index * 2 * Math.PI) / dimensions.length - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: centerX + r * Math.cos(angle),
      y: centerY + r * Math.sin(angle),
    };
  };

  const polygonPoints = dimensions
    .map((d, i) => {
      const point = getPoint(i, d.score);
      return `${point.x},${point.y}`;
    })
    .join(" ");

  const gridPoints = [20, 40, 60, 80, 100].map((level) =>
    dimensions
      .map((_, i) => {
        const point = getPoint(i, level);
        return `${point.x},${point.y}`;
      })
      .join(" ")
  );

  return (
    <div className={cn("flex justify-center", className)}>
      <svg width="200" height="200" viewBox="0 0 200 200">
        {gridPoints.map((points, i) => (
          <polygon
            key={i}
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.5"
            className="text-gray-300 dark:text-gray-600"
          />
        ))}

        {dimensions.map((_, i) => {
          const end = getPoint(i, 100);
          return (
            <line
              key={i}
              x1={centerX}
              y1={centerY}
              x2={end.x}
              y2={end.y}
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-gray-300 dark:text-gray-600"
            />
          );
        })}

        <motion.polygon
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 0.3, scale: 1 }}
          transition={{ duration: 0.5 }}
          points={polygonPoints}
          fill="currentColor"
          className="text-primary"
        />
        <motion.polygon
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          points={polygonPoints}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-primary"
        />

        {dimensions.map((d, i) => {
          const point = getPoint(i, d.score);
          return (
            <motion.circle
              key={i}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.3 + i * 0.1 }}
              cx={point.x}
              cy={point.y}
              r="4"
              fill="currentColor"
              className="text-primary"
            />
          );
        })}

        {dimensions.map((d, i) => {
          const labelPoint = getPoint(i, 115);
          return (
            <text
              key={i}
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-xs fill-gray-600 dark:fill-gray-400"
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

interface ScoreProgressBarProps {
  score: number;
  label: string;
  showValue?: boolean;
  className?: string;
}

export const ScoreProgressBar: React.FC<ScoreProgressBarProps> = ({
  score,
  label,
  showValue = true,
  className,
}) => {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
        {showValue && (
          <span className={cn("text-sm font-medium", getScoreColor(score))}>
            {score}分
          </span>
        )}
      </div>
      <div className="relative h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn("h-full rounded-full", getScoreBgColor(score))}
        />
      </div>
    </div>
  );
};

export default ResumeScoreDisplay;
