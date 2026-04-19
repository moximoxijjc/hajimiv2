import { StateStorage } from 'zustand/middleware';
import { compressData, decompressData } from './storageManager';

export const createCompressedStorage = (storageKey: string): StateStorage => ({
  getItem: (name: string): string | null => {
    try {
      const compressedData = localStorage.getItem(name);
      if (!compressedData) return null;

      const decompressed = decompressData(compressedData);
      return decompressed;
    } catch (error) {
      console.error(`[CompressedStorage] Error reading ${name}:`, error);
      return null;
    }
  },

  setItem: (name: string, value: string): void => {
    try {
      const compressed = compressData(value);
      localStorage.setItem(name, compressed);
    } catch (error) {
      console.error(`[CompressedStorage] Error writing ${name}:`, error);

      try {
        localStorage.setItem(name, value);
      } catch (fallbackError) {
        console.error(`[CompressedStorage] Fallback write also failed:`, fallbackError);
      }
    }
  },

  removeItem: (name: string): void => {
    try {
      localStorage.removeItem(name);
    } catch (error) {
      console.error(`[CompressedStorage] Error removing ${name}:`, error);
    }
  },
});

export const compressedStorage = createCompressedStorage('resume-storage');
