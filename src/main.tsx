import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';

// Capture beforeinstallprompt as early as possible so React components never miss it
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as unknown as { __lumenDeferredInstallPrompt?: Event }).__lumenDeferredInstallPrompt = e;
    window.dispatchEvent(new Event('lumen-pwa-prompt-ready'));
  });
}

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
  </>
);

// Register Network-First PWA Service Worker so returning players always get the latest deployment
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        // Proactively check for fresh updates when a returning user focuses the app
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {
              // Ignore transient offline update check errors
            });
          }
        });
      })
      .catch(() => {
        // Ignore registration errors in restricted sandboxed preview contexts
      });
  });
}
