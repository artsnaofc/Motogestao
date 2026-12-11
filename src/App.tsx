import React, { Suspense, lazy, useEffect, useState } from 'react';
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

// Retry wrapper for lazy-loaded route chunks after dev server restarts or new deploys
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  chunkName: string
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      const key = `motogestao_chunk_retry_${chunkName}`;
      try {
        const last = Number(sessionStorage.getItem(key) || '0');
        if (Date.now() - last > 20000) {
          sessionStorage.setItem(key, String(Date.now()));
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
          window.location.reload();
        }
      } catch {
        // fallback to throwing so ErrorBoundary displays a clean error card
      }
      throw err;
    }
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

  useEffect(() => {
    const initAuth = async () => {
      try {
        const sessionResult = await Promise.race([
          supabase.auth.getSession(),
          new Promise<{ data: { session: null }; error: Error }>(resolve =>
            setTimeout(
              () => resolve({ data: { session: null }, error: new Error('Session timeout') }),
              4000
            )
          ),
        ]);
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
          // If offline or session returned null, check for cached effective user
          const effUser = await getEffectiveUser();
          if (effUser) {
            setCachedUser(effUser);
            // Construct a lightweight offline session object so PrivateRoute lets the user through
            setSession({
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
            } as any);
          } else {
            setSession(null);
          }
        }
      } catch (err) {
        console.error('[Finanças Pro - Auth Catch] Failed to check auth session:', err);
        const effUser = await getEffectiveUser();
        if (effUser) {
          setSession({
            user: { id: effUser.id, email: effUser.email },
          } as any);
        }
      } finally {
        setLoading(false);
      }
    };

    initAuth();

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
      }

      setSession(prevSession => {
        if (!newSession && event !== 'SIGNED_OUT' && prevSession?.user) {
          // Keep offline cached session active unless explicit SIGNED_OUT
          return prevSession;
        }
        if (prevSession?.access_token === newSession?.access_token && prevSession?.user?.id === newSession?.user?.id) {
          return prevSession;
        }
        return newSession;
      });
    });

    return () => subscription.unsubscribe();
  }, []);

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
          <PageLoadingFallback />
        ) : (
          <Suspense fallback={<PageLoadingFallback />}>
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
