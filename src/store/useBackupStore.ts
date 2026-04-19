import { create } from "zustand";
import { ResumeData, BackupInfo } from "@/types/resume";

interface BackupState {
  createBackup: (activeResume: ResumeData | null, set: (partial: any) => void) => Promise<void>;
  listBackups: (activeResume: ResumeData | null) => Promise<string[]>;
  restoreFromBackup: (
    backupFileName: string,
    activeResumeId: string | null,
    resumes: Record<string, ResumeData>,
    set: (partial: any) => void,
    syncResumeToFile: (resume: ResumeData, prevResume?: ResumeData) => Promise<void>
  ) => Promise<void>;
}

export const useBackupStore = create<BackupState>(() => ({
  createBackup: async (activeResume, setFn) => {
    if (!activeResume) return;

    const now = new Date();
    const timestamp = now.getFullYear().toString() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') + '_' +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    
    const originalName = activeResume.title.replace(/[\\/:*?"<>|]/g, '_');
    const backupFileName = `${originalName}_backup_${timestamp}.json`;

    try {
      const backupData = JSON.stringify(activeResume, null, 2);
      const blob = new Blob([backupData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const backupInfo: BackupInfo = {
        lastBackupTime: new Date().toISOString(),
        backupCount: (activeResume.backupInfo?.backupCount || 0) + 1,
        backupFiles: [...(activeResume.backupInfo?.backupFiles || []), backupFileName],
      };

      setFn((state: any) => ({
        resumes: {
          ...state.resumes,
          [activeResume.id]: {
            ...activeResume,
            backupInfo,
          },
        },
        activeResume: {
          ...activeResume,
          backupInfo,
        },
      }));
    } catch (error) {
      console.error('Error creating backup:', error);
      throw error;
    }
  },

  listBackups: async (activeResume) => {
    if (!activeResume) return [];

    return activeResume.backupInfo?.backupFiles || [];
  },

  restoreFromBackup: async (backupFileName, activeResumeId, resumes, setFn, syncResumeToFileFn) => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      return new Promise<void>((resolve, reject) => {
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) {
            reject(new Error('No file selected'));
            return;
          }

          try {
            const text = await file.text();
            const backupData = JSON.parse(text) as ResumeData;
            
            if (!activeResumeId) {
              reject(new Error('No active resume'));
              return;
            }

            const updatedResume = {
              ...backupData,
              id: activeResumeId,
              title: resumes[activeResumeId].title,
              updatedAt: new Date().toISOString(),
            };

            setFn((state: any) => ({
              resumes: {
                ...state.resumes,
                [activeResumeId]: updatedResume,
              },
              activeResume: updatedResume,
            }));

            await syncResumeToFileFn(updatedResume);
            resolve();
          } catch (error) {
            reject(error);
          }
        };

        input.click();
      });
    } catch (error) {
      console.error('Error restoring from backup:', error);
      throw error;
    }
  },
}));
