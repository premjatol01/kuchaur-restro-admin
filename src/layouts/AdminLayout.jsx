import { getRuntimeHostOrigin } from "../utils/network";
import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Lock, ArrowRight, AlertTriangle, Clock } from "lucide-react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import WebNotificationManager from "../components/WebNotificationManager";
import RoleAccessDenied from "../components/RoleAccessDenied";
import FeatureLockedScreen from "../components/FeatureLockedScreen";
import ErrorBoundary from "../components/ErrorBoundary";
import { useAuth } from "../hooks/useAuth";
import { apiClient } from "../api/client";
import { connectAdminSocket } from "../services/socket";
import { useProfileStore } from "../store/profileStore";
import { useSubscriptionStore } from "../store/subscriptionStore";
import { useSubscriptionPlan } from "../hooks/useSubscriptionPlan";

const ALWAYS_ALLOWED_PATHS = ["/", "/subscription", "/account", "/profile", "/settings"];

// Pages that are a module as a whole. Other module pages check for themselves.
const MODULE_PATHS = {
  "/orders": "live_orders",
  "/pos-settlement": "live_orders",
  "/floor-map": "table_sessions",
  "/tables": "table_sessions",
  "/menu": "qr_menu",
};

const LOCKED_TEXT = {
  cancelled: "Your plan was cancelled",
  scheduled: "Your plan has not started yet",
  none: "You don't have a plan yet",
};

const showDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";

export default function AdminLayout() {
  const { isAuthenticated, isLoggingOut, user } = useAuth();
  const location = useLocation();
  const {
    isInitialLoading,
    isInGraceWindow,
    waitingForProof,
    graceUntil,
    isLocked,
    status: planStatus,
    hasFeature,
  } = useSubscriptionPlan();
  const [maintenanceInfo, setMaintenanceInfo] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const marketingWebUrl = import.meta.env.VITE_MARKETING_WEBSITE_URL || getRuntimeHostOrigin(3000);
  const isWebsiteRoute = location.pathname.startsWith("/website");
  const isRouteAllowedWhenLocked = ALWAYS_ALLOWED_PATHS.some((p) =>
    p === "/" ? location.pathname === "/" : location.pathname.startsWith(p)
  );

  const pageModule = Object.entries(MODULE_PATHS).find(([p]) => location.pathname.startsWith(p))?.[1];
  const lockedTitle = LOCKED_TEXT[planStatus] || "Your plan has ended";

  useEffect(() => {
    if (isAuthenticated && user?.role === "restaurant_admin") {
      // Pre-fetch live profile and subscription status
      useProfileStore.getState().fetchProfile().catch(() => {});
      useSubscriptionStore.getState().loadSubscription().catch(() => {});

      apiClient
        .get("/platform-settings")
        .then((res) => {
          const data = res?.data?.data || res?.data;
          if (data?.maintenanceEnabled || data?.platformStatus === "Maintenance") {
            setMaintenanceInfo(data);
          } else {
            setMaintenanceInfo(null);
          }
        })
        .catch(() => {});

      if (user?.restaurantId) {
        return connectAdminSocket(user.restaurantId, {
          // Asking for the bill has its own chime and list on the POS page
          onWaiterRequested: ({ tableName, serviceType, note } = {}) =>
            toast.info(`${tableName || "A table"}: ${serviceType || "Waiter requested"}`, {
              description: note || undefined,
              duration: 15000,
            }),
        });
      }
    }
  }, [isAuthenticated, user?.role, user?.restaurantId]);

  // When logging out, show clean transition loader (prevents access denied screen flash)
  if (isLoggingOut) {
    return (
      <div className="min-h-screen bg-theme flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-theme">Logging out...</p>
        </div>
      </div>
    );
  }

  // Not logged in — show ONLY a clean centered message, no sidebar/header
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-theme text-theme flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-surface rounded-2xl border border-theme p-8 text-center shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
          <div className="w-11 h-11 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-primary mx-auto mb-5">
            <Lock size={20} strokeWidth={1.5} />
          </div>
          <h2 className="text-lg font-medium text-theme mb-2">Access required</h2>
          <p className="text-sm text-secondary mb-6 leading-relaxed">
            Sign in through the KuchAur portal to open your restaurant admin workspace
          </p>
          <a
            href={`${marketingWebUrl}/login`}
            className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-lg bg-primary text-white text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-[var(--color-primary-hover)] transition-colors duration-150"
          >
            <span>Go to sign in</span>
            <ArrowRight size={15} strokeWidth={1.5} />
          </a>
        </div>
      </div>
    );
  }

  // Role check: if authenticated but role is not restaurant_admin
  if (user?.role && user.role !== "restaurant_admin") {
    return <RoleAccessDenied requiredRole="restaurant_admin" />;
  }

  // Logged in with valid role — full layout with sidebar + header
  return (
    <div className="flex min-h-dvh lg:min-h-0 lg:h-dvh overflow-x-hidden lg:overflow-hidden bg-theme text-theme">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0 lg:overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <WebNotificationManager />
        {maintenanceInfo && (
          <div className="bg-amber-500/10 border-b border-amber-500/25 px-3 sm:px-6 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <AlertTriangle size={15} strokeWidth={1.5} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong className="font-medium">Platform maintenance mode:</strong> Customer ordering portals and public restaurant pages are currently showing the maintenance notice
              </span>
            </div>
          </div>
        )}
        {isInGraceWindow && (
          <div className="bg-amber-500/10 border-b border-amber-500/25 px-3 sm:px-6 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <Clock size={15} strokeWidth={1.5} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                {waitingForProof ? (
                  <>
                    <strong className="font-medium">Checking your payment.</strong>{" "}
                    Everything stays on until {showDate(graceUntil)}
                  </>
                ) : (
                  <>
                    <strong className="font-medium">Your plan has ended.</strong>{" "}
                    Renew before {showDate(graceUntil)} to keep everything on
                  </>
                )}
              </span>
            </div>
            <Link
              to="/subscription"
              className="text-xs font-medium text-primary hover:underline shrink-0"
            >
              {waitingForProof ? "View status" : "Renew plan"}
            </Link>
          </div>
        )}
        {isLocked && (
          <div className="bg-red-500/10 border-b border-red-500/25 px-3 sm:px-6 py-2.5 text-xs text-red-800 dark:text-red-300 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <AlertTriangle size={15} strokeWidth={1.5} className="text-red-600 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong className="font-medium">{lockedTitle}.</strong>{" "}
                Choose a plan to open your pages again
              </span>
            </div>
            <Link
              to="/subscription"
              className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium shrink-0 transition-colors"
            >
              View plans
            </Link>
          </div>
        )}
        <main
          className={`flex-1 min-h-0 p-3 sm:p-6 lg:p-8 ${
            isWebsiteRoute ? "lg:flex lg:flex-col lg:overflow-hidden" : "lg:overflow-y-auto"
          }`}
        >
          {isInitialLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] p-8 text-center">
              <div className="w-7 h-7 rounded-full border-2 border-primary border-t-transparent animate-spin mb-3" />
              <p className="text-sm font-medium text-theme">Loading restaurant workspace</p>
              <p className="text-xs text-muted mt-1">Confirming accessible modules and plan status</p>
            </div>
          ) : isLocked && !isRouteAllowedWhenLocked ? (
            <div className="max-w-[1480px] mx-auto w-full">
              <FeatureLockedScreen title={lockedTitle} description="Choose a plan on the Subscription page to open this page again." />
            </div>
          ) : pageModule && !hasFeature(pageModule) ? (
            <div className="max-w-[1480px] mx-auto w-full">
              <FeatureLockedScreen featureKey={pageModule} />
            </div>
          ) : (
            <div
              className={`max-w-[1480px] mx-auto w-full ${
                isWebsiteRoute ? "lg:flex-1 lg:min-h-0 lg:flex lg:flex-col" : ""
              }`}
            >
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
