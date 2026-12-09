import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MenuItem } from '@/types';

export interface CartItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  slug: string;
  image: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  selectedVariants: { group: string; label: string; priceDelta: number }[];
  selectedAddOns: { name: string; price: number }[];
  notes?: string;
}

interface CartState {
  items: CartItem[];
  orderType: 'dine_in' | 'takeaway' | 'delivery' | 'qr_order';
  tableNumber: string;
  tablePin: string;
  couponCode: string;
  couponDiscount: number;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  setOrderType: (type: 'dine_in' | 'takeaway' | 'delivery' | 'qr_order') => void;
  setTableNumber: (table: string) => void;
  setTablePin: (pin: string) => void;
  setCoupon: (code: string, discount: number) => void;
  addItem: (params: {
    item: MenuItem;
    quantity?: number;
    selectedVariants?: { group: string; label: string; priceDelta: number }[];
    selectedAddOns?: { name: string; price: number }[];
    notes?: string;
  }) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getTotalItems: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      orderType: 'takeaway',
      tableNumber: '',
      tablePin: '',
      couponCode: '',
      couponDiscount: 0,
      isOpen: false,

      setOpen: (isOpen) => set({ isOpen }),
      setOrderType: (orderType) => set({ orderType }),
      setTableNumber: (tableNumber) =>
        set({
          tableNumber,
          ...(tableNumber ? { orderType: 'qr_order' } : {}),
        }),
      setTablePin: (tablePin) => set({ tablePin }),
      setCoupon: (couponCode, couponDiscount) => set({ couponCode, couponDiscount }),

      addItem: ({ item, quantity = 1, selectedVariants = [], selectedAddOns = [], notes = '' }) => {
        const basePrice = item.discountPrice ?? item.price;
        const vDelta = selectedVariants.reduce((s, v) => s + v.priceDelta, 0);
        const aDelta = selectedAddOns.reduce((s, a) => s + a.price, 0);
        const unitPrice = basePrice + vDelta + aDelta;

        const cartKey = `${item._id}:${selectedVariants
          .map((v) => v.label)
          .join('|')}:${selectedAddOns.map((a) => a.name).join('|')}:${notes}`;

        const existing = get().items.find((i) => i.cartKey === cartKey);
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.cartKey === cartKey ? { ...i, quantity: i.quantity + quantity } : i
            ),
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                cartKey,
                menuItemId: item._id,
                name: item.name,
                slug: item.slug,
                image: item.image,
                basePrice,
                unitPrice,
                quantity,
                selectedVariants,
                selectedAddOns,
                notes,
              },
            ],
          });
        }
      },

      updateQuantity: (cartKey, delta) => {
        set({
          items: get()
            .items.map((i) =>
              i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
            )
            .filter((i) => i.quantity > 0),
        });
      },

      removeItem: (cartKey) =>
        set({ items: get().items.filter((i) => i.cartKey !== cartKey) }),

      clearCart: () => set({ items: [], couponCode: '', couponDiscount: 0 }),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),

      getTotalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    { name: 'brew-bliss-cart' }
  )
);
