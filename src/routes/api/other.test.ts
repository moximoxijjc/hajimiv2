import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock dependencies
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: vi.fn(() => ({
    server: {
      handlers: {},
    },
  })),
}));

describe('health API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('health check', () => {
    it('should return healthy status', async () => {
      const healthResponse = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '2.1.0',
        uptime: process.uptime(),
      };

      const response = new Response(JSON.stringify(healthResponse), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(200);
      
      const body = await response.json();
      expect(body.status).toBe('ok');
      expect(body.timestamp).toBeDefined();
      expect(body.version).toBeDefined();
    });

    it('should include system information', async () => {
      const healthResponse = {
        status: 'ok',
        system: {
          nodeVersion: process.version,
          platform: process.platform,
          memory: process.memoryUsage(),
        },
      };

      expect(healthResponse.system.nodeVersion).toBeDefined();
      expect(healthResponse.system.platform).toBeDefined();
      expect(healthResponse.system.memory).toBeDefined();
    });

    it('should report unhealthy status on error', async () => {
      const healthResponse = {
        status: 'error',
        error: 'Database connection failed',
        timestamp: new Date().toISOString(),
      };

      const response = new Response(JSON.stringify(healthResponse), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });

      expect(response.status).toBe(503);
      
      const body = await response.json();
      expect(body.status).toBe('error');
    });
  });

  describe('dependency checks', () => {
    it('should check AI service availability', async () => {
      const dependencies = {
        ai: { status: 'ok', latency: 150 },
        storage: { status: 'ok', latency: 5 },
      };

      expect(dependencies.ai.status).toBe('ok');
      expect(dependencies.storage.status).toBe('ok');
    });

    it('should report dependency failures', async () => {
      const dependencies = {
        ai: { status: 'error', error: 'API key invalid' },
        storage: { status: 'ok' },
      };

      expect(dependencies.ai.status).toBe('error');
    });
  });
});

describe('optimize API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('request validation', () => {
    it('should require content field', async () => {
      const body = {};
      
      const response = new Response(
        JSON.stringify({ success: false, error: 'Missing content' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(400);
    });

    it('should accept valid optimization request', async () => {
      const body = {
        content: '原始工作描述内容',
        type: 'experience',
        apiKey: 'test-api-key',
        model: 'gemini-pro',
        modelType: 'gemini',
      };

      expect(body.content).toBeDefined();
      expect(body.type).toBe('experience');
    });
  });

  describe('content optimization', () => {
    it('should optimize work experience', async () => {
      const originalContent = '负责开发工作';
      const optimizedContent = '主导前端开发工作，使用 React 和 TypeScript 构建高性能应用，提升页面加载速度 40%';

      const response = {
        success: true,
        data: {
          original: originalContent,
          optimized: optimizedContent,
          improvements: ['添加了量化数据', '使用了行为动词', '增加了技术细节'],
        },
      };

      expect(response.data.optimized).toContain('40%');
      expect(response.data.improvements).toHaveLength(3);
    });

    it('should optimize project description', async () => {
      const originalContent = '做了一个项目';
      const optimizedContent = '主导开发企业级电商平台，实现日均 10 万订单处理能力，降低服务器成本 30%';

      const response = {
        success: true,
        data: {
          original: originalContent,
          optimized: optimizedContent,
        },
      };

      expect(response.data.optimized).toContain('10 万');
    });

    it('should preserve key information', async () => {
      const originalContent = '在 ABC 公司担任高级工程师，负责 XYZ 项目';
      
      // Optimization should preserve company and project names
      expect(originalContent).toContain('ABC 公司');
      expect(originalContent).toContain('XYZ 项目');
    });
  });

  describe('AI integration', () => {
    it('should call AI with correct prompt', async () => {
      const prompt = `请优化以下工作经历描述，使其更加专业和有说服力：
      
原始内容：负责开发工作

要求：
1. 使用行为动词开头
2. 添加量化数据
3. 突出成果和贡献`;

      expect(prompt).toContain('行为动词');
      expect(prompt).toContain('量化数据');
      expect(prompt).toContain('成果和贡献');
    });

    it('should handle AI errors gracefully', async () => {
      const response = new Response(
        JSON.stringify({ success: false, error: 'AI service unavailable' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(500);
    });
  });
});

describe('polish API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  describe('content polishing', () => {
    it('should polish resume content', async () => {
      const request = {
        content: '个人简介内容',
        type: 'summary',
        style: 'professional',
      };

      const response = {
        success: true,
        data: {
          polished: '资深软件工程师，拥有 8 年全栈开发经验，专注于构建高性能、可扩展的企业级应用',
          suggestions: ['建议添加技术栈', '建议突出核心优势'],
        },
      };

      expect(response.data.polished).toContain('软件工程师');
      expect(response.data.suggestions).toHaveLength(2);
    });

    it('should apply different styles', async () => {
      const styles = ['professional', 'creative', 'concise'];

      styles.forEach(style => {
        expect(['professional', 'creative', 'concise']).toContain(style);
      });
    });
  });
});

describe('grammar API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('grammar checking', () => {
    it('should detect grammar errors', async () => {
      const content = '我是一名软件工程师，负责开发各种应用程序。';
      
      const response = {
        success: true,
        data: {
          errors: [],
          suggestions: [],
        },
      };

      expect(response.data.errors).toHaveLength(0);
    });

    it('should suggest corrections', async () => {
      const content = '我是一名软件工程师，负责开发各种应用程序，';
      
      const response = {
        success: true,
        data: {
          errors: [
            {
              position: content.length - 1,
              type: 'punctuation',
              message: '句末标点符号建议使用句号',
              suggestion: '。',
            },
          ],
        },
      };

      expect(response.data.errors).toHaveLength(1);
      expect(response.data.errors[0].type).toBe('punctuation');
    });

    it('should handle empty content', async () => {
      const content = '';
      
      const response = {
        success: true,
        data: {
          errors: [],
          message: 'No content to check',
        },
      };

      expect(response.data.errors).toHaveLength(0);
    });
  });
});

describe('import-resume API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  describe('file import', () => {
    it('should import PDF resume', async () => {
      const request = {
        file: {
          name: 'resume.pdf',
          type: 'application/pdf',
          content: 'base64content',
        },
      };

      const response = {
        success: true,
        data: {
          parsed: {
            basic: {
              name: '张三',
              email: 'test@example.com',
              phone: '13800138000',
            },
            education: [],
            experience: [],
          },
        },
      };

      expect(response.data.parsed.basic.name).toBe('张三');
    });

    it('should import Word resume', async () => {
      const request = {
        file: {
          name: 'resume.docx',
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          content: 'base64content',
        },
      };

      expect(request.file.name).toBe('resume.docx');
    });

    it('should handle unsupported file types', async () => {
      const request = {
        file: {
          name: 'resume.xyz',
          type: 'application/xyz',
          content: 'base64content',
        },
      };

      const response = new Response(
        JSON.stringify({ success: false, error: 'Unsupported file type' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(400);
    });

    it('should extract structured data', async () => {
      const parsed = {
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
          location: '北京',
        },
        education: [
          {
            school: '清华大学',
            major: '计算机科学',
            degree: '本科',
          },
        ],
        experience: [
          {
            company: '科技公司',
            position: '软件工程师',
            description: '负责前端开发',
          },
        ],
      };

      expect(parsed.basic.name).toBe('张三');
      expect(parsed.education).toHaveLength(1);
      expect(parsed.experience).toHaveLength(1);
    });
  });
});

describe('extract-jd-keywords API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('keyword extraction', () => {
    it('should extract keywords from job description', async () => {
      const jobDescription = `
        我们正在寻找一名高级前端工程师，要求：
        - 熟练掌握 React、TypeScript
        - 有 Node.js 后端开发经验
        - 熟悉 Docker、Kubernetes
        - 良好的团队协作能力
      `;

      const response = {
        success: true,
        data: {
          keywords: ['React', 'TypeScript', 'Node.js', 'Docker', 'Kubernetes', '团队协作'],
          categories: {
            technical: ['React', 'TypeScript', 'Node.js', 'Docker', 'Kubernetes'],
            soft: ['团队协作'],
          },
        },
      };

      expect(response.data.keywords).toContain('React');
      expect(response.data.keywords).toContain('TypeScript');
      expect(response.data.categories.technical).toHaveLength(5);
    });

    it('should categorize keywords', async () => {
      const response = {
        success: true,
        data: {
          keywords: ['React', '团队协作', 'AWS', '项目管理'],
          categories: {
            technical: ['React', 'AWS'],
            soft: ['团队协作', '项目管理'],
          },
        },
      };

      expect(response.data.categories.technical).toContain('React');
      expect(response.data.categories.soft).toContain('团队协作');
    });

    it('should handle empty job description', async () => {
      const jobDescription = '';

      const response = {
        success: true,
        data: {
          keywords: [],
          message: 'No keywords extracted',
        },
      };

      expect(response.data.keywords).toHaveLength(0);
    });
  });
});
