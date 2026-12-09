'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Grid,
  CalendarClock,
  Boxes,
  Users,
  TicketPercent,
  BarChart3,
  Settings,
  MonitorSmartphone,
  ChefHat,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { THEME_PRESETS, useThemeStore } from '@/store/useThemeStore';
import { formatRoleLabel, getDefaultStaffRoute, isStaffRole } from '@/lib/staffPortal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const ADMIN_LINKS = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/menu', label: 'Menu & Specials', icon: UtensilsCrossed },
  { href: '/admin/tables', label: 'Floor & Tables', icon: Grid },
  { href: '/admin/reservations', label: 'Reservations', icon: CalendarClock },
  { href: '/admin/inventory', label: 'Inventory & Recipes', icon: Boxes },
  { href: '/admin/staff', label: 'Staff & Shifts', icon: Users },
  { href: '/admin/marketing', label: 'Coupons & Loyalty', icon: TicketPercent },
  { href: '/admin/analytics', label: 'Reports & Charts', icon: BarChart3 },
  { href: '/admin/settings', label: 'Settings & Roles', icon: Settings },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, initialized } = useAuthStore();
  const { preset, setPreset } = useThemeStore();

  useEffect(() => {
    if (initialized && (!user || !isStaffRole(user.role))) {
      router.replace('/staff');
    }
  }, [initialized, user, router]);

  if (!initialized || !user || !isStaffRole(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
        <h1 className="font-serif text-2xl font-bold">Manager / Admin Access Required</h1>
        <p className="text-sm opacity-75">Redirecting to Staff Sign In...</p>
        <Link href="/staff">
          <Button>Go to Staff Sign In</Button>
        </Link>
      </div>
    );
  }

  if (!['super_admin', 'manager'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">Permission Restricted</h1>
        <p className="text-sm opacity-75">
          Signed in as <strong>{formatRoleLabel(user.role)}</strong>. Admin Suite is restricted to Super Admin and Manager roles.
        </p>
        <Link href={getDefaultStaffRoute(user.role)}>
          <Button>Open My Working Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-3 py-5 sm:px-6 lg:px-8">
      {/* Mobile / Tablet Horizontal Admin Nav */}
      <div className="lg:hidden mb-4 space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {ADMIN_LINKS.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition',
                  active
                    ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950 shadow-sm'
                    : 'glass-card'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Link href="/pos" className="flex-1">
            <Button size="sm" variant="outline" className="w-full">
              <MonitorSmartphone className="h-3.5 w-3.5" /> POS Register
            </Button>
          </Link>
          <Link href="/kitchen" className="flex-1">
            <Button size="sm" variant="forest" className="w-full">
              <ChefHat className="h-3.5 w-3.5" /> Kitchen KDS
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 space-y-4">
          <div className="sticky top-20 space-y-4">
            <div className="glass-card rounded-3xl p-3 space-y-1 shadow-warm">
              <div className="px-3 py-2 mb-1 flex items-center justify-between border-b border-caramel/15">
                <span className="text-[10px] font-bold uppercase tracking-widest text-caramel">
                  {user.role.replace('_', ' ')}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-forest dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>

              {ADMIN_LINKS.map((link) => {
                const Icon = link.icon;
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition z-10',
                      active
                        ? 'text-cream dark:text-espresso-950'
                        : 'hover:bg-caramel/10'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="adminSidePill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 -z-10 rounded-2xl bg-espresso dark:bg-caramel shadow-sm"
                      />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{link.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="glass-card rounded-3xl p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-caramel">
                Live Terminals
              </p>
              <Link href="/pos" className="block">
                <Button size="sm" variant="outline" className="w-full justify-start">
                  <MonitorSmartphone className="h-3.5 w-3.5" /> Open POS Register
                </Button>
              </Link>
              <Link href="/kitchen" className="block">
                <Button size="sm" variant="forest" className="w-full justify-start">
                  <ChefHat className="h-3.5 w-3.5" /> Open Kitchen KDS
                </Button>
              </Link>
            </div>

            {/* Quick Theme Palette Strip inside Admin */}
            <div className="glass-card rounded-3xl p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-caramel flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Workspace Theme
              </p>
              <div className="grid grid-cols-4 gap-2">
                {THEME_PRESETS.map((tp) => (
                  <button
                    key={tp.id}
                    onClick={() => setPreset(tp.id)}
                    title={tp.name}
                    className={cn(
                      'h-8 rounded-xl border-2 transition-transform hover:scale-105',
                      preset === tp.id
                        ? 'border-espresso dark:border-gold scale-105 shadow-sm'
                        : 'border-transparent opacity-80'
                    )}
                    style={{
                      background: `linear-gradient(135deg, ${tp.swatches[0]} 0%, ${tp.swatches[1]} 100%)`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Panel (min-w-0 prevents charts/tables from overflowing grid on mobile/tablet) */}
        <div className="lg:col-span-9 xl:col-span-10 min-w-0 space-y-6">
          <div className="glass-card rounded-3xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-3xl font-bold truncate">{title}</h1>
              {subtitle && <p className="text-xs opacity-70 mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
