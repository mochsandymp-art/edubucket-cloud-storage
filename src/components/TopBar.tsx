import type { AuthUser } from '../types';

interface TopBarProps {
  user: AuthUser;
  activeSection: 'storage' | 'buckets';
  onSelectSection: (section: 'storage' | 'buckets') => void;
  onLogout: () => void;
}

export function TopBar({
  user,
  activeSection,
  onSelectSection,
  onLogout,
}: TopBarProps) {
  const isAdmin = user.role === 'admin';

  return (
    <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 flex items-center justify-between gap-4 border-b border-slate-800/90 bg-slate-950/85 backdrop-blur-xl shadow-lg shadow-black/30">
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <div className="pro-logo-float w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25 ring-1 ring-white/15">
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <ellipse cx="12" cy="5" rx="9" ry="3" />
            <path d="M3 5v14a9 3 0 0 0 18 0V5" />
            <path d="M3 12a9 3 0 0 0 18 0" />
          </svg>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white tracking-tight text-base">
              EduBucket
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
              Cloud Console
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden md:block">
            Object Storage &amp; Academic Archive Engine
          </p>
        </div>
      </div>

      {/* Navigation Switcher */}
      <nav className="flex items-center p-1 rounded-xl bg-slate-900/95 border border-slate-800">
        <button
          type="button"
          onClick={() => onSelectSection('storage')}
          className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
            activeSection === 'storage'
              ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-cyan-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Eksplorasi Dokumen
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('buckets')}
          className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
            activeSection === 'buckets'
              ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-cyan-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Ringkasan Bucket
        </button>
      </nav>

      {/* Role & Account */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span
          className={`pro-role-pulse inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
            isAdmin
              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35'
              : 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isAdmin ? 'bg-cyan-400' : 'bg-indigo-400'
            }`}
          />
          Role: {isAdmin ? 'Admin' : 'User'}
        </span>

        <span className="hidden xl:inline-block text-xs font-mono text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
          {user.email}
        </span>

        <button
          type="button"
          onClick={onLogout}
          className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-200 bg-slate-900 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 transition-all duration-200 cursor-pointer"
        >
          Keluar
        </button>
      </div>
    </header>
  );
}