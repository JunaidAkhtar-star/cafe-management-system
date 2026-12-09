'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Search,
  Upload,
  Sparkles,
  Pencil,
  Check,
  X,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { MenuCategory, MenuItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { useMenuStore } from '@/store/useMenuStore';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface EditFormState {
  _id: string;
  name: string;
  category: string;
  kitchenStation: string;
  price: number;
  discountPrice: string;
  prepTimeMinutes: number;
  description: string;
  isVeg: boolean;
  isVegan: boolean;
  isBestseller: boolean;
  isChefSpecial: boolean;
  isDailySpecial: boolean;
  variants: MenuItem['variants'];
  addOns: MenuItem['addOns'];
}

export default function AdminMenuPage() {
  const { user } = useAuthStore();
  const { updateCachedItem, fetchAll } = useMenuStore();
  const isSuperAdmin = user?.role === 'super_admin';

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Quick inline base price edit (Super Admin)
  const [quickPriceId, setQuickPriceId] = useState<string | null>(null);
  const [quickPriceVal, setQuickPriceVal] = useState<string>('');
  const [savingQuickPrice, setSavingQuickPrice] = useState(false);

  // Full Edit Dish & Pricing Modal
  const [editing, setEditing] = useState<EditFormState | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: '',
    price: 199,
    discountPrice: '',
    description: '',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
    prepTimeMinutes: 8,
    calories: 240,
    kitchenStation: 'Barista',
    isVeg: true,
    isVegan: false,
    isBestseller: false,
    isChefSpecial: false,
    isDailySpecial: false,
  });

  async function loadAll() {
    try {
      const [mRes, cRes] = await Promise.all([
        apiFetch<{ items: MenuItem[] }>('/menu/items?includeInactive=true'),
        apiFetch<{ categories: MenuCategory[] }>('/menu/categories?includeInactive=true'),
      ]);
      setItems(mRes.items);
      setCategories(cRes.categories);
      if (!form.category && cRes.categories[0]) {
        setForm((f) => ({ ...f, category: cRes.categories[0]._id }));
      }
    } catch {
      // Ignore
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleToggleStock(item: MenuItem) {
    try {
      await apiFetch(`/menu/items/${item._id}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      setItems((prev) =>
        prev.map((i) => (i._id === item._id ? { ...i, isAvailable: !i.isAvailable } : i))
      );
      toast.success(`${item.name} marked ${!item.isAvailable ? 'In Stock' : 'Out of Stock'}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleQuickPriceSave(item: MenuItem) {
    if (!isSuperAdmin) return;
    const nextPrice = Number(quickPriceVal);
    if (!Number.isFinite(nextPrice) || nextPrice < 0) {
      toast.error('Please enter a valid price');
      return;
    }
    setSavingQuickPrice(true);
    try {
      const res = await apiFetch<{ item: MenuItem }>(`/menu/items/${item._id}`, {
        method: 'PUT',
        body: JSON.stringify({ price: nextPrice }),
      });
      setItems((prev) => prev.map((i) => (i._id === item._id ? res.item : i)));
      updateCachedItem(res.item);
      setQuickPriceId(null);
      toast.success(`${item.name} price updated to ${formatCurrency(nextPrice)}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingQuickPrice(false);
    }
  }

  function openEditModal(item: MenuItem) {
    const categoryId =
      typeof item.category === 'string'
        ? item.category
        : (item.category as any)?._id || categories.find((c) => c.name === item.categoryName)?._id || '';

    setEditing({
      _id: item._id,
      name: item.name,
      category: categoryId,
      kitchenStation: item.kitchenStation,
      price: item.price,
      discountPrice: item.discountPrice !== undefined ? String(item.discountPrice) : '',
      prepTimeMinutes: item.prepTimeMinutes,
      description: item.description,
      isVeg: Boolean(item.dietary?.isVeg),
      isVegan: Boolean(item.dietary?.isVegan),
      isBestseller: Boolean(item.badges?.isBestseller),
      isChefSpecial: Boolean(item.badges?.isChefSpecial),
      isDailySpecial: Boolean(item.badges?.isDailySpecial),
      variants: JSON.parse(JSON.stringify(item.variants || [])),
      addOns: JSON.parse(JSON.stringify(item.addOns || [])),
    });
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      const payload: Record<string, any> = {
        name: editing.name,
        category: editing.category,
        kitchenStation: editing.kitchenStation,
        prepTimeMinutes: Number(editing.prepTimeMinutes),
        description: editing.description,
        'dietary.isVeg': editing.isVeg,
        'dietary.isVegan': editing.isVegan,
        'badges.isBestseller': editing.isBestseller,
        'badges.isChefSpecial': editing.isChefSpecial,
        'badges.isDailySpecial': editing.isDailySpecial,
        'badges.isLimitedOffer': Boolean(editing.discountPrice.trim()),
      };

      if (isSuperAdmin) {
        payload.price = Number(editing.price);
        payload.discountPrice = editing.discountPrice.trim()
          ? Number(editing.discountPrice)
          : null;
        payload.variants = editing.variants;
        payload.addOns = editing.addOns;
      }

      const res = await apiFetch<{ item: MenuItem }>(`/menu/items/${editing._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setItems((prev) => prev.map((i) => (i._id === editing._id ? res.item : i)));
      updateCachedItem(res.item);
      setEditing(null);
      toast.success(`Updated ${res.item.name}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiFetch<{ url: string }>('/settings/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((f) => ({ ...f, image: res.url }));
      toast.success('Image uploaded!');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleCreateDish(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/menu/items', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          price: Number(form.price),
          discountPrice: form.discountPrice ? Number(form.discountPrice) : undefined,
          description: form.description,
          image: form.image,
          prepTimeMinutes: Number(form.prepTimeMinutes),
          calories: Number(form.calories),
          kitchenStation: form.kitchenStation,
          dietary: {
            isVeg: form.isVeg,
            isVegan: form.isVegan,
            isJain: false,
            isGlutenFree: false,
            isSpicy: false,
          },
          badges: {
            isBestseller: form.isBestseller,
            isChefSpecial: form.isChefSpecial,
            isDailySpecial: form.isDailySpecial,
            isNew: true,
            isLimitedOffer: Boolean(form.discountPrice),
          },
        }),
      });
      toast.success('Dish added to live menu!');
      setShowForm(false);
      await loadAll();
      void fetchAll(true);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiFetch('/menu/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName }),
      });
      setNewCatName('');
      toast.success('Category created!');
      await loadAll();
      void fetchAll(true);
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/menu/items/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i._id !== id));
      void fetchAll(true);
      toast.success('Dish deleted');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  const filtered = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.categoryName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell
      title="Menu & Specials Management"
      subtitle={
        isSuperAdmin
          ? 'Super Admin pricing control, instant out-of-stock toggles & category manager'
          : 'Instant out-of-stock toggles, daily specials & category manager (price edits reserved for Super Admin)'
      }
      actions={
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" /> Add New Dish
        </Button>
      }
    >
      {/* Quick Category Add */}
      <form onSubmit={handleCreateCategory} className="glass-card rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <input
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="New Category Name (e.g. Cold Brews)"
          className="flex-1 min-w-[220px] rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
        />
        <Button type="submit" variant="secondary" size="sm">Create Category</Button>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-caramel" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter dishes..."
            className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </form>

      {/* Add Dish Form */}
      {showForm && (
        <form onSubmit={handleCreateDish} className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-caramel" /> Create Menu Item
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Dish Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            <select
              value={form.kitchenStation}
              onChange={(e) => setForm({ ...form, kitchenStation: e.target.value })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            >
              {['Barista', 'Hot Kitchen', 'Bakery', 'Cold Bar'].map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              required
              type="number"
              placeholder="Price (₹)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Offer Price (₹ optional)"
              value={form.discountPrice}
              onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Prep Time (mins)"
              value={form.prepTimeMinutes}
              onChange={(e) => setForm({ ...form, prepTimeMinutes: Number(e.target.value) })}
              className="rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
            />
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-caramel px-3 py-2 text-xs cursor-pointer">
              <Upload className="h-4 w-4 text-caramel" /> Upload Image
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            </label>
          </div>

          <textarea
            required
            rows={2}
            placeholder="Dish Description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3.5 py-2 text-sm"
          />

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} /> Vegetarian</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isVegan} onChange={(e) => setForm({ ...form, isVegan: e.target.checked })} /> Vegan</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isBestseller} onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })} /> Bestseller</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isChefSpecial} onChange={(e) => setForm({ ...form, isChefSpecial: e.target.checked })} /> Chef&apos;s Special</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isDailySpecial} onChange={(e) => setForm({ ...form, isDailySpecial: e.target.checked })} /> Daily Special</label>
          </div>

          <div className="flex gap-2">
            <Button type="submit">Save Dish</Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Dishes Table */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 overflow-x-auto">
        <table className="w-full min-w-[740px] text-xs">
          <thead>
            <tr className="border-b border-caramel/20 text-left opacity-70">
              <th className="py-2.5">Dish</th>
              <th>Category</th>
              <th>Station</th>
              <th>Price</th>
              <th>Orders</th>
              <th>Stock Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-caramel/10">
            {filtered.map((item) => (
              <tr key={item._id}>
                <td className="py-3 flex items-center gap-3">
                  <img src={item.image} alt={item.name} className="h-10 w-10 rounded-xl object-cover" />
                  <div>
                    <p className="font-bold text-sm">{item.name}</p>
                    <div className="flex gap-1 mt-0.5">
                      {item.badges?.isBestseller && <Badge variant="gold">Bestseller</Badge>}
                      {item.badges?.isDailySpecial && <Badge variant="espresso">Daily Special</Badge>}
                    </div>
                  </div>
                </td>
                <td>{item.categoryName}</td>
                <td>{item.kitchenStation}</td>
                <td className="font-bold">
                  {isSuperAdmin && quickPriceId === item._id ? (
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={quickPriceVal}
                        onChange={(e) => setQuickPriceVal(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleQuickPriceSave(item);
                          }
                          if (e.key === 'Escape') setQuickPriceId(null);
                        }}
                        autoFocus
                        className="w-20 rounded-lg border border-caramel bg-white dark:bg-espresso-900 px-2 py-1 text-xs font-bold"
                      />
                      <button
                        type="button"
                        disabled={savingQuickPrice}
                        onClick={() => void handleQuickPriceSave(item)}
                        className="rounded-lg bg-forest p-1 text-white hover:opacity-90"
                        title="Save price"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickPriceId(null)}
                        className="rounded-lg border border-caramel/30 p-1 hover:bg-caramel/10"
                        title="Cancel"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5">
                      <span>{formatCurrency(item.discountPrice ?? item.price)}</span>
                      {item.discountPrice && (
                        <span className="text-[10px] line-through opacity-50">
                          {formatCurrency(item.price)}
                        </span>
                      )}
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickPriceId(item._id);
                            setQuickPriceVal(String(item.price));
                          }}
                          className="rounded-md p-1 text-caramel hover:bg-caramel/15"
                          title="Quick edit base price"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}
                </td>
                <td>{item.orderCount}</td>
                <td>
                  <button
                    onClick={() => void handleToggleStock(item)}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      item.isAvailable
                        ? 'bg-forest/15 text-forest dark:text-emerald-300'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                  </button>
                </td>
                <td>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-caramel/30 px-2.5 py-1 font-semibold text-espresso dark:text-gold hover:bg-caramel/15 transition"
                      title={isSuperAdmin ? 'Edit dish & prices' : 'Edit dish details'}
                    >
                      <Pencil className="h-3 w-3" /> {isSuperAdmin ? 'Edit Price' : 'Edit'}
                    </button>
                    <button
                      onClick={() => void handleDelete(item._id)}
                      className="text-red-500 hover:text-red-700 p-1.5"
                      title="Delete dish"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Full Edit Dish & Pricing Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveEdit}
            className="glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-cream-50 dark:bg-espresso-950 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-caramel/20 pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold">Edit Dish &amp; Pricing</h2>
                <p className="text-xs opacity-70">
                  {isSuperAdmin
                    ? 'Update base price, offer price, variant prices, add-on prices & dish details.'
                    : 'Signed in as Manager. Pricing fields are locked to Super Admin.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl p-1.5 hover:bg-caramel/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold">Dish Name</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Kitchen Station</label>
                <select
                  value={editing.kitchenStation}
                  onChange={(e) => setEditing({ ...editing, kitchenStation: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                >
                  {['Barista', 'Hot Kitchen', 'Bakery', 'Cold Bar'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pricing Section (Super Admin Editable) */}
            <div className="rounded-2xl border border-caramel/30 bg-caramel/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-caramel">
                  Dish Pricing (₹)
                </p>
                {!isSuperAdmin && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <Lock className="h-3 w-3" /> Super Admin Only
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-semibold">Base Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    disabled={!isSuperAdmin}
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2 text-sm font-bold disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-semibold">Offer / Discount Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!isSuperAdmin}
                    placeholder="Leave blank for no discount"
                    value={editing.discountPrice}
                    onChange={(e) => setEditing({ ...editing, discountPrice: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2 text-sm disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="font-semibold">Prep Time (mins)</label>
                  <input
                    type="number"
                    min={1}
                    value={editing.prepTimeMinutes}
                    onChange={(e) => setEditing({ ...editing, prepTimeMinutes: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Variant Option Prices */}
            {editing.variants.length > 0 && (
              <div className="space-y-2 text-xs">
                <p className="font-bold uppercase tracking-wider text-caramel">Variant Price Adjustments (₹)</p>
                <div className="space-y-2">
                  {editing.variants.map((vg, vgIdx) => (
                    <div key={vg.name} className="rounded-2xl border border-caramel/20 p-3 space-y-2">
                      <p className="font-semibold">{vg.name}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {vg.options.map((opt, optIdx) => (
                          <div key={opt.label} className="flex items-center justify-between gap-2 rounded-xl bg-white/70 dark:bg-espresso-900/70 px-3 py-1.5">
                            <span className="truncate">{opt.label}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="opacity-60">+₹</span>
                              <input
                                type="number"
                                disabled={!isSuperAdmin}
                                value={opt.priceDelta}
                                onChange={(e) => {
                                  const next = [...editing.variants];
                                  next[vgIdx].options[optIdx].priceDelta = Number(e.target.value);
                                  setEditing({ ...editing, variants: next });
                                }}
                                className="w-16 rounded-lg border border-caramel/25 bg-white dark:bg-espresso-950 px-2 py-1 text-xs font-bold disabled:opacity-60"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add-On Prices */}
            {editing.addOns.length > 0 && (
              <div className="space-y-2 text-xs">
                <p className="font-bold uppercase tracking-wider text-caramel">Add-On Prices (₹)</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {editing.addOns.map((ao, idx) => (
                    <div key={ao.name} className="flex items-center justify-between gap-2 rounded-xl border border-caramel/20 px-3 py-2">
                      <span className="truncate">{ao.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="opacity-60">₹</span>
                        <input
                          type="number"
                          min={0}
                          disabled={!isSuperAdmin}
                          value={ao.price}
                          onChange={(e) => {
                            const next = [...editing.addOns];
                            next[idx].price = Number(e.target.value);
                            setEditing({ ...editing, addOns: next });
                          }}
                          className="w-16 rounded-lg border border-caramel/25 bg-white dark:bg-espresso-950 px-2 py-1 text-xs font-bold disabled:opacity-60"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs">
              <label className="font-semibold">Description</label>
              <textarea
                rows={2}
                required
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-caramel/25 bg-white dark:bg-espresso-900 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.isVeg} onChange={(e) => setEditing({ ...editing, isVeg: e.target.checked })} /> Vegetarian</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.isVegan} onChange={(e) => setEditing({ ...editing, isVegan: e.target.checked })} /> Vegan</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.isBestseller} onChange={(e) => setEditing({ ...editing, isBestseller: e.target.checked })} /> Bestseller</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.isChefSpecial} onChange={(e) => setEditing({ ...editing, isChefSpecial: e.target.checked })} /> Chef&apos;s Special</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={editing.isDailySpecial} onChange={(e) => setEditing({ ...editing, isDailySpecial: e.target.checked })} /> Daily Special</label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-caramel/20">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
