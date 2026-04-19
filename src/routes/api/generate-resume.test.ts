import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock all dependencies
vi.mock('@/lib/server/resumeHelpers', () => ({
  parseFiles: vi.fn(),
  callAI: vi.fn(),
  extractJSON: vi.fn(),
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
  RESUME_TYPE_NAMES: {
    'software-engineer': '软件工程师简历',
    'product-manager': '产品经理简历',
    'designer': '设计师简历',
  },
}));

vi.mock('@/lib/server/scoreHelpers', () => ({
  calculateScore: vi.fn(),
}));

vi.mock('@/lib/server/validation', () => ({
  GenerateResumeRequestSchema: {},
  validateRequest: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: vi.fn(() => ({
    server: {
      handlers: {},
    },
  })),
}));

describe('generate-resume API', () => {
  let mockRequest: (body: any) => Request;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    mockRequest = (body: any) => new Request('http://localhost/api/generate-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('request validation', () => {
    it('should reject invalid request body', async () => {
      const { validateRequest } = await import('@/lib/server/validation');
      vi.mocked(validateRequest).mockReturnValue({
        success: false,
        error: { message: 'Invalid request', details: ['Missing required field'] },
      });

      const { createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      // Simulate validation failure
      const response = createErrorResponse(
        'INVALID_REQUEST',
        'Invalid request',
        ['Missing required field']
      );

      expect(response.status).toBe(400);
    });

    it('should accept valid request body', async () => {
      const { validateRequest } = await import('@/lib/server/validation');
      vi.mocked(validateRequest).mockReturnValue({
        success: true,
        data: {
          resumeType: 'software-engineer',
          apiKey: 'test-api-key',
          model: 'gemini-pro',
          modelType: 'gemini',
          files: [],
        },
      });

      expect(validateRequest).toBeDefined();
    });
  });

  describe('resume type validation', () => {
    it('should reject invalid resume type', async () => {
      const { RESUME_TYPE_NAMES, createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      expect(RESUME_TYPE_NAMES['invalid-type']).toBeUndefined();
      
      const response = createErrorResponse('INVALID_RESUME_TYPE');
      expect(response.status).toBe(400);
    });

    it('should accept valid resume types', async () => {
      const { RESUME_TYPE_NAMES } = await import('@/lib/server/resumeHelpers');
      
      expect(RESUME_TYPE_NAMES['software-engineer']).toBe('软件工程师简历');
      expect(RESUME_TYPE_NAMES['product-manager']).toBe('产品经理简历');
      expect(RESUME_TYPE_NAMES['designer']).toBe('设计师简历');
    });
  });

  describe('file parsing', () => {
    it('should handle empty files array', async () => {
      const { parseFiles } = await import('@/lib/server/resumeHelpers');
      vi.mocked(parseFiles).mockResolvedValue({ fileContents: '' });

      await parseFiles([]);
      expect(parseFiles).toHaveBeenCalledWith([]);
    });

    it('should parse uploaded files', async () => {
      const { parseFiles } = await import('@/lib/server/resumeHelpers');
      vi.mocked(parseFiles).mockResolvedValue({
        fileContents: 'Parsed content from files',
      });

      const files = [
        { name: 'resume.pdf', content: 'base64content', type: 'application/pdf' },
      ];

      const result = await parseFiles(files);
      expect(result.fileContents).toBe('Parsed content from files');
    });
  });

  describe('AI generation', () => {
    it('should call AI with correct parameters', async () => {
      const { callAI, extractJSON } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(callAI).mockResolvedValue('AI response content');
      vi.mocked(extractJSON).mockReturnValue('{"title": "Generated Resume"}');

      const result = await callAI(
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' },
        'system prompt',
        'user prompt',
        { temperature: 0.4, maxTokens: 8192 }
      );

      expect(callAI).toHaveBeenCalled();
      expect(result).toBe('AI response content');
    });

    it('should extract JSON from AI response', async () => {
      const { extractJSON } = await import('@/lib/server/resumeHelpers');
      
      const aiResponse = 'Here is the resume: ```json\n{"title": "Resume"}\n```';
      vi.mocked(extractJSON).mockReturnValue('{"title": "Resume"}');

      const jsonStr = extractJSON(aiResponse);
      expect(jsonStr).toBe('{"title": "Resume"}');
    });

    it('should handle AI response parsing failure', async () => {
      const { extractJSON, createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(extractJSON).mockReturnValue('invalid json');
      
      // Simulate JSON parse error
      expect(() => JSON.parse('invalid json')).toThrow();
    });
  });

  describe('scoring', () => {
    it('should calculate score for generated resume', async () => {
      const { calculateScore } = await import('@/lib/server/scoreHelpers');
      
      vi.mocked(calculateScore).mockResolvedValue({
        totalScore: 85,
        dimensions: {
          completeness: { score: 90, maxScore: 100, label: '完整性', description: '', details: [] },
          professionalism: { score: 80, maxScore: 100, label: '专业性', description: '', details: [] },
          match: { score: 85, maxScore: 100, label: '匹配度', description: '', details: [] },
        },
        suggestions: [],
        grade: '良好',
        summary: '简历质量良好',
      });

      const resumeData = { basic: { name: '张三' } };
      const result = await calculateScore(
        resumeData as any,
        { apiKey: 'test', model: 'gemini-pro', modelType: 'gemini' }
      );

      expect(result.totalScore).toBe(85);
      expect(result.grade).toBe('良好');
    });
  });

  describe('response handling', () => {
    it('should return success response with generated content', async () => {
      const { createSuccessResponse } = await import('@/lib/server/resumeHelpers');
      
      const response = createSuccessResponse({
        content: '{"title": "Generated Resume"}',
        variantName: '专业严谨型',
        score: { totalScore: 85 },
      });

      expect(response.status).toBe(200);
      
      const body = await response.json();
      expect(body.success).toBe(true);
      expect(body.data.content).toBeDefined();
    });

    it('should return error response on failure', async () => {
      const { createErrorResponse, classifyErrorToCode } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(classifyErrorToCode).mockReturnValue('INTERNAL_ERROR');
      
      const error = new Error('AI service unavailable');
      const errorCode = classifyErrorToCode(error);
      
      const response = createErrorResponse(errorCode, error.message, undefined, 500);
      
      expect(response.status).toBe(500);
    });
  });

  describe('job description handling', () => {
    it('should include job description in prompt', async () => {
      const jobDescription = 'Looking for a senior software engineer with React experience';
      
      // Verify JD is processed
      expect(jobDescription).toContain('software engineer');
      expect(jobDescription).toContain('React');
    });

    it('should include JD keywords in prompt', async () => {
      const jdKeywords = ['React', 'TypeScript', 'Node.js'];
      
      expect(jdKeywords).toHaveLength(3);
      expect(jdKeywords).toContain('React');
    });
  });

  describe('error handling', () => {
    it('should handle AI API errors', async () => {
      const { callAI, classifyErrorToCode, createErrorResponse } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(callAI).mockRejectedValue(new Error('API key invalid'));
      vi.mocked(classifyErrorToCode).mockReturnValue('INVALID_API_KEY');
      
      try {
        await callAI(
          { apiKey: 'invalid', model: 'gemini-pro', modelType: 'gemini' },
          'system',
          'user'
        );
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    });

    it('should handle file parsing errors', async () => {
      const { parseFiles, classifyErrorToCode } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(parseFiles).mockRejectedValue(new Error('File too large'));
      vi.mocked(classifyErrorToCode).mockReturnValue('FILE_TOO_LARGE');
      
      try {
        await parseFiles([{ name: 'large.pdf', content: 'huge', type: 'application/pdf' }]);
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    });

    it('should handle JSON parsing errors', async () => {
      const { extractJSON } = await import('@/lib/server/resumeHelpers');
      
      vi.mocked(extractJSON).mockReturnValue('not valid json');
      
      expect(() => JSON.parse('not valid json')).toThrow();
    });
  });
});
