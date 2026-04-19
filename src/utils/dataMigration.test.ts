import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CURRENT_VERSION,
  getVersion,
  needsMigration,
  migrateResume,
  migrateAllResumes,
  validateResumeData,
} from './dataMigration';
import { compressData } from './storageManager';
import { ResumeData } from '@/types/resume';

const setStorageData = (data: object): void => {
  const stringified = JSON.stringify(data);
  const compressed = compressData(stringified);
  localStorage.setItem('resume-storage', compressed);
};

const createMockResume = (overrides: Partial<ResumeData> = {}): ResumeData => ({
  id: 'test-id-1',
  title: 'Test Resume',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  templateId: null,
  basic: {
    name: 'Test User',
    title: 'Developer',
    email: 'test@example.com',
    phone: '',
    location: '',
    birthDate: '',
    icons: {},
    employementStatus: '',
    photo: '',
    photoConfig: {
      width: 90,
      height: 120,
      aspectRatio: '1:1',
      borderRadius: 'none',
      customBorderRadius: 0,
      visible: true,
    },
    fieldOrder: [],
    customFields: [],
    githubKey: '',
    githubUseName: '',
    githubContributionsVisible: false,
  },
  education: [],
  experience: [],
  projects: [],
  customData: {},
  skillContent: '',
  activeSection: 'basic',
  draggingProjectId: null,
  menuSections: [],
  globalSettings: {},
  ...overrides,
});

describe('dataMigration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('getVersion', () => {
    it('should return 0 for data without version', () => {
      const data = createMockResume();
      expect(getVersion(data)).toBe(0);
    });

    it('should return the version number for data with version', () => {
      const data = createMockResume({ version: 2 });
      expect(getVersion(data)).toBe(2);
    });
  });

  describe('needsMigration', () => {
    it('should return true for data without version', () => {
      const data = createMockResume();
      expect(needsMigration(data)).toBe(true);
    });

    it('should return true for data with older version', () => {
      const data = createMockResume({ version: 1 });
      expect(needsMigration(data)).toBe(true);
    });

    it('should return false for data with current version', () => {
      const data = createMockResume({ version: CURRENT_VERSION });
      expect(needsMigration(data)).toBe(false);
    });
  });

  describe('migrateResume', () => {
    it('should add version to data without version', () => {
      const data = createMockResume();
      const migrated = migrateResume(data);
      expect(migrated.version).toBe(CURRENT_VERSION);
    });

    it('should preserve existing data during migration', () => {
      const data = createMockResume({ title: 'Original Title' });
      const migrated = migrateResume(data);
      expect(migrated.title).toBe('Original Title');
      expect(migrated.id).toBe('test-id-1');
    });

    it('should not modify data with current version', () => {
      const data = createMockResume({ version: CURRENT_VERSION });
      const migrated = migrateResume(data);
      expect(migrated).toEqual(data);
    });

    it('should add history array if missing during migration to version 2', () => {
      const data = createMockResume({ version: 1 });
      const migrated = migrateResume(data, 2);
      expect(migrated.history).toEqual([]);
    });

    it('should add globalSettings if missing during migration to version 2', () => {
      const data = createMockResume({ version: 1, globalSettings: undefined as unknown as typeof data.globalSettings });
      const migrated = migrateResume(data, 2);
      expect(migrated.globalSettings).toBeDefined();
    });
  });

  describe('migrateAllResumes', () => {
    it('should return success with no migrations when storage is empty', () => {
      const result = migrateAllResumes();
      expect(result.success).toBe(true);
      expect(result.migratedCount).toBe(0);
    });

    it('should migrate all resumes in storage', () => {
      const resume1 = createMockResume({ id: 'resume-1' });
      const resume2 = createMockResume({ id: 'resume-2' });

      const storageData = {
        state: {
          resumes: {
            'resume-1': resume1,
            'resume-2': resume2,
          },
        },
      };

      setStorageData(storageData);

      const result = migrateAllResumes();

      expect(result.success).toBe(true);
      expect(result.migratedCount).toBe(2);
    });

    it('should update storage version after migration', () => {
      const resume = createMockResume();
      const storageData = {
        state: {
          resumes: {
            'test-id': resume,
          },
        },
      };

      setStorageData(storageData);

      migrateAllResumes();

      const stored = localStorage.getItem('resume-storage');
      const parsed = JSON.parse(stored || '{}');
      expect(parsed.version).toBe(CURRENT_VERSION);
    });
  });

  describe('validateResumeData', () => {
    it('should return valid for complete resume data', () => {
      const data = createMockResume();
      const result = validateResumeData(data);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid for missing id', () => {
      const data = createMockResume({ id: '' });
      const result = validateResumeData(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing id');
    });

    it('should return invalid for missing createdAt', () => {
      const data = createMockResume({ createdAt: '' });
      const result = validateResumeData(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing createdAt');
    });

    it('should return invalid for missing basic info', () => {
      const data = createMockResume({ basic: undefined as unknown as typeof data.basic });
      const result = validateResumeData(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Missing basic info');
    });
  });
});
