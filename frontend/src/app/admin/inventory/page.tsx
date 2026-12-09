'use client';

import { useEffect, useState } from 'react';
import { Plus, PackageCheck, AlertTriangle, ArrowUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { formatCurrency } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export default function AdminInventoryPage() {
  const [tab, setTab] = useState<'stock' | 'suppliers' | 'po' | 'recipes' | 'movements'>('stock');
  const [items, setItems] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);

  const [newItem, setNewItem] = useState({
    name: '',
    sku: '',
    category: 'Coffee & Tea',
    quantity: 1000,
    unit: 'g',
    purchasePricePerUnit: 1.2,
    lowStockThreshold: 200,
  });

  async function loadAll() {
    try {
      const [iRes, sRes, poRes, rRes, mRes] = await Promise.all([
        apiFetch('/inventory/items'),
        apiFetch('/inventory/suppliers'),
        apiFetch('/inventory/purchase-orders'),
        apiFetch('/inventory/recipes'),
        apiFetch('/inventory/movements'),
      ]);
      setItems(iRes.items);
      setSuppliers(sRes.suppliers);
      setPurchaseOrders(poRes.purchaseOrders);
      setRecipes(rRes.recipes);
      setMovements(mRes.movements);
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void loadAll();
    const socket = getSocket();
    socket.emit('join:role', 'manager');
    socket.emit('join:role', 'super_admin');
    const onInventoryUpdated = () => void loadAll();
    socket.on('inventory:updated', onInventoryUpdated);
    return () => {
      socket.off('inventory:updated', onInventoryUpdated);
    };
  }, []);

  async function handleAdjust(id: string, quantityChange: number, type: 'purchase_in' | 'wastage') {
    try {
      await apiFetch(`/inventory/items/${id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({
          quantityChange,
          type,
          reason: type === 'wastage' ? 'Logged kitchen wastage' : 'Quick restock',
        }),
      });
      toast.success('Stock updated!');
      void loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/inventory/items', { method: 'POST', body: JSON.stringify(newItem) });
      toast.success('Ingredient added!');
      setNewItem({ ...newItem, name: '', sku: '' });
      void loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleReceivePO(id: string) {
    try {
      await apiFetch(`/inventory/purchase-orders/${id}/receive`, { method: 'POST' });
      toast.success('Purchase Order received & stock incremented!');
      void loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  return (
    <AdminShell
      title="Inventory, Suppliers & Recipe Mapping"
      subtitle="Automatic recipe stock deduction on order completion, PO receiving & wastage logs"
    >
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'stock', label: `Raw Stock (${items.length})` },
          { id: 'recipes', label: `Recipes (${recipes.length})` },
          { id: 'po', label: `Purchase Orders (${purchaseOrders.length})` },
          { id: 'suppliers', label: `Suppliers (${suppliers.length})` },
          { id: 'movements', label: 'Stock Movements' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === t.id ? 'bg-espresso text-cream' : 'glass-card'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'stock' && (
        <div className="space-y-5">
          <form onSubmit={handleCreateItem} className="glass-card rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-2">
            <input required placeholder="Ingredient Name" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
            <input required placeholder="SKU (INV-009)" value={newItem.sku} onChange={(e) => setNewItem({ ...newItem, sku: e.target.value.toUpperCase() })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
            <input required type="number" placeholder="Qty" value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
            <select value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs">
              {['g', 'kg', 'ml', 'L', 'pcs', 'pack'].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <input required type="number" placeholder="Alert Below" value={newItem.lowStockThreshold} onChange={(e) => setNewItem({ ...newItem, lowStockThreshold: Number(e.target.value) })} className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs" />
            <Button type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Add Stock</Button>
          </form>

          <div className="glass-card rounded-3xl p-4 sm:p-5 overflow-x-auto">
            <table className="w-full min-w-[680px] text-xs">
              <thead>
                <tr className="border-b border-caramel/20 text-left opacity-70">
                  <th className="py-2">Ingredient</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>In Stock</th>
                  <th>Alert Threshold</th>
                  <th>Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-caramel/10">
                {items.map((item) => {
                  const isLow = item.quantity <= item.lowStockThreshold;
                  return (
                    <tr key={item._id}>
                      <td className="py-3 font-bold">
                        {item.name}
                        {isLow && (
                          <span className="ml-2 inline-flex items-center gap-1 text-red-600 font-semibold">
                            <AlertTriangle className="h-3.5 w-3.5" /> Low
                          </span>
                        )}
                      </td>
                      <td>{item.sku}</td>
                      <td>{item.category}</td>
                      <td className="font-bold">{item.quantity} {item.unit}</td>
                      <td>{item.lowStockThreshold} {item.unit}</td>
                      <td className="flex gap-2 py-2">
                        <Button size="sm" variant="forest" onClick={() => void handleAdjust(item._id, 500, 'purchase_in')}>
                          +500 {item.unit}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void handleAdjust(item._id, -50, 'wastage')}>
                          -50 Wastage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recipes.map((r) => (
            <div key={r._id} className="glass-card rounded-2xl p-5 space-y-2">
              <h3 className="font-serif text-lg font-bold">{r.menuItemName}</h3>
              {r.prepNotes && <p className="text-xs opacity-70">{r.prepNotes}</p>}
              <div className="space-y-1 pt-2 border-t border-caramel/15 text-xs">
                {r.ingredients.map((ing: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span>{ing.ingredientName}</span>
                    <span className="font-semibold">{ing.quantityRequired} {ing.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'po' && (
        <div className="space-y-3">
          {purchaseOrders.map((po) => (
            <div key={po._id} className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold">{po.poNumber} • {po.supplierName}</p>
                <p className="text-xs opacity-70">{po.items.length} line items • Total {formatCurrency(po.totalAmount)}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={po.status === 'received' ? 'green' : 'gold'}>{po.status}</Badge>
                {po.status !== 'received' && (
                  <Button size="sm" variant="forest" onClick={() => void handleReceivePO(po._id)}>
                    <PackageCheck className="h-3.5 w-3.5" /> Mark Received
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {suppliers.map((s) => (
            <div key={s._id} className="glass-card rounded-2xl p-5 space-y-2 text-xs">
              <h3 className="font-serif text-lg font-bold">{s.name}</h3>
              <p>Contact: {s.contactPerson} • {s.phone}</p>
              <p className="opacity-70">{s.email}</p>
              <p className="text-caramel font-semibold">Terms: {s.paymentTerms} • ★ {s.rating}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'movements' && (
        <div className="glass-card rounded-3xl p-5 space-y-2 text-xs">
          {movements.map((m) => (
            <div key={m._id} className="flex items-center justify-between border-b border-caramel/10 py-2">
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5 text-caramel" />
                <div>
                  <p className="font-bold">{m.itemName} ({m.type})</p>
                  <p className="opacity-65">{m.reason}</p>
                </div>
              </div>
              <span className={`font-bold ${m.quantityChange >= 0 ? 'text-forest' : 'text-red-600'}`}>
                {m.quantityChange >= 0 ? '+' : ''}{m.quantityChange} {m.unit}
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
