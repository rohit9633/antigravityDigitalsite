import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileText,
  Home,
  Image,
  Layers,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Monitor,
  Moon,
  MousePointerClick,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingBag,
  Star,
  Sun,
  Tag,
  TrendingUp,
  Truck,
  Users,
  X
} from 'lucide-react';
import { useAuth, type AuthAdmin } from '../../contexts/AuthContext';
import { apiFetch, emitAdminChangePopup } from '../../lib/api';
import { ADMIN_BRAND_NAME, ADMIN_LOGIN_PATH, adminRoute } from '../adminConfig';

export const ADMIN_MENUS = [
  { label: 'Dashboard', path: adminRoute('dashboard'), icon: Home },
  { label: 'Website Builder', path: adminRoute('website-builder'), icon: Monitor },
  { label: 'Themes', path: adminRoute('themes'), icon: Layers },
  { label: 'Products', path: adminRoute('products'), icon: Package },
  { label: 'Button Manager', path: adminRoute('buttons'), icon: MousePointerClick },
  { label: 'Payments', path: adminRoute('payments'), icon: CreditCard },
  { label: 'Delivery', path: adminRoute('delivery'), icon: Truck },
  { label: 'Orders', path: adminRoute('orders'), icon: ShoppingBag },
  { label: 'Customers', path: adminRoute('customers'), icon: Users },
  { label: 'Reviews', path: adminRoute('reviews'), icon: Star },
  { label: 'Sales Popups', path: adminRoute('sales-popups'), icon: Megaphone },
  { label: 'Offers', path: adminRoute('offers'), icon: Tag },
  { label: 'Marketing', path: adminRoute('marketing'), icon: TrendingUp },
  { label: 'Media Library', path: adminRoute('media'), icon: Image },
  { label: 'Pages', path: adminRoute('pages'), icon: FileText },
  { label: 'Settings', path: adminRoute('settings'), icon: Settings }
] as const;

export function FramekitLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-[#9D6BFF] via-[#7C3AED] to-[#5B21B6] shadow-md shrink-0">
        <span className="text-white font-extrabold text-xs tracking-tight">AR</span>
      </div>
      {!collapsed && <span className="text-[19px] font-bold tracking-tight text-white">{ADMIN_BRAND_NAME}</span>}
    </div>
  );
}

interface SidebarContentProps {
  isMobile?: boolean;
  collapsed: boolean;
  sidebarBg: string;
  admin: AuthAdmin | null;
  profileMenuOpen: boolean;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
  onToggleProfileMenu: () => void;
  onGoSettings: () => void;
  onLogout: () => void;
}

// Top-level stable Sidebar component so React NEVER unmounts/resets scroll on route clicks
const SidebarContent = React.memo(function SidebarContent({
  isMobile = false,
  collapsed,
  sidebarBg,
  admin,
  profileMenuOpen,
  onToggleCollapsed,
  onCloseMobile,
  onToggleProfileMenu,
  onGoSettings,
  onLogout
}: SidebarContentProps) {
  const isSlim = collapsed && !isMobile;
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || isMobile) return;
    try {
      const saved = Number(sessionStorage.getItem('fk_sidebar_scroll') || 0);
      if (saved > 0) nav.scrollTop = saved;
    } catch {
      // ignore
    }
  }, [isMobile]);

  return (
    <div className={`flex flex-col h-full ${sidebarBg} text-white select-none`}>
      {/* Brand Header */}
      <div className={`flex items-center ${isSlim ? 'justify-center px-2' : 'justify-between px-4'} h-16 shrink-0 border-b border-white/10`}>
        <FramekitLogo collapsed={isSlim} />
        {!isMobile && !isSlim && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="Collapse sidebar"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
        {isMobile && (
          <button type="button" onClick={onCloseMobile} className="p-1.5 rounded-lg text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {isSlim && !isMobile && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="Expand sidebar"
          className="mx-auto mt-2 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      {/* 16 Main Menus — scroll position stays rock-solid on every click */}
      <nav
        ref={navRef}
        onScroll={(e) => {
          if (isMobile) return;
          try {
            sessionStorage.setItem('fk_sidebar_scroll', String(e.currentTarget.scrollTop));
          } catch {
            // ignore
          }
        }}
        className="fk-sidebar-nav flex-1 overflow-y-auto px-2.5 py-3 space-y-1"
      >
        {ADMIN_MENUS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={isSlim ? item.label : undefined}
              onClick={() => {
                if (isMobile) onCloseMobile();
              }}
              className={({ isActive }) =>
                `flex items-center ${isSlim ? 'justify-center px-2' : 'gap-3 px-3.5'} py-2.5 rounded-xl text-[13.5px] font-medium min-h-[40px] transition-colors ${
                  isActive
                    ? 'fk-nav-active text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0 stroke-[1.8]" />
              {!isSlim && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Admin Profile */}
      <div className="p-3 border-t border-white/10 relative">
        <button
          type="button"
          onClick={onToggleProfileMenu}
          className={`w-full flex items-center ${isSlim ? 'justify-center' : 'gap-3'} p-2 rounded-xl hover:bg-white/10 transition text-left`}
        >
          <img
            src={
              admin?.avatarUrl ||
              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80'
            }
            alt={admin?.name || 'Rohit Kumar'}
            className="w-9 h-9 rounded-full object-cover ring-2 ring-[#8543F8]/60 shrink-0"
          />
          {!isSlim && (
            <>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-white truncate">{admin?.name || 'Rohit Kumar'}</div>
                <div className="text-[11px] text-slate-400 capitalize">{admin?.role || 'Owner'}</div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            </>
          )}
        </button>

        {profileMenuOpen && (
          <div className="absolute bottom-16 left-3 right-3 bg-[#171940] border border-white/15 rounded-xl shadow-xl p-1.5 z-50 text-[13px]">
            <button
              type="button"
              onClick={onGoSettings}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-200 hover:bg-white/10 text-left"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Account & Security</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-300 hover:bg-rose-500/20 text-left"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

interface AdminLayoutProps {
  children: React.ReactNode;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  hideSearch?: boolean;
}

export function AdminLayout({ children, searchQuery = '', onSearchChange, hideSearch = false }: AdminLayoutProps) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fk_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fk_admin_dark') === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; action: string; resource: string; created_at: string }>>([]);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [changePopup, setChangePopup] = useState<{ id: number; title: string; detail?: string } | null>(null);

  const isBuilder = location.pathname.includes('/website-builder');

  useEffect(() => {
    setMobileOpen(false);
    document.title = `${ADMIN_BRAND_NAME} — Control Panel`;
  }, [location.pathname]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleAdminChange = (ev: Event) => {
      const custom = ev as CustomEvent<{ title?: string; detail?: string }>;
      if (!custom.detail?.title) return;
      setChangePopup({
        id: Date.now(),
        title: custom.detail.title,
        detail: custom.detail.detail
      });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setChangePopup(null), 3500);
    };
    window.addEventListener('fk-admin-change', handleAdminChange);
    return () => {
      window.removeEventListener('fk-admin-change', handleAdminChange);
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    apiFetch<{ notifications: Array<{ id: string; action: string; resource: string; created_at: string }> }>('/api/admin/dashboard?range=7d')
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem('fk_sidebar_collapsed', next ? '1' : '0');
    } catch {
      // ignore
    }
    emitAdminChangePopup(next ? 'Sidebar Collapsed' : 'Sidebar Expanded');
  };

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      localStorage.setItem('fk_admin_dark', next ? '1' : '0');
    } catch {
      // ignore
    }
    emitAdminChangePopup(next ? 'Theme Changed: Dark Mode' : 'Theme Changed: Light Mode');
  };

  useEffect(() => {
    const syncDark = (ev: Event) => {
      const next = Boolean((ev as CustomEvent<boolean>).detail);
      setDarkMode(next);
    };
    window.addEventListener('fk-dark-mode-sync', syncDark);
    return () => window.removeEventListener('fk-dark-mode-sync', syncDark);
  }, []);

  const handleSearch = (val: string) => {
    setLocalSearch(val);
    if (onSearchChange) onSearchChange(val);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSearchChange && localSearch.trim()) {
      navigate(adminRoute(`orders?q=${encodeURIComponent(localSearch.trim())}`));
    }
  };

  const sidebarBg = collapsed ? 'bg-[#0D0E26]' : isBuilder ? 'bg-[#0E0D30]' : 'bg-[#0F1130]';

  return (
    <div className={`min-h-screen flex transition-colors duration-200 ${darkMode ? 'fk-admin-dark bg-[#080B18] text-[#F8FAFC]' : 'bg-[#FEFEFE] text-[#0F1028]'}`}>
      {/* Global Top Green Change Popup */}
      {changePopup && (
        <div
          key={changePopup.id}
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-auto max-w-[92vw] px-4 py-2.5 rounded-2xl bg-[#22C55E] text-white shadow-2xl border border-white/25 flex items-center gap-2.5 animate-fk-in"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <div className="text-xs sm:text-sm leading-tight">
            <div className="font-bold">{changePopup.title}</div>
            {changePopup.detail && <div className="text-[11px] text-white/90">{changePopup.detail}</div>}
          </div>
          <button
            type="button"
            onClick={() => setChangePopup(null)}
            aria-label="Close notification"
            className="ml-1 p-1 rounded-lg hover:bg-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 sticky top-0 h-screen ${collapsed ? 'w-[70px]' : 'w-[235px]'} z-30`}>
        <SidebarContent
          collapsed={collapsed}
          sidebarBg={sidebarBg}
          admin={admin}
          profileMenuOpen={profileMenuOpen}
          onToggleCollapsed={toggleCollapsed}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleProfileMenu={() => setProfileMenuOpen((v) => !v)}
          onGoSettings={() => {
            setProfileMenuOpen(false);
            navigate(adminRoute('settings'));
          }}
          onLogout={async () => {
            await logout();
            navigate(ADMIN_LOGIN_PATH);
          }}
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[260px] max-w-[82vw] h-full z-10">
            <SidebarContent
              isMobile
              collapsed={false}
              sidebarBg={sidebarBg}
              admin={admin}
              profileMenuOpen={profileMenuOpen}
              onToggleCollapsed={toggleCollapsed}
              onCloseMobile={() => setMobileOpen(false)}
              onToggleProfileMenu={() => setProfileMenuOpen((v) => !v)}
              onGoSettings={() => {
                setProfileMenuOpen(false);
                setMobileOpen(false);
                navigate(adminRoute('settings'));
              }}
              onLogout={async () => {
                await logout();
                navigate(ADMIN_LOGIN_PATH);
              }}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-[#FEFEFE] border-b border-[#E2E8F0] px-4 lg:px-7 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-[#0F1028] hover:bg-[#F8F9FC] min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!hideSearch && (
              <form onSubmit={handleSearchSubmit} className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search products, orders, customers..."
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E2E8F0] bg-[#F8F9FC] text-[13.5px] text-[#0F1028] placeholder:text-[#64748B] focus:outline-none focus:border-[#8543F8] focus:bg-white transition"
                />
              </form>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* Admin Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
              className="w-10 h-10 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] flex items-center justify-center text-[#0F1028] transition"
            >
              {darkMode ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] flex items-center justify-center text-[#0F1028] transition"
              >
                <Bell className="w-[18px] h-[18px]" />
                {notifications.length > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8543F8] ring-2 ring-white absolute top-1.5 right-1.5" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-3 z-40">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E8F0]">
                    <span className="text-[13px] font-semibold">Recent Activity</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-[#64748B] hover:text-[#0F1028]">
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#64748B] py-3 text-center">No recent alerts.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="text-xs p-2 rounded-lg bg-[#F8F9FC] border border-[#E2E8F0]/60">
                          <div className="font-medium text-[#0F1028]">{n.action.replace(/_/g, ' ')}</div>
                          <div className="text-[#64748B] mt-0.5">
                            {n.resource} • {new Date(n.created_at).toLocaleTimeString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* View Store Button */}
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="h-10 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8F9FC] text-[13px] font-medium text-[#0F1028] flex items-center gap-2 transition whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 text-[#64748B]" />
              <span className="hidden sm:inline">View store</span>
            </a>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
