'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, CheckCircle2, Clock, ChefHat, Bell, Download } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Order } from '@/types';
import { formatCurrency, ORDER_STATUS_META } from '@/lib/utils';
import { InvoiceReceiptModal } from '@/components/pos/InvoiceReceiptModal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const STEPS = ['placed', 'confirmed', 'preparing', 'ready', 'served', 'completed'];

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('order') || '';

  const [query, setQuery] = useState(initialOrder);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);

  async function fetchOrder(orderRef: string) {
    if (!orderRef.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ order: Order }>(`/orders/${encodeURIComponent(orderRef.trim())}`);
      setOrder(res.order);
    } catch (err: any) {
      setOrder(null);
      setError(err.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialOrder) {
      void fetchOrder(initialOrder);
    }
  }, [initialOrder]);

  useEffect(() => {
    if (!order) return;
    const socket = getSocket();
    socket.emit('join:order', order._id);

    const onUpdate = (payload: { orderId: string; order?: Order }) => {
      if (payload.orderId === order._id && payload.order) {
        setOrder(payload.order);
      }
    };

    socket.on('order:status', onUpdate);
    socket.on('kitchen:item_updated', onUpdate);
    socket.on('order:payment', onUpdate);

    return () => {
      socket.off('order:status', onUpdate);
      socket.off('kitchen:item_updated', onUpdate);
      socket.off('order:payment', onUpdate);
    };
  }, [order?._id]);

  const currentStep = order ? ORDER_STATUS_META[order.status]?.step || 1 : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center space-y-2">
        <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
          Real-Time Kitchen Sync
        </span>
        <h1 className="font-serif text-4xl font-bold">Track Your Live Order</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void fetchOrder(query);
        }}
        className="glass-card rounded-2xl p-3 flex gap-2 shadow-warm"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-caramel" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Order Number (e.g. BNB-261209-1234)"
            className="w-full rounded-xl bg-white dark:bg-espresso-900 pl-10 pr-4 py-2.5 text-sm border border-caramel/25"
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Track'}
        </Button>
      </form>

      {error && (
        <div className="rounded-2xl bg-red-100 dark:bg-red-900/30 p-4 text-center text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {order && (
        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-8 shadow-warm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-caramel/20 pb-5">
            <div>
              <p className="text-xs text-caramel font-semibold uppercase tracking-wider">
                {order.kotNumber} • {order.orderType.replace('_', ' ')}
                {order.tableNumber ? ` • Table ${order.tableNumber}` : ''}
              </p>
              <h2 className="font-serif text-2xl font-bold mt-1">{order.orderNumber}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={order.status === 'cancelled' ? 'danger' : 'gold'}>
                {ORDER_STATUS_META[order.status]?.label || order.status}
              </Badge>
              <Button size="sm" variant="outline" onClick={() => setShowInvoice(true)}>
                <Download className="h-3.5 w-3.5" /> Invoice &amp; Receipt
              </Button>
            </div>
          </div>

          {/* Stepper */}
          {order.status !== 'cancelled' && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {STEPS.map((step, idx) => {
                const active = currentStep >= idx + 1;
                return (
                  <div key={step} className="text-center space-y-2">
                    <div
                      className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                        active
                          ? 'bg-forest border-forest text-white shadow-md'
                          : 'border-caramel/30 opacity-40'
                      }`}
                    >
                      {step === 'preparing' ? (
                        <ChefHat className="h-4 w-4" />
                      ) : step === 'ready' ? (
                        <Bell className="h-4 w-4" />
                      ) : step === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                    </div>
                    <p className={`text-xs font-semibold capitalize ${active ? '' : 'opacity-45'}`}>
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Line Items */}
          <div className="space-y-3">
            <h3 className="font-serif text-lg font-bold">Items Ordered</h3>
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-2xl border border-caramel/20 p-3.5"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {item.quantity}x {item.name}
                  </p>
                  <p className="text-xs opacity-65">
                    Station: {item.kitchenStation} • Item status: <strong className="capitalize">{item.itemStatus}</strong>
                  </p>
                </div>
                <span className="font-bold text-sm">{formatCurrency(item.itemTotal)}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between border-t border-caramel/20 pt-4 text-sm">
            <span>
              Payment: <strong className="uppercase">{order.paymentMethod}</strong> ({order.paymentStatus})
            </span>
            <span className="text-xl font-bold text-espresso dark:text-gold">
              Total: {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>
      )}

      {order && showInvoice && (
        <InvoiceReceiptModal
          order={order}
          initialMode="invoice"
          onClose={() => setShowInvoice(false)}
        />
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center">Loading tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
