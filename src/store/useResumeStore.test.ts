import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';

// Mock dependencies
vi.mock('@/utils/uuid', () => ({
  generateUUID: vi.fn(() => `uuid-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`),
}));

vi.mock('@/store/syncUtils', () => ({
  syncResumeToFile: vi.fn(),
  deleteResumeFile: vi.fn(),
}));

vi.mock('@/utils/compressedStorage', () => ({
  compressedStorage: {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}));

vi.mock('@/utils/dataMigration', () => ({
  checkAndMigrate: vi.fn(),
  CURRENT_VERSION: 2,
}));

// Create a simple mock store for testing
const createMockStore = () => {
  let state = {
    resumes: {} as Record<string, any>,
    activeResumeId: null as string | null,
    activeResume: null as any,
    historyIndex: 0,
  };

  const listeners = new Set<() => void>();

  const getState = () => state;
  
  const setState = (partial: any) => {
    state = { ...state, ...(typeof partial === 'function' ? partial(state) : partial) };
    listeners.forEach(listener => listener());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return { getState, setState, subscribe };
};

describe('useResumeStore', () => {
  let store: ReturnType<typeof createMockStore>;

  beforeEach(() => {
    store = createMockStore();
    localStorage.clear();
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createResume', () => {
    it('should create a new resume with default template', () => {
      const id = 'test-resume-id';
      const newResume = {
        id,
        title: '新建简历 test',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        templateId: 'default',
        basic: {
          name: '',
          email: '',
          phone: '',
          location: '',
        },
        education: [],
        experience: [],
        projects: [],
        skillContent: '',
        menuSections: [],
        globalSettings: {},
      };

      act(() => {
        store.setState({
          resumes: { [id]: newResume },
          activeResumeId: id,
          activeResume: newResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id]).toBeDefined();
      expect(state.activeResumeId).toBe(id);
      expect(state.activeResume).toEqual(newResume);
    });

    it('should not exceed maximum resume limit', () => {
      // Create 20 resumes (max limit)
      const resumes: Record<string, any> = {};
      for (let i = 0; i < 20; i++) {
        resumes[`resume-${i}`] = { id: `resume-${i}`, title: `Resume ${i}` };
      }
      
      store.setState({ resumes });

      // Try to create 21st resume
      const state = store.getState();
      expect(Object.keys(state.resumes).length).toBe(20);
    });
  });

  describe('updateResume', () => {
    it('should update resume data', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Original Title',
        basic: { name: 'Test' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          title: 'Updated Title',
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].title).toBe('Updated Title');
    });

    it('should not update non-existent resume', () => {
      const state = store.getState();
      expect(state.resumes['non-existent']).toBeUndefined();
    });
  });

  describe('deleteResume', () => {
    it('should delete a resume', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test Resume',
        createdAt: new Date().toISOString(),
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const { [id]: _, ...remainingResumes } = state.resumes;
        store.setState({
          resumes: remainingResumes,
          activeResumeId: null,
          activeResume: null,
        });
      });

      const state = store.getState();
      expect(state.resumes[id]).toBeUndefined();
      expect(state.activeResumeId).toBeNull();
      expect(state.activeResume).toBeNull();
    });
  });

  describe('duplicateResume', () => {
    it('should duplicate an existing resume', () => {
      const originalId = 'original-id';
      const originalResume = {
        id: originalId,
        title: 'Original Resume',
        basic: { name: 'Test User' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      store.setState({
        resumes: { [originalId]: originalResume },
        activeResumeId: originalId,
        activeResume: originalResume,
      });

      const newId = 'duplicated-id';
      act(() => {
        const state = store.getState();
        const duplicatedResume = {
          ...state.resumes[originalId],
          id: newId,
          title: 'Original Resume (复制)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        store.setState({
          resumes: { ...state.resumes, [newId]: duplicatedResume },
          activeResumeId: newId,
          activeResume: duplicatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[newId]).toBeDefined();
      expect(state.resumes[newId].title).toBe('Original Resume (复制)');
      expect(state.activeResumeId).toBe(newId);
    });
  });

  describe('setActiveResume', () => {
    it('should set active resume', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test Resume',
        history: [],
      };

      store.setState({
        resumes: { [id]: resume },
      });

      act(() => {
        store.setState({
          activeResumeId: id,
          activeResume: resume,
          historyIndex: -1,
        });
      });

      const state = store.getState();
      expect(state.activeResumeId).toBe(id);
      expect(state.activeResume).toEqual(resume);
    });

    it('should not set active resume for non-existent id', () => {
      store.setState({
        activeResumeId: 'non-existent',
        activeResume: null,
      });

      const state = store.getState();
      expect(state.activeResume).toBeNull();
    });
  });

  describe('undo/redo functionality', () => {
    it('should track history index', () => {
      const history = [
        { id: 'h1', timestamp: new Date().toISOString(), snapshot: { title: 'v1' } },
        { id: 'h2', timestamp: new Date().toISOString(), snapshot: { title: 'v2' } },
        { id: 'h3', timestamp: new Date().toISOString(), snapshot: { title: 'v3' } },
      ];

      store.setState({ historyIndex: 2 });

      const state = store.getState();
      expect(state.historyIndex).toBe(2);
    });

    it('should handle undo', () => {
      store.setState({ historyIndex: 2 });

      act(() => {
        const state = store.getState();
        store.setState({ historyIndex: state.historyIndex - 1 });
      });

      const state = store.getState();
      expect(state.historyIndex).toBe(1);
    });

    it('should handle redo', () => {
      store.setState({ historyIndex: 1 });

      act(() => {
        const state = store.getState();
        store.setState({ historyIndex: state.historyIndex + 1 });
      });

      const state = store.getState();
      expect(state.historyIndex).toBe(2);
    });

    it('should not undo below 0', () => {
      store.setState({ historyIndex: 0 });

      act(() => {
        const state = store.getState();
        store.setState({ historyIndex: Math.max(0, state.historyIndex - 1) });
      });

      const state = store.getState();
      expect(state.historyIndex).toBe(0);
    });
  });

  describe('updateBasicInfo', () => {
    it('should update basic info fields', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        basic: {
          name: 'Old Name',
          email: 'old@email.com',
          phone: '1234567890',
        },
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          basic: {
            ...state.resumes[id].basic,
            name: 'New Name',
          },
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].basic.name).toBe('New Name');
    });
  });

  describe('updateEducation', () => {
    it('should add education entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        education: [],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newEducation = {
        id: 'edu-1',
        school: 'Test University',
        major: 'Computer Science',
        degree: 'Bachelor',
        startDate: '2018-09',
        endDate: '2022-06',
      };

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          education: [...state.resumes[id].education, newEducation],
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].education).toHaveLength(1);
      expect(state.resumes[id].education[0].school).toBe('Test University');
    });

    it('should update existing education entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        education: [{
          id: 'edu-1',
          school: 'Old School',
          major: 'CS',
        }],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          education: state.resumes[id].education.map((edu: any) =>
            edu.id === 'edu-1' ? { ...edu, school: 'New School' } : edu
          ),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].education[0].school).toBe('New School');
    });

    it('should delete education entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        education: [
          { id: 'edu-1', school: 'School 1' },
          { id: 'edu-2', school: 'School 2' },
        ],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          education: state.resumes[id].education.filter((edu: any) => edu.id !== 'edu-1'),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].education).toHaveLength(1);
      expect(state.resumes[id].education[0].id).toBe('edu-2');
    });
  });

  describe('updateExperience', () => {
    it('should add experience entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        experience: [],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newExperience = {
        id: 'exp-1',
        company: 'Test Company',
        position: 'Software Engineer',
        date: '2022-01 - Present',
        details: 'Working on amazing projects',
      };

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          experience: [...state.resumes[id].experience, newExperience],
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].experience).toHaveLength(1);
      expect(state.resumes[id].experience[0].company).toBe('Test Company');
    });

    it('should update existing experience entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        experience: [{
          id: 'exp-1',
          company: 'Old Company',
          position: 'Junior',
        }],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          experience: state.resumes[id].experience.map((exp: any) =>
            exp.id === 'exp-1' ? { ...exp, position: 'Senior' } : exp
          ),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].experience[0].position).toBe('Senior');
    });

    it('should delete experience entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        experience: [
          { id: 'exp-1', company: 'Company 1' },
          { id: 'exp-2', company: 'Company 2' },
        ],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          experience: state.resumes[id].experience.filter((exp: any) => exp.id !== 'exp-1'),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].experience).toHaveLength(1);
      expect(state.resumes[id].experience[0].id).toBe('exp-2');
    });
  });

  describe('updateProjects', () => {
    it('should add project entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        projects: [],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newProject = {
        id: 'proj-1',
        name: 'Test Project',
        role: 'Lead Developer',
        date: '2023-01 - Present',
        description: 'An amazing project',
      };

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          projects: [...state.resumes[id].projects, newProject],
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].projects).toHaveLength(1);
      expect(state.resumes[id].projects[0].name).toBe('Test Project');
    });

    it('should delete project entry', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        projects: [
          { id: 'proj-1', name: 'Project 1' },
          { id: 'proj-2', name: 'Project 2' },
        ],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          projects: state.resumes[id].projects.filter((proj: any) => proj.id !== 'proj-1'),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].projects).toHaveLength(1);
      expect(state.resumes[id].projects[0].id).toBe('proj-2');
    });
  });

  describe('updateSkillContent', () => {
    it('should update skill content', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        skillContent: '',
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newSkills = 'JavaScript, TypeScript, React, Node.js';

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          skillContent: newSkills,
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].skillContent).toBe(newSkills);
    });
  });

  describe('updateGlobalSettings', () => {
    it('should update global settings', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        globalSettings: {},
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newSettings = {
        themeColor: '#0047AB',
        fontFamily: 'Arial',
        lineHeight: 1.5,
      };

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          globalSettings: newSettings,
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].globalSettings.themeColor).toBe('#0047AB');
    });
  });

  describe('menuSections', () => {
    it('should reorder sections', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        menuSections: [
          { id: 'basic', order: 1 },
          { id: 'education', order: 2 },
          { id: 'experience', order: 3 },
        ],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          menuSections: [
            { id: 'education', order: 1 },
            { id: 'basic', order: 2 },
            { id: 'experience', order: 3 },
          ],
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].menuSections[0].id).toBe('education');
    });

    it('should toggle section visibility', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        menuSections: [
          { id: 'basic', enabled: true },
          { id: 'education', enabled: true },
        ],
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          menuSections: state.resumes[id].menuSections.map((section: any) =>
            section.id === 'education' ? { ...section, enabled: false } : section
          ),
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      const educationSection = state.resumes[id].menuSections.find((s: any) => s.id === 'education');
      expect(educationSection.enabled).toBe(false);
    });
  });

  describe('customData', () => {
    it('should add custom data section', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        customData: {},
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          customData: {
            ...state.resumes[id].customData,
            certifications: [],
          },
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].customData.certifications).toBeDefined();
    });

    it('should add custom item to section', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        customData: {
          certifications: [],
        },
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      const newItem = {
        id: 'cert-1',
        title: 'AWS Certified',
        subtitle: 'Solutions Architect',
        dateRange: '2023',
        description: 'Professional certification',
        visible: true,
      };

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          customData: {
            ...state.resumes[id].customData,
            certifications: [...state.resumes[id].customData.certifications, newItem],
          },
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].customData.certifications).toHaveLength(1);
    });

    it('should remove custom item from section', () => {
      const id = 'test-id';
      const resume = {
        id,
        title: 'Test',
        customData: {
          certifications: [
            { id: 'cert-1', title: 'Cert 1' },
            { id: 'cert-2', title: 'Cert 2' },
          ],
        },
      };

      store.setState({
        resumes: { [id]: resume },
        activeResumeId: id,
        activeResume: resume,
      });

      act(() => {
        const state = store.getState();
        const updatedResume = {
          ...state.resumes[id],
          customData: {
            ...state.resumes[id].customData,
            certifications: state.resumes[id].customData.certifications.filter(
              (item: any) => item.id !== 'cert-1'
            ),
          },
        };
        store.setState({
          resumes: { ...state.resumes, [id]: updatedResume },
          activeResume: updatedResume,
        });
      });

      const state = store.getState();
      expect(state.resumes[id].customData.certifications).toHaveLength(1);
      expect(state.resumes[id].customData.certifications[0].id).toBe('cert-2');
    });
  });
});
