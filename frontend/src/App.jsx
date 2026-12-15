import React, { lazy } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import AppLayout from "./layout/AppLayout.jsx";
import RouteContentBoundary from "./components/RouteContentBoundary.jsx";
import PlaceholderPage from "./pages/PlaceholderPage.jsx";
import Login from "./pages/Login.jsx";


import {
  NAV_SECTIONS,
  QUICK_ACTION_ROUTES,
} from "./data/navigation.js";



import {
  AuthProvider,
  useAuth,
} from "./auth/AuthContext.jsx";
import { canAccessPage } from "./auth/permissions.js";


// Keep route modules deferred until their permitted route renders.
const HflLogisticsHome = lazy(() => import("./pages/HflLogisticsHome.jsx"));
const Home = lazy(() => import("./pages/Home.jsx"));
const AccountingDashboard = lazy(() => import("./pages/accounting/Dashboard.jsx"));
const ApprovalsDashboard = lazy(() => import("./pages/approvals/Dashboard.jsx"));
const CrmDashboard = lazy(() => import("./pages/crm/Dashboard.jsx"));
const BuyingDashboard = lazy(() => import("./pages/buying/Dashboard.jsx"));
const StockDashboard = lazy(() => import("./pages/stock/Dashboard.jsx"));
const SellingDashboard = lazy(() => import("./pages/selling/Dashboard.jsx"));
const HrDashboard = lazy(() => import("./pages/hr/Dashboard.jsx"));
const HFLPackage = lazy(() => import("./pages/HFLPackageManagement.jsx"));
const HFLPackageDetails = lazy(() => import("./pages/HFLPackageDetails.jsx"));
const CustomerManagement = lazy(() => import("./pages/CustomerManagement.jsx"));
const Customer360 = lazy(() => import("./pages/Customer360.jsx"));
const SalesCustomerOverview = lazy(() => import("./pages/SalesCustomerOverview.jsx"));
const CustomerPortal = lazy(() => import("./pages/CustomerPortal.jsx"));
const PricingBillingControlCenter = lazy(() => import("./pages/PricingBillingControlCenter.jsx"));
const ShippingModeManagement = lazy(() => import("./pages/ShippingModeManagement.jsx"));
const ShipmentManagement = lazy(() => import("./pages/ShipmentManagement.jsx"));
const TrackingManagement = lazy(() => import("./pages/TrackingManagement.jsx"));
const ChinaWarehouse = lazy(() => import("./pages/ChinaWarehouse.jsx"));
const ChinaApiSync = lazy(() => import("./pages/ChinaApiSync.jsx"));
const ChinaCustomerSyncLog = lazy(() => import("./pages/ChinaCustomerSyncLog.jsx"));
const TelegramAdminAccess = lazy(() => import("./pages/TelegramAdminAccess.jsx"));
const CambodiaWarehouse = lazy(() => import("./pages/CambodiaWarehouse.jsx"));
const BillingManagement = lazy(() => import("./pages/BillingManagement.jsx"));
const ContainerManagement = lazy(() => import("./pages/ContainerManagement.jsx"));
const DeliveryManagement = lazy(() => import("./pages/DeliveryManagement.jsx"));
const FinanceControlCenter = lazy(() => import("./pages/FinanceControlCenter.jsx"));
const LegacyFinanceArchive = lazy(() => import("./pages/LegacyFinanceArchive.jsx"));
const ReportsControlCenter = lazy(() => import("./pages/ReportsControlCenter.jsx"));
const StaffSalesPerformance = lazy(() => import("./pages/StaffSalesPerformance.jsx"));
const InvoicePrintView = lazy(() => import("./pages/InvoicePrintView.jsx"));
const InvoiceBillDetail = lazy(() => import("./pages/InvoiceBillDetail.jsx"));
const TestDataManagement = lazy(() => import("./pages/TestDataManagement.jsx"));
const DataImport = lazy(() => import("./pages/ReferencePages.jsx").then((module) => ({ default: module.DataImport })));
const AppUser = lazy(() => import("./pages/ReferencePages.jsx").then((module) => ({ default: module.AppUser })));
const CustomerGroup = lazy(() => import("./pages/ReferencePages.jsx").then((module) => ({ default: module.CustomerGroup })));
const HFLSettings = lazy(() => import("./pages/ReferencePages.jsx").then((module) => ({ default: module.HFLSettings })));

const BUILT_ROUTES = {
  "/hfl-logistics": HflLogisticsHome,
  "/home": Home,

  "/accounting": AccountingDashboard,
  "/approvals": ApprovalsDashboard,
  "/crm": CrmDashboard,
  "/buying": BuyingDashboard,
  "/stock": StockDashboard,
  "/selling": SellingDashboard,
  "/hr": HrDashboard,

  "/hfl-package": HFLPackage,
  "/data-import": DataImport,
  "/app-user": AppUser,

  "/customer": CustomerManagement,
  "/customer/:id": Customer360,
  "/customer/sales": SalesCustomerOverview,

  "/customer-group": CustomerGroup,

  "/pricing-list": PricingBillingControlCenter,
  "/pricing-billing": PricingBillingControlCenter,
  "/shipping-mode": ShippingModeManagement,

  "/shipments": ShipmentManagement,

  "/tracking": TrackingManagement,
  "/tracking-number": TrackingManagement,

  "/china-warehouse": ChinaWarehouse,
  "/china-api-sync": ChinaApiSync,
  "/china-customer-sync-log": ChinaCustomerSyncLog,
  "/telegram-admin": TelegramAdminAccess,
  "/cambodia-warehouse": CambodiaWarehouse,

  "/container": ContainerManagement,
  "/delivery": DeliveryManagement,
  "/finance": FinanceControlCenter,
  "/finance/legacy-invoices": () => <LegacyFinanceArchive kind="invoices" />,
  "/finance/legacy-payments": () => <LegacyFinanceArchive kind="payments" />,
  "/reports": ReportsControlCenter,
  "/reports/staff-sales-performance": StaffSalesPerformance,

  "/hfl-settings": HFLSettings,
  "/test-data": TestDataManagement,

  "/crm/quotations": () => (
    <BillingManagement view="quotation" />
  ),

  "/selling/quotation": () => (
    <BillingManagement view="quotation" />
  ),

  "/accounting/sales-invoice": () => (
    <BillingManagement view="invoice" />
  ),

  "/selling/sales-invoice": () => (
    <BillingManagement view="invoice" />
  ),

  "/accounting/payment-entry": () => (
    <BillingManagement view="all" />
  ),
};


const ALL_PATHS = [
  ...new Set([
    ...NAV_SECTIONS.flatMap((section) =>
      section.items.flatMap((item) => [
        item.path,
        ...(item.children || []).map(
          (child) => child.path
        ),
      ])
    ),

    ...Object.keys(QUICK_ACTION_ROUTES),
    ...Object.keys(BUILT_ROUTES),


  ]),
];


function ProtectedRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-500">
          Loading HFL Logistics...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Let the existing root route redirect to /home.
  if (
    location.pathname !== "/" &&
    !canAccessPage(user, location.pathname)
  ) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">
            403 — Access Denied
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            You do not have permission to access this page.
            Please contact your administrator if you need access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>

        <Route
          index
          element={<Navigate to="/home" replace />}
        />

        <Route
          path="/hfl-package/:id"
          element={<HFLPackageDetails />}
        />

        <Route
          path="/accounting/sales-invoice/:id"
          element={<InvoicePrintView user={user} />}
        />

        <Route
          path="/accounting/sales-invoice/:id/edit"
          element={<InvoiceBillDetail />}
        />

        {ALL_PATHS.map((path) => {
          const Component =
            BUILT_ROUTES[path] || PlaceholderPage;

          return (
            <Route
              key={path}
              path={path}
              element={path === "/china-api-sync"
                ? <Component allowWaybillDetail={String(user.role || "").trim().toLowerCase() === "super admin"} />
                : <Component />}
            />
          );
        })}

        <Route
          path="*"
          element={<PlaceholderPage />}
        />

      </Route>
    </Routes>
  );
}


export default function App() {
  return (
    <AuthProvider>
      <Routes>

        <Route
          path="/customer-portal"
          element={
            <div className="min-h-screen bg-slate-50 px-4 py-6">
              <div className="max-w-7xl mx-auto">
                <RouteContentBoundary>
                  <CustomerPortal />
                </RouteContentBoundary>
              </div>
            </div>
          }
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="*"
          element={<ProtectedRoutes />}
        />

      </Routes>
    </AuthProvider>
  );
}
