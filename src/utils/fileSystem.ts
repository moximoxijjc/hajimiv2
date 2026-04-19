import { ResumeData } from "../types/resume";

const MAX_BACKUPS = 10;

const DB_NAME = "FileHandleDB";
const HANDLE_STORE = "handles";
const CONFIG_STORE = "config";
const FILE_STORE = "files";
const DB_VERSION = 3;

let db: IDBDatabase | null = null;
let dbInitPromise: Promise<void> | null = null;

export type StorageMode = "native" | "fallback";

interface FallbackFile {
  name: string;
  path: string;
  content: string;
  lastModified: number;
}

export function getStorageMode(): StorageMode {
  if ("showDirectoryPicker" in window && window.isSecureContext) {
    return "native";
  }
  return "fallback";
}

const initDB = (): Promise<void> => {
  if (db && !db.closed) {
    return Promise.resolve();
  }
  
  if (dbInitPromise) {
    return dbInitPromise;
  }

  dbInitPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      dbInitPromise = null;
      db = null;
      reject(request.error || new Error('Failed to open database'));
    };
    
    request.onsuccess = () => {
      db = request.result;
      
      db.onclose = () => {
        db = null;
        dbInitPromise = null;
      };
      
      db.onerror = () => {
        console.error('Database error:', db?.error);
      };
      
      db.onabort = () => {
        console.error('Database operation aborted');
        db = null;
        dbInitPromise = null;
      };
      
      resolve();
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;
      
      try {
        if (event.oldVersion < 1) {
          if (!database.objectStoreNames.contains(HANDLE_STORE)) {
            database.createObjectStore(HANDLE_STORE);
          }
        }
        
        if (event.oldVersion < 2) {
          if (!database.objectStoreNames.contains(CONFIG_STORE)) {
            database.createObjectStore(CONFIG_STORE);
          }
        }
        
        if (event.oldVersion < 3) {
          if (!database.objectStoreNames.contains(FILE_STORE)) {
            database.createObjectStore(FILE_STORE);
          }
        }
        
        if (transaction) {
          transaction.oncomplete = () => {
            console.log('Database migration completed successfully');
          };
          
          transaction.onerror = () => {
            console.error('Database migration error:', transaction.error);
          };
        }
      } catch (error) {
        console.error('Error during database upgrade:', error);
        reject(error);
      }
    };
  });

  return dbInitPromise;
};

export const closeDB = async (): Promise<void> => {
  if (db && !db.closed) {
    db.close();
    db = null;
    dbInitPromise = null;
  }
};

export const isDBReady = (): boolean => {
  return db !== null && !db.closed;
};

export const storeFileHandle = async (
  key: string,
  handle: FileSystemHandle
): Promise<void> => {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(HANDLE_STORE, "readwrite");
    const store = transaction.objectStore(HANDLE_STORE);
    const request = store.put(handle, key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

export const getFileHandle = async (
  key: string
): Promise<FileSystemHandle | null> => {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(HANDLE_STORE, "readonly");
    const store = transaction.objectStore(HANDLE_STORE);
    const request = store.get(key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

export const storeConfig = async (key: string, value: any): Promise<void> => {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG_STORE, "readwrite");
    const store = transaction.objectStore(CONFIG_STORE);
    const request = store.put(value, key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

export const getConfig = async (key: string): Promise<any> => {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CONFIG_STORE, "readonly");
    const store = transaction.objectStore(CONFIG_STORE);
    const request = store.get(key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

export const verifyPermission = async (
  handle: FileSystemHandle,
  mode: FileSystemPermissionMode = "readwrite"
): Promise<boolean> => {
  if (!handle) {
    return false;
  }

  const options = { mode };

  // 检查当前权限
  if ((await handle.queryPermission(options)) === "granted") {
    return true;
  }

  // 请求权限
  if ((await handle.requestPermission(options)) === "granted") {
    return true;
  }

  return false;
};

export async function createBackupFile(resumeData: ResumeData): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 15);
  const baseName = resumeData.title.replace(/\.json$/, "");
  const backupFileName = `${baseName}_${timestamp}.json`;

  const blob = new Blob([JSON.stringify(resumeData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = backupFileName;
  a.click();
  URL.revokeObjectURL(url);

  return backupFileName;
}

export function getBackupList(): string[] {
  const backups = localStorage.getItem("resume-backups");
  return backups ? JSON.parse(backups) : [];
}

export function saveBackupRecord(fileName: string): void {
  const backups = getBackupList();
  backups.unshift(fileName);

  if (backups.length > MAX_BACKUPS) {
    backups.splice(MAX_BACKUPS);
  }

  localStorage.setItem("resume-backups", JSON.stringify(backups));
}

export async function restoreFromBackupFile(): Promise<ResumeData | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";

    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      try {
        const text = await file.text();
        const data = JSON.parse(text);
        resolve(data);
      } catch (error) {
        console.error("Failed to parse backup file:", error);
        resolve(null);
      }
    };

    input.click();
  });
}

export function deleteBackupRecord(fileName: string): void {
  const backups = getBackupList();
  const index = backups.indexOf(fileName);
  if (index > -1) {
    backups.splice(index, 1);
    localStorage.setItem("resume-backups", JSON.stringify(backups));
  }
}

export function getSelectedFiles(): FileList | null {
  return (window as any).__selectedFiles || null;
}

export async function readFileFromFallback(path: string): Promise<string | null> {
  const files = getSelectedFiles();
  if (!files) return null;
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if ((file as any).webkitRelativePath === path) {
      return await file.text();
    }
  }
  return null;
}

export async function listFilesFromFallback(folderPath?: string): Promise<string[]> {
  const files = getSelectedFiles();
  if (!files) return [];
  
  const result: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const relativePath = (file as any).webkitRelativePath;
    if (!folderPath || relativePath.startsWith(folderPath + "/")) {
      result.push(relativePath);
    }
  }
  return result;
}

export async function storeFallbackFile(name: string, content: string): Promise<void> {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE, "readwrite");
    const store = transaction.objectStore(FILE_STORE);
    const fileData: FallbackFile = {
      name,
      path: name,
      content,
      lastModified: Date.now()
    };
    const request = store.put(fileData, name);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

export async function getFallbackFile(name: string): Promise<FallbackFile | null> {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE, "readonly");
    const store = transaction.objectStore(FILE_STORE);
    const request = store.get(name);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function getAllFallbackFiles(): Promise<FallbackFile[]> {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE, "readonly");
    const store = transaction.objectStore(FILE_STORE);
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result || []);
  });
}

export async function deleteFallbackFile(name: string): Promise<void> {
  await initDB();
  if (!db) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(FILE_STORE, "readwrite");
    const store = transaction.objectStore(FILE_STORE);
    const request = store.delete(name);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
}

export async function writeResumeToStorage(resumeData: ResumeData, prevTitle?: string): Promise<void> {
  const mode = getStorageMode();
  
  if (mode === "native") {
    const handle = await getFileHandle("syncDirectory");
    if (!handle) return;

    const hasPermission = await verifyPermission(handle);
    if (!hasPermission) return;

    const dirHandle = handle as FileSystemDirectoryHandle;

    if (prevTitle && prevTitle !== resumeData.title) {
      try {
        await dirHandle.removeEntry(`${prevTitle}.json`);
      } catch (error) {
        console.warn("Error deleting old file:", error);
      }
    }

    const fileHandle = await dirHandle.getFileHandle(`${resumeData.title}.json`, {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(resumeData, null, 2));
    await writable.close();
  } else {
    if (prevTitle && prevTitle !== resumeData.title) {
      await deleteFallbackFile(`${prevTitle}.json`);
    }
    await storeFallbackFile(`${resumeData.title}.json`, JSON.stringify(resumeData, null, 2));
  }
}

export async function readAllResumesFromStorage(): Promise<ResumeData[]> {
  const mode = getStorageMode();
  const resumes: ResumeData[] = [];
  
  if (mode === "native") {
    const handle = await getFileHandle("syncDirectory");
    if (!handle) return resumes;

    const hasPermission = await verifyPermission(handle);
    if (!hasPermission) return resumes;

    const dirHandle = handle as FileSystemDirectoryHandle;

    for await (const entry of (dirHandle as any).values()) {
      if (entry.kind === "file" && entry.name.endsWith(".json")) {
        try {
          const file = await entry.getFile();
          const content = await file.text();
          const resumeData = JSON.parse(content);
          resumes.push(resumeData);
        } catch (error) {
          console.error("Error reading resume file:", error);
        }
      }
    }
  } else {
    const files = await getAllFallbackFiles();
    for (const file of files) {
      if (file.name.endsWith(".json")) {
        try {
          const resumeData = JSON.parse(file.content);
          resumes.push(resumeData);
        } catch (error) {
          console.error("Error parsing resume file:", error);
        }
      }
    }
  }
  
  return resumes;
}

export async function deleteResumeFromStorage(title: string): Promise<void> {
  const mode = getStorageMode();
  
  if (mode === "native") {
    const handle = await getFileHandle("syncDirectory");
    if (!handle) return;

    const hasPermission = await verifyPermission(handle);
    if (!hasPermission) return;

    const dirHandle = handle as FileSystemDirectoryHandle;
    try {
      await dirHandle.removeEntry(`${title}.json`);
    } catch (error) {
      console.warn("Could not remove resume file:", error);
    }
  } else {
    await deleteFallbackFile(`${title}.json`);
  }
}
