'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  UtensilsCrossed,
  Boxes,
  IndianRupee,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/useAuthStore';
import { formatTimeAgo } from '@/lib/utils';

interface StaffNotification {
  _id: string;
  title: string;
  message: string;
  type: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export function StaffNotificationBell() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<StaffNotification[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user || user.role === 'customer') return;
    try {
      const res = await apiFetch<{ notifications: StaffNotification[] }>('/settings/notifications');
      setItems(res.notifications || []);
    } catch {
      // Ignore transient auth/fetch errors
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || user.role === 'customer') return;
    void loadNotifications();

    const pollInterval = setInterval(() => {
      void loadNotifications();
    }, 15000);

    const socket = getSocket();
    const joinRooms = () => {
      socket.emit('join:role', user.role);
      if (user.role === 'kitchen') socket.emit('join:kitchen');
      if (['super_admin', 'manager', 'cashier', 'waiter'].includes(user.role)) {
        socket.emit('join:pos');
      }
    };
    joinRooms();

    const onNewOrder = (payload: any) => {
      const ord = payload?.order;
      if (!ord) return;
      if (user.role === 'kitchen') {
        toast.info(`New Kitchen Ticket: ${ord.kotNumber} (${ord.tableNumber || ord.customerName})`);
      } else if (user.role === 'cashier' && ord.paymentStatus !== 'paid') {
        toast.info(`New Bill: ${ord.orderNumber} (₹${ord.totalAmount})`);
      } else if (user.role === 'delivery_partner' && ord.orderType === 'delivery') {
        toast.info(`New Delivery Order: ${ord.orderNumber}`);
      } else if (['super_admin', 'manager'].includes(user.role)) {
        toast.info(`New Order: ${ord.orderNumber} (${ord.tableNumber || ord.customerName})`);
      }
      void loadNotifications();
    };

    const onOrderStatus = (payload: any) => {
      const ord = payload?.order;
      const status = payload?.status || ord?.status;
      if (status === 'ready') {
        if (['waiter', 'cashier', 'super_admin', 'manager'].includes(user.role)) {
          toast.success(`Order Ready: ${payload?.orderNumber || ord?.orderNumber} (${ord?.tableNumber || 'Counter'})`);
        } else if (user.role === 'delivery_partner' && ord?.orderType === 'delivery') {
          toast.success(`Delivery Pickup Ready: ${payload?.orderNumber || ord?.orderNumber}`);
        }
      } else if (status === 'cancelled' && ['kitchen', 'waiter', 'cashier'].includes(user.role)) {
        toast.warning(`Order Cancelled: ${payload?.orderNumber || ord?.orderNumber}`);
      }
      void loadNotifications();
    };

    const onPayment = (payload: any) => {
      if (['super_admin', 'manager', 'waiter'].includes(user.role)) {
        toast.success(`Payment Received: ${payload?.orderNumber || ''}`);
      }
      void loadNotifications();
    };

    const onNewReservation = (res: any) => {
      if (['super_admin', 'manager', 'waiter'].includes(user.role)) {
        toast.info(`New Reservation: ${res.customerName} (${res.guests} guests • ${res.date} ${res.timeSlot})`);
      }
      void loadNotifications();
    };

    const onUpdatedReservation = () => {
      void loadNotifications();
    };

    const onInventoryAlert = (payload: { title?: string }) => {
      if (['super_admin', 'manager'].includes(user.role)) {
        toast.info(payload?.title || 'Kitchen stock alert');
        void loadNotifications();
      }
    };

    socket.on('connect', joinRooms);
    socket.on('order:new', onNewOrder);
    socket.on('order:status', onOrderStatus);
    socket.on('order:payment', onPayment);
    socket.on('reservation:new', onNewReservation);
    socket.on('reservation:updated', onUpdatedReservation);
    socket.on('inventory:alert', onInventoryAlert);

    return () => {
      clearInterval(pollInterval);
      socket.off('connect', joinRooms);
      socket.off('order:new', onNewOrder);
      socket.off('order:status', onOrderStatus);
      socket.off('order:payment', onPayment);
      socket.off('reservation:new', onNewReservation);
      socket.off('reservation:updated', onUpdatedReservation);
      socket.off('inventory:alert', onInventoryAlert);
    };
  }, [user?.id, user?.role, loadNotifications]);

  async function handleSelectNotification(n: StaffNotification) {
    if (!n.isRead) {
      setItems((prev) => prev.map((it) => (it._id === n._id ? { ...it, isRead: true } : it)));
      void apiFetch(`/settings/notifications/${n._id}/read`, { method: 'PATCH' }).catch(() => {});
    }
    setOpen(false);
    if (n.link) {
      router.push(n.link);
    }
  }

  async function markAllRead() {
    const unread = items.filter((i) => !i.isRead);
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    await Promise.all(
      unread.map((u) => apiFetch(`/settings/notifications/${u._id}/read`, { method: 'PATCH' }).catch(() => {}))
    );
  }

  const unreadCount = items.filter((i) => !i.isRead).length;

  function renderIcon(type: string) {
    if (type === 'reservation') return <CalendarCheck className="h-3.5 w-3.5 text-caramel shrink-0" />;
    if (type === 'low_stock' || type === 'system') return <Boxes className="h-3.5 w-3.5 text-caramel shrink-0" />;
    if (type === 'payment') return <IndianRupee className="h-3.5 w-3.5 text-forest dark:text-emerald-300 shrink-0" />;
    return <UtensilsCrossed className="h-3.5 w-3.5 text-caramel shrink-0" />;
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Staff Notifications"
        title="Live Role Notifications"
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-caramel/25 text-espresso dark:text-gold hover:bg-caramel/15 transition"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-3xl glass-card bg-cream-50/95 dark:bg-espresso-950/95 p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-caramel/15 pb-2">
              <div>
                <p className="font-serif text-base font-bold">Staff Notifications</p>
                <p className="text-[11px] opacity-65">{unreadCount} unread alerts</p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-caramel hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5">
              {items.length === 0 ? (
                <p className="py-6 text-center text-xs opacity-65">No notifications yet.</p>
              ) : (
                items.map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => void handleSelectNotification(n)}
                    className={`w-full rounded-2xl border p-2.5 text-left transition ${
                      n.isRead
                        ? 'border-caramel/10 opacity-75 hover:bg-caramel/10'
                        : 'border-caramel/40 bg-caramel/10 hover:bg-caramel/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold flex items-center gap-1.5">
                        {renderIcon(n.type)}
                        <span>{n.title}</span>
                      </p>
                      <span className="text-[10px] opacity-60 shrink-0">
                        {formatTimeAgo(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-80">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
