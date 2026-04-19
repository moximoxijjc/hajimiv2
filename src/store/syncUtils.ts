import { writeResumeToStorage, deleteResumeFromStorage } from "@/utils/fileSystem";
import { ResumeData } from "@/types/resume";

interface SyncQueueItem {
  resumeData: ResumeData;
  prevResume?: ResumeData;
  version: number;
}

class SyncQueue {
  private queue: SyncQueueItem[] = [];
  private isProcessing = false;
  private currentVersion: number = Date.now();

  async enqueue(resumeData: ResumeData, prevResume?: ResumeData): Promise<void> {
    const version = Date.now();
    
    this.queue = this.queue.filter(item => {
      if (item.resumeData.id === resumeData.id) {
        if (item.version < version) {
          return false;
        }
      }
      return true;
    });

    this.queue.push({ resumeData, prevResume, version });

    if (!this.isProcessing) {
      this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    if (this.queue.length === 0) {
      this.isProcessing = false;
      return;
    }

    this.isProcessing = true;
    const item = this.queue.shift();

    if (item) {
      try {
        await this.syncResumeToFileInternal(item.resumeData, item.prevResume);
        this.currentVersion = item.version;
      } catch (error) {
        console.error("Error in sync queue:", error);
      }
    }

    this.processQueue();
  }

  private async syncResumeToFileInternal(
    resumeData: ResumeData,
    prevResume?: ResumeData
  ): Promise<void> {
    try {
      const prevTitle = prevResume?.id === resumeData.id ? prevResume.title : undefined;
      await writeResumeToStorage(resumeData, prevTitle);
    } catch (error) {
      console.error("Error syncing resume to file:", error);
      const { toast } = await import("sonner");
      toast.error("文件同步失败，请检查文件系统权限");
    }
  }
}

const syncQueue = new SyncQueue();

export const syncResumeToFile = async (
  resumeData: ResumeData,
  prevResume?: ResumeData
) => {
  await syncQueue.enqueue(resumeData, prevResume);
};

export const deleteResumeFile = async (resume: ResumeData) => {
  try {
    await deleteResumeFromStorage(resume.title);
  } catch (error) {
    console.error("Error deleting resume file:", error);
  }
};
