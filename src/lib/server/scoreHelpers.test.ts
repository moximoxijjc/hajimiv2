import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  calculateCompletenessScore,
  calculateMatchScore,
  getScoreGrade,
  generateSummary,
} from './scoreHelpers';
import type { ResumeDataInput } from '@/types/resume';

// Mock AI calls
vi.mock('./resumeHelpers', () => ({
  callAI: vi.fn(),
  extractJSON: vi.fn(),
}));

describe('scoreHelpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  describe('calculateCompletenessScore', () => {
    it('should return 0 for empty resume', () => {
      const resume: ResumeDataInput = {};
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBe(0);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should give full score for complete basic info', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介，用于测试完整性评分系统是否正常工作。我是一名经验丰富的软件工程师，专注于前端开发和用户体验设计。',
        },
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeGreaterThan(40);
      expect(result.details).toContainEqual(expect.stringContaining('姓名'));
      expect(result.details).toContainEqual(expect.stringContaining('邮箱'));
      expect(result.details).toContainEqual(expect.stringContaining('电话'));
    });

    it('should give score for education entries', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介，用于测试完整性评分系统是否正常工作。',
        },
        education: [
          {
            school: '清华大学',
            major: '计算机科学',
            degree: '本科',
          },
        ],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeGreaterThan(50);
      expect(result.details).toContainEqual(expect.stringContaining('教育背景'));
    });

    it('should give score for experience entries', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介，用于测试完整性评分系统是否正常工作。',
        },
        experience: [
          {
            company: '科技公司',
            position: '软件工程师',
          },
        ],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeGreaterThan(50);
      expect(result.details).toContainEqual(expect.stringContaining('工作经历'));
    });

    it('should give score for skills', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介。',
        },
        skills: {
          technical: ['JavaScript', 'TypeScript', 'React'],
          tools: ['Git', 'Docker'],
        },
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.details).toContainEqual(expect.stringContaining('技能'));
    });

    it('should give score for skills as string', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介。',
        },
        skills: 'JavaScript, TypeScript, React, Node.js, Python',
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.details).toContainEqual(expect.stringContaining('技能'));
    });

    it('should give score for skills as array', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介。',
        },
        skills: ['JavaScript', 'TypeScript', 'React'],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.details).toContainEqual(expect.stringContaining('技能'));
    });

    it('should give score for projects', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介。',
        },
        projects: [
          {
            name: '项目名称',
            role: '负责人',
          },
        ],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.details).toContainEqual(expect.stringContaining('项目经验'));
    });

    it('should suggest improvements for incomplete education', () => {
      const resume: ResumeDataInput = {
        education: [
          {
            school: '清华大学',
            // missing major and degree
          },
        ],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          category: 'completeness',
          field: 'education',
        })
      );
    });

    it('should suggest improvements for incomplete experience', () => {
      const resume: ResumeDataInput = {
        experience: [
          {
            company: '公司',
            // missing position
          },
        ],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          category: 'completeness',
          field: 'experience',
        })
      );
    });

    it('should suggest improvements for short summary', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          summary: '简短简介',
        },
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          category: 'completeness',
          field: 'basic.summary',
        })
      );
    });

    it('should cap score at 100', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
          summary: '这是一段超过50个字的个人简介，用于测试完整性评分系统是否正常工作。',
        },
        education: [
          { school: '清华大学', major: '计算机', degree: '本科' },
          { school: '北京大学', major: '软件工程', degree: '硕士' },
        ],
        experience: [
          { company: '公司A', position: '工程师' },
          { company: '公司B', position: '高级工程师' },
        ],
        projects: [
          { name: '项目1', role: '负责人' },
          { name: '项目2', role: '开发者' },
        ],
        skills: {
          technical: ['JS', 'TS', 'React', 'Vue', 'Node'],
        },
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  describe('calculateMatchScore', () => {
    it('should return default score when no job description', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
      };
      
      const result = calculateMatchScore(resume);
      
      expect(result.score).toBe(70);
      expect(result.details).toContainEqual(expect.stringContaining('未提供职位描述'));
    });

    it('should calculate match score based on keywords', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        experience: [
          {
            description: '使用 React 和 TypeScript 开发前端应用',
          },
        ],
      };
      
      const jdKeywords = ['React', 'TypeScript', 'Node.js', 'Python'];
      const result = calculateMatchScore(resume, undefined, jdKeywords);
      
      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should identify matched keywords', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        skills: ['JavaScript', 'TypeScript', 'React'],
      };
      
      const jdKeywords = ['JavaScript', 'TypeScript', 'React', 'Vue'];
      const result = calculateMatchScore(resume, undefined, jdKeywords);
      
      expect(result.details).toContainEqual(expect.stringContaining('已匹配'));
    });

    it('should suggest adding missing keywords', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        skills: ['JavaScript'],
      };
      
      const jdKeywords = ['React', 'Vue', 'Angular'];
      const result = calculateMatchScore(resume, undefined, jdKeywords);
      
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should warn about low match ratio', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        skills: ['Python'],
      };
      
      const jdKeywords = ['React', 'Vue', 'Angular', 'TypeScript', 'Node.js'];
      const result = calculateMatchScore(resume, undefined, jdKeywords);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          category: 'match',
          priority: 9,
        })
      );
    });

    it('should extract keywords from job description', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        experience: [
          {
            description: '使用 React 开发前端应用',
          },
        ],
      };
      
      const jobDescription = '我们需要一名熟悉 React、TypeScript、Node.js 的前端工程师';
      const result = calculateMatchScore(resume, jobDescription);
      
      expect(result.details).toContainEqual(expect.stringContaining('关键词匹配'));
    });

    it('should handle empty keywords array', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
      };
      
      const result = calculateMatchScore(resume, undefined, []);
      
      expect(result.score).toBe(70);
    });
  });

  describe('getScoreGrade', () => {
    it('should return 优秀 for score >= 90', () => {
      expect(getScoreGrade(90)).toBe('优秀');
      expect(getScoreGrade(95)).toBe('优秀');
      expect(getScoreGrade(100)).toBe('优秀');
    });

    it('should return 良好 for score >= 80', () => {
      expect(getScoreGrade(80)).toBe('良好');
      expect(getScoreGrade(85)).toBe('良好');
      expect(getScoreGrade(89)).toBe('良好');
    });

    it('should return 中等 for score >= 70', () => {
      expect(getScoreGrade(70)).toBe('中等');
      expect(getScoreGrade(75)).toBe('中等');
      expect(getScoreGrade(79)).toBe('中等');
    });

    it('should return 及格 for score >= 60', () => {
      expect(getScoreGrade(60)).toBe('及格');
      expect(getScoreGrade(65)).toBe('及格');
      expect(getScoreGrade(69)).toBe('及格');
    });

    it('should return 待改进 for score < 60', () => {
      expect(getScoreGrade(59)).toBe('待改进');
      expect(getScoreGrade(50)).toBe('待改进');
      expect(getScoreGrade(0)).toBe('待改进');
    });
  });

  describe('generateSummary', () => {
    it('should generate summary for excellent resume', () => {
      const completeness = { score: 90, suggestions: [], details: [] };
      const professionalism = { score: 90, suggestions: [], details: [] };
      const match = { score: 90, suggestions: [], details: [] };
      
      const summary = generateSummary(90, completeness, professionalism, match);
      
      expect(summary).toContain('优秀');
      expect(summary).toContain('基本信息完整');
      expect(summary).toContain('专业表达优秀');
      expect(summary).toContain('高度匹配');
    });

    it('should generate summary for good resume', () => {
      const completeness = { score: 80, suggestions: [], details: [] };
      const professionalism = { score: 75, suggestions: [], details: [] };
      const match = { score: 70, suggestions: [], details: [] };
      
      const summary = generateSummary(75, completeness, professionalism, match);
      
      expect(summary).toContain('良好');
      expect(summary).toContain('基本信息完整');
      expect(summary).toContain('专业表达良好');
      expect(summary).toContain('基本匹配');
    });

    it('should generate summary for needs improvement resume', () => {
      const completeness = { score: 50, suggestions: [], details: [] };
      const professionalism = { score: 40, suggestions: [], details: [] };
      const match = { score: 30, suggestions: [], details: [] };
      
      const summary = generateSummary(40, completeness, professionalism, match);
      
      expect(summary).toContain('待改进');
      expect(summary).toContain('有待完善');
      expect(summary).toContain('需要改进');
      expect(summary).toContain('优化内容');
    });

    it('should include score in summary', () => {
      const completeness = { score: 80, suggestions: [], details: [] };
      const professionalism = { score: 80, suggestions: [], details: [] };
      const match = { score: 80, suggestions: [], details: [] };
      
      const summary = generateSummary(80, completeness, professionalism, match);
      
      expect(summary).toContain('80分');
    });
  });

  describe('edge cases', () => {
    it('should handle null values gracefully', () => {
      const resume: ResumeDataInput = {
        basic: null as any,
        education: null as any,
        experience: null as any,
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should handle undefined values gracefully', () => {
      const resume: ResumeDataInput = {
        basic: undefined,
        education: undefined,
        experience: undefined,
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle empty arrays', () => {
      const resume: ResumeDataInput = {
        basic: { name: '张三' },
        education: [],
        experience: [],
        projects: [],
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          field: 'education',
        })
      );
    });

    it('should handle whitespace-only values', () => {
      const resume: ResumeDataInput = {
        basic: {
          name: '   ',
          email: '  ',
          phone: '  ',
        },
      };
      
      const result = calculateCompletenessScore(resume);
      
      expect(result.suggestions).toContainEqual(
        expect.objectContaining({
          field: 'basic.name',
        })
      );
    });
  });
});
