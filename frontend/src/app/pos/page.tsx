'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  FileText,
  WifiOff,
  RefreshCw,
  CreditCard,
  Banknote,
  QrCode,
  Split,
  RotateCcw,
  XCircle,
  CheckCircle2,
  Copy,
  X,
  CalendarClock,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { CafeTable, MenuCategory, MenuItem, Order, Reservation, TableStatus } from '@/types';
import { formatCurrency, ORDER_STATUS_META } from '@/lib/utils';
import { downloadKOTPDF } from '@/lib/pdf';
import { InvoiceReceiptModal } from '@/components/pos/InvoiceReceiptModal';
import { TableQrCard } from '@/components/pos/TableQrCard';
import { CashierBillingDesk } from '@/components/pos/CashierBillingDesk';
import { useAuthStore } from '@/store/useAuthStore';
import { useMenuStore } from '@/store/useMenuStore';
import { formatRoleLabel, getDefaultStaffRoute, isStaffRole } from '@/lib/staffPortal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface PosLine {
  key: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  selectedVariants: { group: string; label: string; priceDelta: number }[];
  selectedAddOns: { name: string; price: number }[];
  notes: string;
}

export default function PosPage() {
  const router = useRouter();
  const { user, initialized } = useAuthStore();
  const {
    categories: cachedCats,
    items: cachedItems,
    tables: cachedTables,
    fetchAll: fetchMenuCache,
  } = useMenuStore();
  const [tab, setTab] = useState<'register' | 'table_qr' | 'reservations' | 'active_orders'>('register');
  const [qrScan, setQrScan] = useState('');
  const [mobilePane, setMobilePane] = useState<'menu' | 'bill'>('menu');
  const [categories, setCategories] = useState<MenuCategory[]>(cachedCats);
  const [items, setItems] = useState<MenuItem[]>(cachedItems.filter((i) => i.isAvailable));
  const [tables, setTables] = useState<CafeTable[]>(cachedTables);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosLine[]>([]);
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'delivery' | 'qr_order'>('dine_in');
  const [tableNumber, setTableNumber] = useState('T1');
  const [waiterId, setWaiterId] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const [customerName, setCustomerName] = useState('Walk-in Guest');
  const [notes, setNotes] = useState('');
  const [manualDiscount, setManualDiscount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [includeServiceCharge, setIncludeServiceCharge] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'upi' | 'wallet' | 'razorpay' | 'split'>('upi');
  const [splitCash, setSplitCash] = useState(0);
  const [splitUpi, setSplitUpi] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);
  const [lastBookedOrder, setLastBookedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bnb_pos_offline_queue');
      if (saved) setOfflineQueue(JSON.parse(saved));
      const params = new URLSearchParams(window.location.search);
      const scannedTable = params.get('table');
      if (scannedTable) {
        setTableNumber(scannedTable.toUpperCase());
        setOrderType('qr_order');
      }
      const reqTab = params.get('tab');
      if (reqTab === 'reservations' || reqTab === 'table_qr' || reqTab === 'active_orders') {
        setTab(reqTab);
      }
    }

    async function load() {
      try {
        const [, orderRes, staffRes, resRes] = await Promise.all([
          fetchMenuCache(),
          apiFetch<{ orders: Order[] }>('/orders?limit=40'),
          apiFetch<{ staff: any[] }>('/staff').catch(() => ({ staff: [] })),
          apiFetch<{ reservations: Reservation[] }>('/reservations').catch(() => ({ reservations: [] })),
        ]);
        const fresh = useMenuStore.getState();
        setCategories(fresh.categories);
        setItems(fresh.items.filter((i) => i.isAvailable));
        setTables(fresh.tables);
        setOrders(orderRes.orders);
        setStaffList(staffRes.staff.filter((s) => ['waiter', 'manager', 'cashier'].includes(s.role)));
        setReservations(resRes.reservations || []);
      } catch {
        toast.error('POS could not reach backend. Offline queue ready.');
      }
    }
    void load();
  }, [fetchMenuCache]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join:pos');
    const onNewOrUpdate = (payload: { order?: Order }) => {
      if (!payload.order) return;
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === payload.order!._id);
        return exists
          ? prev.map((o) => (o._id === payload.order!._id ? payload.order! : o))
          : [payload.order!, ...prev];
      });
    };
    socket.on('order:new', onNewOrUpdate);
    socket.on('order:status', onNewOrUpdate);
    socket.on('order:payment', onNewOrUpdate);
    const onTableUpdated = async () => {
      try {
        const tRes = await apiFetch<{ tables: CafeTable[] }>('/tables');
        setTables(tRes.tables);
      } catch {
        // Ignore
      }
    };
    const onReservationSync = async () => {
      try {
        const rRes = await apiFetch<{ reservations: Reservation[] }>('/reservations');
        setReservations(rRes.reservations || []);
      } catch {
        // Ignore
      }
    };
    socket.on('table:updated', onTableUpdated);
    socket.on('reservation:new', onReservationSync);
    socket.on('reservation:updated', onReservationSync);
    return () => {
      socket.off('order:new', onNewOrUpdate);
      socket.off('order:status', onNewOrUpdate);
      socket.off('order:payment', onNewOrUpdate);
      socket.off('table:updated', onTableUpdated);
      socket.off('reservation:new', onReservationSync);
      socket.off('reservation:updated', onReservationSync);
    };
  }, []);

  useEffect(() => {
    if (initialized && (!user || !isStaffRole(user.role))) {
      router.replace('/staff');
    }
  }, [initialized, user, router]);

  if (!initialized || !user || !isStaffRole(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
        <h1 className="font-serif text-2xl font-bold">Staff Sign In Required</h1>
        <p className="text-sm opacity-75">Redirecting to Staff Sign In...</p>
        <Link href="/staff"><Button>Go to Staff Sign In</Button></Link>
      </div>
    );
  }

  if (!['super_admin', 'manager', 'cashier', 'waiter'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">POS Access Restricted</h1>
        <p className="text-sm opacity-75">
          Signed in as <strong>{formatRoleLabel(user.role)}</strong>. POS &amp; table billing is restricted to Cashier, Waiter, Manager, and Admin roles.
        </p>
        <Link href={getDefaultStaffRoute(user.role)}>
          <Button>Open My Working Dashboard</Button>
        </Link>
      </div>
    );
  }

  async function handleRefund(orderId: string) {
    try {
      const res = await apiFetch<{ order: Order }>(`/orders/${orderId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Refunded at billing desk' }),
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      toast.success('Order cancelled and refunded');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  // Cashier sees ONLY the Cashier Billing & Payment Desk (no dish ordering / Register / Table QR tabs)
  if (user.role === 'cashier') {
    return (
      <>
        <CashierBillingDesk
          userName={user.name}
          userRole={user.role}
          orders={orders}
          onOrderUpdated={(updated) =>
            setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)))
          }
          onOpenInvoice={(ord) => setPreviewOrder(ord)}
          onRefund={(orderId) => void handleRefund(orderId)}
        />
        {previewOrder && (
          <InvoiceReceiptModal
            order={previewOrder}
            initialMode="invoice"
            onClose={() => setPreviewOrder(null)}
          />
        )}
      </>
    );
  }

  const filteredItems = items.filter((i) => {
    const catOk = selectedCat === 'all' || i.categoryName === selectedCat;
    const searchOk = !search || i.name.toLowerCase().includes(search.toLowerCase());
    return catOk && searchOk;
  });

  function addLineToPos(
    item: MenuItem,
    selectedVariants: { group: string; label: string; priceDelta: number }[] = [],
    selectedAddOns: { name: string; price: number }[] = [],
    lineNote = ''
  ) {
    const base = item.discountPrice ?? item.price;
    const vSum = selectedVariants.reduce((s, v) => s + v.priceDelta, 0);
    const aSum = selectedAddOns.reduce((s, a) => s + a.price, 0);
    const unitPrice = base + vSum + aSum;
    const key = `${item._id}:${selectedVariants.map((v) => v.label).join('|')}:${selectedAddOns.map((a) => a.name).join('|')}`;

    setCart((prev) => {
      const existing = prev.find((p) => p.key === key);
      if (existing) {
        return prev.map((p) => (p.key === key ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item._id,
          name: item.name,
          unitPrice,
          quantity: 1,
          selectedVariants,
          selectedAddOns,
          notes: lineNote,
        },
      ];
    });
  }

  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const taxable = Math.max(0, subtotal - manualDiscount);
  const tax = Math.round(taxable * 0.05);
  const serviceCharge = includeServiceCharge && orderType === 'dine_in' ? Math.round(taxable * 0.05) : 0;
  const packaging = orderType === 'takeaway' || orderType === 'delivery' ? 20 : 0;
  const grandTotal = taxable + tax + serviceCharge + packaging;

  async function submitPosOrder(printMode: 'none' | 'kot' | 'invoice') {
    if (cart.length === 0) return toast.error('Add items to bill first.');

    const payload = {
      orderType,
      customerName: customerName.trim() || 'Walk-in Guest',
      tableNumber: orderType === 'dine_in' || orderType === 'qr_order' ? tableNumber : undefined,
      waiterId: waiterId || (user?.role === 'waiter' ? user.id : undefined),
      guestCount: Math.max(1, Math.round(Number(guestCount) || 1)),
      items: cart.map((c) => ({
        menuItemId: c.menuItemId,
        quantity: c.quantity,
        selectedVariants: c.selectedVariants,
        selectedAddOns: c.selectedAddOns,
        notes: c.notes,
      })),
      manualDiscount: Math.max(0, Number(manualDiscount) || 0),
      couponCode: couponCode || undefined,
      includeServiceCharge,
      paymentMethod,
      paymentStatus: (printMode === 'invoice' ? 'paid' : 'pending') as 'paid' | 'pending',
      splitPayments:
        paymentMethod === 'split'
          ? [
              { method: 'cash', amount: splitCash },
              { method: 'upi', amount: splitUpi },
            ]
          : undefined,
      notes,
    };

    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(`Order ${res.order.orderNumber} (${res.order.kotNumber}) sent to Kitchen!`);
      setLastBookedOrder(res.order);
      setOrders((prev) => [res.order, ...prev.filter((o) => o._id !== res.order._id)]);
      if (printMode === 'kot') downloadKOTPDF(res.order);
      if (printMode === 'invoice') setPreviewOrder(res.order);

      setCart([]);
      setManualDiscount(0);
      setCouponCode('');
      setNotes('');
    } catch (err: any) {
      const msg = String(err?.message || '');
      const isNetworkDown =
        msg.includes('Cannot connect to backend API') ||
        (typeof navigator !== 'undefined' && !navigator.onLine);
      if (isNetworkDown) {
        const queued = [...offlineQueue, { ...payload, queuedAt: new Date().toISOString() }];
        setOfflineQueue(queued);
        localStorage.setItem('bnb_pos_offline_queue', JSON.stringify(queued));
        setCart([]);
        toast.warning('Network unavailable — order saved to offline POS queue!');
      } else {
        toast.error(msg || 'Could not book order');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function syncOfflineOrders() {
    if (!offlineQueue.length) return;
    let synced = 0;
    const remaining = [];
    for (const q of offlineQueue) {
      try {
        await apiFetch('/orders', { method: 'POST', body: JSON.stringify(q) });
        synced++;
      } catch {
        remaining.push(q);
      }
    }
    setOfflineQueue(remaining);
    localStorage.setItem('bnb_pos_offline_queue', JSON.stringify(remaining));
    toast.success(`Synced ${synced} offline orders!`);
  }

  function handleReorder(ord: Order) {
    setCart(
      ord.items.map((i, idx) => ({
        key: `${i.menuItemId}-${idx}`,
        menuItemId: i.menuItemId,
        name: i.name,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        selectedVariants: i.selectedVariants,
        selectedAddOns: i.selectedAddOns,
        notes: i.notes || '',
      }))
    );
    setCustomerName(ord.customerName);
    if (ord.tableNumber) setTableNumber(ord.tableNumber);
    setTab('register');
    toast.success(`Loaded ${ord.orderNumber} into POS register`);
  }

  async function handleConfirmToKitchen(orderId: string) {
    try {
      await apiFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'confirmed' }),
      });
      toast.success('Order verified and sent to Kitchen Display!');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleRotateTablePin(tableId: string) {
    try {
      const res = await apiFetch<{ table: CafeTable }>(`/tables/${tableId}/rotate-pin`, {
        method: 'POST',
      });
      setTables((prev) => prev.map((t) => (t._id === tableId ? res.table : t)));
      toast.success(`New PIN & QR Code for ${res.table.tableNumber}: ${res.table.tablePin}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleTableStatusChange(tableId: string, status: TableStatus) {
    try {
      const res = await apiFetch<{ table: CafeTable }>(`/tables/${tableId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setTables((prev) => prev.map((t) => (t._id === tableId ? res.table : t)));
      toast.success(`Table ${res.table.tableNumber} marked ${status}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  function handleQrScanSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = qrScan.trim();
    if (!raw) return;
    const upper = raw.toUpperCase();
    let tableFromUrl = '';
    try {
      if (raw.includes('table=')) {
        const parsed = new URL(raw.startsWith('http') ? raw : `https://local${raw}`);
        tableFromUrl = (parsed.searchParams.get('table') || '').toUpperCase();
      }
    } catch {
      // Ignore malformed URL
    }

    const match = tables.find(
      (t) =>
        t.tableNumber.toUpperCase() === upper ||
        (tableFromUrl && t.tableNumber.toUpperCase() === tableFromUrl) ||
        `MOOTKU-${t.tableNumber.toUpperCase()}-${t.tablePin || '0000'}` === upper ||
        (t.tablePin && t.tablePin === upper)
    );
    if (!match) {
      toast.error(`No table matched QR "${raw}"`);
      return;
    }
    setTableNumber(match.tableNumber);
    setOrderType('qr_order');
    setTab('register');
    setQrScan('');
    toast.success(`Scanned Table QR ${match.tableNumber} (${match.name}) — tap dishes to book order`);
  }

  async function handleUpdateReservation(id: string, payload: Record<string, unknown>) {
    try {
      await apiFetch(`/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Reservation updated');
      const rRes = await apiFetch<{ reservations: Reservation[] }>('/reservations');
      setReservations(rRes.reservations || []);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">
            {user.role === 'waiter' ? 'Waiter & Table POS Dashboard' : 'POS Billing Terminal'}
          </h1>
          <p className="text-xs opacity-70">
            Staff: {user.name} ({formatRoleLabel(user.role)})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {offlineQueue.length > 0 && (
            <Button variant="secondary" size="sm" onClick={syncOfflineOrders}>
              <WifiOff className="h-3.5 w-3.5" /> Sync {offlineQueue.length} Offline
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          )}
          <button
            onClick={() => setTab('register')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'register' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'glass-card'
            }`}
          >
            New Order / Register
          </button>
          <button
            onClick={() => setTab('table_qr')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'table_qr' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'glass-card'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" /> Table QR Codes ({tables.length})
          </button>
          <button
            onClick={() => setTab('reservations')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'reservations' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'glass-card'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" /> Reservations ({reservations.filter((r) => r.status === 'pending').length})
          </button>
          <button
            onClick={() => setTab('active_orders')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === 'active_orders' ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950' : 'glass-card'
            }`}
          >
            Live Orders ({orders.length})
          </button>
        </div>
      </div>

      {/* Waiter / Cashier Generated Customer Tracking ID Banner */}
      {lastBookedOrder && (
        <div className="glass-card rounded-2xl border-2 border-forest bg-forest/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-forest dark:text-emerald-300">
              Order Booked — Give This Tracking ID to Customer
            </p>
            <p className="font-serif text-2xl font-bold tracking-wide mt-0.5">
              {lastBookedOrder.orderNumber}{' '}
              <span className="text-xs font-sans font-normal opacity-75">
                ({lastBookedOrder.kotNumber} • {lastBookedOrder.tableNumber || lastBookedOrder.orderType.replace('_', ' ')})
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="forest"
              onClick={() => {
                navigator.clipboard.writeText(lastBookedOrder.orderNumber);
                toast.success(`Copied Order ID: ${lastBookedOrder.orderNumber}`);
              }}
            >
              <Copy className="h-3.5 w-3.5" /> Copy Order ID
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const url = `${window.location.origin}/track?order=${lastBookedOrder.orderNumber}`;
                navigator.clipboard.writeText(url);
                toast.success('Copied live customer tracking link!');
              }}
            >
              Copy Track Link
            </Button>
            <button
              onClick={() => setLastBookedOrder(null)}
              className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
              aria-label="Dismiss tracking banner"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {tab === 'register' ? (
        <div className="space-y-4">
          {/* Mobile/Tablet Quick Switcher between Menu & Bill */}
          <div className="grid grid-cols-2 gap-2 lg:hidden">
            <button
              onClick={() => setMobilePane('menu')}
              className={`rounded-xl py-2.5 text-xs font-bold transition ${
                mobilePane === 'menu' ? 'bg-espresso text-cream' : 'glass-card'
              }`}
            >
              Menu Grid ({filteredItems.length})
            </button>
            <button
              onClick={() => setMobilePane('bill')}
              className={`rounded-xl py-2.5 text-xs font-bold transition ${
                mobilePane === 'bill' ? 'bg-caramel text-white' : 'glass-card'
              }`}
            >
              Current Bill ({cart.reduce((s, c) => s + c.quantity, 0)}) • {formatCurrency(grandTotal)}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Touch Menu Grid */}
            <div className={`lg:col-span-7 xl:col-span-8 min-w-0 space-y-4 ${mobilePane === 'bill' ? 'hidden lg:block' : ''}`}>
            <div className="glass-card rounded-2xl p-3 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-caramel" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Quick search item..."
                  className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedCat('all')}
                  className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${
                    selectedCat === 'all' ? 'bg-espresso text-cream' : 'bg-caramel/10'
                  }`}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c._id}
                    onClick={() => setSelectedCat(c.name)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${
                      selectedCat === c.name ? 'bg-espresso text-cream' : 'bg-caramel/10'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 lg:max-h-[72vh] overflow-y-auto pr-1">
              {filteredItems.map((item) => (
                <button
                  key={item._id}
                  onClick={() =>
                    item.variants?.length || item.addOns?.length
                      ? setCustomizingItem(item)
                      : addLineToPos(item)
                  }
                  className="glass-card rounded-2xl p-3 text-left hover:border-caramel active:scale-[0.98] transition flex flex-col justify-between"
                >
                  <div>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-24 w-full rounded-xl object-cover mb-2"
                    />
                    <p className="font-semibold text-sm leading-snug line-clamp-1">{item.name}</p>
                    <p className="text-[11px] opacity-65">{item.categoryName}</p>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-bold text-sm text-espresso dark:text-gold">
                      {formatCurrency(item.discountPrice ?? item.price)}
                    </span>
                    <span className="rounded-lg bg-espresso/10 dark:bg-caramel/20 p-1">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: POS Bill Panel */}
          <div className={`lg:col-span-5 xl:col-span-4 min-w-0 glass-card rounded-3xl p-4 sm:p-5 flex flex-col justify-between space-y-4 ${mobilePane === 'menu' ? 'hidden lg:flex' : ''}`}>
            <div className="space-y-3">
              {/* Order Mode */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'dine_in', label: 'Dine-In' },
                  { id: 'takeaway', label: 'Takeaway' },
                  { id: 'delivery', label: 'Delivery' },
                  { id: 'qr_order', label: 'QR' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setOrderType(m.id as any)}
                    className={`rounded-xl py-2 text-xs font-bold border ${
                      orderType === m.id
                        ? 'bg-espresso text-cream border-espresso'
                        : 'border-caramel/25'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(orderType === 'dine_in' || orderType === 'qr_order') && (
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-2 text-xs"
                  >
                    {tables.map((t) => (
                      <option key={t._id} value={t.tableNumber}>
                        {t.tableNumber} ({t.status})
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={waiterId}
                  onChange={(e) => setWaiterId(e.target.value)}
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-2 text-xs"
                >
                  <option value="">Waiter</option>
                  {staffList.map((s) => (
                    <option key={s._id} value={s.userId?._id}>
                      {s.userId?.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  placeholder="Guests"
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name"
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs"
                />
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Order Note"
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs"
                />
              </div>

              {/* Cart Items */}
              <div className="max-h-52 overflow-y-auto space-y-2 border-y border-caramel/20 py-3">
                {cart.length === 0 ? (
                  <p className="text-center text-xs opacity-60 py-6">Tap menu items to build bill</p>
                ) : (
                  cart.map((line) => (
                    <div key={line.key} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{line.name}</p>
                        <p className="text-[10px] opacity-65">
                          {[...line.selectedVariants.map((v) => v.label), ...line.selectedAddOns.map((a) => `+${a.name}`)].join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() =>
                            setCart((p) =>
                              p
                                .map((x) => (x.key === line.key ? { ...x, quantity: x.quantity - 1 } : x))
                                .filter((x) => x.quantity > 0)
                            )
                          }
                          className="rounded border border-caramel/30 p-1"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-4 text-center font-bold">{line.quantity}</span>
                        <button
                          onClick={() =>
                            setCart((p) =>
                              p.map((x) => (x.key === line.key ? { ...x, quantity: x.quantity + 1 } : x))
                            )
                          }
                          className="rounded border border-caramel/30 p-1"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-bold w-14 text-right">
                        {formatCurrency(line.unitPrice * line.quantity)}
                      </span>
                      <button
                        onClick={() => setCart((p) => p.filter((x) => x.key !== line.key))}
                        className="text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Discounts & Charges */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="opacity-70">Discount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={manualDiscount}
                    onChange={(e) => setManualDiscount(Number(e.target.value))}
                    className="mt-0.5 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-1.5"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 rounded-xl border border-caramel/25 px-3 py-1.5 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeServiceCharge}
                      onChange={(e) => setIncludeServiceCharge(e.target.checked)}
                    />
                    <span>Service Charge 5%</span>
                  </label>
                </div>
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { id: 'cash', label: 'Cash', icon: Banknote },
                  { id: 'upi', label: 'UPI', icon: QrCode },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'wallet', label: 'Wallet', icon: CreditCard },
                  { id: 'split', label: 'Split', icon: Split },
                ].map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      onClick={() => setPaymentMethod(pm.id as any)}
                      className={`flex flex-col items-center gap-0.5 rounded-xl border py-2 text-[11px] font-semibold ${
                        paymentMethod === pm.id
                          ? 'bg-espresso text-cream border-espresso'
                          : 'border-caramel/25'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {pm.label}
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'split' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input
                    type="number"
                    placeholder="Cash ₹"
                    value={splitCash}
                    onChange={(e) => setSplitCash(Number(e.target.value))}
                    className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    placeholder="UPI/Card ₹"
                    value={splitUpi}
                    onChange={(e) => setSplitUpi(Number(e.target.value))}
                    className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-2.5 py-1.5"
                  />
                </div>
              )}
            </div>

            {/* Summary & Submit */}
            <div className="space-y-3 border-t border-caramel/20 pt-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
                <div className="flex justify-between"><span>GST (5%)</span><span>{formatCurrency(tax)}</span></div>
                {serviceCharge > 0 && <div className="flex justify-between"><span>Service Charge</span><span>{formatCurrency(serviceCharge)}</span></div>}
                {packaging > 0 && <div className="flex justify-between"><span>Packaging</span><span>{formatCurrency(packaging)}</span></div>}
                <div className="flex justify-between text-lg font-bold pt-1">
                  <span>Grand Total</span>
                  <span className="text-espresso dark:text-gold">{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <div className={user.role === 'waiter' ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2'}>
                <Button
                  variant="forest"
                  disabled={submitting}
                  onClick={() => void submitPosOrder('kot')}
                >
                  <Printer className="h-4 w-4" /> Save &amp; Send KOT to Kitchen
                </Button>
                {user.role !== 'waiter' && (
                  <Button
                    disabled={submitting}
                    onClick={() => void submitPosOrder('invoice')}
                  >
                    <FileText className="h-4 w-4" /> Bill &amp; Invoice
                  </Button>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>
      ) : tab === 'table_qr' ? (
        <div className="space-y-5">
          <form
            onSubmit={handleQrScanSubmit}
            className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
          >
            <div className="relative flex-1">
              <QrCode className="absolute left-3.5 top-3 h-4 w-4 text-caramel" />
              <input
                value={qrScan}
                onChange={(e) => setQrScan(e.target.value)}
                placeholder="Scan or type Table QR / Table Number / PIN (e.g. T3)..."
                className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
            <Button type="submit">Select Table &amp; Book Order</Button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {tables.map((tbl) => (
              <TableQrCard
                key={tbl._id}
                table={tbl}
                onBookOrder={(tblNum) => {
                  setTableNumber(tblNum);
                  setOrderType('qr_order');
                  setTab('register');
                  toast.success(`Selected Table ${tblNum} via QR — tap dishes to book order`);
                }}
                onRotatePin={(id) => void handleRotateTablePin(id)}
                onStatusChange={(id, status) => void handleTableStatusChange(id, status)}
              />
            ))}
          </div>
        </div>
      ) : tab === 'reservations' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {reservations.length === 0 ? (
            <div className="col-span-full glass-card rounded-3xl p-10 text-center text-sm opacity-70">
              No table reservations yet.
            </div>
          ) : (
            reservations.map((r) => (
              <div key={r._id} className="glass-card rounded-3xl p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-caramel">{r.reservationCode} • {r.occasion}</p>
                    <h3 className="font-serif text-xl font-bold">{r.customerName}</h3>
                    <p className="text-xs opacity-75">{r.customerPhone} • {r.customerEmail}</p>
                  </div>
                  <Badge variant={r.status === 'confirmed' ? 'green' : r.status === 'cancelled' ? 'danger' : 'gold'}>
                    {r.status}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-3 text-xs bg-caramel/10 rounded-xl p-3">
                  <span>{r.date}</span>
                  <span>• {r.timeSlot}</span>
                  <span>• <strong>{r.guests}</strong> Guests ({r.seatingPreference})</span>
                </div>

                {r.specialRequest && (
                  <p className="text-xs italic opacity-80">Note: &ldquo;{r.specialRequest}&rdquo;</p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleUpdateReservation(r._id, { tableId: e.target.value, status: 'confirmed' });
                      }
                    }}
                    className="rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Assign Table ({r.tableNumber || 'Unassigned'})</option>
                    {tables.map((t) => (
                      <option key={t._id} value={t._id}>{t.tableNumber} ({t.capacity} seats)</option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="forest"
                    onClick={() => void handleUpdateReservation(r._id, { status: 'confirmed' })}
                  >
                    Confirm
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleUpdateReservation(r._id, { status: 'seated' })}
                  >
                    Seat
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Live Active Orders Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {orders.map((ord) => (
            <div key={ord._id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold">{ord.orderNumber} <span className="text-xs text-caramel">({ord.kotNumber})</span></p>
                  <p className="text-xs opacity-70">
                    {ord.customerName} {ord.customerPhone ? `(${ord.customerPhone})` : ''} • {ord.orderType.replace('_', ' ')} {ord.tableNumber ? `• ${ord.tableNumber}` : ''}
                  </p>
                </div>
                <Badge variant={ord.status === 'placed' ? 'danger' : 'gold'}>
                  {ord.status === 'placed' ? 'Verify Phone' : ORDER_STATUS_META[ord.status]?.label || ord.status}
                </Badge>
              </div>

              <div className="text-xs space-y-1 border-y border-caramel/15 py-2">
                {ord.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.quantity}x {it.name}</span>
                    <span>{formatCurrency(it.itemTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-sm font-bold">
                <span>{ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})</span>
                <span>{formatCurrency(ord.totalAmount)}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {ord.status === 'placed' && (
                  <Button size="sm" variant="forest" onClick={() => void handleConfirmToKitchen(ord._id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Confirm to Kitchen
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => downloadKOTPDF(ord)}>
                  <Printer className="h-3.5 w-3.5" /> KOT
                </Button>
                {user.role !== 'waiter' && (
                  <Button size="sm" variant="outline" onClick={() => setPreviewOrder(ord)}>
                    <FileText className="h-3.5 w-3.5" /> Invoice / Receipt
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => handleReorder(ord)}>
                  <RotateCcw className="h-3.5 w-3.5" /> Re-order
                </Button>
                {ord.status !== 'cancelled' && ['super_admin', 'manager', 'cashier'].includes(user.role) && (
                  <Button size="sm" variant="danger" onClick={() => void handleRefund(ord._id)}>
                    <XCircle className="h-3.5 w-3.5" /> Cancel/Refund
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Customization Modal */}
      {customizingItem && (
        <PosVariantModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onAdd={(variants, addOns) => {
            addLineToPos(customizingItem, variants, addOns);
            setCustomizingItem(null);
          }}
        />
      )}

      {/* Invoice & Thermal Receipt Preview Modal */}
      {previewOrder && (
        <InvoiceReceiptModal
          order={previewOrder}
          initialMode="invoice"
          onClose={() => setPreviewOrder(null)}
        />
      )}
    </div>
  );
}

function PosVariantModal({
  item,
  onClose,
  onAdd,
}: {
  item: MenuItem;
  onClose: () => void;
  onAdd: (
    variants: { group: string; label: string; priceDelta: number }[],
    addOns: { name: string; price: number }[]
  ) => void;
}) {
  const [selectedV, setSelectedV] = useState<Record<string, { label: string; priceDelta: number }>>(() => {
    const map: Record<string, { label: string; priceDelta: number }> = {};
    item.variants?.forEach((vg) => {
      const def = vg.options.find((o) => o.isDefault) || vg.options[0];
      if (def) map[vg.name] = { label: def.label, priceDelta: def.priceDelta };
    });
    return map;
  });
  const [selectedA, setSelectedA] = useState<Record<string, number>>({});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4 bg-cream-50 dark:bg-espresso-950">
        <h3 className="font-serif text-xl font-bold">{item.name}</h3>
        {item.variants?.map((vg) => (
          <div key={vg.name} className="space-y-1.5">
            <p className="text-xs font-bold text-caramel">{vg.name}</p>
            <div className="flex flex-wrap gap-1.5">
              {vg.options.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() =>
                    setSelectedV((p) => ({
                      ...p,
                      [vg.name]: { label: opt.label, priceDelta: opt.priceDelta },
                    }))
                  }
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                    selectedV[vg.name]?.label === opt.label
                      ? 'bg-espresso text-cream border-espresso'
                      : 'border-caramel/25'
                  }`}
                >
                  {opt.label} {opt.priceDelta > 0 ? `+₹${opt.priceDelta}` : ''}
                </button>
              ))}
            </div>
          </div>
        ))}

        {item.addOns?.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-caramel">Add-Ons</p>
            <div className="flex flex-wrap gap-1.5">
              {item.addOns.map((ao) => {
                const active = selectedA[ao.name] !== undefined;
                return (
                  <button
                    key={ao.name}
                    onClick={() =>
                      setSelectedA((p) => {
                        const c = { ...p };
                        if (c[ao.name] !== undefined) delete c[ao.name];
                        else c[ao.name] = ao.price;
                        return c;
                      })
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs ${
                      active ? 'bg-forest text-white border-forest' : 'border-caramel/25'
                    }`}
                  >
                    {ao.name} (+₹{ao.price})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={() =>
              onAdd(
                Object.entries(selectedV).map(([group, v]) => ({ group, ...v })),
                Object.entries(selectedA).map(([name, price]) => ({ name, price }))
              )
            }
          >
            Add to Bill
          </Button>
        </div>
      </div>
    </div>
  );
}
