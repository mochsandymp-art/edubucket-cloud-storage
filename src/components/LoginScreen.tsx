import { useState, type FormEvent } from 'react';
import { HardDrive, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { apiClient, ApiError } from '../api/client';
import type { AuthUser } from '../types';

interface LoginScreenProps {
  onLoginSuccess: (token: string, user: AuthUser) => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState('admin@kampus.ac.id');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await apiClient.login(email, password);
      onLoginSuccess(result.token, result.user);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Gagal masuk ke sistem penyimpanan. Periksa koneksi Anda.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function fillDemoAccount(role: 'admin' | 'user') {
    setError(null);
    if (role === 'admin') {
      setEmail('admin@kampus.ac.id');
      setPassword('admin123');
    } else {
      setEmail('user@kampus.ac.id');
      setPassword('user123');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-5 bg-[#0F766E] text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center">
                <HardDrive className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <span className="text-lg font-semibold tracking-tight whitespace-nowrap">
                EduBucket Storage
              </span>
            </div>

            <h1 className="mt-8 text-2xl font-bold leading-snug tracking-tight text-balance">
              Sistem Penyimpanan Cloud Terpusat Institusi Pendidikan
            </h1>
            <p className="mt-3 text-sm text-teal-100 leading-relaxed">
              Kelola data mahasiswa, berkas dosen, materi perkuliahan, dokumen administrasi, dan arsip akademik dalam arsitektur bucket terstruktur dengan kontrol akses multi-peran.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-teal-600/60 space-y-4">
            <p className="text-xs font-semibold tracking-wide text-teal-200">
              Kredensial Pengujian Instansi
            </p>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-teal-900/40 border border-teal-600/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Instansi 1 · Admin (Full Access)</span>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('admin')}
                    className="px-2.5 py-1 rounded bg-white text-[#0F766E] font-semibold hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Pilih Admin
                  </button>
                </div>
                <p className="mt-1.5 font-mono text-teal-100">
                  admin@kampus.ac.id / admin123
                </p>
                <p className="mt-1 text-teal-200">
                  Kelola bucket, folder, unggah, pratinjau, unduh, dan hapus data.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-teal-900/40 border border-teal-600/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">Instansi 2 · Pengguna (Read-Only)</span>
                  <button
                    type="button"
                    onClick={() => fillDemoAccount('user')}
                    className="px-2.5 py-1 rounded bg-teal-700 text-white border border-teal-500 font-semibold hover:bg-teal-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Pilih Pengguna
                  </button>
                </div>
                <p className="mt-1.5 font-mono text-teal-100">
                  user@kampus.ac.id / user123
                </p>
                <p className="mt-1 text-teal-200">
                  Telusuri bucket, cari dokumen, pratinjau, dan unduh berkas.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Masuk ke Konsol Bucket Storage
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Gunakan akun Admin atau Pengguna di samping untuk menguji pembagian hak akses.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => fillDemoAccount('admin')}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  email === 'admin@kampus.ac.id'
                    ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Masuk Admin</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('user')}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  email === 'user@kampus.ac.id'
                    ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Masuk Pengguna</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Email Instansi
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@kampus.ac.id"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                  />
                  <Lock
                    className="h-4 w-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-xs font-medium text-rose-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F766E] hover:bg-[#0D645D] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Memverifikasi Akun...' : 'Masuk ke Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
