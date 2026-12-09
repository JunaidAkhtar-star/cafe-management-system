'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Menu,
  X,
  LayoutDashboard,
  ChefHat,
  MonitorSmartphone,
  Bike,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeStudioPopover } from '@/components/layout/ThemeStudioPopover';
import { StaffNotificationBell } from '@/components/layout/StaffNotificationBell';
import {
  formatRoleLabel,
  getDefaultStaffRoute,
  getPermittedStaffLinks,
  isStaffPortalRoute,
  isStaffRole,
} from '@/lib/staffPortal';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, fetchMe, initialized, logout } = useAuthStore();
  const { init } = useThemeStore();

  useEffect(() => {
    init();
    if (!initialized) {
      void fetchMe();
    }
  }, [init, initialized, fetchMe]);

  const inStaffPortal = isStaffPortalRoute(pathname);
  const staffUser = isStaffRole(user?.role) ? user : null;

  const customerLinks = [
    { href: '/', label: 'Home' },
    { href: '/menu', label: 'Menu' },
    { href: '/reserve', label: 'Reserve' },
    { href: '/track', label: 'Track Order' },
  ];

  // ============================================================================
  // 2ND LINK: STAFF-ONLY NAVBAR (NO CUSTOMER DASHBOARD LINKS, STRICT PERMISSIONS)
  // ============================================================================
  const handleStaffLogout = async () => {
    setMobileOpen(false);
    await logout();
    router.replace('/staff');
  };

  if (inStaffPortal) {
    const permittedLinks = staffUser ? getPermittedStaffLinks(staffUser.role) : [];
    const staffHome = staffUser ? getDefaultStaffRoute(staffUser.role) : '/staff';

    const portalIcon = {
      admin: LayoutDashboard,
      pos: MonitorSmartphone,
      kitchen: ChefHat,
      delivery: Bike,
    };

    return (
      <header className="sticky top-0 z-40 w-full border-b border-caramel/20 bg-cream-50/90 dark:bg-espresso-950/90 backdrop-blur-xl transition-colors duration-300">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href={staffHome} className="flex items-center gap-2.5 shrink-0 group">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-warm border border-caramel/40 overflow-hidden transition-transform duration-300 group-hover:scale-105">
              <img
                src="/images/mootku-logo.png"
                alt="Mootku Cafe Staff Portal"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="whitespace-nowrap">
              <span className="block font-serif text-base sm:text-lg font-bold leading-tight tracking-tight text-espresso dark:text-cream">
                Mootku Cafe
              </span>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-caramel font-semibold leading-tight">
                Staff Operations Portal
              </span>
            </div>
          </Link>

          {/* Permitted Staff Portals Only */}
          {staffUser ? (
            <nav className="hidden md:flex items-center gap-1.5 rounded-2xl bg-espresso/5 dark:bg-white/5 p-1 shrink-0">
              {permittedLinks.map((link) => {
                const Icon = portalIcon[link.key];
                const active =
                  link.href === '/admin'
                    ? pathname.startsWith('/admin')
                    : pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition',
                      active
                        ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950 shadow-sm'
                        : 'text-espresso/80 dark:text-cream/80 hover:bg-caramel/15'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          ) : (
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-caramel/30 bg-caramel/10 px-3 py-1 text-xs font-semibold text-caramel">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role-Protected Staff Login
            </div>
          )}

          {/* Right Staff Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {staffUser && <StaffNotificationBell />}
            <ThemeStudioPopover />

            {staffUser && (
              <>
                <div className="hidden sm:flex items-center gap-2 rounded-xl border border-caramel/25 px-3 py-1.5 text-xs">
                  <span className="font-semibold max-w-[110px] truncate">{staffUser.name}</span>
                  <span className="rounded-lg bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
                    {formatRoleLabel(staffUser.role)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleStaffLogout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-caramel/25 px-2.5 text-xs font-semibold text-espresso/80 dark:text-cream/80 hover:text-red-600 hover:border-red-400/50 transition"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden lg:inline">Sign Out</span>
                </button>
              </>
            )}

            {staffUser && permittedLinks.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle staff navigation menu"
                className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-caramel/25"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Staff Drawer */}
        {mobileOpen && staffUser && (
          <div className="md:hidden border-t border-caramel/20 bg-cream-50/95 dark:bg-espresso-950/95 backdrop-blur-xl px-4 py-4 space-y-3">
            <div className="flex items-center justify-between text-xs border-b border-caramel/15 pb-2">
              <span className="font-semibold">{staffUser.name}</span>
              <span className="rounded-lg bg-caramel/15 px-2 py-0.5 text-[10px] font-bold text-caramel">
                {formatRoleLabel(staffUser.role)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {permittedLinks.map((link) => {
                const Icon = portalIcon[link.key];
                const active =
                  link.href === '/admin'
                    ? pathname.startsWith('/admin')
                    : pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition',
                      active
                        ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                        : 'bg-caramel/10 hover:bg-caramel/20'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </header>
    );
  }

  // ============================================================================
  // 1ST LINK: CUSTOMER STOREFRONT NAVBAR (NO SIGNIN, NO LOGIN, NO MENU QR CODE)
  // ============================================================================
  return (
    <header className="sticky top-0 z-40 w-full border-b border-caramel/20 bg-cream-50/85 dark:bg-espresso-950/85 backdrop-blur-xl transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-warm border border-caramel/40 overflow-hidden transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
            <img
              src="/images/mootku-logo.png"
              alt="Mootku Cafe & Resto Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="whitespace-nowrap">
            <span className="block font-serif text-base sm:text-lg font-bold leading-tight tracking-tight text-espresso dark:text-cream">
              Mootku Cafe
            </span>
            <span className="block text-[9px] uppercase tracking-[0.16em] text-caramel font-semibold leading-tight">
              Food For Every Mood
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-espresso/5 dark:bg-white/5 p-1 shrink-0">
          {customerLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'relative whitespace-nowrap px-3.5 py-1.5 rounded-xl text-sm font-medium transition-colors z-10',
                  active
                    ? 'text-cream dark:text-espresso-950'
                    : 'text-espresso/80 dark:text-cream/80 hover:text-espresso dark:hover:text-gold'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-espresso dark:bg-caramel shadow-sm"
                  />
                )}
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeStudioPopover />

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-caramel/25"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-caramel/20 bg-cream-50/95 dark:bg-espresso-950/95 backdrop-blur-xl px-4 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {customerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'rounded-xl px-3 py-2.5 text-center text-xs font-semibold transition',
                  pathname === link.href
                    ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                    : 'bg-caramel/10 hover:bg-caramel/20'
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
