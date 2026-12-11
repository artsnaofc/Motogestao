import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { initDebugLogger } from './lib/debugLogger';

declare global {
  interface Window {
    __APP_MOUNTED__?: boolean;
    __MG_HIDE_SLOW_BANNER__?: () => void;
  }
}

initDebugLogger();

if (typeof window !== 'undefined') {
  try {
    sessionStorage.removeItem('motogestao_boot_recovery_ts');
    const currentUrl = new URL(window.location.href);
    let urlChanged = false;

    if (currentUrl.searchParams.get('offline') === '1') {
      sessionStorage.setItem('motogestao_force_offline', '1');
      currentUrl.searchParams.delete('offline');
      urlChanged = true;
    }

    if (currentUrl.searchParams.has('_r')) {
      currentUrl.searchParams.delete('_r');
      urlChanged = true;
    }

    if (urlChanged) {
      window.history.replaceState({}, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }
  } catch {
    // ignore URL/storage cleanup errors
  }

  if (import.meta.env.DEV) {
    // Keep dev preview free of stale Workbox SWs across AI Studio restarts
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then(regs => Promise.all(regs.map(reg => reg.unregister())))
        .catch(() => {});
    }
    if ('caches' in window) {
      caches
        .keys()
        .then(keys =>
          Promise.all(
            keys
              .filter(k => k.includes('workbox') || k.includes('pages-cache') || k.includes('precache'))
              .map(k => caches.delete(k))
          )
        )
        .catch(() => {});
    }
  } else {
    // Register full offline Service Worker in production builds
    try {
      registerSW({
        immediate: true,
        onOfflineReady() {
          console.info('[PWA] App pronto para funcionamento off-line.');
        },
      });
    } catch {
      // ignore SW registration failure
    }

    if ('serviceWorker' in navigator) {
      let refreshing = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }
  }

  window.addEventListener('vite:preloadError', event => {
    event.preventDefault();
    try {
      const last = Number(sessionStorage.getItem('motogestao_preload_reload_ts') || '0');
      if (Date.now() - last > 15000) {
        sessionStorage.setItem('motogestao_preload_reload_ts', String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

window.__APP_MOUNTED__ = true;
window.__MG_HIDE_SLOW_BANNER__?.();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
