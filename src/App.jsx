import { getRuntimeHostWithPort } from "./utils/network";
import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import ProtectedRoute from "./components/ProtectedRoute";
import PermissionGuard from "./components/PermissionGuard";
import AdminLayout from "./layouts/AdminLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthProvider } from "./context/AuthContext";

// Lazy-loaded pages — enables code splitting and faster module switching
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));
const PlaceholderPage = lazy(() => import("./pages/PlaceholderPage"));
const RestaurantProfilePage = lazy(() => import("./pages/profile/RestaurantProfilePage"));
const MenuPage = lazy(() => import("./pages/menu/MenuPage"));
const FloorMapPage = lazy(() => import("./pages/floor-map/FloorMapPage"));
const TablesAndQRPage = lazy(() => import("./pages/tables-qr/TablesAndQRPage"));
const PortalHandlerPage = lazy(() => import("./pages/portal-handler/PortalHandlerPage"));
const OrdersPage = lazy(() => import("./pages/orders/OrdersPage"));
const POSSettlementPage = lazy(() => import("./pages/pos-settlement/POSSettlementPage"));
const StaffPage = lazy(() => import("./pages/staff/StaffPage"));
const OffersPromosPage = lazy(() => import("./pages/offers-promos/OffersPromosPage"));
const WebsitePage = lazy(() => import("./pages/website/WebsitePage"));
const ReviewsPage = lazy(() => import("./pages/reviews/ReviewsPage"));
const SubscriptionPage = lazy(() => import("./pages/subscription/SubscriptionPage"));
const AccountPage = lazy(() => import("./pages/account/AccountPage"));
const SettingsPage = lazy(() => import("./pages/settings/SettingsPage"));

// Simple inline fallback shown while a lazy page chunk loads
function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[200px]">
      <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

// Fallback redirect for restaurant website / preview URLs opened on the admin port (:3002)
function RestaurantWebsiteRedirect() {
  useEffect(() => {
    const mainDomain =
      import.meta.env.VITE_MAIN_WEBSITE_DOMAIN ||
      import.meta.env.VITE_BASE_DOMAIN || getRuntimeHostWithPort(3000);
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    const slug = pathParts[0] || "restaurant";
    const restOfPath = pathParts.slice(1).join("/");

    const isPathMode =
      import.meta.env.VITE_ROUTING_MODE === "path" ||
      mainDomain.includes("vercel.app") ||
      mainDomain.includes("onrender.com");

    const destination = isPathMode
      ? `${protocol}//${mainDomain}/${slug}${restOfPath ? `/${restOfPath}` : ""}${window.location.search}${window.location.hash}`
      : `${protocol}//${slug}.${mainDomain}${restOfPath ? `/${restOfPath}` : ""}${window.location.search}${window.location.hash}`;

    window.location.replace(destination);
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center p-6">
        <div className="w-8 h-8 mx-auto mb-3 border-2 border-[#d9480f] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-gray-700">Redirecting to restaurant website...</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <ErrorBoundary>
          <Routes>
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route
                index
                element={
                  <Suspense fallback={<PageLoader />}>
                    <DashboardPage />
                  </Suspense>
                }
              />
              <Route
                path="/profile"
                element={
                  <PermissionGuard adminOnly>
                    <Suspense fallback={<PageLoader />}>
                      <RestaurantProfilePage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/menu"
                element={
                  <PermissionGuard requiredPerm="menu_view">
                    <Suspense fallback={<PageLoader />}>
                      <MenuPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/floor-map"
                element={
                  <PermissionGuard requiredPerm="tables_view">
                    <Suspense fallback={<PageLoader />}>
                      <FloorMapPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/tables"
                element={
                  <PermissionGuard requiredPerm="tables_view">
                    <Suspense fallback={<PageLoader />}>
                      <TablesAndQRPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/portal-handler"
                element={
                  <PermissionGuard requiredPerm="portal_handler">
                    <Suspense fallback={<PageLoader />}>
                      <PortalHandlerPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/orders"
                element={
                  <PermissionGuard requiredPerm="orders_view">
                    <Suspense fallback={<PageLoader />}>
                      <OrdersPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/pos-settlement"
                element={
                  <PermissionGuard requiredPerm="billing_settle">
                    <Suspense fallback={<PageLoader />}>
                      <POSSettlementPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/staff"
                element={
                  <PermissionGuard requiredPerm="staff_manage">
                    <Suspense fallback={<PageLoader />}>
                      <StaffPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/subscription"
                element={
                  <PermissionGuard adminOnly>
                    <Suspense fallback={<PageLoader />}>
                      <SubscriptionPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/offers-promos"
                element={
                  <PermissionGuard requiredPerm="offers_manage">
                    <Suspense fallback={<PageLoader />}>
                      <OffersPromosPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/website"
                element={
                  <PermissionGuard adminOnly>
                    <Suspense fallback={<PageLoader />}>
                      <WebsitePage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/reviews"
                element={
                  <PermissionGuard requiredPerm="reviews_manage">
                    <Suspense fallback={<PageLoader />}>
                      <ReviewsPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
              <Route
                path="/biz-growth"
                element={<Navigate to="/" replace />}
              />
              <Route
                path="/account"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AccountPage />
                  </Suspense>
                }
              />
              <Route
                path="/settings"
                element={
                  <PermissionGuard adminOnly>
                    <Suspense fallback={<PageLoader />}>
                      <SettingsPage />
                    </Suspense>
                  </PermissionGuard>
                }
              />
            </Route>
          </Route>
          {/* Public website fallback routes if accessed via admin port (:3002) */}
          <Route path="/restaurant" element={<RestaurantWebsiteRedirect />} />
          <Route path="/restaurant/*" element={<RestaurantWebsiteRedirect />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}
