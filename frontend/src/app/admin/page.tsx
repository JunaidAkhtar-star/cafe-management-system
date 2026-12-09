'use client';

import { useEffect, useState } from 'react';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { formatCurrency, ORDER_STATUS_META } from '@/lib/utils';
import { Order } from '@/types';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';

export default function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  async function loadData() {
    try {
      const [anaRes, ordRes] = await Promise.all([
        apiFetch('/analytics/dashboard?range=30d'),
        apiFetch<{ orders: Order[] }>('/orders?limit=12'),
      ]);
      setAnalytics(anaRes);
      setRecentOrders(ordRes.orders);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void loadData();
    const socket = getSocket();
    socket.emit('join:role', 'manager');
    const refresh = () => void loadData();
    socket.on('order:new', refresh);
    socket.on('order:status', refresh);
    return () => {
      socket.off('order:new', refresh);
      socket.off('order:status', refresh);
    };
  }, []);

  async function handleStatusChange(orderId: string, status: string) {
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Order status updated to ${status}`);
      void loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  const s = analytics?.summary || {};

  return (
    <AdminShell
      title="Executive Café Overview"
      subtitle="Real-time revenue, live kitchen queue, table occupancy & inventory alerts"
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: '30-Day Revenue',
            value: formatCurrency(s.totalRevenue || 0),
            sub: `Avg Order ${formatCurrency(s.avgOrderValue || 0)}`,
            icon: IndianRupee,
            color: 'bg-espresso text-cream',
          },
          {
            label: 'Total Orders',
            value: s.totalOrders ?? 0,
            sub: `${s.activeOrdersCount ?? 0} currently active`,
            icon: ShoppingBag,
            color: 'bg-caramel text-white',
          },
          {
            label: 'Tables Occupied',
            value: `${s.occupiedTablesCount ?? 0} / ${s.totalTablesCount ?? 0}`,
            sub: `${s.pendingReservations ?? 0} active reservations`,
            icon: Users,
            color: 'bg-forest text-white',
          },
          {
            label: 'Low Stock Alerts',
            value: s.lowStockCount ?? 0,
            sub: `Retention ${s.retentionRate ?? 0}%`,
            icon: AlertTriangle,
            color: 'bg-amber-600 text-white',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card rounded-3xl p-5 shadow-warm flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${kpi.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs opacity-70 font-medium">{kpi.label}</p>
                <p className="font-serif text-2xl font-bold">{kpi.value}</p>
                <p className="text-[11px] text-caramel font-semibold">{kpi.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 min-w-0 glass-card rounded-3xl p-4 sm:p-5 shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-caramel" /> Daily Revenue Trend
            </h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.charts?.dailySales || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C08A5A" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#C08A5A" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#4B2E2A" fill="url(#revGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 glass-card rounded-3xl p-4 sm:p-5 shadow-warm space-y-4">
          <h2 className="font-serif text-xl font-bold">Revenue by Category</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(analytics?.charts?.categoryRevenue || []).slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#2F4F3A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Orders Table & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 min-w-0 glass-card rounded-3xl p-4 sm:p-5 space-y-4">
          <h2 className="font-serif text-xl font-bold">Live Order Stream</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead>
                <tr className="border-b border-caramel/20 text-left opacity-70">
                  <th className="py-2">Order</th>
                  <th>Customer / Table</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-caramel/10">
                {recentOrders.map((ord) => (
                  <tr key={ord._id}>
                    <td className="py-2.5 font-bold">{ord.orderNumber}</td>
                    <td>
                      {ord.customerName} {ord.tableNumber ? `(${ord.tableNumber})` : ''}
                    </td>
                    <td className="font-semibold">{formatCurrency(ord.totalAmount)}</td>
                    <td>
                      <Badge variant="gold">{ORDER_STATUS_META[ord.status]?.label || ord.status}</Badge>
                    </td>
                    <td>
                      <select
                        value={ord.status}
                        onChange={(e) => void handleStatusChange(ord._id, e.target.value)}
                        className="rounded-lg border border-caramel/30 bg-white dark:bg-espresso-900 px-2 py-1"
                      >
                        {['placed', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-serif text-xl font-bold">Low Stock Watchlist</h2>
          {analytics?.lowStockItems?.length ? (
            analytics.lowStockItems.map((inv: any) => (
              <div
                key={inv._id}
                className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs"
              >
                <div>
                  <p className="font-bold">{inv.name}</p>
                  <p className="opacity-70">Threshold: {inv.lowStockThreshold} {inv.unit}</p>
                </div>
                <Badge variant="danger">{inv.quantity} {inv.unit}</Badge>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs opacity-70 flex flex-col items-center gap-2">
              <CheckCircle2 className="h-8 w-8 text-forest" />
              All ingredients are well-stocked!
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
