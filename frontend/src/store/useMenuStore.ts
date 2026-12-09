import { create } from 'zustand';
import { apiFetch } from '@/lib/api';
import { CafeTable, MenuCategory, MenuItem } from '@/types';

interface MenuStoreState {
  categories: MenuCategory[];
  items: MenuItem[];
  tables: CafeTable[];
  loaded: boolean;
  lastFetchedAt: number;
  fetchAll: (force?: boolean) => Promise<void>;
  updateItemAvailability: (itemId: string, isAvailable: boolean) => void;
  updateCachedItem: (updated: MenuItem) => void;
}

const STALE_MS = 60_000;

export const useMenuStore = create<MenuStoreState>((set, get) => ({
  categories: [],
  items: [],
  tables: [],
  loaded: false,
  lastFetchedAt: 0,

  fetchAll: async (force = false) => {
    const { loaded, lastFetchedAt } = get();
    if (!force && loaded && Date.now() - lastFetchedAt < STALE_MS) {
      return;
    }

    try {
      const [catRes, itemRes, tableRes] = await Promise.all([
        apiFetch<{ categories: MenuCategory[] }>('/menu/categories'),
        apiFetch<{ items: MenuItem[] }>('/menu/items'),
        apiFetch<{ tables: CafeTable[] }>('/tables').catch(() => ({ tables: [] })),
      ]);
      set({
        categories: catRes.categories,
        items: itemRes.items,
        tables: tableRes.tables,
        loaded: true,
        lastFetchedAt: Date.now(),
      });
    } catch {
      set({ loaded: true });
    }
  },

  updateItemAvailability: (itemId, isAvailable) => {
    set({
      items: get().items.map((item) =>
        item._id === itemId ? { ...item, isAvailable } : item
      ),
    });
  },

  updateCachedItem: (updated) => {
    set({
      items: get().items.map((item) =>
        item._id === updated._id ? updated : item
      ),
    });
  },
}));
