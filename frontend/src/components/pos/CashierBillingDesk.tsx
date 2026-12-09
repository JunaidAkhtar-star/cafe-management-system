'use client';

import { useState } from 'react';
import {
  Search,
  IndianRupee,
  Clock,
  CheckCircle2,
  FileText,
  Printer,
  XCircle,
  Banknote,
  QrCode,
  CreditCard,
  Split,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { Order } from '@/types';
import { formatCurrency, ORDER_STATUS_META } from '@/lib/utils';
import { downloadKOTPDF } from '@/lib/pdf';
import { formatRoleLabel } from '@/lib/staffPortal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type PayMethod = 'cash' | 'upi' | 'card' | 'wallet' | 'split';

export function CashierBillingDesk({
  userName,
  userRole,
  orders,
  onOrderUpdated,
  onOpenInvoice,
  onRefund,
}: {
  userName: string;
  userRole: string;
  orders: Order[];
  onOrderUpdated: (updated: Order) => void;
  onOpenInvoice: (order: Order) => void;
  onRefund: (orderId: string) => void;
}) {
  const [filter, setFilter] = useState<'pending' | 'paid' | 'all' | 'refunded'>('pending');
  const [search, setSearch] = useState('');
  const [methods, setMethods] = useState<Record<string, PayMethod>>({});
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const pendingOrders = orders.filter(
    (o) => o.paymentStatus !== 'paid' && o.paymentStatus !== 'refunded' && o.status !== 'cancelled'
  );
  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const refundedOrders = orders.filter(
    (o) => o.paymentStatus === 'refunded' || o.status === 'cancelled'
  );

  const pendingAmount = pendingOrders.reduce((s, o) => s + o.totalAmount, 0);
  const paidAmount = paidOrders.reduce((s, o) => s + o.totalAmount, 0);

  const filtered = orders.filter((ord) => {
    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'pending'
          ? ord.paymentStatus !== 'paid' && ord.paymentStatus !== 'refunded' && ord.status !== 'cancelled'
          : filter === 'paid'
            ? ord.paymentStatus === 'paid'
            : ord.paymentStatus === 'refunded' || ord.status === 'cancelled';

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ord.orderNumber.toLowerCase().includes(q) ||
      ord.customerName.toLowerCase().includes(q) ||
      (ord.tableNumber || '').toLowerCase().includes(q);

    return matchesFilter && matchesSearch;
  });

  async function handleCollectPayment(ord: Order, markCompleted: boolean) {
    const paymentMethod = methods[ord._id] || 'upi';
    const transactionRef = refs[ord._id]?.trim() || undefined;
    setSettlingId(ord._id);
    try {
      const res = await apiFetch<{ order: Order }>(`/orders/${ord._id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod, transactionRef, markCompleted }),
      });
      onOrderUpdated(res.order);
      toast.success(
        markCompleted
          ? `${ord.orderNumber} paid (${paymentMethod.toUpperCase()}) & completed!`
          : `Payment collected for ${ord.orderNumber} (${paymentMethod.toUpperCase()})`
      );
      onOpenInvoice(res.order);
    } catch (err: any) {
      toast.error(err.message || 'Could not settle payment');
    } finally {
      setSettlingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 space-y-5">
      {/* Cashier Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">Cashier Billing &amp; Payment Desk</h1>
          <p className="text-xs opacity-70">
            Staff: {userName} ({formatRoleLabel(userRole)}) • Payment collection, GST invoices &amp; refunds
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-caramel" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, Table (T1), or Guest..."
            className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-10 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Cashier KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold opacity-70">Pending Payment Bills</p>
            <p className="font-serif text-2xl font-bold text-amber-700 dark:text-amber-300 mt-0.5">
              {formatCurrency(pendingAmount)}
            </p>
            <p className="text-[11px] opacity-65">{pendingOrders.length} active unpaid bills</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600">
            <Clock className="h-5 w-5" />
          </span>
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold opacity-70">Collected / Paid Bills</p>
            <p className="font-serif text-2xl font-bold text-forest dark:text-emerald-300 mt-0.5">
              {formatCurrency(paidAmount)}
            </p>
            <p className="text-[11px] opacity-65">{paidOrders.length} settled invoices</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest/15 text-forest dark:text-emerald-300">
            <IndianRupee className="h-5 w-5" />
          </span>
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold opacity-70">Cancelled / Refunded</p>
            <p className="font-serif text-2xl font-bold text-red-600 mt-0.5">
              {refundedOrders.length} Orders
            </p>
            <p className="text-[11px] opacity-65">Refund audit tracked automatically</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/10 text-red-600">
            <XCircle className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pending', label: `Pending Payment (${pendingOrders.length})` },
          { id: 'paid', label: `Paid Bills (${paidOrders.length})` },
          { id: 'all', label: `All Bills (${orders.length})` },
          { id: 'refunded', label: `Refunded / Cancelled (${refundedOrders.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id as any)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              filter === t.id
                ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                : 'glass-card'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Billing Queue Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center space-y-2">
          <CheckCircle2 className="mx-auto h-10 w-10 text-forest" />
          <p className="font-serif text-xl font-bold">No bills in this view</p>
          <p className="text-xs opacity-70">Orders booked by waiters appear here automatically for billing &amp; receipts.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((ord) => {
            const isPaid = ord.paymentStatus === 'paid';
            const isCancelled = ord.status === 'cancelled' || ord.paymentStatus === 'refunded';
            const chosenMethod = methods[ord._id] || 'upi';

            return (
              <div key={ord._id} className="glass-card rounded-3xl p-5 space-y-3.5 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-base">
                        {ord.orderNumber} <span className="text-xs text-caramel">({ord.kotNumber})</span>
                      </p>
                      <p className="text-xs opacity-75">
                        {ord.customerName} • {ord.orderType.replace('_', ' ').toUpperCase()}
                        {ord.tableNumber ? ` • ${ord.tableNumber}` : ''}
                      </p>
                      {ord.waiterName && (
                        <p className="text-[11px] opacity-60">Waiter: {ord.waiterName}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={isPaid ? 'green' : isCancelled ? 'danger' : 'gold'}>
                        {ord.paymentStatus.toUpperCase()}
                      </Badge>
                      <span className="text-[10px] font-semibold opacity-65">
                        {ORDER_STATUS_META[ord.status]?.label || ord.status}
                      </span>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="text-xs space-y-1 border-y border-caramel/15 py-2.5 max-h-36 overflow-y-auto">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span className="truncate">{it.quantity}× {it.name}</span>
                        <span className="font-semibold shrink-0">{formatCurrency(it.itemTotal)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between opacity-75">
                      <span>Subtotal + GST ({ord.taxRate}%)</span>
                      <span>{formatCurrency(ord.subtotal)} + {formatCurrency(ord.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold pt-0.5">
                      <span>Bill Amount</span>
                      <span className="text-espresso dark:text-gold">{formatCurrency(ord.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Collection for Unpaid Orders */}
                <div className="space-y-2.5 pt-1 border-t border-caramel/15">
                  {!isPaid && !isCancelled && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-1">
                        {[
                          { id: 'cash', label: 'Cash', icon: Banknote },
                          { id: 'upi', label: 'UPI', icon: QrCode },
                          { id: 'card', label: 'Card', icon: CreditCard },
                          { id: 'wallet', label: 'Wallet', icon: CreditCard },
                          { id: 'split', label: 'Split', icon: Split },
                        ].map((pm) => {
                          const Icon = pm.icon;
                          const active = chosenMethod === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setMethods((m) => ({ ...m, [ord._id]: pm.id as PayMethod }))}
                              className={`flex flex-col items-center gap-0.5 rounded-xl border py-1.5 text-[10px] font-semibold ${
                                active
                                  ? 'bg-espresso text-cream border-espresso dark:bg-caramel dark:text-espresso-950'
                                  : 'border-caramel/25 hover:bg-caramel/10'
                              }`}
                            >
                              <Icon className="h-3 w-3" />
                              {pm.label}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        value={refs[ord._id] || ''}
                        onChange={(e) => setRefs((r) => ({ ...r, [ord._id]: e.target.value }))}
                        placeholder="UPI Ref / Card Last 4 digits (optional)"
                        className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-1.5 text-xs"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="forest"
                          disabled={settlingId === ord._id}
                          onClick={() => void handleCollectPayment(ord, false)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Collect Payment
                        </Button>
                        <Button
                          size="sm"
                          disabled={settlingId === ord._id}
                          onClick={() => void handleCollectPayment(ord, true)}
                        >
                          Pay &amp; Complete
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => onOpenInvoice(ord)}>
                      <FileText className="h-3.5 w-3.5" /> Invoice / Receipt
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => downloadKOTPDF(ord)}>
                      <Printer className="h-3.5 w-3.5" /> KOT
                    </Button>
                    {!isCancelled && (
                      <Button size="sm" variant="danger" onClick={() => onRefund(ord._id)}>
                        <XCircle className="h-3.5 w-3.5" /> Cancel / Refund
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
