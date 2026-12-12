import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from './components/ui/sonner';
import { DataProvider } from './contexts/DataContext';
import { supabase } from './lib/supabase';
import { Session } from '@supabase/supabase-js';
import { setCachedUser, getEffectiveUser } from './lib/authUtils';
import { MainLayout } from './components/MainLayout';
import { PageLoadingFallback } from './components/PageLoadingFallback';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ScrollManager } from './components/ScrollManager';
import { DebugConsoleModal } from './components/DebugConsoleModal';
import { BiometricAppLock } from './components/BiometricAppLock';

function isDynamicImportError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    msg.includes('importing a module script failed') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror')
  );
}

// Retry wrapper for lazy-loaded route chunks after dev server restarts or deploys
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  chunkName: string
) {
  return lazy(async () => {
    const delays = [0, 350, 900];
    let lastError: unknown;

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        if (typeof navigator !== 'undefined' && !navigator.onLine) break;
        await new Promise(resolve => setTimeout(resolve, delays[attempt]));
      }
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (!isDynamicImportError(err)) {
          throw err;
        }
      }
    }

    const key = `motogestao_chunk_retry_${chunkName}`;
    try {
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 10000 && (typeof navigator === 'undefined' || navigator.onLine)) {
        sessionStorage.setItem(key, String(Date.now()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('_r', String(Date.now()));
          window.location.replace(url.toString());
        } catch {
          window.location.reload();
        }
        // Keep Suspense fallback visible briefly while the browser navigates/reloads
        // instead of synchronously throwing into ErrorBoundary.
        await new Promise<never>((_resolve, reject) => {
          setTimeout(() => reject(lastError), 4000);
        });
      }
    } catch (reloadErr) {
      if (reloadErr === lastError) throw lastError;
    }
    throw lastError;
  });
}

const Login = lazyWithRetry(
  () => import('./pages/Login').then(m => ({ default: m.Login })),
  'login'
);
const Dashboard = lazyWithRetry(
  () => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })),
  'dashboard'
);
const History = lazyWithRetry(
  () => import('./pages/History').then(m => ({ default: m.History })),
  'history'
);
const AddTransaction = lazyWithRetry(
  () => import('./pages/AddTransaction').then(m => ({ default: m.AddTransaction })),
  'add-transaction'
);
const Profile = lazyWithRetry(
  () => import('./pages/Profile').then(m => ({ default: m.Profile })),
  'profile'
);
const Reserves = lazyWithRetry(
  () => import('./pages/Reserves').then(m => ({ default: m.Reserves })),
  'reserves'
);
const Investments = lazyWithRetry(
  () => import('./pages/Investments').then(m => ({ default: m.Investments })),
  'investments'
);
const Admin = lazyWithRetry(() => import('./pages/Admin'), 'admin');
const FreightQuotePage = lazyWithRetry(() => import('./pages/FreightQuote'), 'freight');
const PlanningCalendar = lazyWithRetry(
  () => import('./pages/PlanningCalendar').then(m => ({ default: m.PlanningCalendar })),
  'planning'
);

function buildOfflineSession(effUser: { id: string; email?: string }): Session {
  return {
    user: {
      id: effUser.id,
      email: effUser.email,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    },
    access_token: 'offline_token',
    token_type: 'bearer',
    expires_in: 999999,
    refresh_token: 'offline_refresh',
  } as any;
}

// Auth guard outside App to prevent recreation
const PrivateRoute = ({ session, children }: { session: Session | null; children: React.ReactNode }) => {
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDebugModal, setShowDebugModal] = useState(false);

  const enterOfflineSession = useCallback(async () => {
    try {
      sessionStorage.setItem('motogestao_force_offline', '1');
      window.dispatchEvent(new CustomEvent('motogestao-offline-state-changed'));
    } catch {}

    try {
      const effUser = await getEffectiveUser();
      if (effUser) {
        setCachedUser(effUser);
        setSession(prev => prev || buildOfflineSession(effUser));
      } else {
        setSession(prev => prev || null);
      }
    } catch {
      // ignore fallback lookup error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const isForcedOffline =
          (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('motogestao_force_offline') === '1') ||
          (typeof navigator !== 'undefined' && !navigator.onLine);

        // If offline or user explicitly selected offline mode, resolve immediately from local cache without network wait
        if (isForcedOffline) {
          const effUser = await getEffectiveUser();
          if (!mounted) return;
          if (effUser) {
            setCachedUser(effUser);
            setSession(buildOfflineSession(effUser));
          } else {
            setSession(null);
          }
          setLoading(false);
          return;
        }

        const sessionResult = await Promise.race([
          supabase.auth.getSession(),
          new Promise<{ data: { session: null }; error: Error }>(resolve =>
            setTimeout(
              () => resolve({ data: { session: null }, error: new Error('Session timeout') }),
              4000
            )
          ),
        ]);

        if (!mounted) return;

        const {
          data: { session },
          error,
        } = sessionResult;
        if (error) {
          console.warn('[Finanças Pro - Auth Error] Error getting initial session:', error);
        }
        if (session?.user) {
          setCachedUser({ id: session.user.id, email: session.user.email });
          setSession(session);
        } else {
          // If offline or session timed out/returned null, check for cached effective user
          const effUser = await getEffectiveUser();
          if (!mounted) return;
          if (effUser) {
            setCachedUser(effUser);
            setSession(buildOfflineSession(effUser));
          } else {
            setSession(null);
          }
        }
      } catch (err) {
        console.error('[Finanças Pro - Auth Catch] Failed to check auth session:', err);
        const effUser = await getEffectiveUser();
        if (!mounted) return;
        if (effUser) {
          setSession(buildOfflineSession(effUser));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initAuth();

    const handleEnterOfflineEvent = () => {
      enterOfflineSession();
    };

    window.addEventListener('motogestao-enter-offline', handleEnterOfflineEvent);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[Finanças Pro Auth Change] Event: ${event}`, newSession?.user?.email);
      }
      if (newSession?.user) {
        setCachedUser({ id: newSession.user.id, email: newSession.user.email });
      } else if (event === 'SIGNED_OUT') {
        setCachedUser(null);
        try {
          sessionStorage.removeItem('motogestao_force_offline');
        } catch {}
      }

      setSession(prevSession => {
        if (!newSession && event !== 'SIGNED_OUT' && prevSession?.user) {
          return prevSession;
        }
        if (prevSession?.access_token === newSession?.access_token && prevSession?.user?.id === newSession?.user?.id) {
          return prevSession;
        }
        return newSession;
      });
    });

    return () => {
      mounted = false;
      window.removeEventListener('motogestao-enter-offline', handleEnterOfflineEvent);
      subscription.unsubscribe();
    };
  }, [enterOfflineSession]);

  // Keyboard shortcut listener for devtools and debug console
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isDKey = e.key === 'd' || e.key === 'D';
      const isPeriodKey = e.key === '.';
      
      const matchShortcut = 
        ((e.ctrlKey || e.metaKey) && e.shiftKey && isDKey) || 
        (e.altKey && e.shiftKey && isDKey) ||
        ((e.ctrlKey || e.metaKey) && isPeriodKey);

      if (matchShortcut) {
        e.preventDefault();
        setShowDebugModal(prev => !prev);
        console.log('[Finanças Pro] Central de Debug ativada por atalho.');
      }
    };

    const handleCustomToggle = () => {
      setShowDebugModal(prev => !prev);
      console.log('[Finanças Pro] Central de Debug ativada por evento customizado.');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('toggle-debug-console', handleCustomToggle);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('toggle-debug-console', handleCustomToggle);
    };
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollManager />
        {loading ? (
          <PageLoadingFallback onEnterOffline={enterOfflineSession} />
        ) : (
          <Suspense fallback={<PageLoadingFallback onEnterOffline={enterOfflineSession} />}>
            <Routes>
              <Route path="/login" element={!session ? <Login /> : <Navigate to="/" replace />} />
              
              {/* Authenticated Layout and Application Routes */}
              <Route
                element={
                  <PrivateRoute session={session}>
                    <DataProvider key={session?.user?.id || 'anon'} userId={session?.user?.id}>
                      <MainLayout />
                    </DataProvider>
                  </PrivateRoute>
                }
              >
                <Route path="/" element={<Dashboard />} />
                <Route path="/history" element={<History />} />
                <Route path="/add" element={<AddTransaction />} />
                <Route path="/add-transaction" element={<AddTransaction />} />
                <Route path="/freight" element={<FreightQuotePage />} />
                <Route path="/planning" element={<PlanningCalendar />} />
                <Route path="/reserves" element={<Reserves />} />
                <Route path="/vehicles" element={<Navigate to="/freight?tab=vehicles" replace />} />
                <Route path="/vehicles/*" element={<Navigate to="/freight?tab=vehicles" replace />} />
                <Route path="/investments" element={<Investments />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/profile" element={<Profile />} />
              </Route>

              {/* Fallback to root */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}
        <Toaster position="top-center" richColors />
        {session?.user && (
          <BiometricAppLock userId={session.user.id} userEmail={session.user.email} />
        )}
      </BrowserRouter>
      <DebugConsoleModal open={showDebugModal} onOpenChange={setShowDebugModal} />
    </ErrorBoundary>
  );
}
