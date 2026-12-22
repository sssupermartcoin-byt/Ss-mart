import { useEffect, useState, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWA_INSTALLED_KEY = 'ss_pwa_app_installed_v1';
const PWA_INSTALLED_COOKIE = 'ss_pwa_installed';
const PWA_DISMISSED_SESSION_KEY = 'ss_pwa_install_dismissed_session';

// Capture beforeinstallprompt globally so it is never missed before React mounts
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(e: BeforeInstallPromptEvent | null) => void>();

function readInstalledFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(PWA_INSTALLED_KEY) === 'true') return true;
  } catch {
    // ignore
  }
  try {
    return document.cookie.split(';').some((c) => c.trim().startsWith(`${PWA_INSTALLED_COOKIE}=1`));
  } catch {
    return false;
  }
}

function writeInstalledFlag(installed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (installed) {
      localStorage.setItem(PWA_INSTALLED_KEY, 'true');
    } else {
      localStorage.removeItem(PWA_INSTALLED_KEY);
    }
  } catch {
    // ignore
  }
  try {
    if (installed) {
      document.cookie = `${PWA_INSTALLED_COOKIE}=1; max-age=31536000; path=/; SameSite=Lax`;
    } else {
      document.cookie = `${PWA_INSTALLED_COOKIE}=; max-age=0; path=/; SameSite=Lax`;
    }
  } catch {
    // ignore
  }
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    const promptEvent = e as BeforeInstallPromptEvent;
    globalDeferredPrompt = promptEvent;
    // Browser firing beforeinstallprompt proves the app is NOT currently installed
    // (either first visit OR the user uninstalled the app). Clear the installed flag!
    if (!checkIsStandalone()) {
      writeInstalledFlag(false);
    }
    promptListeners.forEach((cb) => cb(promptEvent));
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    writeInstalledFlag(true);
    promptListeners.forEach((cb) => cb(null));
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [isStandalone, setIsStandalone] = useState<boolean>(() => checkIsStandalone());
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (checkIsStandalone()) {
      writeInstalledFlag(true);
      return true;
    }
    // If browser already fired beforeinstallprompt, app is not installed (or was uninstalled)
    if (globalDeferredPrompt) {
      return false;
    }
    return readInstalledFlag();
  });
  const [isIOS, setIsIOS] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [dismissedThisSession, setDismissedThisSession] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem(PWA_DISMISSED_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standaloneNow = checkIsStandalone();
    setIsStandalone(standaloneNow);
    if (standaloneNow) {
      writeInstalledFlag(true);
      setIsInstalled(true);
    }

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    // Watch display-mode changes (e.g., launching inside installed app window)
    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = (evt: MediaQueryListEvent) => {
      if (evt.matches) {
        setIsStandalone(true);
        writeInstalledFlag(true);
        setIsInstalled(true);
        setDeferredPrompt(null);
      } else {
        setIsStandalone(false);
      }
    };
    mq.addEventListener?.('change', handleDisplayModeChange);

    // Check Chromium installed related apps API when available (helps detect uninstall)
    const navAny = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ platform: string; url?: string }>>;
    };
    if (!standaloneNow && typeof navAny.getInstalledRelatedApps === 'function') {
      navAny
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            writeInstalledFlag(true);
            setIsInstalled(true);
          } else if (globalDeferredPrompt) {
            writeInstalledFlag(false);
            setIsInstalled(false);
          }
        })
        .catch(() => {
          // ignore unsupported / restricted context
        });
    }

    const onPromptUpdated = (nextPrompt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(nextPrompt);
      if (nextPrompt && !checkIsStandalone()) {
        // Re-show install option when uninstalled!
        writeInstalledFlag(false);
        setIsInstalled(false);
        setJustInstalled(false);
      }
    };
    promptListeners.add(onPromptUpdated);

    const handleAppInstalled = () => {
      writeInstalledFlag(true);
      setIsInstalled(true);
      setDeferredPrompt(null);
      setJustInstalled(true);
      try {
        sessionStorage.removeItem(PWA_DISMISSED_SESSION_KEY);
      } catch {
        // ignore
      }
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      promptListeners.delete(onPromptUpdated);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mq.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptToUse = deferredPrompt || globalDeferredPrompt;
    if (!promptToUse) return 'unavailable';
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      if (outcome === 'accepted') {
        globalDeferredPrompt = null;
        setDeferredPrompt(null);
        writeInstalledFlag(true);
        setIsInstalled(true);
        setJustInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const markManualInstalled = useCallback(() => {
    writeInstalledFlag(true);
    setIsInstalled(true);
    setJustInstalled(true);
  }, []);

  const dismissForSession = useCallback(() => {
    setDismissedThisSession(true);
    try {
      sessionStorage.setItem(PWA_DISMISSED_SESSION_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const clearJustInstalled = useCallback(() => {
    setJustInstalled(false);
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isStandalone,
    isIOS,
    justInstalled,
    dismissedThisSession,
    install,
    markManualInstalled,
    dismissForSession,
    clearJustInstalled
  };
}
