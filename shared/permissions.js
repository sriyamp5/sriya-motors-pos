/**
 * Access control.
 *
 * There are two kinds of account:
 *   - ADMIN: full access, always. Some parts of the system are for admins only and
 *     can never be given to anyone else (see ADMIN_ONLY_AREAS), so a mistake in a
 *     role cannot expose company-sensitive data.
 *   - CASHIER (shown as "Staff"): what the user can do comes from their role. Admins
 *     create roles and tick the permissions below.
 *
 * Used by both the server (to allow or refuse a request) and the screens (to show
 * or hide menus and buttons). The server is the one that decides.
 */
import { ROLES } from './constants.js';

export const PERMISSIONS = Object.freeze({
  SALES_POS: 'sales.pos',
  SALES_HISTORY: 'sales.history',
  SALES_RETURNS: 'sales.returns',
  CUSTOMERS_MANAGE: 'customers.manage',
  MANUAL_BILLS: 'manualBills.manage',
  ITEMS_VIEW: 'items.view',
  ITEMS_MANAGE: 'items.manage',
  STOCK_RECEIVE: 'stock.receive',
  STOCK_ADJUST: 'stock.adjust',
  SUPPLIERS_MANAGE: 'suppliers.manage',
  CATEGORIES_MANAGE: 'categories.manage',
  BRANDS_MANAGE: 'brands.manage',
  VEHICLES_MANAGE: 'vehicles.manage',
});

/** Permissions an admin can tick for a role, in the order and groups shown on screen. */
export const PERMISSION_GROUPS = Object.freeze([
  {
    title: 'Sales',
    items: [
      { key: PERMISSIONS.SALES_POS, label: 'New sale', description: 'Make sales at the counter and print receipts.' },
      { key: PERMISSIONS.SALES_HISTORY, label: 'Sales history', description: 'Find, view and reprint invoices.' },
      { key: PERMISSIONS.SALES_RETURNS, label: 'Returns', description: 'Take items back and give refunds.' },
      {
        key: PERMISSIONS.CUSTOMERS_MANAGE,
        label: 'Customers',
        description: 'Add customers, see credit balances and take payments.',
      },
      {
        key: PERMISSIONS.MANUAL_BILLS,
        label: 'Manual bills',
        description: 'Make and reprint bills typed by hand.',
      },
    ],
  },
  {
    title: 'Inventory',
    items: [
      {
        key: PERMISSIONS.ITEMS_VIEW,
        label: 'Items',
        description: 'See the item list, stock and selling prices, and print labels.',
      },
      {
        key: PERMISSIONS.ITEMS_MANAGE,
        label: 'Add & edit items',
        description: 'Add and change items, including their buying and supplier prices.',
        sensitive: true,
      },
      {
        key: PERMISSIONS.STOCK_RECEIVE,
        label: 'Receive stock',
        description: 'Record goods received and supplier payments. Shows buying prices.',
        sensitive: true,
      },
      { key: PERMISSIONS.STOCK_ADJUST, label: 'Stock adjustments', description: 'Correct stock counts.' },
      { key: PERMISSIONS.SUPPLIERS_MANAGE, label: 'Suppliers', description: 'Add and edit suppliers.' },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { key: PERMISSIONS.CATEGORIES_MANAGE, label: 'Categories', description: 'Add and edit categories.' },
      { key: PERMISSIONS.BRANDS_MANAGE, label: 'Brands', description: 'Add and edit brands.' },
      { key: PERMISSIONS.VEHICLES_MANAGE, label: 'Vehicles', description: 'Add and edit vehicle makes and models.' },
    ],
  },
]);

export const ALL_PERMISSIONS = Object.freeze(PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.key)));

export const PERMISSION_LABELS = Object.freeze(
  Object.fromEntries(PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => [i.key, i.label]))),
);

/** What staff could do before roles existed; given to the built-in "Cashier" role. */
export const CASHIER_DEFAULT_PERMISSIONS = Object.freeze([
  PERMISSIONS.SALES_POS,
  PERMISSIONS.SALES_HISTORY,
  PERMISSIONS.SALES_RETURNS,
  PERMISSIONS.CUSTOMERS_MANAGE,
  PERMISSIONS.ITEMS_VIEW,
]);

/** Shown on the roles screen as locked: these never go to a role. */
export const ADMIN_ONLY_AREAS = Object.freeze([
  'Reports (sales, profit, stock value, manual bills)',
  'Day end',
  'Users and roles',
  'Activity log',
  'Settings and backups',
  'Buying cost and profit on sales',
  'Deleting records and cancelling manual bills',
]);

export const isAdmin = (user) => user?.role === ROLES.ADMIN;

/** True when the user may use the permission. Admins may use everything. */
export function hasPermission(user, permission) {
  if (!user) return false;
  if (isAdmin(user)) return true;
  const granted = user.permissions ?? [];
  // Managing items includes seeing them.
  if (permission === PERMISSIONS.ITEMS_VIEW && granted.includes(PERMISSIONS.ITEMS_MANAGE)) return true;
  return granted.includes(permission);
}

export const hasAnyPermission = (user, permissions) => permissions.some((p) => hasPermission(user, p));

/** Buying prices are shown to admins and to staff whose work needs them. */
export const canSeeBuyingPrices = (user) =>
  hasAnyPermission(user, [PERMISSIONS.ITEMS_MANAGE, PERMISSIONS.STOCK_RECEIVE]);

/** Keeps only known permission keys, without duplicates, in the standard order. */
export const cleanPermissions = (list) => ALL_PERMISSIONS.filter((key) => (list ?? []).includes(key));
