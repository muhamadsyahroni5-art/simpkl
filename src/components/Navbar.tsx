import React from 'react';
import { Menu, Calendar, LogOut } from 'lucide-react';

interface NavbarProps {
  onToggleMobileSidebar: () => void;
  onLogout: () => void;
  activeTitle: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleMobileSidebar,
  onLogout,
  activeTitle,
}) => {
  const todayStr = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print">
      <div
        className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4"
        style={{ backgroundColor: '#2aa6dc' }}
      >
        {/* Left: Mobile hamburger & breadcrumb title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobileSidebar}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden"
            aria-label="Buka Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
              {activeTitle}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <span className="font-bold text-emerald-900">Kemenag Lebak</span>
              <span>&middot;</span>
              <span className="truncate font-medium">SIMAGANG (Sistem Informasi Anak Magang)</span>
            </div>
          </div>
        </div>

        {/* Right: Date, Logout */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Today Date */}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-emerald-700" />
            <span className="font-medium capitalize">{todayStr}</span>
          </div>

          {/* Logout button */}
          <button
            onClick={onLogout}
            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
