'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X, Plus, Minus, Trash2, Tag, ShoppingBag, Sparkles, CreditCard, Banknote, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { apiFetch } from '@/lib/api';
import { isStaffPortalRoute } from '@/lib/staffPortal';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export function CartDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuthStore();
  const {
    items,
    isOpen,
    setOpen,
    orderType,
    setOrderType,
    tableNumber,
    setTableNumber,
    tablePin,
    setTablePin,
    couponCode,
    couponDiscount,
    setCoupon,
    updateQuantity,
    removeItem,
    clearCart,
    getSubtotal,
  } = useCartStore();

  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Bhubaneswar');
  const [pincode, setPincode] = useState('751016');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'upi' | 'cod'>('razorpay');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || isStaffPortalRoute(pathname)) return null;

  const activeOrderType =
    orderType === 'delivery' ? 'delivery' : 'takeaway';
  const subtotal = getSubtotal();
  const taxable = Math.max(0, subtotal - couponDiscount);
  const tax = Math.round(taxable * 0.05);
  const packaging = 20;
  const deliveryFee = activeOrderType === 'delivery' && subtotal < 599 ? 40 : 0;
  const grandTotal = taxable + tax + packaging + deliveryFee;

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch('/marketing/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      setCoupon(res.coupon.code, res.discountAmount);
      toast.success(`Coupon ${res.coupon.code} applied (-${formatCurrency(res.discountAmount)})`);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleCheckout() {
    if (items.length === 0) return;
    if (!customerName.trim() && !user?.name) {
      toast.error('Please enter your full name.');
      return;
    }
    const digits = (customerPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      toast.error('Please enter a valid 10-digit mobile number to confirm your order.');
      return;
    }
    if (activeOrderType === 'delivery' && (!street || !pincode)) {
      toast.error('Please enter your delivery street address and pincode.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          orderType: activeOrderType,
          customerName: customerName || user?.name || 'Guest',
          customerPhone: customerPhone || user?.phone,
          customerEmail: user?.email,
          deliveryAddress:
            activeOrderType === 'delivery' ? { street, city, pincode } : undefined,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            selectedVariants: i.selectedVariants,
            selectedAddOns: i.selectedAddOns,
            notes: i.notes,
          })),
          couponCode: couponCode || undefined,
          paymentMethod,
          notes,
        }),
      });

      const order = res.order;

      // If Razorpay or UPI selected, initiate Razorpay checkout / simulated verification
      if (paymentMethod === 'razorpay' || paymentMethod === 'upi') {
        try {
          const rz = await apiFetch('/payments/razorpay/order', {
            method: 'POST',
            body: JSON.stringify({ orderId: order._id }),
          });
          if (rz.razorpayOrder?.isDemoMode) {
            await apiFetch('/payments/razorpay/verify', {
              method: 'POST',
              body: JSON.stringify({
                orderId: order._id,
                razorpay_order_id: rz.razorpayOrder.id,
                isDemoMode: true,
              }),
            });
          }
        } catch {
          // Keep order placed even if payment gateway is in demo/pending mode
        }
      }

      clearCart();
      setOpen(false);
      toast.success(`Order ${order.orderNumber} placed!`);
      router.push(`/track?order=${order.orderNumber}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-cream-50 dark:bg-espresso-950 shadow-2xl border-l border-caramel/25">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-caramel/20 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-caramel" />
            <h2 className="font-serif text-xl font-bold">Your Café Tray</h2>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="rounded-xl p-1.5 hover:bg-espresso/10 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Order Mode */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-caramel">
              Order Mode
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                { id: 'takeaway', label: 'Takeaway Pickup' },
                { id: 'delivery', label: 'Home Delivery' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setOrderType(m.id as any)}
                  className={`rounded-xl py-2.5 text-xs font-semibold border transition ${
                    activeOrderType === m.id
                      ? 'bg-espresso text-cream border-espresso dark:bg-caramel dark:text-espresso-950'
                      : 'border-caramel/25 hover:bg-caramel/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] opacity-65">
              Dining inside the café? Your waiter will book your table order and give you a Tracking ID.
            </p>
          </div>

          {activeOrderType === 'takeaway' && (
            <div className="space-y-2 rounded-2xl border border-caramel/25 p-3 bg-white/50 dark:bg-espresso-900/50">
              <p className="text-xs font-semibold text-caramel">Pickup Guest Details</p>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={user?.name || 'Your Full Name *'}
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-Digit Mobile Number *"
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
            </div>
          )}

          {activeOrderType === 'delivery' && (
            <div className="space-y-2 rounded-2xl border border-caramel/25 p-3 bg-white/50 dark:bg-espresso-900/50">
              <p className="text-xs font-semibold text-caramel">Delivery Details</p>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={user?.name || 'Full Name'}
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
              <input
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Street Address & Apartment"
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                />
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Pincode"
                  className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {/* Items */}
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-2 opacity-70">
              <Sparkles className="mx-auto h-10 w-10 text-caramel" />
              <p className="font-serif text-lg">Your tray is empty</p>
              <p className="text-xs">Add freshly roasted coffee or warm bakes to begin.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex gap-3 rounded-2xl border border-caramel/20 bg-white/75 dark:bg-espresso-900/75 p-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm truncate">{item.name}</h4>
                      <button
                        onClick={() => removeItem(item.cartKey)}
                        className="text-red-500/70 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {(item.selectedVariants.length > 0 || item.selectedAddOns.length > 0) && (
                      <p className="text-[11px] opacity-70 truncate mt-0.5">
                        {[
                          ...item.selectedVariants.map((v) => v.label),
                          ...item.selectedAddOns.map((a) => `+${a.name}`),
                        ].join(' • ')}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-espresso dark:text-gold">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                      <div className="flex items-center gap-2 rounded-lg border border-caramel/30 px-1.5 py-0.5">
                        <button
                          onClick={() => updateQuantity(item.cartKey, -1)}
                          className="p-1 hover:text-caramel"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-semibold w-4 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.cartKey, 1)}
                          className="p-1 hover:text-caramel"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Coupon */}
          {items.length > 0 && (
            <>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-2.5 h-4 w-4 text-caramel" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (e.g. BLISS20)"
                    className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-9 pr-3 py-2 text-sm"
                  />
                </div>
                <Button variant="secondary" size="md" onClick={handleApplyCoupon}>
                  Apply
                </Button>
              </div>

              <div>
                <label className="text-xs font-medium opacity-75">Special Kitchen Instructions</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra hot, less ice, allergy note..."
                  className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-caramel">
                  Payment Option
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    { id: 'razorpay', label: 'Razorpay', icon: CreditCard },
                    { id: 'upi', label: 'UPI Scan', icon: QrCode },
                    { id: 'cod', label: 'Pay Cash/COD', icon: Banknote },
                  ].map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setPaymentMethod(p.id as any)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-medium transition ${
                          paymentMethod === p.id
                            ? 'bg-espresso text-cream border-espresso dark:bg-caramel dark:text-espresso-950'
                            : 'border-caramel/25 hover:bg-caramel/10'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="border-t border-caramel/20 bg-white/70 dark:bg-espresso-900/80 px-5 py-4 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="opacity-75">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-forest dark:text-emerald-400 font-medium">
                  <span>Coupon ({couponCode})</span>
                  <span>-{formatCurrency(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="opacity-75">GST (5%)</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              {packaging > 0 && (
                <div className="flex justify-between">
                  <span className="opacity-75">Eco Packaging</span>
                  <span>{formatCurrency(packaging)}</span>
                </div>
              )}
              {deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span className="opacity-75">Delivery Charge</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-caramel/20 text-base font-bold">
                <span>Total Payable</span>
                <span className="text-espresso dark:text-gold">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <Button
              onClick={handleCheckout}
              disabled={submitting}
              className="w-full"
              size="lg"
            >
              {submitting ? 'Placing Order...' : `Place Order • ${formatCurrency(grandTotal)}`}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
