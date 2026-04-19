import { env } from '@/config/env';

export type FeatureFlag = keyof typeof DEFAULT_FEATURE_FLAGS;

export const DEFAULT_FEATURE_FLAGS = {
  healthCheck: true,
  resumeAssistant: true,
  aiOptimize: true,
  grammarCheck: true,
  coverLetter: true,
  exportPdf: true,
  exportWord: true,
  templatePreview: true,
  autoSave: true,
  multiLanguage: true,
} as const;

export interface FeatureFlagConfig {
  flags: Record<FeatureFlag, boolean>;
  overrides: Partial<Record<FeatureFlag, boolean>>;
}

let featureFlagOverrides: Partial<Record<FeatureFlag, boolean>> = {};

export function getFeatureFlags(): Record<FeatureFlag, boolean> {
  const envFeatures = env.features;
  
  const flags = { ...DEFAULT_FEATURE_FLAGS };
  
  if (envFeatures.healthCheck !== undefined) {
    flags.healthCheck = envFeatures.healthCheck;
  }
  if (envFeatures.resumeAssistant !== undefined) {
    flags.resumeAssistant = envFeatures.resumeAssistant;
  }
  if (envFeatures.aiOptimize !== undefined) {
    flags.aiOptimize = envFeatures.aiOptimize;
  }
  if (envFeatures.grammarCheck !== undefined) {
    flags.grammarCheck = envFeatures.grammarCheck;
  }
  if (envFeatures.coverLetter !== undefined) {
    flags.coverLetter = envFeatures.coverLetter;
  }
  
  Object.entries(featureFlagOverrides).forEach(([key, value]) => {
    if (value !== undefined && key in flags) {
      flags[key as FeatureFlag] = value;
    }
  });
  
  return flags;
}

export function isFeatureEnabled(feature: FeatureFlag): boolean {
  const flags = getFeatureFlags();
  return flags[feature] ?? false;
}

export function setFeatureFlagOverride(feature: FeatureFlag, enabled: boolean): void {
  featureFlagOverrides[feature] = enabled;
}

export function clearFeatureFlagOverride(feature: FeatureFlag): void {
  delete featureFlagOverrides[feature];
}

export function clearAllFeatureFlagOverrides(): void {
  featureFlagOverrides = {};
}

export function getFeatureFlagStatus(): FeatureFlagConfig {
  return {
    flags: getFeatureFlags(),
    overrides: { ...featureFlagOverrides },
  };
}
