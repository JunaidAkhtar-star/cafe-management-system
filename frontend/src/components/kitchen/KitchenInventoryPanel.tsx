'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  AlertTriangle,
  Package,
  Search,
  RefreshCw,
  Minus,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const INVENTORY_CATEGORIES = [
  'Coffee & Tea',
  'Dairy & Alternatives',
  'Bakery & Flour',
  'Syrups & Sauces',
  'Produce',
  'Cheese & Deli',
  'Packaging',
  'Dry Goods',
] as const;

export function KitchenInventoryPanel({
  onCountChange,
}: {
  onCountChange?: (count: number) => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustAmounts, setAdjustAmounts] = useState<Record<string, string>>({});
  const [adjustReasons, setAdjustReasons] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const [newItem, setNewItem] = useState({
    name: '',
    sku: '',
    category: 'Coffee & Tea',
    quantity: 1000,
    unit: 'g',
    purchasePricePerUnit: 0,
    lowStockThreshold: 200,
    storageLocation: 'Kitchen Pantry',
  });

  async function loadInventory() {
    setLoading(true);
    try {
      const res = await apiFetch<{ items: any[]; lowStockCount: number }>('/inventory/items');
      const list = res.items || [];
      setItems(list);
      onCountChange?.(list.length);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load kitchen stock');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadInventory();
    const socket = getSocket();
    const onSync = () => void loadInventory();
    socket.on('inventory:updated', onSync);
    return () => {
      socket.off('inventory:updated', onSync);
    };
  }, []);

  async function handleAddIngredient(e: React.FormEvent) {
    e.preventDefault();
    if (!newItem.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ item: any }>('/inventory/items', {
        method: 'POST',
        body: JSON.stringify({
          ...newItem,
          name: newItem.name.trim(),
          sku: newItem.sku.trim().toUpperCase() || `KIT-${Date.now().toString().slice(-6)}`,
          quantity: Math.max(0, Number(newItem.quantity) || 0),
          purchasePricePerUnit: Math.max(0, Number(newItem.purchasePricePerUnit) || 0),
          lowStockThreshold: Math.max(0, Number(newItem.lowStockThreshold) || 0),
        }),
      });
      toast.success(`Added ${res.item.name} (${res.item.quantity} ${res.item.unit}) — synced with Admin!`);
      setNewItem({
        ...newItem,
        name: '',
        sku: '',
      });
      await loadInventory();
    } catch (err: any) {
      toast.error(err.message || 'Could not add kitchen ingredient');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjustStock(
    item: any,
    delta: number,
    type: 'purchase_in' | 'wastage' | 'adjustment',
    defaultReason: string
  ) {
    if (!Number.isFinite(delta) || delta === 0) {
      toast.error('Enter a valid non-zero quantity');
      return;
    }
    try {
      const res = await apiFetch<{ item: any }>(`/inventory/items/${item._id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({
          quantityChange: delta,
          type,
          reason: adjustReasons[item._id]?.trim() || defaultReason,
        }),
      });
      setItems((prev) => prev.map((it) => (it._id === item._id ? res.item : it)));
      setAdjustAmounts((prev) => ({ ...prev, [item._id]: '' }));
      setAdjustReasons((prev) => ({ ...prev, [item._id]: '' }));
      toast.success(`${res.item.name}: ${res.item.quantity} ${res.item.unit} (Admin notified)`);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;
  const filtered = items.filter((i) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      i.name.toLowerCase().includes(q) ||
      (i.sku || '').toLowerCase().includes(q);
    const matchCat = catFilter === 'all' || i.category === catFilter;
    const matchLow = !lowOnly || i.quantity <= i.lowStockThreshold;
    return matchSearch && matchCat && matchLow;
  });

  return (
    <div className="space-y-5">
      {/* Low Stock Banner & Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs opacity-70 font-semibold">Total Kitchen Ingredients</p>
            <p className="font-serif text-2xl font-bold mt-0.5">{items.length}</p>
          </div>
          <Package className="h-7 w-7 text-caramel" />
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs opacity-70 font-semibold">Low / Critical Stock</p>
            <p className={`font-serif text-2xl font-bold mt-0.5 ${lowStockCount > 0 ? 'text-red-600' : 'text-forest dark:text-emerald-300'}`}>
              {lowStockCount} Items
            </p>
          </div>
          <AlertTriangle className={`h-7 w-7 ${lowStockCount > 0 ? 'text-red-600' : 'text-forest'}`} />
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-caramel uppercase tracking-wider">Live Admin Sync</p>
            <p className="text-xs opacity-75 mt-0.5">
              Every stock addition, usage, or wastage logged here updates Admin Inventory live.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => void loadInventory()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Add Kitchen Ingredient Form */}
      <form onSubmit={handleAddIngredient} className="glass-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold flex items-center gap-2">
            <Plus className="h-4 w-4 text-caramel" /> Add New Kitchen Stock / Ingredient
          </h2>
          <span className="text-[11px] opacity-65">Visible immediately to Super Admin &amp; Manager</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="font-semibold">Ingredient Name *</label>
            <input
              required
              placeholder="e.g. Paneer Cubes, Arabica Beans"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold">SKU Code (optional)</label>
            <input
              placeholder="Auto-generated if blank"
              value={newItem.sku}
              onChange={(e) => setNewItem({ ...newItem, sku: e.target.value.toUpperCase() })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold">Category</label>
            <select
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            >
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold">Storage Location</label>
            <input
              value={newItem.storageLocation}
              onChange={(e) => setNewItem({ ...newItem, storageLocation: e.target.value })}
              placeholder="Kitchen Pantry / Cold Room"
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs items-end">
          <div>
            <label className="font-semibold">Opening Quantity *</label>
            <input
              required
              type="number"
              min={0}
              step="any"
              value={newItem.quantity}
              onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold">Unit</label>
            <select
              value={newItem.unit}
              onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            >
              {['g', 'kg', 'ml', 'L', 'pcs', 'pack'].map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold">Alert Below (Low Stock)</label>
            <input
              required
              type="number"
              min={0}
              step="any"
              value={newItem.lowStockThreshold}
              onChange={(e) => setNewItem({ ...newItem, lowStockThreshold: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold">Unit Cost (₹, optional)</label>
            <input
              type="number"
              min={0}
              step="any"
              value={newItem.purchasePricePerUnit}
              onChange={(e) => setNewItem({ ...newItem, purchasePricePerUnit: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            <Plus className="h-4 w-4" /> {submitting ? 'Saving...' : 'Add Kitchen Stock'}
          </Button>
        </div>
      </form>

      {/* Filter & Search Bar */}
      <div className="glass-card rounded-2xl p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-caramel" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ingredient or SKU..."
            className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-xs font-semibold"
        >
          <option value="all">All Categories</option>
          {INVENTORY_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-1.5 rounded-xl border border-caramel/25 px-3 py-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
          />
          Low Stock Only ({lowStockCount})
        </label>
      </div>

      {/* Stock List */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 overflow-x-auto">
        {loading ? (
          <div className="h-40 rounded-2xl bg-caramel/10 animate-pulse" />
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm opacity-70">No kitchen ingredients matched your filter.</p>
        ) : (
          <table className="w-full min-w-[780px] text-xs">
            <thead>
              <tr className="border-b border-caramel/20 text-left opacity-70">
                <th className="py-2.5">Ingredient</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Alert Below</th>
                <th>Status</th>
                <th>Update Stock / Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-caramel/10">
              {filtered.map((item) => {
                const isLow = item.quantity <= item.lowStockThreshold;
                const customAmt = Number(adjustAmounts[item._id] || 0);
                return (
                  <tr key={item._id}>
                    <td className="py-3">
                      <p className="font-bold text-sm">{item.name}</p>
                      <p className="text-[11px] opacity-60">
                        {item.sku} • {item.storageLocation || 'Kitchen'}
                      </p>
                    </td>
                    <td>{item.category}</td>
                    <td className="font-bold text-sm">
                      {item.quantity} {item.unit}
                    </td>
                    <td>
                      {item.lowStockThreshold} {item.unit}
                    </td>
                    <td>
                      <Badge variant={item.quantity === 0 ? 'danger' : isLow ? 'gold' : 'green'}>
                        {item.quantity === 0 ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                      </Badge>
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          placeholder={`Qty (${item.unit})`}
                          value={adjustAmounts[item._id] || ''}
                          onChange={(e) =>
                            setAdjustAmounts((prev) => ({ ...prev, [item._id]: e.target.value }))
                          }
                          className="w-24 rounded-lg border border-caramel/25 bg-white dark:bg-espresso-900 px-2 py-1 text-xs"
                        />
                        <input
                          placeholder="Note (e.g. Morning prep)"
                          value={adjustReasons[item._id] || ''}
                          onChange={(e) =>
                            setAdjustReasons((prev) => ({ ...prev, [item._id]: e.target.value }))
                          }
                          className="w-32 rounded-lg border border-caramel/25 bg-white dark:bg-espresso-900 px-2 py-1 text-xs"
                        />
                        <Button
                          size="sm"
                          variant="forest"
                          onClick={() =>
                            void handleAdjustStock(
                              item,
                              customAmt || 100,
                              'purchase_in',
                              'Restocked in kitchen'
                            )
                          }
                        >
                          <Plus className="h-3 w-3" /> Add {customAmt || 100}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void handleAdjustStock(
                              item,
                              -(customAmt || 50),
                              'adjustment',
                              'Used in kitchen'
                            )
                          }
                        >
                          <Minus className="h-3 w-3" /> Use {customAmt || 50}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
