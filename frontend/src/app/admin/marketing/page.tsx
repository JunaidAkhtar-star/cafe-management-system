'use client';

import { useEffect, useState } from 'react';
import { TicketPercent, Plus, Crown } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function AdminMarketingPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [segments, setSegments] = useState<any>({ customers: [], tierBreakdown: {} });
  const [form, setForm] = useState({
    code: '',
    title: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderValue: 299,
    eligibility: 'all',
  });

  async function load() {
    try {
      const [cRes, oRes, lRes] = await Promise.all([
        apiFetch('/marketing/coupons'),
        apiFetch('/marketing/offers'),
        apiFetch('/marketing/loyalty-segments'),
      ]);
      setCoupons(cRes.coupons);
      setOffers(oRes.offers);
      setSegments(lRes);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/marketing/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
        }),
      });
      toast.success('Coupon created!');
      setForm({ ...form, code: '', title: '' });
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <AdminShell
      title="Offers, Coupons & Loyalty Tiers"
      subtitle="Manage promo codes, festival offers & Gold/Silver/Bronze customer segments"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {['Gold', 'Silver', 'Bronze'].map((tier) => (
          <div key={tier} className="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs opacity-70">{tier} Tier Members</p>
              <p className="font-serif text-3xl font-bold">{segments.tierBreakdown?.[tier] ?? 0}</p>
            </div>
            <Crown className="h-8 w-8 text-gold" />
          </div>
        ))}
      </div>

      <form onSubmit={handleCreateCoupon} className="glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3">
        <input required placeholder="Code (CAFE25)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
        <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
        <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs">
          <option value="percentage">Percentage (%)</option>
          <option value="flat">Flat Amount (₹)</option>
        </select>
        <input type="number" placeholder="Value" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
        <input type="number" placeholder="Min Order ₹" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
        <Button type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Create Coupon</Button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <TicketPercent className="h-5 w-5 text-caramel" /> Active Coupons
          </h2>
          {coupons.map((c) => (
            <div key={c._id} className="rounded-2xl border border-caramel/20 p-4 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-sm text-caramel">{c.code}</p>
                <p>{c.title} • Min {formatCurrency(c.minOrderValue)}</p>
              </div>
              <Badge variant="gold">Used {c.usedCount}/{c.usageLimit}</Badge>
            </div>
          ))}
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h2 className="font-serif text-xl font-bold">Promotional Campaigns</h2>
          {offers.map((o) => (
            <div key={o._id} className="rounded-2xl border border-caramel/20 p-4 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="font-bold text-sm">{o.title}</span>
                <Badge variant="green">{o.badgeText}</Badge>
              </div>
              <p className="opacity-75">{o.subtitle}</p>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
