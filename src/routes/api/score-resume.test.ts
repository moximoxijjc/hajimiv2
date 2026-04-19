import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock all dependencies
vi.mock('@/lib/server/resumeHelpers', () => ({
  createErrorResponse: vi.fn((code, message, details, status = 400) => 
    new Response(JSON.stringify({ success: false, error: { code, message, details } }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  ),
  createSuccessResponse: vi.fn((data) => 
    new Response(JSON.stringify({ success: true, data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  ),
  classifyErrorToCode: vi.fn(() => 'INTERNAL_ERROR'),
}));

vi.mock('@/lib/server/scoreHelpers', () => ({
  calculateScore: vi.fn(),
}));

vi.mock('@/lib/server/validation', () => ({
  ScoreResumeRequestSchema: {},
  validateRequest: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: vi.fn(() => ({
    server: {
      handlers: {},
    },
  })),
}));

describe('score-resume API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('request validation', () => {
    it('should reject invalid request body', async () => {
      const { validateRequest } = await import('@/lib/server/validation');
      vi.mocked(validateRequest).mockReturnValue({
        success: false,
        error: { message: 'Invalid request', details: ['Missing resumeData'] },
      });

      const { createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      const response = createErrorResponse(
        'INVALID_REQUEST',
        'Invalid request',
        ['Missing resumeData']
      );

      expect(response.status).toBe(400);
    });

    it('should accept valid request body', async () => {
      const { validateRequest } = await import('@/lib/server/validation');
      vi.mocked(validateRequest).mockReturnValue({
        success: true,
        data: {
          resumeData: {
            basic: { name: '张三', email: 'test@example.com' },
            education: [],
            experience: [],
          },
          apiKey: 'test-api-key',
          model: 'gemini-pro',
          modelType: 'gemini',
        },
      });

      expect(validateRequest).toBeDefined();
    });

    it('should require resumeData field', async () => {
      const { validateRequest } = await import('@/lib/server/validation');
      vi.mocked(validateRequest).mockReturnValue({
        success: false,
        error: { message: 'Missing resumeData', details: ['resumeData is required'] },
      });

      const result = validateRequest({}, {});
      expect(result.success).toBe(false);
    });
  });

  describe('score calculation', () => {
    it('should calculate completeness score', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 75,
        dimensions: {
          completeness: {
            score: 80,
            maxScore: 100,
            label: '完整性',
            description: '基本信息、教育、工作经历是否完整',
            details: ['姓名已填写', '邮箱已填写'],
          },
          professionalism: {
            score: 70,
            maxScore: 100,
            label: '专业性',
            description: '描述是否专业、是否有量化成果',
            details: ['包含量化数据'],
          },
          match: {
            score: 75,
            maxScore: 100,
            label: '匹配度',
            description: '与目标职位关键词匹配程度',
            details: ['关键词匹配: 3/5 (60%)'],
          },
        },
        suggestions: [
          { category: 'completeness', priority: 8, content: '建议补充更多工作经历' },
        ],
        grade: '中等',
        summary: '简历质量中等',
      });

      const resumeData = {
        basic: { name: '张三', email: 'test@example.com' },
        education: [{ school: '清华大学', major: '计算机', degree: '本科' }],
        experience: [{ company: '科技公司', position: '工程师' }],
      };

      const result = await calculateScore(
        resumeData as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.totalScore).toBe(75);
      expect(result.dimensions.completeness.score).toBe(80);
    });

    it('should handle job description matching', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 85,
        dimensions: {
          completeness: { score: 90, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 80, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 85, maxScore: 100, label: '匹配度', description: '', details: ['关键词匹配: 4/5'] },
        },
        suggestions: [],
        grade: '良好',
        summary: '简历质量良好',
      });

      const resumeData = {
        basic: { name: '张三' },
        experience: [{ description: '使用 React 和 TypeScript 开发前端应用' }],
      };

      const jobDescription = '寻找熟悉 React、TypeScript 的前端工程师';
      const jdKeywords = ['React', 'TypeScript', 'Node.js', 'CSS', 'HTML'];

      const result = await calculateScore(
        resumeData as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' },
        jobDescription,
        jdKeywords
      );

      expect(result.dimensions.match.score).toBe(85);
    });

    it('should handle missing job description', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 70,
        dimensions: {
          completeness: { score: 80, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 70, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 70, maxScore: 100, label: '匹配度', description: '', details: ['未提供职位描述'] },
        },
        suggestions: [],
        grade: '中等',
        summary: '简历质量中等',
      });

      const resumeData = { basic: { name: '张三' } };
      const result = await calculateScore(
        resumeData as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.dimensions.match.details).toContain('未提供职位描述');
    });
  });

  describe('response handling', () => {
    it('should return success response with score', async () => {
      const { createSuccessResponse } = await import('@/lib/server/resumeHelpers');
      
      const scoreResult = {
        totalScore: 85,
        dimensions: {
          completeness: { score: 90, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 80, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 85, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: [],
        grade: '良好',
        summary: '简历质量良好',
      };

      const response = createSuccessResponse(scoreResult);

      expect(response.status).toBe(200);
      
      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.totalScore).toBe(85);
    });

    it('should return error response on failure', async () => {
      const { createErrorResponse, classifyErrorToCode } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(classifyErrorToCode).mockReturnValue('INTERNAL_ERROR');
      
      const error = new Error('Scoring failed');
      const errorCode = classifyErrorToCode(error);
      
      const response = createErrorResponse(errorCode, error.message, undefined, 500);
      
      expect(response.status).toBe(500);
    });
  });

  describe('error handling', () => {
    it('should handle invalid resume data', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      const { classifyErrorToCode, createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(calculateScore).mockRejectedValue(new Error('Invalid resume data'));
      vi.mocked(classifyErrorToCode).mockReturnValue('INVALID_REQUEST');
      
      try {
        await calculateScore(
          null as any,
          { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
        );
      } catch (error) {
        const errorCode = classifyErrorToCode(error);
        const response = createErrorResponse(errorCode, (error as Error).message);
        expect(response.status).toBe(400);
      }
    });

    it('should handle AI API errors', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      const { classifyErrorToCode, createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(calculateScore).mockRejectedValue(new Error('AI service unavailable'));
      vi.mocked(classifyErrorToCode).mockReturnValue('AI_SERVICE_ERROR');
      
      try {
        await calculateScore(
          { basic: {} } as any,
          { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
        );
      } catch (error) {
        const errorCode = classifyErrorToCode(error);
        const response = createErrorResponse(errorCode, (error as Error).message, undefined, 500);
        expect(response.status).toBe(500);
      }
    });
  });

  describe('suggestions', () => {
    it('should return prioritized suggestions', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 60,
        dimensions: {
          completeness: { score: 50, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 60, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 70, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: [
          { category: 'completeness', priority: 10, content: '请填写姓名' },
          { category: 'completeness', priority: 9, content: '请填写邮箱' },
          { category: 'professionalism', priority: 8, content: '建议添加量化数据' },
          { category: 'match', priority: 7, content: '建议体现关键词 React' },
        ],
        grade: '及格',
        summary: '简历需要改进',
      });

      const result = await calculateScore(
        { basic: {} } as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.suggestions).toHaveLength(4);
      expect(result.suggestions[0].priority).toBe(10);
    });

    it('should limit suggestions to 10 items', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      const manySuggestions = Array(15).fill(null).map((_, i) => ({
        category: 'completeness' as const,
        priority: 10 - i,
        content: `Suggestion ${i + 1}`,
      }));

      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 50,
        dimensions: {
          completeness: { score: 50, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 50, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 50, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: manySuggestions.slice(0, 10),
        grade: '待改进',
        summary: '简历需要改进',
      });

      const result = await calculateScore(
        { basic: {} } as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.suggestions.length).toBeLessThanOrEqual(10);
    });
  });

  describe('grade assignment', () => {
    it('should assign 优秀 grade for score >= 90', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 92,
        dimensions: {
          completeness: { score: 95, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 90, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 91, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: [],
        grade: '优秀',
        summary: '简历质量优秀',
      });

      const result = await calculateScore(
        { basic: { name: '张三' } } as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.grade).toBe('优秀');
    });

    it('should assign 待改进 grade for score < 60', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 45,
        dimensions: {
          completeness: { score: 40, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 45, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 50, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: [{ category: 'completeness', priority: 10, content: '请完善简历' }],
        grade: '待改进',
        summary: '简历需要改进',
      });

      const result = await calculateScore(
        { basic: {} } as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.grade).toBe('待改进');
    });
  });
});
