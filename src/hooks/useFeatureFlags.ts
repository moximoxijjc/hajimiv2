import { useMemo, useCallback } from 'react';
import { 
  FeatureFlag, 
  getFeatureFlags, 
  isFeatureEnabled as checkFeatureEnabled,
  setFeatureFlagOverride,
  clearFeatureFlagOverride,
  clearAllFeatureFlagOverrides,
} from '@/config/feature-flags';

export function useFeatureFlags() {
  const flags = useMemo(() => getFeatureFlags(), []);
  
  const isFeatureEnabled = useCallback((feature: FeatureFlag): boolean => {
    return checkFeatureEnabled(feature);
  }, []);
  
  const enableFeature = useCallback((feature: FeatureFlag) => {
    setFeatureFlagOverride(feature, true);
  }, []);
  
  const disableFeature = useCallback((feature: FeatureFlag) => {
    setFeatureFlagOverride(feature, false);
  }, []);
  
  const toggleFeature = useCallback((feature: FeatureFlag) => {
    const currentValue = checkFeatureEnabled(feature);
    setFeatureFlagOverride(feature, !currentValue);
  }, []);
  
  const resetFeature = useCallback((feature: FeatureFlag) => {
    clearFeatureFlagOverride(feature);
  }, []);
  
  const resetAllFeatures = useCallback(() => {
    clearAllFeatureFlagOverrides();
  }, []);
  
  return {
    flags,
    isFeatureEnabled,
    enableFeature,
    disableFeature,
    toggleFeature,
    resetFeature,
    resetAllFeatures,
  };
}

export function useFeatureFlag(feature: FeatureFlag) {
  const isEnabled = useMemo(() => checkFeatureEnabled(feature), [feature]);
  
  const enable = useCallback(() => {
    setFeatureFlagOverride(feature, true);
  }, [feature]);
  
  const disable = useCallback(() => {
    setFeatureFlagOverride(feature, false);
  }, [feature]);
  
  const toggle = useCallback(() => {
    setFeatureFlagOverride(feature, !checkFeatureEnabled(feature));
  }, [feature]);
  
  const reset = useCallback(() => {
    clearFeatureFlagOverride(feature);
  }, [feature]);
  
  return {
    isEnabled,
    enable,
    disable,
    toggle,
    reset,
  };
}
