import { useState } from 'react';
import { Award, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { AppPage, SessionUser } from '../types/portal';

interface NavbarProps {
  currentPage: AppPage;
  session: SessionUser | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
}

export function Navbar({
  currentPage,
  session,
  darkMode,
  onToggleDarkMode,
  onNavigate,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  const handleLogoutClick = () => {
    setMobileOpen(false);
    onLogout();
  };

  const dashboardPage: AppPage =
    session?.role === 'admin' ? 'dasbor-admin' : 'dasbor-asesor';

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-[50px] px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-white text-[#2563EB] shadow-sm'
        : 'text-white/90 hover:text-white hover:bg-white/15'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#2563EB] dark:bg-[#1D4ED8] text-white shadow-sm">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 py-3.5">
          {/* Brand Title */}
          <button
            type="button"
            onClick={() => handleNavClick(session ? dashboardPage : 'beranda')}
            className="inline-flex items-center gap-2.5 text-left text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-[50px] px-1"
          >
            <Award className="w-5 h-5 shrink-0" />
            <span className="truncate max-w-[235px] sm:max-w-none">SIMASE : Sistem Manajemen Asesor Eksternal</span>
          </button>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-3">
            <nav aria-label="Navigasi utama" className="flex items-center gap-2">
              {!session ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavClick('beranda')}
                    className={navLinkClass(currentPage === 'beranda')}
                  >
                    Beranda
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('registrasi')}
                    className={navLinkClass(currentPage === 'registrasi')}
                  >
                    Registrasi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('masuk')}
                    className={navLinkClass(currentPage === 'masuk')}
                  >
                    Masuk
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavClick(dashboardPage)}
                    className={navLinkClass(
                      currentPage === 'dasbor-asesor' || currentPage === 'dasbor-admin'
                    )}
                  >
                    Dasbor
                  </button>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="inline-flex items-center gap-2 rounded-[50px] px-4 py-2 text-sm font-semibold text-white/95 hover:text-white hover:bg-white/15 border border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </>
              )}
            </nav>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-[50px] bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-[50px] bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileOpen}
              className="inline-flex items-center justify-center w-10 h-10 rounded-[50px] bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="md:hidden pb-4 pt-2 border-t border-white/20 flex flex-col gap-2"
          >
            {!session ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNavClick('beranda')}
                  className={`${navLinkClass(currentPage === 'beranda')} justify-start w-full`}
                >
                  Beranda
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('registrasi')}
                  className={`${navLinkClass(currentPage === 'registrasi')} justify-start w-full`}
                >
                  Registrasi
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('masuk')}
                  className={`${navLinkClass(currentPage === 'masuk')} justify-start w-full`}
                >
                  Masuk
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNavClick(dashboardPage)}
                  className={`${navLinkClass(
                    currentPage === 'dasbor-asesor' || currentPage === 'dasbor-admin'
                  )} justify-start w-full`}
                >
                  Dasbor
                </button>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="inline-flex items-center gap-2 rounded-[50px] px-4 py-2 text-sm font-semibold text-white hover:bg-white/15 border border-white/30 transition-colors cursor-pointer w-full"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar</span>
                </button>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
