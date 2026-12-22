import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  PackageSearch,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { clearAuthSession, getStoredUser } from '../services/api';
import StatusPill from './StatusPill';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  exact?: boolean;
}

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
    { to: '/admin/colis', label: 'Colis', icon: Package },
    { to: '/admin/zones', label: 'Zones', icon: MapPin },
    { to: '/admin/livreurs', label: 'Livreurs', icon: Truck },
    { to: '/admin/destinataires', label: 'Destinataires', icon: Users },
    { to: '/suivi', label: 'Tracking', icon: PackageSearch },
  ],
  client: [
    { to: '/client', label: 'My Parcels', icon: Package, exact: true },
    { to: '/suivi', label: 'Tracking', icon: PackageSearch },
  ],
  livreur: [
    { to: '/livreur', label: 'Assigned Parcels', icon: Truck, exact: true },
    { to: '/suivi', label: 'Tracking', icon: PackageSearch },
  ],
  destinataire: [{ to: '/suivi', label: 'Tracking', icon: PackageSearch }],
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser();
  const navItems = NAV_BY_ROLE[user?.role || ''] || NAV_BY_ROLE.client;
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = () => {
    setMobileOpen(false);
    clearAuthSession();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = (isMobile = false) => (
    <>
      <div className="min-h-0">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <Package className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-slate-900">TawsilTech</div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Delivery OS</div>
            </div>
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <nav className="p-3 space-y-1">
          <p className="px-3 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.to
              : location.pathname === item.to ||
                location.pathname.startsWith(`${item.to}/`);

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                  strokeWidth={1.75}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-3">
        {user && (
          <div className="px-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-900 truncate">
                {user.nom}
              </span>
              <StatusPill value={user.role} variant="role" />
            </div>
            <p className="font-mono text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 border border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
          <span>Sign out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
              <Package className="w-3.5 h-3.5 text-white" strokeWidth={2} />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">TawsilTech</span>
          </div>
        </div>
        {user && <StatusPill value={user.role} variant="role" />}
      </header>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col justify-between h-full shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <aside className="hidden md:flex w-64 shrink-0 bg-white border-r border-slate-200 flex-col justify-between sticky top-0 h-screen">
        {renderSidebarContent(false)}
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
