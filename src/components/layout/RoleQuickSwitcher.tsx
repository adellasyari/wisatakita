import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { UserRole } from '@/types';
import { ArrowUpRight, Compass, Layers, LogOut, Play, ShieldCheck, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const ROLE_ITEMS: Array<{
  role: UserRole;
  label: string;
  caption: string;
  path: string;
  icon: ReactNode;
}> = [
  {
    role: 'wisatawan',
    label: 'Wisatawan',
    caption: 'wisatawan@demo.id',
    path: '/beranda',
    icon: <Compass className="h-4 w-4" strokeWidth={1.5} />,
  },
  {
    role: 'mitra',
    label: 'Mitra Pokdarwis',
    caption: 'mitra@demo.id',
    path: '/mitra',
    icon: <Store className="h-4 w-4" strokeWidth={1.5} />,
  },
  {
    role: 'admin',
    label: 'Admin WisataKita',
    caption: 'admin@demo.id',
    path: '/admin',
    icon: <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />,
  },
];

export function RoleQuickSwitcher() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useAuthStore((s) => s.currentUser);
  const loginDemo = useAuthStore((s) => s.loginDemo);
  const logout = useAuthStore((s) => s.logout);
  const showToast = useToastStore((s) => s.showToast);

  const handleJump = (role: UserRole, path: string, label: string) => {
    const user = loginDemo(role);
    showToast({
      variant: 'info',
      title: `Berpindah ke ${label}`,
      description: `Aktif sebagai ${user.name}`,
    });
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/masuk');
  };

  return (
    <aside
      aria-label="Pintasan peran"
      className="hidden md:block md:fixed md:right-4 md:top-6 lg:right-8 lg:top-8 z-40 w-[184px] lg:w-[232px]"
    >
      <div className="rounded-card border border-line/90 bg-surface p-3.5 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              Pintasan Peran
            </p>
            <p className="text-[11px] text-placeholder">Pratinjau langsung</p>
          </div>
          {currentUser && (
            <span className="inline-flex items-center gap-1 rounded-pill bg-status-successBg px-2 py-0.5 text-[10px] font-semibold text-status-successText">
              <span className="h-1.5 w-1.5 rounded-full bg-status-successText" />
              <span className="capitalize">{currentUser.role}</span>
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          {ROLE_ITEMS.map((item) => {
            const isActive =
              currentUser?.role === item.role &&
              (location.pathname.startsWith(item.path) ||
                (item.role === 'wisatawan' && location.pathname.startsWith('/wisatawan')));
            return (
              <button
                key={item.role}
                type="button"
                onClick={() => handleJump(item.role, item.path, item.label)}
                className={cn(
                  'tap-feedback group flex w-full items-center gap-2.5 rounded-button px-3 py-2.5 text-left transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                  isActive
                    ? 'bg-ocean text-white shadow-soft'
                    : 'bg-canvas text-ink hover:bg-iceblue/70 hover:text-ocean',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors',
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-surface text-ocean shadow-soft group-hover:bg-white',
                  )}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-caption font-semibold">{item.label}</span>
                  <span
                    className={cn(
                      'hidden lg:block truncate text-[11px]',
                      isActive ? 'text-white/80' : 'text-muted',
                    )}
                  >
                    {item.caption}
                  </span>
                </span>
                <ArrowUpRight
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                    isActive ? 'text-white/80' : 'text-placeholder',
                  )}
                  strokeWidth={1.5}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2.5">
          <div className="flex items-center gap-1">
            <Link
              to="/dev/flows"
              className={cn(
                'inline-flex items-center gap-1 rounded-button px-2 py-1.5 text-[11px] font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                location.pathname === '/dev/flows'
                  ? 'bg-iceblue text-ocean'
                  : 'text-muted hover:bg-slate-100 hover:text-ink',
              )}
            >
              <Play className="h-3 w-3" strokeWidth={1.5} />
              <span>Flows</span>
            </Link>
            <Link
              to="/dev/ui"
              className={cn(
                'inline-flex items-center gap-1 rounded-button px-2 py-1.5 text-[11px] font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                location.pathname === '/dev/ui'
                  ? 'bg-iceblue text-ocean'
                  : 'text-muted hover:bg-slate-100 hover:text-ink',
              )}
            >
              <Layers className="h-3 w-3" strokeWidth={1.5} />
              <span>UI</span>
            </Link>
          </div>

          {currentUser ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-button px-2 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:bg-status-dangerBg hover:text-status-dangerText focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Keluar</span>
            </button>
          ) : (
            <Link
              to="/masuk"
              className="inline-flex items-center rounded-button px-2 py-1.5 text-[11px] font-semibold text-ocean hover:bg-iceblue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
