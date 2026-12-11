import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initDebugLogger } from './lib/debugLogger';

declare global {
  interface Window {
    __APP_MOUNTED__?: boolean;
  }
}

initDebugLogger();

// Clean up any leftover Service Worker / Workbox caches in dev mode so restarts never freeze on stale assets
if (typeof window !== 'undefined') {
  try {
    sessionStorage.removeItem('motogestao_boot_recovery_ts');
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has('_r')) {
      currentUrl.searchParams.delete('_r');
      window.history.replaceState({}, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
    }
  } catch {
    // ignore URL/storage cleanup errors
  }

  if (import.meta.env.DEV) {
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
  } else if ('serviceWorker' in navigator) {
    // In production, if an updated SW takes control over an existing session, reload cleanly once
    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
