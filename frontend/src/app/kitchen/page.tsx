'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChefHat, Clock, Volume2, VolumeX, CheckCircle2, Flame, Printer, RefreshCw, Boxes } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Order } from '@/types';
import { getMinutesElapsed } from '@/lib/utils';
import { downloadKOTPDF } from '@/lib/pdf';
import { useAuthStore } from '@/store/useAuthStore';
import { useThemeStore } from '@/store/useThemeStore';
import { formatRoleLabel, getDefaultStaffRoute, isStaffRole } from '@/lib/staffPortal';
import { KitchenInventoryPanel } from '@/components/kitchen/KitchenInventoryPanel';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export default function KitchenDisplayPage() {
  const router = useRouter();
  const { user, initialized } = useAuthStore();
  const { soundFx, toggleSoundFx } = useThemeStore();
  const [activeView, setActiveView] = useState<'tickets' | 'inventory'>('tickets');
  const [inventoryCount, setInventoryCount] = useState<number | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [station, setStation] = useState('all');
  const [assignedOnly, setAssignedOnly] = useState(false);
  const [, setTick] = useState(0);

  const loadBoard = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (station !== 'all') params.set('station', station);
      if (assignedOnly) params.set('assignedOnly', 'true');
      const res = await apiFetch<{ orders: Order[] }>(`/kitchen/board?${params.toString()}`);
      setOrders(res.orders || []);
    } catch (err: any) {
      if (user && ['super_admin', 'manager', 'kitchen'].includes(user.role)) {
        toast.error(err?.message || 'Could not load kitchen tickets');
      }
    }
  }, [station, assignedOnly, user]);

  useEffect(() => {
    if (initialized && user && ['super_admin', 'manager', 'kitchen'].includes(user.role)) {
      void loadBoard();
    }
  }, [initialized, user?.id, user?.role, loadBoard]);

  // Live waiting-time timer refresh every 30s + reliable 10s fallback poll
  useEffect(() => {
    const tickInterval = setInterval(() => setTick((t) => t + 1), 30000);
    const syncInterval = setInterval(() => {
      if (initialized && user && ['super_admin', 'manager', 'kitchen'].includes(user.role)) {
        void loadBoard();
      }
    }, 10000);
    return () => {
      clearInterval(tickInterval);
      clearInterval(syncInterval);
    };
  }, [initialized, user?.id, user?.role, loadBoard]);

  useEffect(() => {
    if (!initialized || !user || !['super_admin', 'manager', 'kitchen'].includes(user.role)) return;
    const socket = getSocket();
    const joinKitchen = () => socket.emit('join:kitchen');
    joinKitchen();

    const handleNew = (payload: { order?: Order }) => {
      if (soundFx) playChime();
      toast.info(`New Kitchen Ticket: ${payload.order?.kotNumber || payload.order?.orderNumber || ''}`);
      void loadBoard();
    };

    const handleUpdate = () => {
      void loadBoard();
    };

    socket.on('connect', joinKitchen);
    socket.on('order:new', handleNew);
    socket.on('order:status', handleUpdate);
    socket.on('kitchen:item_updated', handleUpdate);

    return () => {
      socket.off('connect', joinKitchen);
      socket.off('order:new', handleNew);
      socket.off('order:status', handleUpdate);
      socket.off('kitchen:item_updated', handleUpdate);
    };
  }, [initialized, user?.id, user?.role, soundFx, loadBoard]);

  useEffect(() => {
    if (initialized && (!user || !isStaffRole(user.role))) {
      router.replace('/staff');
    }
  }, [initialized, user, router]);

  if (!initialized || !user || !isStaffRole(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
        <h1 className="font-serif text-2xl font-bold">Kitchen Staff Access Required</h1>
        <p className="text-sm opacity-75">Redirecting to Staff Sign In...</p>
        <Link href="/staff"><Button>Go to Staff Sign In</Button></Link>
      </div>
    );
  }

  if (!['super_admin', 'manager', 'kitchen'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">Kitchen KDS Restricted</h1>
        <p className="text-sm opacity-75">
          Signed in as <strong>{formatRoleLabel(user.role)}</strong>. Kitchen Display is restricted to Kitchen, Manager, and Admin roles.
        </p>
        <Link href={getDefaultStaffRoute(user.role)}>
          <Button>Open My Working Dashboard</Button>
        </Link>
      </div>
    );
  }

  async function updateOrderStatus(orderId: string, status: string) {
    const prev = orders;
    setOrders((cur) =>
      ['completed', 'cancelled', 'served'].includes(status)
        ? cur.filter((o) => o._id !== orderId)
        : cur.map((o) => (o._id === orderId ? { ...o, status: status as Order['status'] } : o))
    );
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Order marked ${status}`);
    } catch (err: any) {
      setOrders(prev);
      toast.error(err.message);
    }
  }

  async function cycleItemStatus(orderId: string, itemIdx: number, current: string) {
    const next = (current === 'pending' ? 'preparing' : current === 'preparing' ? 'ready' : 'pending') as
      | 'pending'
      | 'preparing'
      | 'ready';
    const prev = orders;
    setOrders((cur) =>
      cur.map((o) =>
        o._id === orderId
          ? {
              ...o,
              items: o.items.map((it, idx) => (idx === itemIdx ? { ...it, itemStatus: next } : it)),
            }
          : o
      )
    );
    try {
      await apiFetch(`/kitchen/orders/${orderId}/items/${itemIdx}`, {
        method: 'PATCH',
        body: JSON.stringify({ itemStatus: next }),
      });
    } catch (err: any) {
      setOrders(prev);
      toast.error(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-white">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">Kitchen Display System (KDS)</h1>
            <p className="text-xs opacity-70">Live Socket.IO Order Board • {orders.length} active tickets</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveView('tickets')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeView === 'tickets'
                ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                : 'glass-card'
            }`}
          >
            Order Tickets ({orders.length})
          </button>
          <button
            onClick={() => setActiveView('inventory')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeView === 'inventory'
                ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                : 'glass-card'
            }`}
          >
            <Boxes className="h-3.5 w-3.5" /> Kitchen Inventory{inventoryCount !== null ? ` (${inventoryCount})` : ''}
          </button>
        </div>
      </div>

      {activeView === 'inventory' ? (
        <KitchenInventoryPanel onCountChange={(c) => setInventoryCount(c)} />
      ) : (
      <>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
        {['all', 'Barista', 'Hot Kitchen', 'Bakery', 'Cold Bar'].map((st) => (
          <button
            key={st}
            onClick={() => setStation(st)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              station === st ? 'bg-espresso text-cream' : 'glass-card'
            }`}
          >
            {st === 'all' ? 'All Stations' : st}
          </button>
        ))}

        <label className="shrink-0 whitespace-nowrap glass-card rounded-xl px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={assignedOnly}
            onChange={(e) => setAssignedOnly(e.target.checked)}
          />
          My Assigned
        </label>

        <button
          onClick={() => void loadBoard()}
          className="shrink-0 glass-card rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 text-caramel hover:bg-caramel/10"
          title="Refresh Kitchen Board"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>

        <button
          onClick={toggleSoundFx}
          className="shrink-0 glass-card rounded-xl p-2 text-caramel"
          title="Toggle new order chime"
        >
          {soundFx ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="glass-card rounded-3xl p-16 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-12 w-12 text-forest" />
          <h2 className="font-serif text-2xl font-bold">All Caught Up!</h2>
          <p className="text-sm opacity-70">No pending tickets on the kitchen board right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {orders.map((ord) => {
            const elapsed = getMinutesElapsed(ord.placedAt);
            const urgent = elapsed >= 18;
            const warning = elapsed >= 10 && elapsed < 18;

            return (
              <div
                key={ord._id}
                className={`glass-card rounded-3xl overflow-hidden shadow-warm border-2 flex flex-col justify-between ${
                  ord.status === 'ready'
                    ? 'border-forest'
                    : urgent
                    ? 'border-red-500'
                    : warning
                    ? 'border-amber-500'
                    : 'border-caramel/30'
                }`}
              >
                <div>
                  {/* Ticket Header */}
                  <div
                    className={`px-4 py-3 flex items-center justify-between text-white ${
                      ord.status === 'ready'
                        ? 'bg-forest'
                        : ord.status === 'preparing'
                        ? 'bg-caramel-600'
                        : 'bg-espresso'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-sm">{ord.kotNumber} • {ord.orderType.replace('_', ' ').toUpperCase()}</p>
                      <p className="text-[11px] opacity-85">
                        {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.customerName} • {ord.orderNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-bold">
                        <Clock className="h-3 w-3" /> {elapsed}m
                      </span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="p-4 space-y-2.5">
                    {ord.items.map((it, idx) => (
                      <button
                        key={idx}
                        onClick={() => void cycleItemStatus(ord._id, idx, it.itemStatus)}
                        className={`w-full text-left rounded-2xl border p-3 transition ${
                          it.itemStatus === 'ready'
                            ? 'bg-forest/15 border-forest/40 line-through opacity-75'
                            : it.itemStatus === 'preparing'
                            ? 'bg-amber-500/10 border-amber-500/40'
                            : 'border-caramel/20 hover:bg-caramel/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">
                            {it.quantity}× {it.name}
                          </span>
                          <Badge variant={it.itemStatus === 'ready' ? 'green' : 'gold'}>
                            {it.itemStatus}
                          </Badge>
                        </div>
                        {(it.selectedVariants.length > 0 || it.selectedAddOns.length > 0) && (
                          <p className="text-xs opacity-75 mt-1">
                            {[...it.selectedVariants.map((v) => v.label), ...it.selectedAddOns.map((a) => `+${a.name}`)].join(' • ')}
                          </p>
                        )}
                        {it.notes && (
                          <p className="text-xs font-semibold text-orange-600 mt-1">
                            Note: {it.notes}
                          </p>
                        )}
                      </button>
                    ))}
                    {ord.notes && (
                      <div className="rounded-xl bg-amber-100 dark:bg-amber-900/30 p-2.5 text-xs font-medium text-amber-900 dark:text-amber-200">
                        Order Note: {ord.notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 pt-0 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => downloadKOTPDF(ord)}>
                    <Printer className="h-3.5 w-3.5" />
                  </Button>
                  {['placed', 'confirmed'].includes(ord.status) && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={() => void updateOrderStatus(ord._id, 'preparing')}
                    >
                      <Flame className="h-3.5 w-3.5" /> Start Preparing
                    </Button>
                  )}
                  {ord.status !== 'ready' && (
                    <Button
                      size="sm"
                      variant="forest"
                      className="flex-1"
                      onClick={() => void updateOrderStatus(ord._id, 'ready')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Ready
                    </Button>
                  )}
                  {ord.status === 'ready' && (
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => void updateOrderStatus(ord._id, 'served')}
                    >
                      Mark Served
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
}
