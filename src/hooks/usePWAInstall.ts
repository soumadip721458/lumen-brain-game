import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

interface WindowWithInstallPrompt extends Window {
  __lumenDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
}

/**
 * Detects whether Lumen is running inside a native app shell:
 * - Installed PWA standalone / fullscreen display mode
 * - Android Trusted Web Activity (TWA) via `android-app://` referrer
 * - iOS Home Screen standalone mode (`navigator.standalone`)
 * - Android WebView container (`; wv)` user agent)
 */
export function detectStandaloneAppMode(): boolean {
  if (typeof window === 'undefined') return false;

  const isStandaloneMedia =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches;

  const isIOSStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const isAndroidTWA =
    typeof document !== 'undefined' &&
    typeof document.referrer === 'string' &&
    document.referrer.includes('android-app://');

  const isAndroidWebView = /;\s*wv\)/i.test(window.navigator.userAgent || '');

  return isStandaloneMedia || isIOSStandalone || isAndroidTWA || isAndroidWebView;
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isAppleMobile = /iphone|ipad|ipod/.test(ua);
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isAppleMobile || isIPadOS;
}

function detectMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const mobileUA = /android|iphone|ipad|ipod|mobile|opera mini|iemobile/i.test(ua);
  const narrowScreen = window.matchMedia('(max-width: 767px)').matches;
  return mobileUA || narrowScreen;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() => {
    if (typeof window === 'undefined') return null;
    return (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt ?? null;
  });
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneAppMode());
  const [isIOS, setIsIOS] = useState<boolean>(() => detectIOS());
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobile());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsInstalled(detectStandaloneAppMode());
    setIsIOS(detectIOS());
    setIsMobile(detectMobile());

    // Pick up any prompt captured before React hydrated
    const syncEarlyPrompt = () => {
      const earlyPrompt = (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt;
      if (earlyPrompt) {
        setDeferredPrompt(earlyPrompt);
      }
    };
    syncEarlyPrompt();

    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const fullscreenQuery = window.matchMedia('(display-mode: fullscreen)');
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const handleDisplayModeChange = () => {
      if (detectStandaloneAppMode()) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    const handleMobileQueryChange = () => {
      setIsMobile(detectMobile());
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('lumen-pwa-prompt-ready', syncEarlyPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneQuery.addEventListener?.('change', handleDisplayModeChange);
    fullscreenQuery.addEventListener?.('change', handleDisplayModeChange);
    mobileQuery.addEventListener?.('change', handleMobileQueryChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('lumen-pwa-prompt-ready', syncEarlyPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneQuery.removeEventListener?.('change', handleDisplayModeChange);
      fullscreenQuery.removeEventListener?.('change', handleDisplayModeChange);
      mobileQuery.removeEventListener?.('change', handleMobileQueryChange);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    const promptToUse =
      deferredPrompt ?? (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt ?? null;
    if (!promptToUse) return false;
    try {
      await promptToUse.prompt();
      const { outcome } = await promptToUse.userChoice;
      (window as WindowWithInstallPrompt).__lumenDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isStandaloneApp: isInstalled,
    isIOS,
    isMobile,
    install,
  };
}

/**
 * Verifies whether the Lumen Service Worker and offline cache are active
 * so the UI can display an accurate "Offline Ready" badge in Profile / Settings.
 */
export function useOfflineReady(): { isOfflineReady: boolean; isOfflineNow: boolean } {
  const [isOfflineReady, setIsOfflineReady] = useState<boolean>(false);
  const [isOfflineNow, setIsOfflineNow] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;

    const verifyCacheStatus = async () => {
      try {
        if ('caches' in window) {
          const keys = await window.caches.keys();
          if (keys.some((k) => k.startsWith('lumen-runtime-'))) {
            if (!cancelled) setIsOfflineReady(true);
            return;
          }
        }
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg?.active && !cancelled) {
            setIsOfflineReady(true);
            reg.active.postMessage({ type: 'LUMEN_PING_OFFLINE_READY' });
          }
        }
      } catch {
        // Ignore restricted cache storage contexts
      }
    };

    verifyCacheStatus();

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'LUMEN_OFFLINE_READY') {
        if (!cancelled) setIsOfflineReady(true);
      }
    };

    const handleOnline = () => setIsOfflineNow(false);
    const handleOffline = () => setIsOfflineNow(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
      navigator.serviceWorker.ready
        .then((reg) => {
          if (!cancelled && reg.active) {
            setIsOfflineReady(true);
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  return { isOfflineReady, isOfflineNow };
}
