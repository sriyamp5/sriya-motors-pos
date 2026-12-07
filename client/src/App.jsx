import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import { SystemGate } from './features/system/SystemGate.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { Loader } from './components/ui/index.js';
import { LoginPage } from './features/auth/LoginPage.jsx';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage.jsx';
import { DashboardPage } from './features/dashboard/DashboardPage.jsx';
import { PosPage } from './features/pos/PosPage.jsx';
import { SalesPage } from './features/sales/SalesPage.jsx';
import { ReturnsPage } from './features/sales/ReturnsPage.jsx';
import { ManualBillsPage } from './features/manualBills/ManualBillsPage.jsx';
import { NewManualBillPage } from './features/manualBills/NewManualBillPage.jsx';
import { ProductsPage } from './features/products/ProductsPage.jsx';
import { PurchasesPage } from './features/stock/PurchasesPage.jsx';
import { NewPurchasePage } from './features/stock/NewPurchasePage.jsx';
import { AdjustmentsPage } from './features/stock/AdjustmentsPage.jsx';
import { CustomersPage } from './features/customers/CustomersPage.jsx';
import { CategoriesPage, BrandsPage, SuppliersPage } from './features/masterData/masterDataPages.jsx';
import { VehiclesPage } from './features/masterData/VehiclesPage.jsx';
import { ReportsPage } from './features/reports/ReportsPage.jsx';
import { DayClosePage } from './features/reports/DayClosePage.jsx';
import { UsersPage } from './features/users/UsersPage.jsx';
import { SettingsPage } from './features/settings/SettingsPage.jsx';
import { AuditLogPage } from './features/settings/AuditLogPage.jsx';
import { HelpPage } from './features/help/HelpPage.jsx';
import { PERMISSIONS as P } from '@shared/permissions.js';
import { RolesPage } from './features/users/RolesPage.jsx';

/** Opens the page only for admins (permission "ADMIN") or staff whose role has the permission. */
function RequireAccess({ permission, children }) {
  const { isAdmin, can } = useAuth();
  const allowed = permission === 'ADMIN' ? isAdmin : can(permission);
  return allowed ? children : <Navigate to="/" replace />;
}

const adminOnly = (element) => <RequireAccess permission="ADMIN">{element}</RequireAccess>;
const needs = (permission, element) => <RequireAccess permission={permission}>{element}</RequireAccess>;

function AuthenticatedRoutes() {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div className="center-screen">
        <Loader label="Starting..." />
      </div>
    );
  if (!user) return <LoginPage />;
  if (user.mustChangePassword) return <ChangePasswordPage forced />;

  return (
    <SettingsProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="pos" element={needs(P.SALES_POS, <PosPage />)} />
          <Route path="sales" element={needs(P.SALES_HISTORY, <SalesPage />)} />
          <Route path="returns" element={needs(P.SALES_RETURNS, <ReturnsPage />)} />
          <Route path="manual-bills" element={needs(P.MANUAL_BILLS, <ManualBillsPage />)} />
          <Route path="manual-bills/new" element={needs(P.MANUAL_BILLS, <NewManualBillPage />)} />
          <Route path="products" element={needs(P.ITEMS_VIEW, <ProductsPage />)} />
          <Route path="customers" element={needs(P.CUSTOMERS_MANAGE, <CustomersPage />)} />
          <Route path="purchases" element={needs(P.STOCK_RECEIVE, <PurchasesPage />)} />
          <Route path="purchases/new" element={needs(P.STOCK_RECEIVE, <NewPurchasePage />)} />
          <Route path="stock-adjustments" element={needs(P.STOCK_ADJUST, <AdjustmentsPage />)} />
          <Route path="suppliers" element={needs(P.SUPPLIERS_MANAGE, <SuppliersPage />)} />
          <Route path="categories" element={needs(P.CATEGORIES_MANAGE, <CategoriesPage />)} />
          <Route path="brands" element={needs(P.BRANDS_MANAGE, <BrandsPage />)} />
          <Route path="vehicles" element={needs(P.VEHICLES_MANAGE, <VehiclesPage />)} />
          <Route path="reports" element={adminOnly(<ReportsPage />)} />
          <Route path="day-close" element={adminOnly(<DayClosePage />)} />
          <Route path="users" element={adminOnly(<UsersPage />)} />
          <Route path="roles" element={adminOnly(<RolesPage />)} />
          <Route path="settings" element={adminOnly(<SettingsPage />)} />
          <Route path="audit-log" element={adminOnly(<AuditLogPage />)} />
          <Route path="help" element={<HelpPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SettingsProvider>
  );
}

export function App() {
  return (
    <SystemGate>
      <AuthProvider>
        <AuthenticatedRoutes />
      </AuthProvider>
    </SystemGate>
  );
}
