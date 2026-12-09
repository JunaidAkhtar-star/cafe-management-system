export type StaffRole =
  | 'super_admin'
  | 'manager'
  | 'cashier'
  | 'waiter'
  | 'kitchen'
  | 'delivery_partner';

export const STAFF_ROLES_SET = new Set<string>([
  'super_admin',
  'manager',
  'cashier',
  'waiter',
  'kitchen',
  'delivery_partner',
]);

export function isStaffRole(role?: string | null): role is StaffRole {
  return Boolean(role && STAFF_ROLES_SET.has(role));
}

export function isStaffPortalRoute(pathname: string): boolean {
  return (
    pathname === '/staff' ||
    pathname.startsWith('/staff/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/pos' ||
    pathname.startsWith('/pos/') ||
    pathname === '/kitchen' ||
    pathname.startsWith('/kitchen/') ||
    pathname === '/login'
  );
}

export function getDefaultStaffRoute(role?: string | null): string {
  switch (role) {
    case 'super_admin':
    case 'manager':
      return '/admin';
    case 'cashier':
    case 'waiter':
      return '/pos';
    case 'kitchen':
      return '/kitchen';
    case 'delivery_partner':
      return '/staff';
    default:
      return '/staff';
  }
}

export function formatRoleLabel(role?: string | null): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'manager':
      return 'Café Manager';
    case 'cashier':
      return 'Cashier / POS';
    case 'waiter':
      return 'Waiter / Captain';
    case 'kitchen':
      return 'Chef / Kitchen';
    case 'delivery_partner':
      return 'Delivery Partner';
    default:
      return 'Staff';
  }
}

export function getPermittedStaffLinks(role?: string | null): {
  href: string;
  label: string;
  key: 'admin' | 'pos' | 'kitchen' | 'delivery';
}[] {
  switch (role) {
    case 'super_admin':
    case 'manager':
      return [
        { href: '/admin', label: 'Admin Suite', key: 'admin' },
        { href: '/pos', label: 'POS', key: 'pos' },
        { href: '/kitchen', label: 'Kitchen', key: 'kitchen' },
      ];
    case 'cashier':
      return [{ href: '/pos', label: 'POS Billing', key: 'pos' }];
    case 'waiter':
      return [{ href: '/pos', label: 'Waiter POS', key: 'pos' }];
    case 'kitchen':
      return [{ href: '/kitchen', label: 'Kitchen Display', key: 'kitchen' }];
    case 'delivery_partner':
      return [{ href: '/staff', label: 'Delivery Board', key: 'delivery' }];
    default:
      return [];
  }
}
