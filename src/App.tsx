/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { BerandaPage } from './components/BerandaPage';
import { DasborAdminPage } from './components/DasborAdminPage';
import { DasborAsesorPage } from './components/DasborAsesorPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MasukPage } from './components/MasukPage';
import { Navbar } from './components/Navbar';
import { RegistrasiPage } from './components/RegistrasiPage';
import { ToastContainer } from './components/Toast';
import { auth } from './lib/firebase';
import { getStoredSession, logoutUser, setStoredSession } from './services/portalService';
import { AppPage, SessionUser, ToastMessage } from './types/portal';

const THEME_KEY = 'portal_asesor_theme_v1';

function isPublicPage(page: AppPage): boolean {
  return page === 'beranda' || page === 'registrasi' || page === 'masuk';
}

export default function App() {
  const [session, setSession] = useState<SessionUser | null>(() => getStoredSession());
  const [authReady, setAuthReady] = useState<boolean>(() => {
    const existing = getStoredSession();
    return existing?.authMode !== 'firebase';
  });

  const [currentPage, setCurrentPage] = useState<AppPage>(() => {
    const existing = getStoredSession();
    if (existing) {
      return existing.role === 'admin' ? 'dasbor-admin' : 'dasbor-asesor';
    }
    return 'beranda';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setAuthReady(true);
      const stored = getStoredSession();
      if (stored?.authMode === 'firebase' && !firebaseUser) {
        setStoredSession(null);
        setSession(null);
        setCurrentPage('beranda');
      }
    });
    return () => unsubscribe();
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleNavigate = useCallback(
    (target: AppPage) => {
      if (session) {
        // Logged-in users cannot open public pages; redirect to role dashboard
        const roleDashboard: AppPage =
          session.role === 'admin' ? 'dasbor-admin' : 'dasbor-asesor';
        if (isPublicPage(target) || target !== roleDashboard) {
          setCurrentPage(roleDashboard);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setCurrentPage(target);
      } else {
        // Unauthenticated users cannot open dashboard pages
        if (!isPublicPage(target)) {
          setCurrentPage('masuk');
          addToast('info', 'Silakan masuk terlebih dahulu untuk mengakses dasbor.');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setCurrentPage(target);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [session, addToast]
  );

  const handleLoginSuccess = useCallback(
    (loggedInUser: SessionUser) => {
      setSession(loggedInUser);
      setAuthReady(true);
      const target: AppPage =
        loggedInUser.role === 'admin' ? 'dasbor-admin' : 'dasbor-asesor';
      setCurrentPage(target);
      addToast('success', `Selamat datang, ${loggedInUser.displayName}.`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [addToast]
  );

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setSession(null);
    setCurrentPage('beranda');
    addToast('success', 'Anda telah keluar dari portal.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [addToast]);

  // Enforce strict route guards on render
  let resolvedPage: AppPage = currentPage;
  if (session) {
    resolvedPage = session.role === 'admin' ? 'dasbor-admin' : 'dasbor-asesor';
  } else if (!isPublicPage(currentPage)) {
    resolvedPage = 'masuk';
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F7F8FC] dark:bg-[#0F172A] text-[#0F172A] dark:text-slate-100 transition-colors">
        <Navbar
          currentPage={resolvedPage}
          session={session}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />

        <main className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {!authReady ? (
            <div className="h-64 rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 animate-pulse" />
          ) : (
            <>
              {resolvedPage === 'beranda' && (
                <BerandaPage onNavigate={handleNavigate} />
              )}

              {resolvedPage === 'registrasi' && (
                <RegistrasiPage
                  onNavigate={handleNavigate}
                  onSuccess={(msg) => addToast('success', msg)}
                  onError={(msg) => addToast('error', msg)}
                />
              )}

              {resolvedPage === 'masuk' && (
                <MasukPage
                  onNavigate={handleNavigate}
                  onLoginSuccess={handleLoginSuccess}
                />
              )}

              {resolvedPage === 'dasbor-asesor' && session?.role === 'asesor' && (
                <DasborAsesorPage
                  session={session}
                  onSuccess={(msg) => addToast('success', msg)}
                  onError={(msg) => addToast('error', msg)}
                />
              )}

              {resolvedPage === 'dasbor-admin' && session?.role === 'admin' && (
                <DasborAdminPage
                  session={session}
                  onSuccess={(msg) => addToast('success', msg)}
                  onError={(msg) => addToast('error', msg)}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#CBD5E1]/70 dark:border-slate-800 py-6">
          <div className="max-w-[1140px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
            <span>&copy; {new Date().getFullYear()} Portal Asesor Eksternal</span>
            <span>Pendataan &amp; Verifikasi Kompetensi Asesor Eksternal</span>
          </div>
        </footer>

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ErrorBoundary>
  );
}
