'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Wallet, Heart, MapPin, Package, Copy, Download } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { apiFetch } from '@/lib/api';
import { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { InvoiceReceiptModal } from '@/components/pos/InvoiceReceiptModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function ProfilePage() {
  const { user, customer, fetchMe } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    street: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '',
  });

  useEffect(() => {
    void fetchMe();
    apiFetch<{ orders: Order[] }>('/auth/my-orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {});
  }, [fetchMe]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">Sign In to View Your Rewards</h1>
        <Link href="/login">
          <Button>Sign In</Button>
        </Link>
      </div>
    );
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/auth/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddress, isDefault: true }),
      });
      await fetchMe();
      setNewAddress({ label: 'Home', street: '', city: 'Bengaluru', state: 'Karnataka', pincode: '' });
      toast.success('Address saved!');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="warm-gradient rounded-3xl p-8 text-cream shadow-warm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <Badge variant="gold">{customer?.tier || 'Bronze'} Member</Badge>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-2">{user.name}</h1>
          <p className="text-sm opacity-80">{user.email} • {user.phone || 'Member'}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="rounded-2xl bg-white/10 backdrop-blur p-4">
            <Award className="mx-auto h-5 w-5 text-gold mb-1" />
            <p className="font-serif text-2xl font-bold">{customer?.loyaltyPoints ?? 0}</p>
            <p className="text-[11px] opacity-75">Loyalty Points</p>
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur p-4">
            <Wallet className="mx-auto h-5 w-5 text-gold mb-1" />
            <p className="font-serif text-2xl font-bold">{formatCurrency(customer?.walletBalance ?? 0)}</p>
            <p className="text-[11px] opacity-75">Mootku Wallet</p>
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur p-4">
            <Package className="mx-auto h-5 w-5 text-gold mb-1" />
            <p className="font-serif text-2xl font-bold">{orders.length}</p>
            <p className="text-[11px] opacity-75">Orders</p>
          </div>
        </div>
      </div>

      {customer?.referralCode && (
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Invite friends &amp; earn <strong>150 points</strong> each! Your Referral Code:{' '}
            <code className="rounded-lg bg-caramel/20 px-2.5 py-1 font-bold text-caramel">
              {customer.referralCode}
            </code>
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(customer.referralCode);
              toast.success('Referral code copied!');
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copy Code
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Order History */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-bold">Order History</h2>
          {orders.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-sm opacity-70">
              No orders placed yet. <Link href="/menu" className="text-caramel font-semibold">Explore Menu</Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord._id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{ord.orderNumber}</p>
                    <p className="text-xs opacity-65">
                      {new Date(ord.placedAt).toLocaleString('en-IN')} • {ord.orderType.replace('_', ' ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="gold">{ord.status}</Badge>
                    <span className="font-bold">{formatCurrency(ord.totalAmount)}</span>
                  </div>
                </div>
                <p className="text-xs opacity-80">
                  {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                </p>
                <div className="flex gap-2">
                  <Link href={`/track?order=${ord.orderNumber}`}>
                    <Button size="sm" variant="outline">Track Live</Button>
                  </Link>
                  <Button size="sm" variant="ghost" onClick={() => setPreviewOrder(ord)}>
                    <Download className="h-3.5 w-3.5" /> Invoice &amp; Receipt
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Favorites & Addresses */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="font-serif text-xl font-bold flex items-center gap-2">
              <Heart className="h-4 w-4 text-red-500" /> Favorite Dishes
            </h3>
            {customer?.favorites?.length ? (
              <div className="space-y-2">
                {customer.favorites.map((fav: any) => (
                  <Link
                    key={fav._id}
                    href={`/menu/${fav.slug}`}
                    className="flex items-center justify-between rounded-xl border border-caramel/20 p-2.5 hover:bg-caramel/10"
                  >
                    <span className="text-sm font-medium">{fav.name}</span>
                    <span className="text-xs font-bold text-caramel">{formatCurrency(fav.price)}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs opacity-70">Tap the heart on any dish to save it here.</p>
            )}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-serif text-xl font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-caramel" /> Saved Addresses
            </h3>
            {customer?.addresses?.map((addr: any) => (
              <div key={addr._id} className="rounded-xl border border-caramel/20 p-3 text-xs">
                <p className="font-bold">{addr.label}</p>
                <p className="opacity-75">{addr.street}, {addr.city} - {addr.pincode}</p>
              </div>
            ))}

            <form onSubmit={handleAddAddress} className="space-y-2 pt-2 border-t border-caramel/20">
              <p className="text-xs font-semibold text-caramel">Add Delivery Address</p>
              <input
                required
                placeholder="Street & Apartment"
                value={newAddress.street}
                onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Pincode"
                  value={newAddress.pincode}
                  onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                  className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="w-full">Save Address</Button>
            </form>
          </div>
        </div>
      </div>

      {previewOrder && (
        <InvoiceReceiptModal
          order={previewOrder}
          initialMode="receipt"
          onClose={() => setPreviewOrder(null)}
        />
      )}
    </div>
  );
}
