export type UserRole =
  | 'super_admin'
  | 'manager'
  | 'cashier'
  | 'waiter'
  | 'kitchen'
  | 'customer'
  | 'delivery_partner';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  branchId?: string;
  permissions?: string[];
}

export interface MenuCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
}

export interface VariantOption {
  label: string;
  priceDelta: number;
  isDefault?: boolean;
}

export interface VariantGroup {
  name: string;
  group: string;
  isRequired: boolean;
  options: VariantOption[];
}

export interface AddOnItem {
  name: string;
  price: number;
  isVeg?: boolean;
}

export interface MenuItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: string | { _id: string; name: string; slug: string };
  categoryName: string;
  subCategory?: string;
  price: number;
  discountPrice?: number;
  image: string;
  gallery: string[];
  tags: string[];
  prepTimeMinutes: number;
  calories: number;
  spiceLevel: 'None' | 'Mild' | 'Medium' | 'Hot';
  ingredients: string[];
  allergens: string[];
  dietary: {
    isVeg: boolean;
    isVegan: boolean;
    isJain: boolean;
    isGlutenFree: boolean;
    isSpicy: boolean;
  };
  badges: {
    isBestseller: boolean;
    isNew: boolean;
    isChefSpecial: boolean;
    isDailySpecial: boolean;
    isLimitedOffer: boolean;
  };
  variants: VariantGroup[];
  addOns: AddOnItem[];
  isAvailable: boolean;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  orderCount: number;
  kitchenStation: 'Barista' | 'Hot Kitchen' | 'Bakery' | 'Cold Bar';
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  image?: string;
  quantity: number;
  unitPrice: number;
  selectedVariants: { group: string; label: string; priceDelta: number }[];
  selectedAddOns: { name: string; price: number }[];
  notes?: string;
  itemTotal: number;
  kitchenStation: string;
  itemStatus: 'pending' | 'preparing' | 'ready' | 'served';
}

export interface Order {
  _id: string;
  orderNumber: string;
  kotNumber: string;
  orderType: 'dine_in' | 'takeaway' | 'delivery' | 'qr_order';
  status: 'placed' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled';
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  tableNumber?: string;
  waiterName?: string;
  guestCount: number;
  deliveryAddress?: {
    street: string;
    landmark?: string;
    city: string;
    pincode: string;
  };
  items: OrderLineItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  taxRate: number;
  taxAmount: number;
  serviceCharge: number;
  packagingCharge: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'partially_paid' | 'refunded' | 'failed';
  paymentMethod: string;
  loyaltyPointsEarned: number;
  notes?: string;
  placedAt: string;
  createdAt: string;
}

export type TableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning' | 'inactive';

export interface CafeTable {
  _id: string;
  tableNumber: string;
  name: string;
  capacity: number;
  zone: string;
  status: TableStatus;
  currentOrderId?: {
    _id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    customerName: string;
    placedAt: string;
  };
  qrCodeUrl: string;
  tablePin?: string;
  shape: 'square' | 'round' | 'rectangle';
}

export interface Reservation {
  _id: string;
  reservationCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  occasion: string;
  seatingPreference: string;
  specialRequest?: string;
  tableNumber?: string;
  status: string;
  confirmationSent: boolean;
}
