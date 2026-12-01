import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Info, LogIn, Shield, UserCheck } from 'lucide-react';
import { loginAdmin, loginAdminWithGoogle, loginAsesor } from '../services/portalService';
import { AppPage, SessionUser, UserRole } from '../types/portal';

interface MasukPageProps {
  onNavigate: (page: AppPage) => void;
  onLoginSuccess: (session: SessionUser) => void;
}

export function MasukPage({ onNavigate, onLoginSuccess }: MasukPageProps) {
  const [roleTab, setRoleTab] = useState<UserRole>('asesor');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTabSwitch = (nextRole: UserRole) => {
    setRoleTab(nextRole);
    setErrorMsg('');
    setPassword('');
    if (nextRole === 'asesor' && username === 'admin') {
      setUsername('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim() || !password) {
      setErrorMsg('Username dan password wajib diisi.');
      return;
    }

    setLoading(true);
    try {
      const session =
        roleTab === 'asesor'
          ? await loginAsesor(username, password)
          : await loginAdmin(username, password);
      onLoginSuccess(session);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal masuk. Periksa kembali kredensial Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const session = await loginAdminWithGoogle();
      onLoginSuccess(session);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-[50px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#0F172A] px-4 py-2.5 text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B]/70 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] transition-colors';

  return (
    <div className="max-w-lg mx-auto py-4">
      <div className="rounded-[24px] bg-white dark:bg-[#172136] border border-[#CBD5E1] dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="bg-[#2563EB] dark:bg-[#1D4ED8] px-6 py-4 text-white flex items-center gap-3">
          <LogIn className="w-5 h-5 shrink-0" />
          <h1 className="text-lg font-bold tracking-tight">Masuk ke Portal</h1>
        </div>

        <div className="p-6 space-y-6">
          {/* Pill Tabs */}
          <div
            role="tablist"
            aria-label="Jenis akun"
            className="grid grid-cols-2 gap-2 p-1.5 rounded-[50px] bg-[#F7F8FC] dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-slate-700"
          >
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'asesor'}
              onClick={() => handleTabSwitch('asesor')}
              className={`inline-flex items-center justify-center gap-2 rounded-[50px] py-2 px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                roleTab === 'asesor'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Asesor</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === 'admin'}
              onClick={() => handleTabSwitch('admin')}
              className={`inline-flex items-center justify-center gap-2 rounded-[50px] py-2 px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                roleTab === 'admin'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Admin</span>
            </button>
          </div>

          {roleTab === 'admin' && (
            <div className="rounded-[18px] border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-xs sm:text-sm text-[#0F172A] dark:text-blue-200 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Petunjuk demo:</span> username{' '}
                <code className="font-mono font-bold">admin</code>, password{' '}
                <code className="font-mono font-bold">admin123</code>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[18px] border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={roleTab === 'admin' ? 'Masukkan username admin' : 'Masukkan username asesor'}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Masukkan password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-[50px] bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm py-3 px-6 transition-colors shadow-sm cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {loading
                  ? 'Memproses...'
                  : roleTab === 'asesor'
                  ? 'Masuk sebagai asesor'
                  : 'Masuk sebagai admin'}
              </span>
            </button>
          </form>

          {roleTab === 'asesor' ? (
            <div className="pt-2 border-t border-[#CBD5E1]/70 dark:border-slate-700 text-center text-sm text-[#64748B] dark:text-slate-400">
              Belum memiliki akun asesor?{' '}
              <button
                type="button"
                onClick={() => onNavigate('registrasi')}
                className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Buat akun
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-[#CBD5E1]/70 dark:border-slate-700 space-y-2 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleAdminLogin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-[50px] border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-[#0F172A] hover:bg-slate-50 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-200 font-semibold text-xs sm:text-sm py-2.5 px-5 transition-colors cursor-pointer"
              >
                <span>Masuk Admin dengan Akun Google (Firebase)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
