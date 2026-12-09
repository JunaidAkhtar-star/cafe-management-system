'use client';

import { useEffect, useState } from 'react';
import { Plus, QrCode, Users, RefreshCw, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { CafeTable, TableStatus } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const STATUS_COLORS: Record<string, string> = {
  available: 'border-forest bg-forest/10',
  occupied: 'border-red-500 bg-red-500/10',
  reserved: 'border-amber-500 bg-amber-500/10',
  cleaning: 'border-blue-500 bg-blue-500/10',
  inactive: 'border-gray-400 opacity-50',
};

export default function AdminTablesPage() {
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    tableNumber: '',
    name: '',
    capacity: 4,
    zone: 'Indoor Lounge',
    shape: 'round',
  });

  async function loadTables() {
    try {
      const res = await apiFetch<{ tables: CafeTable[] }>('/tables');
      setTables(res.tables);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void loadTables();
    const socket = getSocket();
    socket.on('table:updated', () => void loadTables());
    async function handleRotatePin(id: string) {
    try {
      const res = await apiFetch<{ table: CafeTable }>(`/tables/${id}/rotate-pin`, {
        method: 'POST',
      });
      toast.success(`New PIN for ${res.table.tableNumber}: ${res.table.tablePin}`);
      void loadTables();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return () => {
      socket.off('table:updated');
    };
  }, []);

  async function handleStatusChange(id: string, status: TableStatus) {
    try {
      await apiFetch(`/tables/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      toast.success(`Table status set to ${status}`);
      void loadTables();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleCreateTable(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/tables', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      toast.success('Table added to floor plan');
      setShowAdd(false);
      setForm({ tableNumber: '', name: '', capacity: 4, zone: 'Indoor Lounge', shape: 'round' });
      void loadTables();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleRotatePin(id: string) {
    try {
      const res = await apiFetch<{ table: CafeTable }>(`/tables/${id}/rotate-pin`, {
        method: 'POST',
      });
      toast.success(`New PIN for ${res.table.tableNumber}: ${res.table.tablePin}`);
      void loadTables();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <AdminShell
      title="Visual Floor & Table Layout"
      subtitle="Live table status across zones with QR order links"
      actions={
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4" /> Add Table
        </Button>
      }
    >
      {showAdd && (
        <form onSubmit={handleCreateTable} className="glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            required
            placeholder="Number (e.g. T11)"
            value={form.tableNumber}
            onChange={(e) => setForm({ ...form, tableNumber: e.target.value.toUpperCase() })}
            className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Name (e.g. Garden Pod)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={1}
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
            className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
          />
          <select
            value={form.zone}
            onChange={(e) => setForm({ ...form, zone: e.target.value })}
            className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
          >
            {['Indoor Lounge', 'Patio Garden', 'Window Booth', 'Roastery Bar', 'Private Mezzanine'].map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
          <Button type="submit">Save Table</Button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((table) => (
          <div
            key={table._id}
            className={`glass-card rounded-3xl p-5 border-2 space-y-3 ${STATUS_COLORS[table.status] || ''}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-caramel">{table.zone}</span>
                <h3 className="font-serif text-xl font-bold">{table.name}</h3>
              </div>
              <Badge variant="gold">{table.tableNumber}</Badge>
            </div>

            <div className="flex items-center justify-between text-xs opacity-75">
              <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {table.capacity} Seats</span>
              <span className="inline-flex items-center gap-1"><QrCode className="h-3.5 w-3.5" /> QR Ready</span>
            </div>

            {table.tablePin && (
              <div className="flex items-center justify-between rounded-xl bg-caramel/15 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <KeyRound className="h-3.5 w-3.5 text-caramel" />
                  PIN: <code className="font-mono font-bold text-sm">{table.tablePin}</code>
                </span>
                <button
                  onClick={() => void handleRotatePin(table._id)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-caramel hover:underline"
                  title="Generate new 4-digit PIN"
                >
                  <RefreshCw className="h-3 w-3" /> Rotate
                </button>
              </div>
            )}

            {table.currentOrderId && (
              <div className="rounded-xl bg-white/70 dark:bg-espresso-900/70 p-2.5 text-xs">
                <p className="font-bold">{table.currentOrderId.orderNumber}</p>
                <p>{table.currentOrderId.customerName} • {formatCurrency(table.currentOrderId.totalAmount)}</p>
              </div>
            )}

            <select
              value={table.status}
              onChange={(e) => void handleStatusChange(table._id, e.target.value as TableStatus)}
              className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2 text-xs font-semibold capitalize"
            >
              {['available', 'reserved', 'occupied', 'cleaning', 'inactive'].map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
