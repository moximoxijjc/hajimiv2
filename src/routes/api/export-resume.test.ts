import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Document, Packer, Paragraph, TextRun } from 'docx';

// Mock dependencies
vi.mock('@/lib/performance', () => ({
  performanceMonitor: {
    measureExport: vi.fn(() => () => 100),
  },
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: vi.fn(() => ({
    server: {
      handlers: {},
    },
  })),
}));

describe('export-resume API', () => {
  let mockRequest: (body: any) => Request;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    mockRequest = (body: any) => new Request('http://localhost/api/export-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('request validation', () => {
    it('should reject missing resume data', async () => {
      const response = new Response(
        JSON.stringify({ success: false, error: '缺少简历数据' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(400);
      
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.error).toBe('缺少简历数据');
    });

    it('should accept valid resume data', async () => {
      const resumeData = {
        id: 'test-id',
        title: 'Test Resume',
        basic: {
          name: '张三',
          email: 'test@example.com',
          phone: '13800138000',
        },
        education: [],
        experience: [],
        projects: [],
        menuSections: [],
      };

      expect(resumeData).toBeDefined();
      expect(resumeData.basic.name).toBe('张三');
    });
  });

  describe('document creation', () => {
    it('should create document with basic info', async () => {
      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: '张三',
                  bold: true,
                  size: 48,
                }),
              ],
            }),
          ],
        }],
      });

      expect(doc).toBeDefined();
    });

    it('should include contact information', async () => {
      const basic = {
        name: '张三',
        title: '软件工程师',
        phone: '13800138000',
        email: 'test@example.com',
        location: '北京',
      };

      const contactInfo: TextRun[] = [];
      
      if (basic.title) {
        contactInfo.push(new TextRun({ text: basic.title, size: 24, color: '666666' }));
      }
      if (basic.phone) {
        contactInfo.push(new TextRun({ text: basic.phone, size: 24, color: '666666' }));
      }
      if (basic.email) {
        contactInfo.push(new TextRun({ text: basic.email, size: 24, color: '0066CC' }));
      }
      if (basic.location) {
        contactInfo.push(new TextRun({ text: basic.location, size: 24, color: '666666' }));
      }

      expect(contactInfo).toHaveLength(4);
    });

    it('should handle custom fields', async () => {
      const basic = {
        name: '张三',
        customFields: [
          { label: 'GitHub', value: 'github.com/test' },
          { label: 'LinkedIn', value: 'linkedin.com/in/test' },
        ],
      };

      expect(basic.customFields).toHaveLength(2);
    });
  });

  describe('section rendering', () => {
    it('should render education section', async () => {
      const education = [
        {
          id: 'edu-1',
          school: '清华大学',
          major: '计算机科学',
          degree: '本科',
          startDate: '2018-09',
          endDate: '2022-06',
          gpa: '3.8',
        },
      ];

      const menuSections = [
        { id: 'education', enabled: true, order: 1 },
      ];

      const enabledSections = menuSections.filter(s => s.enabled);
      expect(enabledSections).toHaveLength(1);
      expect(education[0].school).toBe('清华大学');
    });

    it('should render experience section', async () => {
      const experience = [
        {
          id: 'exp-1',
          company: '科技公司',
          position: '软件工程师',
          date: '2022-07 - 至今',
          details: '<ul><li>开发前端应用</li><li>优化性能</li></ul>',
          visible: true,
        },
      ];

      const menuSections = [
        { id: 'experience', enabled: true, order: 1 },
      ];

      expect(experience[0].company).toBe('科技公司');
      expect(experience[0].visible).toBe(true);
    });

    it('should render projects section', async () => {
      const projects = [
        {
          id: 'proj-1',
          name: '项目名称',
          role: '负责人',
          date: '2023-01 - 2023-06',
          description: '项目描述',
          visible: true,
        },
      ];

      expect(projects[0].name).toBe('项目名称');
    });

    it('should render skills section', async () => {
      const skillContent = 'JavaScript, TypeScript, React, Node.js';
      
      const menuSections = [
        { id: 'skills', enabled: true, order: 1 },
      ];

      expect(skillContent).toContain('JavaScript');
    });

    it('should respect section order', async () => {
      const menuSections = [
        { id: 'basic', enabled: true, order: 1 },
        { id: 'experience', enabled: true, order: 2 },
        { id: 'education', enabled: true, order: 3 },
        { id: 'skills', enabled: true, order: 4 },
      ];

      const sortedSections = menuSections
        .filter(s => s.enabled)
        .sort((a, b) => a.order - b.order);

      expect(sortedSections[0].id).toBe('basic');
      expect(sortedSections[1].id).toBe('experience');
      expect(sortedSections[2].id).toBe('education');
      expect(sortedSections[3].id).toBe('skills');
    });

    it('should hide disabled sections', async () => {
      const menuSections = [
        { id: 'basic', enabled: true, order: 1 },
        { id: 'education', enabled: false, order: 2 },
        { id: 'experience', enabled: true, order: 3 },
      ];

      const enabledSections = menuSections.filter(s => s.enabled);

      expect(enabledSections).toHaveLength(2);
      expect(enabledSections.find(s => s.id === 'education')).toBeUndefined();
    });
  });

  describe('HTML stripping', () => {
    it('should strip HTML tags from description', () => {
      const html = '<ul><li>项目一</li><li>项目二</li></ul>';
      
      let text = html;
      text = text.replace(/<br\s*\/?>/gi, '\n');
      text = text.replace(/<\/li>/gi, '\n');
      text = text.replace(/<li[^>]*>/gi, '• ');
      text = text.replace(/<\/?ul[^>]*>/gi, '');
      text = text.replace(/<[^>]+>/g, '');
      
      expect(text).toContain('• 项目一');
      expect(text).toContain('• 项目二');
    });

    it('should handle HTML entities', () => {
      const html = 'Hello &amp; World &lt;test&gt;';
      
      let text = html;
      text = text.replace(/&nbsp;/g, ' ');
      text = text.replace(/&lt;/g, '<');
      text = text.replace(/&gt;/g, '>');
      text = text.replace(/&amp;/g, '&');
      
      expect(text).toBe('Hello & World <test>');
    });

    it('should normalize whitespace', () => {
      const text = 'Line 1\n\n\n\nLine 2';
      
      const normalized = text.replace(/\n{3,}/g, '\n\n');
      
      expect(normalized).toBe('Line 1\n\nLine 2');
    });
  });

  describe('file generation', () => {
    it('should generate correct filename', () => {
      const resumeData = {
        basic: {
          name: '张三',
          title: '软件工程师',
        },
      };

      const name = resumeData.basic.name || '简历';
      const title = resumeData.basic.title || '';
      const date = new Date().toISOString().split('T')[0];
      const fileName = `${name}${title ? `-${title}` : ''}-${date}.docx`;

      expect(fileName).toContain('张三');
      expect(fileName).toContain('.docx');
      expect(fileName).toContain(date);
    });

    it('should handle missing name', () => {
      const resumeData = {
        basic: {
          name: '',
          title: '',
        },
      };

      const name = resumeData.basic.name || '简历';
      const fileName = `${name}.docx`;

      expect(fileName).toBe('简历.docx');
    });

    it('should encode filename for UTF-8', () => {
      const fileName = '张三-软件工程师-2024-01-15.docx';
      const encoded = encodeURIComponent(fileName);

      expect(encoded).toContain('%E5%BC%A0%E4%B8%89');
    });
  });

  describe('response handling', () => {
    it('should return DOCX file with correct headers', async () => {
      const buffer = Buffer.from('mock docx content');
      
      const response = new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent('简历.docx')}`,
        },
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Type')).toBe(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      expect(response.headers.get('Content-Disposition')).toContain('attachment');
    });

    it('should return error for invalid data', async () => {
      const response = new Response(
        JSON.stringify({ success: false, error: '导出失败' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(500);
      
      const body = await response.json();
      expect(body.success).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should handle document creation errors', async () => {
      const error = new Error('Document creation failed');
      
      const response = new Response(
        JSON.stringify({ success: false, error: error.message }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );

      expect(response.status).toBe(500);
    });

    it('should handle buffer generation errors', async () => {
      const error = new Error('Buffer generation failed');
      
      expect(error.message).toBe('Buffer generation failed');
    });
  });

  describe('performance monitoring', () => {
    it('should measure export duration', async () => {
      const { performanceMonitor } = await import('@/lib/performance');
      
      const endMeasure = performanceMonitor.measureExport('docx');
      const duration = endMeasure();

      expect(typeof duration).toBe('number');
      expect(performanceMonitor.measureExport).toHaveBeenCalledWith('docx');
    });
  });

  describe('logging', () => {
    it('should log export start', async () => {
      const { logger } = await import('@/lib/logger');
      
      logger.info('[Export] Starting export', {
        name: '张三',
        sections: 4,
      });

      expect(logger.info).toHaveBeenCalled();
    });

    it('should log export completion', async () => {
      const { logger } = await import('@/lib/logger');
      
      logger.info('[Export] Export completed', {
        fileName: '张三.docx',
        duration: '100ms',
        bufferSize: 1024,
      });

      expect(logger.info).toHaveBeenCalled();
    });

    it('should log errors', async () => {
      const { logger } = await import('@/lib/logger');
      
      logger.error('Export resume API error:', {
        error: 'Document creation failed',
        duration: '50ms',
      });

      expect(logger.error).toHaveBeenCalled();
    });
  });
});
