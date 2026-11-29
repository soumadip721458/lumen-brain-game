import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

interface WindowWithInstallPrompt extends Window {
  __lumenDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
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
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [isIOS, setIsIOS] = useState<boolean>(() => detectIOS());
  const [isMobile, setIsMobile] = useState<boolean>(() => detectMobile());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsInstalled(detectStandalone());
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
    const mobileQuery = window.matchMedia('(max-width: 767px)');

    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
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
    mobileQuery.addEventListener?.('change', handleMobileQueryChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('lumen-pwa-prompt-ready', syncEarlyPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneQuery.removeEventListener?.('change', handleDisplayModeChange);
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
    isIOS,
    isMobile,
    install,
  };
}
