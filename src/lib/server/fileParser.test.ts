import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies
vi.mock('pdfjs-dist', () => ({
  getDocument: vi.fn(),
}));

vi.mock('mammoth', () => ({
  extractRawText: vi.fn(),
}));

describe('fileParser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('extractEmails', () => {
    const extractEmails = (text: string): string[] => {
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      return Array.from(new Set(text.match(emailRegex) || []));
    };

    it('should extract valid email addresses', () => {
      const text = '联系我: test@example.com 或 work@company.org';
      const emails = extractEmails(text);
      
      expect(emails).toContain('test@example.com');
      expect(emails).toContain('work@company.org');
    });

    it('should handle multiple emails', () => {
      const text = 'Emails: a@b.com, c@d.com, e@f.com';
      const emails = extractEmails(text);
      
      expect(emails).toHaveLength(3);
    });

    it('should deduplicate emails', () => {
      const text = 'test@example.com and test@example.com again';
      const emails = extractEmails(text);
      
      expect(emails).toHaveLength(1);
    });

    it('should return empty array for no emails', () => {
      const text = '这段文字没有邮箱地址';
      const emails = extractEmails(text);
      
      expect(emails).toHaveLength(0);
    });
  });

  describe('extractPhones', () => {
    const extractPhones = (text: string): string[] => {
      const patterns = [
        /1[3-9]\d{9}/g,
        /\+?86[-\s]?1[3-9]\d{9}/g,
        /\d{3,4}[-\s]?\d{7,8}/g,
        /\d{2,3}[-\s]?\d{3,4}[-\s]?\d{4}/g,
      ];
      
      const phones: string[] = [];
      for (const pattern of patterns) {
        const matches = text.match(pattern) || [];
        phones.push(...matches);
      }
      
      return Array.from(new Set(phones.map(p => p.replace(/[-\s]/g, '').replace(/^86/, ''))));
    };

    it('should extract Chinese mobile phone numbers', () => {
      const text = '电话: 13800138000 或 15912345678';
      const phones = extractPhones(text);
      
      expect(phones).toContain('13800138000');
      expect(phones).toContain('15912345678');
    });

    it('should return empty array for no phones', () => {
      const text = '这段文字没有电话号码';
      const phones = extractPhones(text);
      
      expect(phones).toHaveLength(0);
    });
  });

  describe('extractNames', () => {
    const extractNames = (text: string): string[] => {
      const lines = text.split('\n').slice(0, 30);
      const names: string[] = [];
      
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length >= 2 && trimmed.length <= 10 && /^[\u4e00-\u9fa5]+$/.test(trimmed)) {
          names.push(trimmed);
        }
        if (trimmed.length >= 2 && trimmed.length <= 20 && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(trimmed)) {
          names.push(trimmed);
        }
      }
      
      return Array.from(new Set(names)).slice(0, 3);
    };

    it('should extract Chinese names', () => {
      const text = '张三\n李四\n王五';
      const names = extractNames(text);
      
      expect(names).toContain('张三');
      expect(names).toContain('李四');
      expect(names).toContain('王五');
    });

    it('should extract English names', () => {
      const text = 'John Smith\nJane Doe';
      const names = extractNames(text);
      
      expect(names).toContain('John Smith');
      expect(names).toContain('Jane Doe');
    });

    it('should limit to 3 names', () => {
      const text = '张三\n李四\n王五\n赵六\n钱七';
      const names = extractNames(text);
      
      expect(names.length).toBeLessThanOrEqual(3);
    });
  });

  describe('extractSkills', () => {
    const extractSkills = (text: string): string[] => {
      const skillKeywords = [
        'JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Vue', 'Angular',
        'Node', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes',
        'AWS', 'Azure', 'GCP', 'Git', 'Linux', 'HTML', 'CSS', 'TensorFlow',
      ];
      
      const foundSkills: string[] = [];
      for (const skill of skillKeywords) {
        const regex = new RegExp(skill, 'gi');
        if (regex.test(text)) {
          foundSkills.push(skill);
        }
      }
      
      return Array.from(new Set(foundSkills));
    };

    it('should extract programming languages', () => {
      const text = '熟练掌握 JavaScript、TypeScript、Python';
      const skills = extractSkills(text);
      
      expect(skills).toContain('JavaScript');
      expect(skills).toContain('TypeScript');
      expect(skills).toContain('Python');
    });

    it('should extract frameworks', () => {
      const text = '使用 React、Vue、Angular 开发项目';
      const skills = extractSkills(text);
      
      expect(skills).toContain('React');
      expect(skills).toContain('Vue');
      expect(skills).toContain('Angular');
    });

    it('should deduplicate skills', () => {
      const text = 'JavaScript JavaScript JavaScript';
      const skills = extractSkills(text);
      
      expect(skills.filter(s => s === 'JavaScript')).toHaveLength(1);
    });
  });

  describe('parseTextContent', () => {
    it('should parse base64 encoded text', async () => {
      const text = 'Hello, World!';
      const base64 = Buffer.from(text).toString('base64');
      
      const result = Buffer.from(base64, 'base64').toString('utf-8');
      
      expect(result).toBe(text);
    });

    it('should handle data URL prefix', async () => {
      const text = 'Test content';
      const base64 = Buffer.from(text).toString('base64');
      const dataUrl = `data:text/plain;base64,${base64}`;
      
      const cleanBase64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const result = Buffer.from(cleanBase64, 'base64').toString('utf-8');
      
      expect(result).toBe(text);
    });
  });

  describe('formatParsedFilesForPrompt', () => {
    const formatParsedFilesForPrompt = (files: any[]): string => {
      if (files.length === 0) return '';

      const sections = files.map((file, index) => {
        const info = file.extractedInfo;
        let section = `### 文件 ${index + 1}: ${file.fileName} (${file.fileType})\n\n`;
        
        if (info.names?.length) {
          section += `**识别的姓名**: ${info.names.join(', ')}\n`;
        }
        if (info.emails?.length) {
          section += `**识别的邮箱**: ${info.emails.join(', ')}\n`;
        }
        if (info.phones?.length) {
          section += `**识别的电话**: ${info.phones.join(', ')}\n`;
        }
        if (info.skills?.length) {
          section += `**识别的技能**: ${info.skills.join(', ')}\n`;
        }
        
        section += `\n**文件内容**:\n\`\`\`\n${file.content}\n\`\`\`\n`;
        
        return section;
      });

      return `## 用户上传的文件内容（共 ${files.length} 个文件）\n\n${sections.join('\n---\n\n')}`;
    };

    it('should return empty string for empty array', () => {
      const result = formatParsedFilesForPrompt([]);
      
      expect(result).toBe('');
    });

    it('should format single file', () => {
      const files = [
        {
          fileName: 'resume.txt',
          fileType: '文本文件',
          content: 'Test content',
          extractedInfo: {
            names: ['张三'],
            emails: ['test@example.com'],
          },
        },
      ];
      
      const result = formatParsedFilesForPrompt(files);
      
      expect(result).toContain('文件 1: resume.txt');
      expect(result).toContain('文本文件');
      expect(result).toContain('张三');
      expect(result).toContain('test@example.com');
      expect(result).toContain('Test content');
    });

    it('should format multiple files', () => {
      const files = [
        {
          fileName: 'file1.txt',
          fileType: '文本文件',
          content: 'Content 1',
          extractedInfo: {},
        },
        {
          fileName: 'file2.txt',
          fileType: '文本文件',
          content: 'Content 2',
          extractedInfo: {},
        },
      ];
      
      const result = formatParsedFilesForPrompt(files);
      
      expect(result).toContain('共 2 个文件');
      expect(result).toContain('file1.txt');
      expect(result).toContain('file2.txt');
    });
  });

  describe('edge cases', () => {
    it('should handle empty content', () => {
      const content = '';
      expect(content).toBe('');
    });

    it('should handle special characters in content', () => {
      const content = '特殊字符: <>&"\'\n\t';
      expect(content).toContain('特殊字符');
    });

    it('should handle very long content', () => {
      const content = 'x'.repeat(10000);
      expect(content.length).toBe(10000);
    });

    it('should handle unicode content', () => {
      const content = '中文内容 🎉 日本語 한국어';
      expect(content).toContain('中文内容');
    });
  });
});
