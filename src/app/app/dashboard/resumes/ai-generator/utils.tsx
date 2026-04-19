import React from "react";
import { cn } from "@/lib/utils";
import { SKILL_CATEGORY_COLORS } from "./types";

const QUANTITATIVE_PATTERNS = [
  /\d+(\.\d+)?\s*%/g,
  /\d+(\.\d+)?\s*(万|亿|千|百)/g,
  /\d+\s*(人|个|名|位|次|项|件|套|台|款)/g,
  /提升\s*\d+(\.\d+)?%?/g,
  /增长\s*\d+(\.\d+)?%?/g,
  /降低\s*\d+(\.\d+)?%?/g,
  /节省\s*\d+(\.\d+)?%?/g,
  /完成\s*\d+/g,
  /管理\s*\d+/g,
  /带领\s*\d+/g,
];

export const highlightQuantitativeData = (text: string): React.ReactNode => {
  if (!text) return text;
  
  const matches: Array<{ start: number; end: number; text: string }> = [];
  
  QUANTITATIVE_PATTERNS.forEach(pattern => {
    let match;
    const regex = new RegExp(pattern.source, pattern.flags);
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0]
      });
    }
  });
  
  matches.sort((a, b) => a.start - b.start);
  
  const mergedMatches: Array<{ start: number; end: number; text: string }> = [];
  matches.forEach(match => {
    if (mergedMatches.length === 0 || match.start >= mergedMatches[mergedMatches.length - 1].end) {
      mergedMatches.push(match);
    } else {
      mergedMatches[mergedMatches.length - 1].end = Math.max(mergedMatches[mergedMatches.length - 1].end, match.end);
      mergedMatches[mergedMatches.length - 1].text = text.slice(mergedMatches[mergedMatches.length - 1].start, mergedMatches[mergedMatches.length - 1].end);
    }
  });
  
  if (mergedMatches.length === 0) return text;
  
  let lastIndex = 0;
  const result: React.ReactNode[] = [];
  mergedMatches.forEach((match, index) => {
    if (match.start > lastIndex) {
      result.push(text.slice(lastIndex, match.start));
    }
    result.push(
      <span key={`highlight-${index}`} className="font-bold text-primary dark:text-primary">
        {match.text}
      </span>
    );
    lastIndex = match.end;
  });
  
  if (lastIndex < text.length) {
    result.push(text.slice(lastIndex));
  }
  
  return result.length > 0 ? result : text;
};

export const renderSkillBadge = (skill: string, category: keyof typeof SKILL_CATEGORY_COLORS = 'other') => {
  const colors = SKILL_CATEGORY_COLORS[category] || SKILL_CATEGORY_COLORS.other;
  return (
    <span
      key={skill}
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border",
        colors.bg,
        colors.text,
        colors.border
      )}
    >
      {skill.trim()}
    </span>
  );
};

export const STYLE_NAMES = ["专业严谨型", "结果导向型", "创新活力型", "稳重可靠型", "综合平衡型"];

export const getStyleName = (index: number): string => {
  return STYLE_NAMES[index % 5];
};
