import * as LZString from 'lz-string';
import { STORAGE_CONSTANTS } from '@/constants';

const {
  STORAGE_QUOTA,
  MAX_RESUMES,
  MAX_HISTORY_PER_RESUME,
  STORAGE_KEY,
  BACKUP_KEY,
  COMPRESSION_THRESHOLD,
  MONITOR_INTERVAL_MS,
  SIZE_CHANGE_THRESHOLD,
} = STORAGE_CONSTANTS;

export interface StorageStats {
  totalSize: number;
  compressedSize: number;
  uncompressedSize: number;
  compressionRatio: number;
  resumeCount: number;
  oldestResumeDate: string | null;
  newestResumeDate: string | null;
  isOverQuota: boolean;
  warningLevel: 'none' | 'warning' | 'critical';
}

export interface StorageMonitorCallback {
  (stats: StorageStats): void;
}

class StorageMonitor {
  private callbacks: Set<StorageMonitorCallback> = new Set();
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private lastStats: StorageStats | null = null;

  subscribe(callback: StorageMonitorCallback): () => void {
    this.callbacks.add(callback);
    if (this.callbacks.size === 1) {
      this.startMonitoring();
    }
    return () => {
      this.callbacks.delete(callback);
      if (this.callbacks.size === 0) {
        this.stopMonitoring();
      }
    };
  }

  private startMonitoring(): void {
    this.intervalId = setInterval(() => {
      const stats = getStorageStats();
      if (this.hasSignificantChange(stats)) {
        this.notifyCallbacks(stats);
      }
      this.lastStats = stats;
    }, MONITOR_INTERVAL_MS);
  }

  private stopMonitoring(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private hasSignificantChange(newStats: StorageStats): boolean {
    if (!this.lastStats) return true;
    return (
      Math.abs(newStats.totalSize - this.lastStats.totalSize) > SIZE_CHANGE_THRESHOLD ||
      newStats.resumeCount !== this.lastStats.resumeCount ||
      newStats.warningLevel !== this.lastStats.warningLevel
    );
  }

  private notifyCallbacks(stats: StorageStats): void {
    this.callbacks.forEach(callback => {
      try {
        callback(stats);
      } catch (error) {
        console.error('Storage monitor callback error:', error);
      }
    });
  }

  getStats(): StorageStats | null {
    return this.lastStats;
  }
}

const storageMonitor = new StorageMonitor();

const COMPRESSION_PREFIX = '__COMPRESSED__:';

export const compressData = (data: string): string => {
  if (data.length < COMPRESSION_THRESHOLD) {
    return data;
  }
  const compressed = LZString.compressToUTF16(data);
  return COMPRESSION_PREFIX + compressed;
};

export const decompressData = (data: string): string => {
  if (!data) return data;

  if (!data.startsWith(COMPRESSION_PREFIX)) {
    return data;
  }

  try {
    const compressedPart = data.slice(COMPRESSION_PREFIX.length);
    const decompressed = LZString.decompressFromUTF16(compressedPart);
    if (decompressed !== null && decompressed !== '') {
      return decompressed;
    }
  } catch {
    // ignore
  }

  return data;
};

export const checkStorageQuota = (): boolean => {
  try {
    const stats = getStorageStats();
    return !stats.isOverQuota;
  } catch (error) {
    console.error('Error checking storage quota:', error);
    return false;
  }
};

export const getStorageSize = (): number => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return 0;
    return new Blob([data]).size;
  } catch {
    return 0;
  }
};

export const getStorageStats = (): StorageStats => {
  const defaultStats: StorageStats = {
    totalSize: 0,
    compressedSize: 0,
    uncompressedSize: 0,
    compressionRatio: 0,
    resumeCount: 0,
    oldestResumeDate: null,
    newestResumeDate: null,
    isOverQuota: false,
    warningLevel: 'none',
  };

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return defaultStats;

    const compressedSize = new Blob([data]).size;
    const decompressedData = decompressData(data);
    const uncompressedSize = new Blob([decompressedData]).size;
    const parsed = JSON.parse(decompressedData);
    const resumes = parsed?.state?.resumes || {};
    const resumeIds = Object.keys(resumes);

    let oldestDate: string | null = null;
    let newestDate: string | null = null;

    resumeIds.forEach(id => {
      const resume = resumes[id];
      const createdAt = resume.createdAt;
      if (createdAt) {
        if (!oldestDate || createdAt < oldestDate) oldestDate = createdAt;
        if (!newestDate || createdAt > newestDate) newestDate = createdAt;
      }
    });

    const warningLevel: 'none' | 'warning' | 'critical' =
      compressedSize > STORAGE_QUOTA * 0.9
        ? 'critical'
        : compressedSize > STORAGE_QUOTA * 0.7
          ? 'warning'
          : 'none';

    return {
      totalSize: compressedSize,
      compressedSize,
      uncompressedSize,
      compressionRatio: uncompressedSize > 0 ? compressedSize / uncompressedSize : 0,
      resumeCount: resumeIds.length,
      oldestResumeDate: oldestDate,
      newestResumeDate: newestDate,
      isOverQuota: compressedSize > STORAGE_QUOTA,
      warningLevel,
    };
  } catch (error) {
    console.error('Error getting storage stats:', error);
    return defaultStats;
  }
};

export const cleanupOldResumes = (): number => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return 0;

    const decompressedData = decompressData(data);
    const parsed = JSON.parse(decompressedData);
    const resumes = parsed.state?.resumes || {};
    const resumeIds = Object.keys(resumes);

    if (resumeIds.length <= MAX_RESUMES) return 0;

    const sortedIds = resumeIds.sort((a, b) => {
      const resumeA = resumes[a];
      const resumeB = resumes[b];
      return (
        new Date(resumeA.updatedAt || 0).getTime() -
        new Date(resumeB.updatedAt || 0).getTime()
      );
    });

    const toDelete = sortedIds.slice(0, resumeIds.length - MAX_RESUMES);
    toDelete.forEach(id => {
      delete resumes[id];
    });

    parsed.state.resumes = resumes;
    const stringified = JSON.stringify(parsed);
    const compressed = compressData(stringified);
    localStorage.setItem(STORAGE_KEY, compressed);

    console.log(`[StorageManager] Cleaned up ${toDelete.length} old resumes`);
    return toDelete.length;
  } catch (error) {
    console.error('Error cleaning up old resumes:', error);
    return 0;
  }
};

export const cleanupHistory = (maxHistory: number = MAX_HISTORY_PER_RESUME): void => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return;

    const decompressedData = decompressData(data);
    const parsed = JSON.parse(decompressedData);
    const resumes = parsed.state?.resumes || {};

    Object.keys(resumes).forEach(id => {
      const resume = resumes[id];
      if (resume.history && Array.isArray(resume.history)) {
        if (resume.history.length > maxHistory) {
          resume.history = resume.history.slice(-maxHistory);
        }
      }
    });

    parsed.state.resumes = resumes;
    const stringified = JSON.stringify(parsed);
    const compressed = compressData(stringified);
    localStorage.setItem(STORAGE_KEY, compressed);
  } catch (error) {
    console.error('Error cleaning up history:', error);
  }
};

export const optimizeStorage = (): {
  cleanedResumes: number;
  storageSize: number;
  stats: StorageStats;
} => {
  cleanupHistory(MAX_HISTORY_PER_RESUME);
  const cleanedResumes = cleanupOldResumes();
  const stats = getStorageStats();

  return {
    cleanedResumes,
    storageSize: stats.totalSize,
    stats,
  };
};

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const createBackup = (): boolean => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return false;

    const backupData = {
      timestamp: new Date().toISOString(),
      data: data,
    };

    localStorage.setItem(BACKUP_KEY, JSON.stringify(backupData));
    console.log('[StorageManager] Backup created successfully');
    return true;
  } catch (error) {
    console.error('Error creating backup:', error);
    return false;
  }
};

export const restoreFromBackup = (): boolean => {
  try {
    const backupData = localStorage.getItem(BACKUP_KEY);
    if (!backupData) {
      console.warn('[StorageManager] No backup found');
      return false;
    }

    const parsed = JSON.parse(backupData);
    localStorage.setItem(STORAGE_KEY, parsed.data);
    console.log('[StorageManager] Restored from backup:', parsed.timestamp);
    return true;
  } catch (error) {
    console.error('Error restoring from backup:', error);
    return false;
  }
};

export const subscribeToStorageMonitor = (
  callback: StorageMonitorCallback
): (() => void) => {
  return storageMonitor.subscribe(callback);
};

export const getCurrentStorageStats = (): StorageStats | null => {
  return storageMonitor.getStats();
};

export const forceStorageCheck = (): StorageStats => {
  const stats = getStorageStats();
  if (stats.isOverQuota) {
    console.warn('[StorageManager] Storage over quota, running optimization');
    optimizeStorage();
  }
  return stats;
};

export const getStorageInfo = (): string => {
  const stats = getStorageStats();
  return `Storage: ${formatBytes(stats.totalSize)} / ${formatBytes(STORAGE_QUOTA)} (${Math.round((stats.totalSize / STORAGE_QUOTA) * 100)}%)
Resumes: ${stats.resumeCount} / ${MAX_RESUMES}
Compression: ${Math.round((1 - stats.compressionRatio) * 100)}% saved
Status: ${stats.warningLevel}`;
};

declare global {
  interface Window {
    optimizeStorage: typeof optimizeStorage;
    getStorageSize: () => string;
    getStorageStats: typeof getStorageStats;
    getStorageInfo: typeof getStorageInfo;
    createBackup: typeof createBackup;
    restoreFromBackup: typeof restoreFromBackup;
    forceStorageCheck: typeof forceStorageCheck;
  }
}

if (typeof window !== 'undefined') {
  window.optimizeStorage = optimizeStorage;
  window.getStorageSize = () => formatBytes(getStorageSize());
  window.getStorageStats = getStorageStats;
  window.getStorageInfo = getStorageInfo;
  window.createBackup = createBackup;
  window.restoreFromBackup = restoreFromBackup;
  window.forceStorageCheck = forceStorageCheck;
}
