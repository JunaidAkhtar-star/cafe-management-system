'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Bike,
  MapPin,
  Phone,
  CheckCircle2,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import {
  formatRoleLabel,
  getDefaultStaffRoute,
  isStaffRole,
} from '@/lib/staffPortal';
import { formatCurrency, getMinutesElapsed, ORDER_STATUS_META } from '@/lib/utils';
import { Order } from '@/types';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function StaffPortalPage() {
  const router = useRouter();
  const { user, initialized, login, logout } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const staffSignedIn = isStaffRole(user?.role);

  // Redirect non-delivery staff straight to their permitted working dashboard
  useEffect(() => {
    if (!initialized || !user) return;
    if (isStaffRole(user.role) && user.role !== 'delivery_partner') {
      router.replace(getDefaultStaffRoute(user.role));
    }
  }, [initialized, user, router]);

  async function handleStaffLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      if (!isStaffRole(signedInUser.role)) {
        await logout();
        toast.error(
          'Customer accounts cannot sign into the Staff Portal. Guests order directly from the main site.'
        );
        setSubmitting(false);
        return;
      }
      toast.success(`Welcome, ${signedInUser.name} (${formatRoleLabel(signedInUser.role)})`);
      const target = getDefaultStaffRoute(signedInUser.role);
      if (target !== '/staff') {
        router.replace(target);
      } else {
        setSubmitting(false);
      }
    } catch (err: any) {
      toast.error(err.message || 'Invalid staff email or password');
      setSubmitting(false);
    }
  }

  if (!initialized) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center space-y-3">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
        <p className="text-sm opacity-75">Checking staff session...</p>
      </div>
    );
  }

  if (staffSignedIn && user?.role !== 'delivery_partner') {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center space-y-3">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
        <p className="text-sm opacity-75">
          Opening your {formatRoleLabel(user?.role)} dashboard...
        </p>
      </div>
    );
  }

  if (user?.role === 'delivery_partner') {
    return <DeliveryPartnerDashboard userName={user.name} />;
  }

  // Default: direct Staff Login screen
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="glass-card rounded-3xl p-8 shadow-warm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white p-1 shadow-warm border border-caramel/30 overflow-hidden">
            <img
              src="/images/mootku-logo.png"
              alt="Mootku Cafe Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-espresso/10 dark:bg-caramel/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-espresso dark:text-gold">
            <ShieldCheck className="h-3.5 w-3.5 text-caramel" /> Staff Portal Only
          </div>
          <h1 className="font-serif text-3xl font-bold">Staff Sign In</h1>
          <p className="text-xs opacity-70">
            Sign in with your role credentials (Admin, Manager, Cashier, Waiter, Chef, or Delivery) to open your working dashboard.
          </p>
        </div>

        <form onSubmit={handleStaffLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold">Staff Email</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-caramel" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@mootkucafe.com"
                className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-caramel" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-10 pr-11 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 rounded-lg p-1 text-caramel hover:bg-caramel/15 transition"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In to Working Dashboard'}
          </Button>
        </form>
      </div>
    </div>
  );
}

function DeliveryPartnerDashboard({ userName }: { userName: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const [loading, setLoading] = useState(true);

  async function loadDeliveries() {
    setLoading(true);
    try {
      const res = await apiFetch<{ orders: Order[] }>('/orders?orderType=delivery&limit=50');
      setOrders(res.orders || []);
    } catch {
      toast.error('Could not load delivery queue');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDeliveries();
    const socket = getSocket();
    socket.emit('join:role', 'delivery_partner');
    const onRefresh = () => void loadDeliveries();
    socket.on('order:new', onRefresh);
    socket.on('order:status', onRefresh);
    return () => {
      socket.off('order:new', onRefresh);
      socket.off('order:status', onRefresh);
    };
  }, []);

  async function markDelivered(orderId: string) {
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      });
      toast.success('Delivery marked as completed!');
      void loadDeliveries();
    } catch (err: any) {
      toast.error(err.message || 'Could not update delivery status');
    }
  }

  const activeDeliveries = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const completedDeliveries = orders.filter((o) => o.status === 'completed');
  const shown = tab === 'active' ? activeDeliveries : completedDeliveries;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-caramel/15 text-caramel">
            <Bike className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">Delivery Dispatch Board</h1>
            <p className="text-xs opacity-70">
              Rider: {userName} • {activeDeliveries.length} active deliveries • Live kitchen sync
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-espresso/5 dark:bg-white/5 p-1 text-xs font-semibold">
            <button
              onClick={() => setTab('active')}
              className={`px-3 py-1.5 rounded-lg transition ${
                tab === 'active' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'opacity-70'
              }`}
            >
              Active ({activeDeliveries.length})
            </button>
            <button
              onClick={() => setTab('completed')}
              className={`px-3 py-1.5 rounded-lg transition ${
                tab === 'completed' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'opacity-70'
              }`}
            >
              Completed ({completedDeliveries.length})
            </button>
          </div>

          <Button size="sm" variant="outline" onClick={() => void loadDeliveries()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-44 rounded-3xl bg-caramel/10 animate-pulse" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-2">
          <Bike className="h-10 w-10 mx-auto text-caramel opacity-75" />
          <p className="font-serif text-xl font-bold">No {tab} delivery orders</p>
          <p className="text-xs opacity-70">New home-delivery orders appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shown.map((ord) => (
            <div key={ord._id} className="glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono font-bold text-base">{ord.orderNumber}</p>
                  <p className="text-sm font-semibold">{ord.customerName}</p>
                </div>
                <Badge variant={ord.status === 'ready' ? 'green' : ord.status === 'completed' ? 'default' : 'gold'}>
                  {ORDER_STATUS_META[ord.status]?.label || ord.status}
                </Badge>
              </div>

              {ord.deliveryAddress && (
                <div className="rounded-2xl bg-caramel/10 p-3 text-xs space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-caramel shrink-0" />
                    {ord.deliveryAddress.street}
                    {ord.deliveryAddress.landmark ? `, Near ${ord.deliveryAddress.landmark}` : ''}
                  </p>
                  <p className="opacity-75 pl-5">
                    {ord.deliveryAddress.city} – {ord.deliveryAddress.pincode}
                  </p>
                </div>
              )}

              <div className="text-xs space-y-1 border-y border-caramel/15 py-2">
                {ord.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.quantity}x {it.name}</span>
                    <span>{formatCurrency(it.itemTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 opacity-75">
                  <Clock className="h-3.5 w-3.5" /> {getMinutesElapsed(ord.placedAt)}m ago
                </span>
                <span className="font-bold text-sm">
                  {formatCurrency(ord.totalAmount)} • {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {ord.customerPhone && (
                  <a
                    href={`tel:${ord.customerPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-caramel/30 px-3 py-2 text-xs font-semibold hover:bg-caramel/10"
                  >
                    <Phone className="h-3.5 w-3.5 text-caramel" /> Call Guest ({ord.customerPhone})
                  </a>
                )}
                {ord.status === 'ready' && (
                  <Button size="sm" variant="forest" onClick={() => void markDelivered(ord._id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Delivered
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
