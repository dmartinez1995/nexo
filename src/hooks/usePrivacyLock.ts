import { useCallback, useEffect, useState } from 'react';
import {
  isSessionUnlocked,
  loadPrivacyLockConfig,
  lockSessionNow,
  markSessionUnlocked,
  PRIVACY_LOCK_EVENT,
  type PrivacyLockConfig,
} from '../utils/privacyLock';

export function usePrivacyLock() {
  const [config, setConfig] = useState<PrivacyLockConfig | null>(() => loadPrivacyLockConfig());
  const [unlocked, setUnlocked] = useState<boolean>(() =>
    isSessionUnlocked(loadPrivacyLockConfig())
  );

  const refreshConfig = useCallback(() => {
    const next = loadPrivacyLockConfig();
    setConfig(next);
    setUnlocked(isSessionUnlocked(next));
  }, []);

  useEffect(() => {
    const onChange = () => refreshConfig();
    const onVisibility = () => {
      const cur = loadPrivacyLockConfig();
      if (!cur || !cur.enabled) return;
      if (document.visibilityState === 'hidden' && cur.timeoutMinutes === 0) {
        lockSessionNow();
      } else if (document.visibilityState === 'visible') {
        setUnlocked(isSessionUnlocked(cur));
      }
    };
    window.addEventListener(PRIVACY_LOCK_EVENT, onChange);
    window.addEventListener('storage', onChange);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener(PRIVACY_LOCK_EVENT, onChange);
      window.removeEventListener('storage', onChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshConfig]);

  const unlock = useCallback(() => {
    markSessionUnlocked();
    setUnlocked(true);
  }, []);

  const lockNow = useCallback(() => {
    lockSessionNow();
    setUnlocked(false);
  }, []);

  const isEnabled = Boolean(config?.enabled);
  const isLockedFullApp = isEnabled && config?.mode === 'full_app' && !unlocked;
  const isLockedPrivateZone = isEnabled && !unlocked;

  return {
    config,
    isEnabled,
    unlocked,
    isLockedFullApp,
    isLockedPrivateZone,
    unlock,
    lockNow,
    refreshConfig,
  };
}
