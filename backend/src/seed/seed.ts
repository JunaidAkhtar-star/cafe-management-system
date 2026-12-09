import crypto from 'crypto';
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import {
  AddOn,
  Coupon,
  Customer,
  InventoryItem,
  MenuCategory,
  MenuItem,
  Offer,
  Order,
  OrderItem,
  Payment,
  PurchaseOrder,
  Recipe,
  Reservation,
  Review,
  RolePermission,
  Setting,
  Staff,
  StockMovement,
  Supplier,
  Table,
  User,
  Variant,
} from '../models';
import { CATEGORY_SEED, MENU_ITEM_SEED } from './seedData';

async function seed() {
  console.log('🌱 Connecting to MongoDB Atlas...');
  await connectDB();

  console.log('🧹 Clearing existing Brew & Bliss collections...');
  await Promise.all([
    User.deleteMany({}),
    RolePermission.deleteMany({}),
    Staff.deleteMany({}),
    Customer.deleteMany({}),
    MenuCategory.deleteMany({}),
    Variant.deleteMany({}),
    AddOn.deleteMany({}),
    MenuItem.deleteMany({}),
    Order.deleteMany({}),
    OrderItem.deleteMany({}),
    Table.deleteMany({}),
    Reservation.deleteMany({}),
    Payment.deleteMany({}),
    Coupon.deleteMany({}),
    Offer.deleteMany({}),
    InventoryItem.deleteMany({}),
    Supplier.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    StockMovement.deleteMany({}),
    Recipe.deleteMany({}),
    Review.deleteMany({}),
    Setting.deleteMany({}),
  ]);

  // 1. Settings
  await Setting.create({
    cafeName: 'Mootku Cafe & Resto',
    tagline: 'Food For Every Mood',
    logoUrl: '/images/mootku-logo.png',
    faviconUrl: '/images/mootku-logo.png',
    primaryColor: '#4B2E2A',
    accentColor: '#C08A5A',
    email: 'mootkucafe@gmail.com',
    phone: '+91 79780 49569',
    whatsappNumber: '917978049569',
    address: '1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016',
    gstNumber: '21AABCM1234D1Z5',
    taxRate: 5,
    serviceChargePercent: 5,
    packagingCharge: 20,
    deliveryCharge: 40,
    freeDeliveryAbove: 599,
    loyaltyPointsPer100: 10,
    openingHours: [
      { day: 'Monday', open: '11:00', close: '23:00', closed: false },
      { day: 'Tuesday', open: '11:00', close: '23:00', closed: false },
      { day: 'Wednesday', open: '11:00', close: '23:00', closed: false },
      { day: 'Thursday', open: '11:00', close: '23:00', closed: false },
      { day: 'Friday', open: '11:00', close: '23:00', closed: false },
      { day: 'Saturday', open: '11:00', close: '23:00', closed: false },
      { day: 'Sunday', open: '11:00', close: '23:00', closed: false },
    ],
    branches: [
      {
        branchId: 'main-branch',
        name: 'Niladri Vihar Flagship (ATM Square)',
        address: '1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016',
        phone: '+91 79780 49569',
        email: 'mootkucafe@gmail.com',
        openingHours: '11:00 AM – 11:00 PM',
        isActive: true,
      },
      {
        branchId: 'patia-branch',
        name: 'Chandrasekharpur Express Lounge',
        address: 'KIIT Square Road, Chandrasekharpur, Bhubaneswar, Odisha 751024',
        phone: '+91 77610 34280',
        email: 'mootkucafe@gmail.com',
        openingHours: '11:00 AM – 11:00 PM',
        isActive: true,
      },
    ],
  });

  // 2. Roles & Permissions
  await RolePermission.insertMany([
    {
      role: 'super_admin',
      displayName: 'Super Admin',
      description: 'Full platform control across all outlets, settings, roles, and financials',
      permissions: ['*'],
    },
    {
      role: 'manager',
      displayName: 'Café Owner / Manager',
      description: 'Manage menu, inventory, staff, offers, analytics, POS, and reservations',
      permissions: ['menu:manage', 'orders:manage', 'inventory:manage', 'staff:manage', 'analytics:view', 'settings:manage'],
    },
    {
      role: 'cashier',
      displayName: 'Cashier / POS Staff',
      description: 'Operate POS billing, settle payments, print KOT & GST invoices',
      permissions: ['pos:operate', 'orders:manage', 'tables:manage', 'payments:collect'],
    },
    {
      role: 'waiter',
      displayName: 'Waiter / Captain',
      description: 'Take table orders, manage reservations and table statuses',
      permissions: ['pos:operate', 'tables:manage', 'reservations:manage'],
    },
    {
      role: 'kitchen',
      displayName: 'Kitchen Staff / Chef',
      description: 'View live Kitchen Display System, update dish preparation status, toggle stock',
      permissions: ['kitchen:operate', 'menu:stock'],
    },
    {
      role: 'delivery_partner',
      displayName: 'Delivery Partner',
      description: 'View and complete assigned delivery orders',
      permissions: ['delivery:operate'],
    },
    {
      role: 'customer',
      displayName: 'Customer',
      description: 'Order online/QR, reserve tables, track orders, earn loyalty rewards',
      permissions: ['orders:create', 'reservations:create', 'reviews:create'],
    },
  ]);

  // 3. Users, Staff & Customers
  const adminUser = await User.create({
    name: 'Vikramaditya Rao',
    email: env.SEED_ROLES.admin.email,
    phone: '+91 79780 49569',
    password: env.SEED_ROLES.admin.password,
    role: 'super_admin',
  });
  const managerUser = await User.create({
    name: 'Ananya Mohanty',
    email: env.SEED_ROLES.manager.email,
    phone: '+91 95563 10274',
    password: env.SEED_ROLES.manager.password,
    role: 'manager',
  });
  const cashierUser = await User.create({
    name: 'Rohan Patnaik',
    email: env.SEED_ROLES.cashier.email,
    phone: '+91 77610 34280',
    password: env.SEED_ROLES.cashier.password,
    role: 'cashier',
  });
  const waiterUser = await User.create({
    name: 'Kabir Panda',
    email: env.SEED_ROLES.waiter.email,
    phone: '+91 98610 00004',
    password: env.SEED_ROLES.waiter.password,
    role: 'waiter',
  });
  const chefUser = await User.create({
    name: 'Chef Arjun Nayak',
    email: env.SEED_ROLES.chef.email,
    phone: '+91 98610 00005',
    password: env.SEED_ROLES.chef.password,
    role: 'kitchen',
  });
  const deliveryUser = await User.create({
    name: 'Siddharth Sahoo',
    email: env.SEED_ROLES.delivery.email,
    phone: '+91 98610 00006',
    password: env.SEED_ROLES.delivery.password,
    role: 'delivery_partner',
  });

  const customer1 = await User.create({
    name: 'Aarav Sharma',
    email: env.SEED_ROLES.customer.email,
    phone: '+91 98111 22334',
    password: env.SEED_ROLES.customer.password,
    role: 'customer',
  });
  const customer2 = await User.create({
    name: 'Meera Iyer',
    email: env.SEED_ROLES.customer2.email,
    phone: '+91 98222 33445',
    password: env.SEED_ROLES.customer2.password,
    role: 'customer',
  });

  await Staff.insertMany([
    {
      userId: adminUser._id,
      employeeCode: 'EMP-1001',
      role: 'super_admin',
      department: 'Management',
      shiftName: 'Full Day',
      shiftStart: '09:00',
      shiftEnd: '19:00',
      salary: 95000,
      ordersHandled: 45,
      averageRating: 5.0,
    },
    {
      userId: managerUser._id,
      employeeCode: 'EMP-1002',
      role: 'manager',
      department: 'Management',
      shiftName: 'Morning',
      shiftStart: '08:00',
      shiftEnd: '17:00',
      salary: 65000,
      ordersHandled: 120,
      averageRating: 4.9,
      attendance: [{ date: new Date().toISOString().slice(0, 10), checkIn: new Date(), status: 'present', hoursWorked: 6.5 }],
    },
    {
      userId: cashierUser._id,
      employeeCode: 'EMP-1003',
      role: 'cashier',
      department: 'Front of House',
      shiftName: 'Morning',
      shiftStart: '08:00',
      shiftEnd: '16:00',
      salary: 28000,
      ordersHandled: 318,
      averageRating: 4.8,
      attendance: [{ date: new Date().toISOString().slice(0, 10), checkIn: new Date(), status: 'present', hoursWorked: 7.0 }],
    },
    {
      userId: waiterUser._id,
      employeeCode: 'EMP-1004',
      role: 'waiter',
      department: 'Front of House',
      shiftName: 'Afternoon',
      shiftStart: '12:00',
      shiftEnd: '21:00',
      salary: 24000,
      ordersHandled: 274,
      averageRating: 4.9,
      attendance: [{ date: new Date().toISOString().slice(0, 10), checkIn: new Date(), status: 'present', hoursWorked: 5.2 }],
    },
    {
      userId: chefUser._id,
      employeeCode: 'EMP-1005',
      role: 'kitchen',
      department: 'Kitchen',
      shiftName: 'Morning',
      shiftStart: '07:30',
      shiftEnd: '16:30',
      salary: 48000,
      ordersHandled: 412,
      averageRating: 4.9,
      attendance: [{ date: new Date().toISOString().slice(0, 10), checkIn: new Date(), status: 'present', hoursWorked: 8.0 }],
    },
    {
      userId: deliveryUser._id,
      employeeCode: 'EMP-1006',
      role: 'delivery_partner',
      department: 'Delivery',
      shiftName: 'Evening',
      shiftStart: '15:00',
      shiftEnd: '23:30',
      salary: 22000,
      ordersHandled: 96,
      averageRating: 4.7,
    },
  ]);

  // 4. Categories, Variants, AddOns, MenuItems
  const categories = await MenuCategory.insertMany(CATEGORY_SEED);
  const categoryMap = new Map(categories.map((c) => [c.name, c]));

  await Variant.insertMany([
    {
      name: 'Beverage Size',
      group: 'size',
      isRequired: true,
      options: [
        { label: 'Regular (240ml)', priceDelta: 0, isDefault: true },
        { label: 'Large (350ml)', priceDelta: 45 },
      ],
    },
    {
      name: 'Milk Choice',
      group: 'milk',
      isRequired: false,
      options: [
        { label: 'Whole Milk', priceDelta: 0, isDefault: true },
        { label: 'Oat Milk', priceDelta: 50 },
        { label: 'Almond Milk', priceDelta: 50 },
      ],
    },
  ]);

  await AddOn.insertMany([
    { name: 'Extra Espresso Shot', price: 50, category: 'Coffee', isVeg: true },
    { name: 'Hazelnut Syrup', price: 40, category: 'Coffee', isVeg: true },
    { name: 'Extra Mozzarella Cheese', price: 55, category: 'Food', isVeg: true },
    { name: 'Peri Peri Dip', price: 30, category: 'Food', isVeg: true },
  ]);

  const menuDocs = [];
  for (const entry of MENU_ITEM_SEED) {
    const cat = categoryMap.get(entry.category);
    if (!cat) continue;
    const slug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const doc = await MenuItem.create({
      name: entry.name,
      slug,
      description: entry.description,
      category: cat._id,
      categoryName: cat.name,
      price: entry.price,
      discountPrice: entry.discountPrice,
      image: entry.image,
      gallery: [entry.image],
      tags: [cat.name, entry.kitchenStation],
      prepTimeMinutes: entry.prepTimeMinutes,
      calories: entry.calories,
      spiceLevel: entry.spiceLevel || 'None',
      ingredients: entry.ingredients,
      allergens: entry.allergens,
      dietary: {
        isVeg: entry.isVeg ?? true,
        isVegan: entry.isVegan ?? false,
        isJain: entry.isJain ?? false,
        isGlutenFree: entry.isGlutenFree ?? false,
        isSpicy: entry.spiceLevel === 'Medium' || entry.spiceLevel === 'Hot',
      },
      badges: {
        isBestseller: entry.isBestseller ?? false,
        isNew: entry.isNew ?? false,
        isChefSpecial: entry.isChefSpecial ?? false,
        isDailySpecial: entry.isDailySpecial ?? false,
        isLimitedOffer: Boolean(entry.discountPrice),
      },
      variants: entry.variants || [],
      addOns: entry.addOns || [],
      isAvailable: true,
      isActive: true,
      rating: 4.6 + Math.round(Math.random() * 4) * 0.1,
      reviewCount: Math.floor(12 + Math.random() * 60),
      orderCount: entry.orderCount ?? Math.floor(40 + Math.random() * 120),
      kitchenStation: entry.kitchenStation,
    });
    menuDocs.push(doc);
  }

  const menuByName = new Map(menuDocs.map((m) => [m.name, m]));

  // Customers with favorites
  await Customer.create({
    userId: customer1._id,
    loyaltyPoints: 640,
    walletBalance: 450,
    tier: 'Gold',
    referralCode: `BNB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    totalOrders: 18,
    totalSpent: 16420,
    lastOrderAt: new Date(),
    favorites: [menuByName.get('Cappuccino')?._id, menuByName.get('Croissant')?._id, menuByName.get('Tiramisu')?._id].filter(Boolean),
    addresses: [
      {
        label: 'Home',
        street: '14 Palm Grove, 12th Main Indiranagar',
        landmark: 'Near Metro Station',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
        isDefault: true,
      },
    ],
  });

  await Customer.create({
    userId: customer2._id,
    loyaltyPoints: 290,
    walletBalance: 150,
    tier: 'Silver',
    referralCode: `BNB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    totalOrders: 7,
    totalSpent: 5840,
    lastOrderAt: new Date(),
    favorites: [menuByName.get('Caramel Macchiato')?._id, menuByName.get('Cheesecake')?._id].filter(Boolean),
  });

  // 5. Tables
  const tableSpecs = [
    { tableNumber: 'T1', name: 'Window Booth 1', capacity: 2, zone: 'Window Booth', shape: 'round', status: 'available' },
    { tableNumber: 'T2', name: 'Window Booth 2', capacity: 2, zone: 'Window Booth', shape: 'round', status: 'occupied' },
    { tableNumber: 'T3', name: 'Roastery Bar 1', capacity: 4, zone: 'Roastery Bar', shape: 'square', status: 'available' },
    { tableNumber: 'T4', name: 'Roastery Bar 2', capacity: 4, zone: 'Roastery Bar', shape: 'square', status: 'occupied' },
    { tableNumber: 'T5', name: 'Lounge Table 5', capacity: 4, zone: 'Indoor Lounge', shape: 'round', status: 'reserved' },
    { tableNumber: 'T6', name: 'Lounge Table 6', capacity: 6, zone: 'Indoor Lounge', shape: 'rectangle', status: 'available' },
    { tableNumber: 'T7', name: 'Patio Oasis 1', capacity: 4, zone: 'Patio Garden', shape: 'round', status: 'available' },
    { tableNumber: 'T8', name: 'Patio Oasis 2', capacity: 4, zone: 'Patio Garden', shape: 'round', status: 'cleaning' },
    { tableNumber: 'T9', name: 'Patio Oasis 3', capacity: 6, zone: 'Patio Garden', shape: 'rectangle', status: 'available' },
    { tableNumber: 'T10', name: 'Mezzanine Suite', capacity: 8, zone: 'Private Mezzanine', shape: 'rectangle', status: 'reserved' },
  ];

  const tables = await Table.insertMany(
    tableSpecs.map((t, idx) => {
      const tablePin = String(2401 + idx * 137);
      return {
        ...t,
        tablePin,
        qrCodeUrl: `${env.FRONTEND_URL}/menu?table=${t.tableNumber}&pin=${tablePin}`,
        position: { x: (idx % 5) * 180 + 40, y: Math.floor(idx / 5) * 160 + 40 },
      };
    })
  );

  // 6. Suppliers, Inventory, Recipes & Purchase Orders
  const [roasterSupplier, dairySupplier, bakerySupplier] = await Supplier.insertMany([
    {
      name: 'Chikmagalur Heritage Estates',
      contactPerson: 'Suresh Gowda',
      phone: '+91 98450 11223',
      email: 'orders@chikmagalurestates.in',
      address: 'Estate Road, Chikmagalur, Karnataka',
      categoriesSupplied: ['Coffee & Tea'],
      paymentTerms: 'Net 15',
      rating: 4.9,
    },
    {
      name: 'Nilgiri Organic Creamery',
      contactPerson: 'Lakshmi Menon',
      phone: '+91 98450 33445',
      email: 'supply@nilgiricreamery.in',
      address: 'Ooty Dairy Cooperative, Tamil Nadu',
      categoriesSupplied: ['Dairy & Alternatives', 'Cheese & Deli'],
      paymentTerms: 'Net 7',
      rating: 4.8,
    },
    {
      name: 'Artisan Flour & Patisserie Co.',
      contactPerson: 'Pierre D’Souza',
      phone: '+91 98450 55667',
      email: 'b2b@artisanflour.in',
      address: 'Whitefield Industrial Hub, Bengaluru',
      categoriesSupplied: ['Bakery & Flour', 'Syrups & Sauces'],
      paymentTerms: 'Net 30',
      rating: 4.7,
    },
  ]);

  const invItems = await InventoryItem.insertMany([
    {
      name: 'Single-Origin Arabica Beans',
      sku: 'INV-COF-001',
      category: 'Coffee & Tea',
      quantity: 18500,
      unit: 'g',
      purchasePricePerUnit: 1.4,
      lowStockThreshold: 3000,
      supplierId: roasterSupplier._id,
      supplierName: roasterSupplier.name,
      storageLocation: 'Espresso Bar Hopper',
    },
    {
      name: 'Whole Organic Milk',
      sku: 'INV-DRY-001',
      category: 'Dairy & Alternatives',
      quantity: 42000,
      unit: 'ml',
      purchasePricePerUnit: 0.07,
      lowStockThreshold: 8000,
      supplierId: dairySupplier._id,
      supplierName: dairySupplier.name,
      storageLocation: 'Walk-in Chiller A',
    },
    {
      name: 'Oat Milk Barista Edition',
      sku: 'INV-DRY-002',
      category: 'Dairy & Alternatives',
      quantity: 6500,
      unit: 'ml',
      purchasePricePerUnit: 0.28,
      lowStockThreshold: 7000, // Intentionally low for demo alert!
      supplierId: dairySupplier._id,
      supplierName: dairySupplier.name,
      storageLocation: 'Barista Fridge 1',
    },
    {
      name: 'French Cultured Butter',
      sku: 'INV-BAK-001',
      category: 'Bakery & Flour',
      quantity: 12,
      unit: 'kg',
      purchasePricePerUnit: 820,
      lowStockThreshold: 4,
      supplierId: bakerySupplier._id,
      supplierName: bakerySupplier.name,
      storageLocation: 'Pastry Cold Room',
    },
    {
      name: 'Belgian 70% Dark Chocolate',
      sku: 'INV-SYR-001',
      category: 'Syrups & Sauces',
      quantity: 4.5,
      unit: 'kg',
      purchasePricePerUnit: 1150,
      lowStockThreshold: 5, // Intentionally low!
      supplierId: bakerySupplier._id,
      supplierName: bakerySupplier.name,
      storageLocation: 'Dry Store Rack B',
    },
    {
      name: 'Buffalo Mozzarella Cheese',
      sku: 'INV-CHS-001',
      category: 'Cheese & Deli',
      quantity: 14,
      unit: 'kg',
      purchasePricePerUnit: 640,
      lowStockThreshold: 3,
      supplierId: dairySupplier._id,
      supplierName: dairySupplier.name,
      storageLocation: 'Kitchen Chiller 2',
    },
    {
      name: 'Eco Kraft Coffee Cups (350ml)',
      sku: 'INV-PKG-001',
      category: 'Packaging',
      quantity: 480,
      unit: 'pcs',
      purchasePricePerUnit: 5.5,
      lowStockThreshold: 100,
      supplierId: bakerySupplier._id,
      supplierName: bakerySupplier.name,
      storageLocation: 'Packaging Loft',
    },
  ]);

  const beans = invItems[0];
  const milk = invItems[1];
  const butter = invItems[3];
  const mozzarella = invItems[5];

  const cappuccino = menuByName.get('Cappuccino');
  const latte = menuByName.get('Latte');
  const margherita = menuByName.get('Margherita Pizza');
  const croissant = menuByName.get('Croissant');

  if (cappuccino) {
    await Recipe.create({
      menuItemId: cappuccino._id,
      menuItemName: cappuccino.name,
      ingredients: [
        { inventoryItemId: beans._id, ingredientName: beans.name, quantityRequired: 18, unit: 'g' },
        { inventoryItemId: milk._id, ingredientName: milk.name, quantityRequired: 180, unit: 'ml' },
      ],
      prepNotes: 'Extract 36ml double espresso at 93°C; steam milk to 62°C micro-foam.',
    });
  }
  if (latte) {
    await Recipe.create({
      menuItemId: latte._id,
      menuItemName: latte.name,
      ingredients: [
        { inventoryItemId: beans._id, ingredientName: beans.name, quantityRequired: 18, unit: 'g' },
        { inventoryItemId: milk._id, ingredientName: milk.name, quantityRequired: 220, unit: 'ml' },
      ],
    });
  }
  if (margherita) {
    await Recipe.create({
      menuItemId: margherita._id,
      menuItemName: margherita.name,
      ingredients: [
        { inventoryItemId: mozzarella._id, ingredientName: mozzarella.name, quantityRequired: 0.14, unit: 'kg' },
      ],
    });
  }
  if (croissant) {
    await Recipe.create({
      menuItemId: croissant._id,
      menuItemName: croissant.name,
      ingredients: [
        { inventoryItemId: butter._id, ingredientName: butter.name, quantityRequired: 0.04, unit: 'kg' },
      ],
    });
  }

  await PurchaseOrder.create({
    poNumber: 'PO-202601',
    supplierId: roasterSupplier._id,
    supplierName: roasterSupplier.name,
    items: [
      {
        inventoryItemId: beans._id,
        name: beans.name,
        quantityOrdered: 10000,
        unit: 'g',
        unitCost: 1.4,
        totalCost: 14000,
      },
    ],
    totalAmount: 14000,
    status: 'received',
    receivedAt: new Date(Date.now() - 2 * 86400000),
  });

  await StockMovement.create([
    {
      inventoryItemId: beans._id,
      itemName: beans.name,
      type: 'purchase_in',
      quantityChange: 10000,
      unit: 'g',
      previousQuantity: 8500,
      newQuantity: 18500,
      referenceType: 'PurchaseOrder',
      referenceId: 'PO-202601',
      reason: 'Weekly Estate Roast Delivery',
    },
    {
      inventoryItemId: milk._id,
      itemName: milk.name,
      type: 'wastage',
      quantityChange: -1000,
      unit: 'ml',
      previousQuantity: 43000,
      newQuantity: 42000,
      referenceType: 'Manual',
      reason: 'Steamer calibration & end-of-day spill',
    },
  ]);

  // 7. Coupons & Offers
  const nextMonth = new Date(Date.now() + 45 * 86400000);
  await Coupon.insertMany([
    {
      code: 'BLISS20',
      title: '20% Off Café Favorites',
      description: 'Enjoy 20% off (up to ₹180) on orders above ₹499',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscount: 180,
      minOrderValue: 499,
      usageLimit: 1000,
      usedCount: 84,
      validUntil: nextMonth,
      eligibility: 'all',
    },
    {
      code: 'FIRSTBREW',
      title: 'Flat ₹100 Off First Order',
      description: 'Welcome gift for new Brew & Bliss members on orders above ₹299',
      discountType: 'flat',
      discountValue: 100,
      minOrderValue: 299,
      usageLimit: 1000,
      usedCount: 41,
      validUntil: nextMonth,
      eligibility: 'first_order',
    },
    {
      code: 'GOLD150',
      title: 'Gold Tier ₹150 Treat',
      description: 'Exclusive reward for Gold loyalty members on orders above ₹699',
      discountType: 'flat',
      discountValue: 150,
      minOrderValue: 699,
      usageLimit: 500,
      usedCount: 19,
      validUntil: nextMonth,
      eligibility: 'gold_only',
    },
  ]);

  await Offer.insertMany([
    {
      title: 'Morning Golden Hour Combo',
      subtitle: 'Pair any Artisanal Coffee with a warm Butter Croissant for just ₹299',
      offerType: 'combo',
      badgeText: '8 AM – 11 AM Daily',
      discountPercent: 18,
      applicableCategories: ['Coffee', 'Bakery Items', 'Combo Meals'],
      endDate: nextMonth,
    },
    {
      title: 'Artisanal Pizza & Cold Brew Night',
      subtitle: 'Complimentary Peri Peri Fries on orders above ₹899 every Friday–Sunday',
      offerType: 'festival',
      badgeText: 'Weekend Special',
      discountFlat: 175,
      applicableCategories: ['Pizza', 'Coffee'],
      endDate: nextMonth,
    },
  ]);

  // 8. Sample Orders (historical completed orders for analytics + live active orders for KDS/POS)
  const sampleItemsList = [
    menuByName.get('Cappuccino')!,
    menuByName.get('Caramel Macchiato')!,
    menuByName.get('Paneer Tikka Sandwich')!,
    menuByName.get('Margherita Pizza')!,
    menuByName.get('Croissant')!,
    menuByName.get('Tiramisu')!,
    menuByName.get('Cold Coffee')!,
    menuByName.get('Peri Peri Fries')!,
  ].filter(Boolean);

  const payMethods: ('upi' | 'card' | 'cash' | 'razorpay')[] = ['upi', 'card', 'razorpay', 'cash'];
  const orderTypes: ('dine_in' | 'takeaway' | 'delivery' | 'qr_order')[] = ['dine_in', 'qr_order', 'takeaway', 'delivery'];

  for (let d = 13; d >= 0; d--) {
    const ordersPerDay = d === 0 ? 3 : 3 + (d % 3);
    for (let j = 0; j < ordersPerDay; j++) {
      const itemA = sampleItemsList[(d + j) % sampleItemsList.length];
      const itemB = sampleItemsList[(d + j + 3) % sampleItemsList.length];
      const subtotal = itemA.price + itemB.price;
      const taxAmount = Math.round(subtotal * 0.05);
      const totalAmount = subtotal + taxAmount;
      const createdDate = new Date(Date.now() - d * 86400000 - j * 3600000);
      const status = d === 0 && j < 2 ? (j === 0 ? 'preparing' : 'confirmed') : 'completed';
      const orderNum = `BNB-SEED-${String(d).padStart(2, '0')}${j}`;
      const payMethod = payMethods[(d + j) % payMethods.length];

      const order = await Order.create({
        orderNumber: orderNum,
        kotNumber: `KOT-${200 + d * 10 + j}`,
        orderType: orderTypes[(d + j) % orderTypes.length],
        status,
        customerId: j % 2 === 0 ? customer1._id : customer2._id,
        customerName: j % 2 === 0 ? customer1.name : customer2.name,
        tableId: d === 0 && j === 0 ? tables[1]._id : d === 0 && j === 1 ? tables[3]._id : undefined,
        tableNumber: d === 0 && j === 0 ? 'T2' : d === 0 && j === 1 ? 'T4' : undefined,
        waiterId: waiterUser._id,
        waiterName: waiterUser.name,
        guestCount: 2,
        items: [
          {
            menuItemId: itemA._id,
            name: itemA.name,
            image: itemA.image,
            quantity: 1,
            unitPrice: itemA.price,
            selectedVariants: [],
            selectedAddOns: [],
            itemTotal: itemA.price,
            kitchenStation: itemA.kitchenStation,
            itemStatus: status === 'completed' ? 'served' : status === 'preparing' ? 'preparing' : 'pending',
          },
          {
            menuItemId: itemB._id,
            name: itemB.name,
            image: itemB.image,
            quantity: 1,
            unitPrice: itemB.price,
            selectedVariants: [],
            selectedAddOns: [],
            itemTotal: itemB.price,
            kitchenStation: itemB.kitchenStation,
            itemStatus: status === 'completed' ? 'served' : 'pending',
          },
        ],
        subtotal,
        discountAmount: 0,
        taxRate: 5,
        taxAmount,
        totalAmount,
        paymentStatus: status === 'completed' ? 'paid' : 'pending',
        paymentMethod: payMethod,
        loyaltyPointsEarned: Math.floor(totalAmount / 10),
        placedAt: createdDate,
        completedAt: status === 'completed' ? createdDate : undefined,
        createdAt: createdDate,
        updatedAt: createdDate,
      });

      if (d === 0 && j === 0) {
        await Table.findByIdAndUpdate(tables[1]._id, { currentOrderId: order._id });
      }
      if (d === 0 && j === 1) {
        await Table.findByIdAndUpdate(tables[3]._id, { currentOrderId: order._id });
      }

      if (status === 'completed') {
        await Payment.create({
          orderId: order._id,
          orderNumber: order.orderNumber,
          customerId: order.customerId,
          amount: totalAmount,
          method: payMethod,
          status: 'captured',
          paidAt: createdDate,
        });
      }
    }
  }

  // 9. Reservations
  const todayStr = new Date().toISOString().slice(0, 10);
  await Reservation.insertMany([
    {
      reservationCode: 'RES-48210',
      customerId: customer1._id,
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav@example.com',
      customerPhone: '+91 98111 22334',
      date: todayStr,
      timeSlot: '19:30',
      guests: 4,
      occasion: 'Date Night',
      seatingPreference: 'Indoor Lounge',
      tableId: tables[4]._id,
      tableNumber: 'T5',
      status: 'confirmed',
      confirmationSent: true,
    },
    {
      reservationCode: 'RES-48211',
      customerName: 'Diya Kapoor',
      customerEmail: 'diya@example.com',
      customerPhone: '+91 98333 44556',
      date: todayStr,
      timeSlot: '20:00',
      guests: 8,
      occasion: 'Birthday',
      seatingPreference: 'Private Mezzanine',
      specialRequest: 'Please arrange a Red Velvet celebration cake with candles.',
      tableId: tables[9]._id,
      tableNumber: 'T10',
      status: 'pending',
    },
  ]);

  // 10. Reviews
  await Review.insertMany([
    {
      menuItemId: cappuccino?._id,
      customerId: customer1._id,
      customerName: 'Aarav Sharma',
      rating: 5,
      title: 'Best cozy hangout in Niladri Vihar',
      comment: 'Love the panda-themed vibe at Mootku Cafe! Great coffee, crispy snacks, and warm hospitality.',
      isFeatured: true,
      reply: 'Thank you Aarav! Food For Every Mood — see you again soon at ATM Square!',
    },
    {
      menuItemId: menuByName.get('Tiramisu')?._id,
      customerId: customer2._id,
      customerName: 'Meera Iyer',
      rating: 5,
      title: 'Unmatched Tiramisu & Warm Ambiance',
      comment: 'Ordered via table QR code and our Caramel Macchiato + Tiramisu arrived in 8 minutes flat.',
      isFeatured: true,
    },
    {
      menuItemId: margherita?._id,
      customerName: 'Siddharth Rao',
      rating: 5,
      title: 'Favorite spot in Chandrasekharpur',
      comment: 'Great music, cozy seating, stone-baked Margherita pizza, and seamless UPI checkout.',
      isFeatured: true,
    },
  ]);

  console.log('✅ Mootku Cafe & Resto database seeded successfully!');
  console.log('--- Seeded Role Credentials (from backend/.env) ---');
  console.log(`Super Admin : ${env.SEED_ROLES.admin.email}`);
  console.log(`Manager     : ${env.SEED_ROLES.manager.email}`);
  console.log(`Cashier/POS : ${env.SEED_ROLES.cashier.email}`);
  console.log(`Waiter      : ${env.SEED_ROLES.waiter.email}`);
  console.log(`Kitchen Chef: ${env.SEED_ROLES.chef.email}`);
  console.log(`Delivery    : ${env.SEED_ROLES.delivery.email}`);
  console.log(`Customer    : ${env.SEED_ROLES.customer.email}`);

  await disconnectDB();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
