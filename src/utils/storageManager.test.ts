import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  compressData,
  decompressData,
  getStorageSize,
  getStorageStats,
  formatBytes,
  checkStorageQuota,
  cleanupOldResumes,
  cleanupHistory,
  optimizeStorage,
} from './storageManager';

const setStorageData = (data: object): void => {
  const stringified = JSON.stringify(data);
  const compressed = compressData(stringified);
  localStorage.setItem('resume-storage', compressed);
};

const getStorageData = (): object => {
  const raw = localStorage.getItem('resume-storage');
  if (!raw) return {};
  const decompressed = decompressData(raw);
  return JSON.parse(decompressed);
};

describe('storageManager', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('compressData', () => {
    it('should not compress small data', () => {
      const smallData = 'small data';
      const result = compressData(smallData);
      expect(result).toBe(smallData);
    });

    it('should compress large data', () => {
      const largeData = 'x'.repeat(2000);
      const result = compressData(largeData);
      expect(result.length).toBeLessThan(largeData.length);
    });

    it('should produce different output for different inputs', () => {
      const data1 = 'x'.repeat(2000);
      const data2 = 'y'.repeat(2000);
      const compressed1 = compressData(data1);
      const compressed2 = compressData(data2);
      expect(compressed1).not.toBe(compressed2);
    });
  });

  describe('decompressData', () => {
    it('should return empty string for empty input', () => {
      expect(decompressData('')).toBe('');
    });

    it('should decompress compressed data back to original', () => {
      const originalData = 'x'.repeat(2000);
      const compressed = compressData(originalData);
      const decompressed = decompressData(compressed);
      expect(decompressed).toBe(originalData);
    });

    it('should handle non-compressed data', () => {
      const nonCompressedData = '{"test":"data"}';
      const result = decompressData(nonCompressedData);
      expect(result).toBe(nonCompressedData);
    });
  });

  describe('getStorageSize', () => {
    it('should return 0 for empty storage', () => {
      expect(getStorageSize()).toBe(0);
    });

    it('should return correct size for stored data', () => {
      const data = JSON.stringify({ test: 'data' });
      localStorage.setItem('resume-storage', data);
      const size = getStorageSize();
      expect(size).toBeGreaterThan(0);
    });
  });

  describe('getStorageStats', () => {
    it('should return default stats for empty storage', () => {
      const stats = getStorageStats();
      expect(stats.totalSize).toBe(0);
      expect(stats.resumeCount).toBe(0);
      expect(stats.isOverQuota).toBe(false);
      expect(stats.warningLevel).toBe('none');
    });

    it('should return correct stats for stored resumes', () => {
      const storageData = {
        state: {
          resumes: {
            'resume-1': {
              id: 'resume-1',
              createdAt: '2024-01-01T00:00:00.000Z',
              updatedAt: '2024-01-02T00:00:00.000Z',
            },
            'resume-2': {
              id: 'resume-2',
              createdAt: '2024-01-03T00:00:00.000Z',
              updatedAt: '2024-01-04T00:00:00.000Z',
            },
          },
        },
      };

      setStorageData(storageData);
      const stats = getStorageStats();

      expect(stats.resumeCount).toBe(2);
      expect(stats.oldestResumeDate).toBe('2024-01-01T00:00:00.000Z');
      expect(stats.newestResumeDate).toBe('2024-01-03T00:00:00.000Z');
    });

    it('should detect over quota status', () => {
      const storageData = {
        state: {
          resumes: {
            'resume-1': {
              id: 'resume-1',
              data: 'test',
            },
          },
        },
      };
      setStorageData(storageData);
      const stats = getStorageStats();
      expect(stats.totalSize).toBeGreaterThan(0);
    });
  });

  describe('formatBytes', () => {
    it('should format 0 bytes', () => {
      expect(formatBytes(0)).toBe('0 Bytes');
    });

    it('should format bytes', () => {
      expect(formatBytes(500)).toBe('500 Bytes');
    });

    it('should format kilobytes', () => {
      expect(formatBytes(1024)).toBe('1 KB');
    });

    it('should format megabytes', () => {
      expect(formatBytes(1024 * 1024)).toBe('1 MB');
    });

    it('should format gigabytes', () => {
      expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
    });
  });

  describe('checkStorageQuota', () => {
    it('should return true for empty storage', () => {
      expect(checkStorageQuota()).toBe(true);
    });

    it('should return true for storage under quota', () => {
      const smallData = JSON.stringify({ test: 'data' });
      localStorage.setItem('resume-storage', smallData);
      expect(checkStorageQuota()).toBe(true);
    });
  });

  describe('cleanupOldResumes', () => {
    it('should return 0 when no resumes to clean', () => {
      const storageData = {
        state: {
          resumes: {},
        },
      };
      setStorageData(storageData);
      const cleaned = cleanupOldResumes();
      expect(cleaned).toBe(0);
    });

    it('should clean up resumes exceeding max limit', () => {
      const resumes: Record<string, unknown> = {};
      for (let i = 0; i < 25; i++) {
        resumes[`resume-${i}`] = {
          id: `resume-${i}`,
          updatedAt: new Date(2024, 0, i + 1).toISOString(),
        };
      }

      const storageData = {
        state: {
          resumes,
        },
      };
      setStorageData(storageData);

      const cleaned = cleanupOldResumes();
      expect(cleaned).toBe(5);

      const parsed = getStorageData() as { state: { resumes: Record<string, unknown> } };
      expect(Object.keys(parsed.state.resumes).length).toBe(20);
    });
  });

  describe('cleanupHistory', () => {
    it('should trim history to max limit', () => {
      const resume = {
        id: 'resume-1',
        history: Array.from({ length: 15 }, (_, i) => ({
          id: `history-${i}`,
          timestamp: new Date().toISOString(),
        })),
      };

      const storageData = {
        state: {
          resumes: {
            'resume-1': resume,
          },
        },
      };
      setStorageData(storageData);

      cleanupHistory(10);

      const parsed = getStorageData() as { state: { resumes: { 'resume-1': { history: unknown[] } } } };
      expect(parsed.state.resumes['resume-1'].history.length).toBe(10);
    });

    it('should not modify history under limit', () => {
      const resume = {
        id: 'resume-1',
        history: Array.from({ length: 5 }, (_, i) => ({
          id: `history-${i}`,
          timestamp: new Date().toISOString(),
        })),
      };

      const storageData = {
        state: {
          resumes: {
            'resume-1': resume,
          },
        },
      };
      setStorageData(storageData);

      cleanupHistory(10);

      const parsed = getStorageData() as { state: { resumes: { 'resume-1': { history: unknown[] } } } };
      expect(parsed.state.resumes['resume-1'].history.length).toBe(5);
    });
  });

  describe('optimizeStorage', () => {
    it('should return stats after optimization', () => {
      const storageData = {
        state: {
          resumes: {
            'resume-1': {
              id: 'resume-1',
              updatedAt: new Date().toISOString(),
            },
          },
        },
      };
      setStorageData(storageData);

      const result = optimizeStorage();
      expect(result).toHaveProperty('cleanedResumes');
      expect(result).toHaveProperty('storageSize');
      expect(result).toHaveProperty('stats');
    });
  });
});
