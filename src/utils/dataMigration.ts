import { ResumeData } from '@/types/resume';
import { decompressData, compressData, createBackup, restoreFromBackup } from './storageManager';

export const CURRENT_VERSION = 2;

export interface MigrationResult {
  success: boolean;
  fromVersion: number;
  toVersion: number;
  migratedCount: number;
  errors: string[];
  timestamp: string;
}

export interface MigrationLog {
  version: number;
  timestamp: string;
  description: string;
  success: boolean;
}

type MigrationFunction = (data: ResumeData) => ResumeData;

const migrations: Record<number, MigrationFunction> = {
  1: (data: ResumeData): ResumeData => {
    return {
      ...data,
      version: 1,
    };
  },
  2: (data: ResumeData): ResumeData => {
    const migrated = {
      ...data,
      version: 2,
    };
    if (!migrated.history) {
      migrated.history = [];
    }
    if (!migrated.globalSettings) {
      migrated.globalSettings = {
        themeColor: '#000000',
        fontFamily: undefined,
        baseFontSize: undefined,
        pagePadding: undefined,
        paragraphSpacing: undefined,
        lineHeight: undefined,
        sectionSpacing: undefined,
        headerSize: undefined,
        subheaderSize: undefined,
        useIconMode: undefined,
        centerSubtitle: undefined,
        flexibleHeaderLayout: undefined,
        autoOnePage: undefined,
        autoBeautifyScore: undefined,
        lastBeautifyTime: undefined,
      };
    }
    return migrated;
  },
};

export const getVersion = (data: ResumeData): number => {
  return data.version || 0;
};

export const needsMigration = (data: ResumeData): boolean => {
  const version = getVersion(data);
  return version < CURRENT_VERSION;
};

export const migrateResume = (data: ResumeData, targetVersion: number = CURRENT_VERSION): ResumeData => {
  let currentData = { ...data };
  let currentVersion = getVersion(currentData);

  if (currentVersion === 0) {
    currentData.version = 0;
    currentVersion = 0;
  }

  while (currentVersion < targetVersion) {
    const nextVersion = currentVersion + 1;
    const migration = migrations[nextVersion];

    if (migration) {
      console.log(`[Migration] Migrating resume ${data.id} from version ${currentVersion} to ${nextVersion}`);
      currentData = migration(currentData);
      currentVersion = nextVersion;
    } else {
      console.warn(`[Migration] No migration found for version ${nextVersion}`);
      break;
    }
  }

  return currentData;
};

export const migrateAllResumes = (): MigrationResult => {
  const result: MigrationResult = {
    success: true,
    fromVersion: 0,
    toVersion: CURRENT_VERSION,
    migratedCount: 0,
    errors: [],
    timestamp: new Date().toISOString(),
  };

  try {
    const storageKey = 'resume-storage';
    const rawData = localStorage.getItem(storageKey);

    if (!rawData) {
      console.log('[Migration] No data found in storage');
      return result;
    }

    const decompressedData = decompressData(rawData);
    const parsed = JSON.parse(decompressedData);

    if (!parsed?.state?.resumes) {
      console.log('[Migration] No resumes found in storage');
      return result;
    }

    const resumes = parsed.state.resumes;
    let migratedCount = 0;
    let minVersion = CURRENT_VERSION;

    Object.keys(resumes).forEach(id => {
      const resume = resumes[id];
      const version = getVersion(resume);

      if (version < minVersion) {
        minVersion = version;
      }

      if (needsMigration(resume)) {
        try {
          resumes[id] = migrateResume(resume);
          migratedCount++;
        } catch (error) {
          const errorMsg = `Failed to migrate resume ${id}: ${error}`;
          console.error(`[Migration] ${errorMsg}`);
          result.errors.push(errorMsg);
        }
      }
    });

    result.fromVersion = minVersion;
    result.migratedCount = migratedCount;

    parsed.state.resumes = resumes;
    parsed.version = CURRENT_VERSION;

    const stringified = JSON.stringify(parsed);
    const compressed = compressData(stringified);
    localStorage.setItem(storageKey, compressed);

    console.log(`[Migration] Successfully migrated ${migratedCount} resumes to version ${CURRENT_VERSION}`);

    logMigration({
      version: CURRENT_VERSION,
      timestamp: result.timestamp,
      description: `Migrated ${migratedCount} resumes from version ${minVersion} to ${CURRENT_VERSION}`,
      success: true,
    });
  } catch (error) {
    result.success = false;
    result.errors.push(`Migration failed: ${error}`);
    console.error('[Migration] Migration failed:', error);

    logMigration({
      version: CURRENT_VERSION,
      timestamp: result.timestamp,
      description: `Migration failed: ${error}`,
      success: false,
    });
  }

  return result;
};

const MIGRATION_LOG_KEY = 'resume-migration-logs';

export const logMigration = (log: MigrationLog): void => {
  try {
    const logsRaw = localStorage.getItem(MIGRATION_LOG_KEY);
    const logs: MigrationLog[] = logsRaw ? JSON.parse(logsRaw) : [];
    logs.push(log);

    const trimmedLogs = logs.slice(-20);
    localStorage.setItem(MIGRATION_LOG_KEY, JSON.stringify(trimmedLogs));
  } catch (error) {
    console.error('[Migration] Failed to log migration:', error);
  }
};

export const getMigrationLogs = (): MigrationLog[] => {
  try {
    const logsRaw = localStorage.getItem(MIGRATION_LOG_KEY);
    return logsRaw ? JSON.parse(logsRaw) : [];
  } catch {
    return [];
  }
};

export const rollbackMigration = (): boolean => {
  console.log('[Migration] Attempting to rollback to previous version...');

  const restored = restoreFromBackup();

  if (restored) {
    console.log('[Migration] Successfully rolled back to previous version');
    return true;
  } else {
    console.error('[Migration] Rollback failed - no backup available');
    return false;
  }
};

export const runMigrationWithBackup = (): MigrationResult => {
  console.log('[Migration] Creating backup before migration...');
  const backupCreated = createBackup();

  if (!backupCreated) {
    console.warn('[Migration] Failed to create backup, proceeding anyway');
  }

  console.log('[Migration] Starting migration...');
  const result = migrateAllResumes();

  if (!result.success) {
    console.error('[Migration] Migration failed, attempting rollback...');
    rollbackMigration();
  }

  return result;
};

export const validateResumeData = (data: ResumeData): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!data.id) {
    errors.push('Missing id');
  }
  if (!data.createdAt) {
    errors.push('Missing createdAt');
  }
  if (!data.basic) {
    errors.push('Missing basic info');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

export const checkAndMigrate = (): void => {
  const storageKey = 'resume-storage';
  const rawData = localStorage.getItem(storageKey);

  if (!rawData) {
    console.log('[Migration] No existing data, skipping migration');
    return;
  }

  try {
    const decompressedData = decompressData(rawData);
    const parsed = JSON.parse(decompressedData);

    if (parsed?.version !== CURRENT_VERSION) {
      console.log('[Migration] Data version mismatch, running migration...');
      runMigrationWithBackup();
    } else {
      console.log('[Migration] Data is up to date');
    }
  } catch (error) {
    console.error('[Migration] Error checking data version:', error);
  }
};
