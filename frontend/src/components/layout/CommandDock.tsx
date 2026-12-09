'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Command,
  Search,
  Home,
  UtensilsCrossed,
  CalendarCheck,
  Radio,
  MonitorSmartphone,
  ChefHat,
  LayoutDashboard,
  Boxes,
  BarChart3,
  Bike,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { isStaffPortalRoute, isStaffRole } from '@/lib/staffPortal';

const CUSTOMER_PORTALS = [
  { href: '/', label: 'Customer Home', desc: 'Landing page, gallery & featured dishes', icon: Home, group: 'Customer' },
  { href: '/menu', label: 'Interactive Menu', desc: 'Browse categories, dietary filters & dish details', icon: UtensilsCrossed, group: 'Customer' },
  { href: '/reserve', label: 'Reserve a Table', desc: 'Book date, time slot, zone & occasion', icon: CalendarCheck, group: 'Customer' },
  { href: '/track', label: 'Track Live Order', desc: 'Track order ID from waiter or online checkout', icon: Radio, group: 'Customer' },
];

const STAFF_PORTALS = [
  {
    href: '/admin',
    label: 'Admin Overview',
    desc: 'Executive KPIs, live revenue & order stream',
    icon: LayoutDashboard,
    group: 'Management',
    roles: ['super_admin', 'manager'],
  },
  {
    href: '/admin/inventory',
    label: 'Inventory & Recipes',
    desc: 'Stock thresholds, POs & recipe auto-deduction',
    icon: Boxes,
    group: 'Management',
    roles: ['super_admin', 'manager'],
  },
  {
    href: '/admin/analytics',
    label: 'Analytics & Reports',
    desc: 'Recharts dashboards, peak hours, PDF/CSV export',
    icon: BarChart3,
    group: 'Management',
    roles: ['super_admin', 'manager'],
  },
  {
    href: '/pos',
    label: 'POS / Billing Desk',
    desc: 'Cashier billing, payments & invoices or Waiter table booking',
    icon: MonitorSmartphone,
    group: 'Operations',
    roles: ['super_admin', 'manager', 'cashier', 'waiter'],
  },
  {
    href: '/kitchen',
    label: 'Kitchen Display (KDS)',
    desc: 'Live chef board with timers & audio chimes',
    icon: ChefHat,
    group: 'Operations',
    roles: ['super_admin', 'manager', 'kitchen'],
  },
  {
    href: '/staff',
    label: 'Delivery Board',
    desc: 'Active delivery queue & guest address dispatch',
    icon: Bike,
    group: 'Operations',
    roles: ['delivery_partner'],
  },
];

export function CommandDock() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const inStaffPortal = isStaffPortalRoute(pathname);
  const staffUser = isStaffRole(user?.role) ? user : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (inStaffPortal && !staffUser) {
    return null;
  }

  const availablePortals = inStaffPortal
    ? STAFF_PORTALS.filter((p) => staffUser && p.roles.includes(staffUser.role))
    : CUSTOMER_PORTALS;

  const filtered = availablePortals.filter(
    (p) =>
      p.label.toLowerCase().includes(query.toLowerCase()) ||
      p.desc.toLowerCase().includes(query.toLowerCase()) ||
      p.group.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Quick Jump Palette (Ctrl+K)"
        className="fixed bottom-5 left-5 z-40 hidden sm:inline-flex items-center gap-2 rounded-2xl glass-card bg-espresso/95 text-cream dark:bg-caramel dark:text-espresso-950 px-3.5 py-2.5 text-xs font-semibold shadow-2xl hover:scale-105 transition-transform"
      >
        <Command className="h-3.5 w-3.5" />
        <span>Quick Jump</span>
        <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px]">Ctrl+K</kbd>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-sm pt-20 px-4"
          >
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl glass-card bg-cream-50/95 dark:bg-espresso-950/95 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 border-b border-caramel/20 px-4 py-3.5">
                <Search className="h-4 w-4 text-caramel shrink-0" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    inStaffPortal
                      ? 'Jump to permitted staff screens...'
                      : 'Jump to Home, Menu, Reserve, Track Order...'
                  }
                  className="flex-1 bg-transparent text-sm outline-none"
                />
                {inStaffPortal && staffUser && (
                  <span className="rounded-full bg-caramel/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-caramel">
                    {staffUser.role.replace('_', ' ')}
                  </span>
                )}
                <button onClick={() => setOpen(false)} className="p-1 opacity-70 hover:opacity-100">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto p-3 space-y-1">
                {filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        router.push(item.href);
                        setOpen(false);
                      }}
                      className="w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left hover:bg-caramel/15 transition group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-espresso/10 dark:bg-caramel/15 text-espresso dark:text-gold group-hover:bg-espresso group-hover:text-cream transition">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-[11px] opacity-65">{item.desc}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-caramel">
                        {item.group}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
