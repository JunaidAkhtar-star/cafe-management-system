'use client';

import { useState } from 'react';
import { Calendar, Clock, Users, Sparkles, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export default function ReservePage() {
  const { user } = useAuthStore();
  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '19:30',
    guests: 2,
    occasion: 'Casual',
    seatingPreference: 'Window Booth',
    specialRequest: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<any>(null);

  const timeSlots = [
    '09:00', '10:30', '12:00', '13:30', '16:00', '17:30', '19:00', '19:30', '20:30', '21:30',
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ reservation: any }>('/reservations', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setConfirmed(res.reservation);
      toast.success(`Reservation ${res.reservation.reservationCode} submitted!`);
    } catch (err: any) {
      toast.error(err.message || 'Could not create reservation');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
            Table Concierge
          </span>
          <h1 className="font-serif text-4xl font-bold leading-tight">
            Reserve Your Cozy Corner at Mootku Cafe &amp; Resto
          </h1>
          <p className="text-sm opacity-80 leading-relaxed">
            Whether it&apos;s a quiet morning espresso, a remote work session in our sunlit patio, or an intimate birthday dinner, we&apos;ll have your favorite table ready.
          </p>

          <div className="rounded-3xl overflow-hidden border border-caramel/20 shadow-warm">
            <img
              src="/images/mootku-shop-about.jpg"
              alt="Mootku Cafe & Resto Interior Seating"
              className="h-60 w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          {confirmed ? (
            <div className="glass-card rounded-3xl p-8 text-center space-y-4 shadow-warm">
              <CheckCircle2 className="mx-auto h-14 w-14 text-forest dark:text-emerald-400" />
              <h2 className="font-serif text-3xl font-bold">Reservation Request Received!</h2>
              <p className="text-sm opacity-80">
                Your confirmation code is{' '}
                <strong className="text-caramel text-base">{confirmed.reservationCode}</strong>
              </p>
              <div className="rounded-2xl bg-caramel/10 p-4 text-sm space-y-1">
                <p><strong>Date:</strong> {confirmed.date} at {confirmed.timeSlot}</p>
                <p><strong>Guests:</strong> {confirmed.guests} • <strong>Seating:</strong> {confirmed.seatingPreference}</p>
                <p><strong>Occasion:</strong> {confirmed.occasion}</p>
              </div>
              <Button onClick={() => setConfirmed(null)} variant="outline">
                Book Another Table
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-6 sm:p-8 space-y-5 shadow-warm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold">Full Name *</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Your name"
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Phone / WhatsApp *</label>
                  <input
                    required
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">Email Address *</label>
                <input
                  required
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-caramel" /> Date
                  </label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-caramel" /> Time Slot
                  </label>
                  <select
                    value={form.timeSlot}
                    onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
                  >
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-caramel" /> Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.guests}
                    onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-caramel" /> Occasion
                  </label>
                  <select
                    value={form.occasion}
                    onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
                  >
                    {['Casual', 'Birthday', 'Anniversary', 'Date Night', 'Business Meeting', 'Family Gathering'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Seating Zone</label>
                  <select
                    value={form.seatingPreference}
                    onChange={(e) => setForm({ ...form, seatingPreference: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
                  >
                    {['Window Booth', 'Indoor Lounge', 'Patio Garden', 'Roastery Bar', 'Private Mezzanine'].map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">Special Requests (Optional)</label>
                <textarea
                  rows={3}
                  value={form.specialRequest}
                  onChange={(e) => setForm({ ...form, specialRequest: e.target.value })}
                  placeholder="Cake arrangement, high chair, power outlet..."
                  className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Confirming Request...' : 'Confirm Table Reservation'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
