'use client';

import { useEffect, useState } from 'react';
import { UserPlus, Clock, Award } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [performance, setPerformance] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'waiter',
    department: 'Front of House',
    shiftName: 'Morning',
    shiftStart: '08:00',
    shiftEnd: '16:00',
    salary: 24000,
  });

  async function load() {
    try {
      const [sRes, pRes] = await Promise.all([
        apiFetch('/staff'),
        apiFetch('/staff/performance'),
      ]);
      setStaff(sRes.staff);
      setPerformance(pRes.report);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/staff', { method: 'POST', body: JSON.stringify(form) });
      toast.success('Staff member added!');
      setShowAdd(false);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleAttendance(id: string, action: 'check_in' | 'check_out') {
    try {
      await apiFetch(`/staff/${id}/attendance`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      toast.success(`Attendance ${action.replace('_', ' ')} recorded!`);
      void load();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <AdminShell
      title="Staff, Shifts & Performance"
      subtitle="Role-based team directory, shift scheduling & attendance check-in/out"
      actions={
        <Button onClick={() => setShowAdd(!showAdd)}>
          <UserPlus className="h-4 w-4" /> Add Staff Member
        </Button>
      }
    >
      {showAdd && (
        <form onSubmit={handleCreateStaff} className="glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs">
            {['manager', 'cashier', 'waiter', 'kitchen', 'delivery_partner'].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <select value={form.shiftName} onChange={(e) => setForm({ ...form, shiftName: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs">
            {['Morning', 'Afternoon', 'Evening', 'Full Day'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input type="number" placeholder="Monthly Salary ₹" value={form.salary} onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
          <Button type="submit" size="sm">Create Staff</Button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map((member) => (
          <div key={member._id} className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-caramel">{member.employeeCode} • {member.department}</p>
                <h3 className="font-serif text-xl font-bold">{member.userId?.name}</h3>
                <p className="text-xs opacity-70">{member.userId?.email}</p>
              </div>
              <Badge variant="gold">{member.role}</Badge>
            </div>

            <div className="rounded-2xl bg-caramel/10 p-3 text-xs space-y-1">
              <p className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-caramel" />
                {member.shiftName} Shift ({member.shiftStart} – {member.shiftEnd})
              </p>
              <p>Salary: <strong>{formatCurrency(member.salary)}/mo</strong> • Orders: {member.ordersHandled}</p>
            </div>

            <div className="flex gap-2">
              <Button size="sm" variant="forest" className="flex-1" onClick={() => void handleAttendance(member._id, 'check_in')}>
                Check In
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => void handleAttendance(member._id, 'check_out')}>
                Check Out
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Staff Performance */}
      <div className="glass-card rounded-3xl p-5 space-y-3">
        <h2 className="font-serif text-xl font-bold flex items-center gap-2">
          <Award className="h-5 w-5 text-caramel" /> Staff Performance Leaderboard
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-caramel/20 text-left opacity-70">
                <th className="py-2">Name</th>
                <th>Role</th>
                <th>Orders Handled</th>
                <th>Revenue</th>
                <th>Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-caramel/10">
              {performance.map((p) => (
                <tr key={p.staffId}>
                  <td className="py-2.5 font-bold">{p.name}</td>
                  <td>{p.role}</td>
                  <td>{p.ordersHandled}</td>
                  <td>{formatCurrency(p.revenueGenerated)}</td>
                  <td>★ {p.averageRating}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
