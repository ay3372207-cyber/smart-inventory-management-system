import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { ErrorBanner } from './ErrorBanner';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/products': 'Products',
  '/stock-operations': 'Stock Operations',
  '/low-stock': 'Low Stock Alerts',
  '/movements': 'Movement History',
};

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, isDemoMode, signOut } = useAuth();
  const { lowStockProducts, refreshData, isRefreshing, error, clearError, resetPreviewData } =
    useInventory();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const currentTitle = ROUTE_TITLES[location.pathname] ?? 'Workspace';
  const lowCount = lowStockProducts.length;
  const roleLabel =
    user?.role === 'owner'
      ? 'Owner'
      : user?.role === 'assistant'
        ? 'Assistant'
        : 'Unverified Role';

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/products', label: 'Products', icon: Package },
    { to: '/stock-operations', label: 'Stock Operations', icon: ArrowLeftRight },
    {
      to: '/low-stock',
      label: 'Low Stock Alerts',
      icon: AlertTriangle,
      count: lowCount,
    },
    { to: '/movements', label: 'Movement History', icon: History },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-5 border-b border-slate-200">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 text-slate-900"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Boxes className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-slate-900 truncate">
              Smart Inventory
            </p>
            <p className="text-xs text-slate-500 truncate">GLA University</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 ? (
                    <span
                      className={`text-xs font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-amber-300' : 'text-amber-700 font-semibold'
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="px-2">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {user?.fullName ?? 'Authenticated User'}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{user?.email}</p>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Role: {roleLabel}</span>
            <span aria-hidden="true">·</span>
            {isDemoMode ? (
              <span className="text-amber-700 font-medium">Demo Mode</span>
            ) : (
              <span className="text-emerald-700 font-medium">Live Supabase</span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isDemoMode ? 'Exit Preview' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb trail left, primary actions right */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Smart Inventory
              </span>
              <span className="text-slate-400 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{currentTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              title="Refresh data"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              to="/stock-operations"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Record Movement</span>
            </Link>
          </div>
        </header>

        {/* Demo Mode Transparency Banner */}
        {isDemoMode ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
            <p className="leading-relaxed">
              <span className="font-semibold">Demo Data (Preview Mode):</span>{' '}
              Supabase environment variables (<span className="font-mono">VITE_SUPABASE_URL</span>,{' '}
              <span className="font-mono">VITE_SUPABASE_ANON_KEY</span>) are not configured.
              Showing sample UI data only — authentication and live database persistence are inactive.
            </p>
            <button
              type="button"
              onClick={() => void resetPreviewData()}
              className="inline-flex items-center gap-1.5 font-medium text-amber-900 underline underline-offset-2 hover:text-amber-700 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Sample Data</span>
            </button>
          </div>
        ) : null}

        {/* Live Role Verification Warning */}
        {!isDemoMode && user?.role === 'unknown' ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-amber-900">
            <span className="font-semibold">Role Not Assigned:</span> Your Supabase session is
            active, but neither <span className="font-mono">public.profiles.role</span> nor{' '}
            <span className="font-mono">get_my_role()</span> returned{' '}
            <span className="font-mono">owner</span> or <span className="font-mono">assistant</span>.
            Catalog additions and RLS-protected operations may be restricted.
          </div>
        ) : null}

        {/* Viewport Container */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {error ? <ErrorBanner message={error} onDismiss={clearError} /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
