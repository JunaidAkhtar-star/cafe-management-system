'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { DishCard } from '@/components/customer/DishCard';
import { useCartStore } from '@/store/useCartStore';
import { useMenuStore } from '@/store/useMenuStore';

function MenuContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const badgeParam = searchParams.get('badge') || '';

  const {
    categories,
    items: allItems,
    loaded,
    fetchAll,
    updateItemAvailability,
  } = useMenuStore();

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [dietary, setDietary] = useState('all');
  const [badge, setBadge] = useState(badgeParam);
  const [sort, setSort] = useState('popular');

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // Real-time stock sync
  useEffect(() => {
    const socket = getSocket();
    const handleAvailability = ({ itemId, isAvailable }: { itemId: string; isAvailable: boolean }) => {
      updateItemAvailability(itemId, isAvailable);
    };
    socket.on('menu:availability', handleAvailability);
    return () => {
      socket.off('menu:availability', handleAvailability);
    };
  }, [updateItemAvailability]);

  // Instant 0ms client-side filtering & sorting
  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = allItems.filter((item) => {
      if (
        selectedCategory !== 'all' &&
        item.categoryName.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const match =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q) ||
          item.tags?.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }
      if (dietary === 'veg' && !item.dietary?.isVeg) return false;
      if (dietary === 'nonveg' && item.dietary?.isVeg) return false;
      if (dietary === 'vegan' && !item.dietary?.isVegan) return false;
      if (dietary === 'jain' && !item.dietary?.isJain) return false;
      if (dietary === 'gluten_free' && !item.dietary?.isGlutenFree) return false;

      if (badge === 'bestseller' && !item.badges?.isBestseller) return false;
      if (badge === 'new' && !item.badges?.isNew) return false;
      if (badge === 'chef_special' && !item.badges?.isChefSpecial) return false;
      if (badge === 'daily_special' && !item.badges?.isDailySpecial) return false;

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'price_asc') return (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price);
      if (sort === 'price_desc') return (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price);
      if (sort === 'rating') return (b.rating || 0) - (a.rating || 0);
      return (b.orderCount || 0) - (a.orderCount || 0);
    });
  }, [allItems, selectedCategory, search, dietary, badge, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
            Freshly Prepared To Order
          </span>
          <h1 className="font-serif text-4xl font-bold mt-1">Mootku Cafe Menu</h1>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-caramel" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Cappuccino, Croissant, Paneer Pizza..."
              className="w-full rounded-xl border border-caramel/30 bg-white/90 dark:bg-espresso-900 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-caramel"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={dietary}
              onChange={(e) => setDietary(e.target.value)}
              className="w-full rounded-xl border border-caramel/30 bg-white/90 dark:bg-espresso-900 px-3 py-2.5 text-sm"
            >
              <option value="all">All Dietary Preferences</option>
              <option value="veg">Pure Veg Only</option>
              <option value="vegan">Vegan Friendly</option>
              <option value="jain">Jain Option</option>
              <option value="gluten_free">Gluten Free</option>
              <option value="nonveg">Non-Veg</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              className="w-full rounded-xl border border-caramel/30 bg-white/90 dark:bg-espresso-900 px-3 py-2.5 text-sm"
            >
              <option value="">All Highlights</option>
              <option value="bestseller">★ Bestsellers</option>
              <option value="chef_special">Chef&apos;s Special</option>
              <option value="daily_special">Daily Special</option>
              <option value="new">New Arrivals</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <SlidersHorizontal className="absolute left-3 top-3 h-4 w-4 text-caramel pointer-events-none" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-xl border border-caramel/30 bg-white/90 dark:bg-espresso-900 pl-9 pr-3 py-2.5 text-sm"
              >
                <option value="popular">Most Popular</option>
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                : 'bg-caramel/10 hover:bg-caramel/20'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => setSelectedCategory(cat.name)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory.toLowerCase() === cat.name.toLowerCase()
                  ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                  : 'bg-caramel/10 hover:bg-caramel/20'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {!loaded ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-80 rounded-3xl bg-caramel/10 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card rounded-3xl p-14 text-center space-y-3">
          <Sparkles className="mx-auto h-10 w-10 text-caramel" />
          <h3 className="font-serif text-2xl font-bold">No dishes matched your filter</h3>
          <p className="text-sm opacity-75">Try clearing your search or selecting another category.</p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearch('');
              setDietary('all');
              setBadge('');
            }}
            className="mt-2 rounded-xl bg-espresso px-5 py-2.5 text-xs font-semibold text-cream"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <DishCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center">Loading Mootku Cafe menu...</div>}>
      <MenuContent />
    </Suspense>
  );
}
