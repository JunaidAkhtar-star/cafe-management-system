'use client';

import { useEffect, useState } from 'react';
import { CalendarClock, Check, X, MessageCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { CafeTable, Reservation } from '@/types';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');

  async function load() {
    try {
      const [resRes, tblRes] = await Promise.all([
        apiFetch<{ reservations: Reservation[] }>('/reservations'),
        apiFetch<{ tables: CafeTable[] }>('/tables'),
      ]);
      setReservations(resRes.reservations);
      setTables(tblRes.tables);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void load();
    const socket = getSocket();
    socket.emit('join:role', 'manager');
    const onRefresh = () => void load();
    socket.on('reservation:new', onRefresh);
    socket.on('reservation:updated', onRefresh);
    return () => {
      socket.off('reservation:new', onRefresh);
      socket.off('reservation:updated', onRefresh);
    };
  }, []);

  async function updateRes(id: string, payload: Record<string, unknown>) {
    try {
      await apiFetch(`/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Reservation updated');
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  const filtered =
    filterStatus === 'all'
      ? reservations
      : reservations.filter((r) => r.status === filterStatus);

  return (
    <AdminShell
      title="Reservations & Waitlist"
      subtitle="Accept, reject, assign tables, and send guest confirmations"
    >
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'confirmed', 'seated', 'waitlist', 'cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
              filterStatus === st ? 'bg-espresso text-cream' : 'glass-card'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((r) => (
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

            <div className="flex flex-wrap gap-4 text-xs bg-caramel/10 rounded-xl p-3">
              <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5 text-caramel" /> {r.date}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-caramel" /> {r.timeSlot}</span>
              <span><strong>{r.guests}</strong> Guests • {r.seatingPreference}</span>
            </div>

            {r.specialRequest && (
              <p className="text-xs italic opacity-80">Request: &ldquo;{r.specialRequest}&rdquo;</p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) void updateRes(r._id, { tableId: e.target.value, status: 'confirmed' });
                }}
                className="rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-2.5 py-1.5 text-xs"
              >
                <option value="">Assign Table ({r.tableNumber || 'Unassigned'})</option>
                {tables.map((t) => (
                  <option key={t._id} value={t._id}>{t.tableNumber} ({t.capacity} seats)</option>
                ))}
              </select>

              <Button size="sm" variant="forest" onClick={() => void updateRes(r._id, { status: 'confirmed' })}>
                <Check className="h-3.5 w-3.5" /> Confirm
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void updateRes(r._id, { status: 'seated' })}>
                Seat
              </Button>
              <Button size="sm" variant="outline" onClick={() => void updateRes(r._id, { status: 'waitlist' })}>
                Waitlist
              </Button>
              <Button size="sm" variant="danger" onClick={() => void updateRes(r._id, { status: 'rejected' })}>
                <X className="h-3.5 w-3.5" />
              </Button>
              <a
                href={`https://wa.me/${r.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Hi ${r.customerName}, your table at Mootku Cafe & Resto (${r.reservationCode}) on ${r.date} at ${r.timeSlot} is confirmed!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-forest/15 px-2.5 py-1.5 text-xs font-semibold text-forest dark:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
