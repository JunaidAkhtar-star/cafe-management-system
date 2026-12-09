'use client';

import { useEffect, useState } from 'react';
import { Save, Shield, History, Store } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function AdminSettingsPage() {
  const { user } = useAuthStore();
  const [settings, setSettings] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch('/settings'),
      user?.role === 'super_admin'
        ? apiFetch('/settings/roles').catch(() => ({ roles: [] }))
        : Promise.resolve({ roles: [] }),
      apiFetch('/settings/audit-logs').catch(() => ({ logs: [] })),
    ]).then(([sRes, rRes, aRes]) => {
      setSettings(sRes.settings);
      setRoles(rRes.roles);
      setAuditLogs(aRes.logs);
    });
  }, [user?.role]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/settings', { method: 'PUT', body: JSON.stringify(settings) });
      toast.success('Café branding & tax settings updated!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Settings, Branding & Governance"
      subtitle="Outlet configuration, GST & delivery fees, role permissions & audit logs"
    >
      {settings && (
        <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 space-y-5">
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <Store className="h-5 w-5 text-caramel" /> Brand, Tax &amp; Charges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-semibold">Café Name</label>
              <input value={settings.cafeName} onChange={(e) => setSettings({ ...settings, cafeName: e.target.value })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
            <div>
              <label className="font-semibold">Contact Phone</label>
              <input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
            <div>
              <label className="font-semibold">GST Number</label>
              <input value={settings.gstNumber} onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
            <div>
              <label className="font-semibold">GST Tax Rate (%)</label>
              <input type="number" value={settings.taxRate} onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
            <div>
              <label className="font-semibold">Packaging Charge (₹)</label>
              <input type="number" value={settings.packagingCharge} onChange={(e) => setSettings({ ...settings, packagingCharge: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
            <div>
              <label className="font-semibold">Delivery Charge (₹)</label>
              <input type="number" value={settings.deliveryCharge} onChange={(e) => setSettings({ ...settings, deliveryCharge: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2" />
            </div>
          </div>

          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </form>
      )}

      {/* Branches */}
      {settings?.branches?.length > 0 && (
        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h2 className="font-serif text-xl font-bold">Café Branches / Outlets</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {settings.branches.map((b: any) => (
              <div key={b.branchId} className="rounded-2xl border border-caramel/20 p-4 space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-sm">{b.name}</span>
                  <Badge variant="green">Active</Badge>
                </div>
                <p className="opacity-75">{b.address}</p>
                <p className="text-caramel">{b.openingHours} • {b.phone}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Role Permissions & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {user?.role === 'super_admin' && (
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="font-serif text-xl font-bold flex items-center gap-2">
              <Shield className="h-5 w-5 text-caramel" /> Role Permissions
            </h2>
            {roles.map((r) => (
              <div key={r._id} className="rounded-2xl border border-caramel/20 p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold">
                  <span>{r.displayName}</span>
                  <Badge variant="gold">{r.role}</Badge>
                </div>
                <p className="opacity-70">{r.description}</p>
                <p className="text-[11px] text-caramel">{r.permissions.join(', ')}</p>
              </div>
            ))}
          </div>
        )}

        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <History className="h-5 w-5 text-caramel" /> Recent Audit Logs
          </h2>
          <div className="max-h-80 overflow-y-auto space-y-2 text-xs">
            {auditLogs.map((log) => (
              <div key={log._id} className="flex justify-between border-b border-caramel/10 py-2">
                <div>
                  <p className="font-bold">{log.action} • {log.resource}</p>
                  <p className="opacity-65">{log.actorName} ({log.actorRole})</p>
                </div>
                <span className="opacity-60">{new Date(log.createdAt).toLocaleTimeString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
