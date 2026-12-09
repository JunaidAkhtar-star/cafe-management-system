import { create } from 'zustand';
import { apiFetch } from '@/lib/api';
import { User } from '@/types';

interface CustomerProfile {
  loyaltyPoints: number;
  walletBalance: number;
  tier: 'Bronze' | 'Silver' | 'Gold';
  referralCode: string;
  favorites: any[];
  addresses: any[];
  totalOrders: number;
  totalSpent: number;
}

interface AuthState {
  user: User | null;
  customer: CustomerProfile | null;
  staff: any | null;
  isLoading: boolean;
  initialized: boolean;
  fetchMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    referralCode?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  setCustomer: (customer: CustomerProfile | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  customer: null,
  staff: null,
  isLoading: false,
  initialized: false,

  fetchMe: async () => {
    try {
      set({ isLoading: true });
      const data = await apiFetch('/auth/me');
      set({
        user: data.user,
        customer: data.customer || null,
        staff: data.staff || null,
        initialized: true,
        isLoading: false,
      });
    } catch {
      set({ user: null, customer: null, staff: null, initialized: true, isLoading: false });
    }
  },

  login: async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token && typeof window !== 'undefined') {
      localStorage.setItem('bnb_token', data.token);
    }
    set({
      user: data.user,
      customer: data.customer || null,
      staff: data.staff || null,
      initialized: true,
    });
    return data.user;
  },

  register: async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token && typeof window !== 'undefined') {
      localStorage.setItem('bnb_token', data.token);
    }
    set({
      user: data.user,
      customer: data.customer || null,
      staff: null,
      initialized: true,
    });
    return data.user;
  },

  logout: async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('bnb_token');
      }
      set({ user: null, customer: null, staff: null });
    }
  },

  setCustomer: (customer) => set({ customer }),
}));
