import {
  LayoutDashboard,
  ScanBarcode,
  Receipt,
  Undo2,
  Package,
  Truck,
  ClipboardList,
  Users,
  Factory,
  Tags,
  Award,
  Car,
  BarChart3,
  Wallet,
  UserCog,
  Settings,
  History,
  BookOpen,
  FilePen,
  ShieldCheck,
} from 'lucide-react';
import { PERMISSIONS as P } from '@shared/permissions.js';

/** Shown to every signed-in user. */
const ALL = null;
/** Admins only; never given to a role. */
export const ADMIN = 'ADMIN';

/**
 * Sidebar structure. Each item needs a permission (staff see it when their role
 * has it), ADMIN (admins only) or ALL.
 */
export const NAVIGATION = [
  {
    title: null,
    items: [
      { to: '/pos', label: 'New sale', icon: ScanBarcode, access: P.SALES_POS, primary: true, shortcut: 'F1' },
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, access: ALL, end: true },
    ],
  },
  {
    title: 'Sales',
    items: [
      { to: '/sales', label: 'Sales history', icon: Receipt, access: P.SALES_HISTORY },
      { to: '/returns', label: 'Returns', icon: Undo2, access: P.SALES_RETURNS },
      { to: '/manual-bills', label: 'Manual bills', icon: FilePen, access: P.MANUAL_BILLS },
      { to: '/customers', label: 'Customers', icon: Users, access: P.CUSTOMERS_MANAGE },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { to: '/products', label: 'Items', icon: Package, access: P.ITEMS_VIEW, badge: 'lowStock' },
      { to: '/purchases', label: 'Receive stock', icon: Truck, access: P.STOCK_RECEIVE },
      { to: '/stock-adjustments', label: 'Stock adjustments', icon: ClipboardList, access: P.STOCK_ADJUST },
      { to: '/suppliers', label: 'Suppliers', icon: Factory, access: P.SUPPLIERS_MANAGE },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { to: '/categories', label: 'Categories', icon: Tags, access: P.CATEGORIES_MANAGE },
      { to: '/brands', label: 'Brands', icon: Award, access: P.BRANDS_MANAGE },
      { to: '/vehicles', label: 'Vehicles', icon: Car, access: P.VEHICLES_MANAGE },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart3, access: ADMIN },
      { to: '/day-close', label: 'Day end', icon: Wallet, access: ADMIN },
      { to: '/users', label: 'Users', icon: UserCog, access: ADMIN },
      { to: '/roles', label: 'Roles & access', icon: ShieldCheck, access: ADMIN },
      { to: '/audit-log', label: 'Activity log', icon: History, access: ADMIN },
      { to: '/settings', label: 'Settings', icon: Settings, access: ADMIN },
    ],
  },
  {
    title: 'Help',
    items: [{ to: '/help', label: 'User guide', icon: BookOpen, access: ALL }],
  },
];

/** Page titles for the top bar. */
export const PAGE_TITLES = {
  '/': 'Dashboard',
  '/pos': 'New sale',
  '/sales': 'Sales history',
  '/returns': 'Returns',
  '/manual-bills': 'Manual bills',
  '/manual-bills/new': 'New manual bill',
  '/customers': 'Customers',
  '/products': 'Items',
  '/purchases': 'Receive stock',
  '/purchases/new': 'Receive stock',
  '/stock-adjustments': 'Stock adjustments',
  '/suppliers': 'Suppliers',
  '/categories': 'Categories',
  '/brands': 'Brands',
  '/vehicles': 'Vehicles',
  '/reports': 'Reports',
  '/day-close': 'Day end',
  '/users': 'Users',
  '/roles': 'Roles & access',
  '/audit-log': 'Activity log',
  '/settings': 'Settings',
  '/help': 'User guide',
};

/** True when the user may open a menu item (see the access values above). */
export function canOpen(item, { isAdmin, can }) {
  if (item.access === ALL) return true;
  if (item.access === ADMIN) return isAdmin;
  return can(item.access);
}
