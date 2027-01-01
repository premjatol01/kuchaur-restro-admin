import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  QrCode,
  ClipboardList,
  Users,
  Tag,
  Globe,
  Star,
  ChevronLeft,
  ChevronRight,
  User,
  Settings,
  LogOut,
  CreditCard,
  Smartphone,
  Lock,
  Receipt,
  LayoutGrid,
  X,
  Loader2,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useSubscriptionPlan } from "../hooks/useSubscriptionPlan";

const NAV_GROUPS = [
  {
    label: "Operations",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/" },
      { label: "Orders", icon: ClipboardList, path: "/orders", featureKey: "live_orders", requiredPerm: "orders_view" },
      { label: "POS settlement", icon: Receipt, path: "/pos-settlement", featureKey: "live_orders", requiredPerm: "billing_settle" },
      { label: "Floor map", icon: LayoutGrid, path: "/floor-map", featureKey: "table_sessions", requiredPerm: "tables_view" },
      { label: "Tables & QR", icon: QrCode, path: "/tables", featureKey: "table_sessions", requiredPerm: "tables_view" },
      { label: "Menu", icon: UtensilsCrossed, path: "/menu", featureKey: "qr_menu", requiredPerm: "menu_view" },
      { label: "Portal handler", icon: Smartphone, path: "/portal-handler", requiredPerm: "portal_handler" },
    ],
  },
  {
    label: "Growth & store",
    items: [
      { label: "Offers & promos", icon: Tag, path: "/offers-promos", featureKey: "offers_promos", requiredPerm: "offers_manage" },
      { label: "Reviews", icon: Star, path: "/reviews", featureKey: "google_review", requiredPerm: "reviews_manage" },
      { label: "Website", icon: Globe, path: "/website", featureKey: "website", adminOnly: true },
      { label: "Restaurant profile", icon: Store, path: "/profile", adminOnly: true },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Staff & RBAC", icon: Users, path: "/staff", featureKey: "multi_staff", requiredPerm: "staff_manage" },
      { label: "Subscription", icon: CreditCard, path: "/subscription", adminOnly: true },
    ],
  },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { hasFeature, getModule } = useSubscriptionPlan();

  const isAccountActive = location.pathname.startsWith("/account");
  const isSettingsActive = location.pathname.startsWith("/settings");

  const roleInitials = user?.roleId === "manager"
    ? "FM"
    : user?.roleId === "kitchen"
    ? "KC"
    : user?.roleId === "waiter"
    ? "WT"
    : user?.roleId === "cashier"
    ? "CA"
    : "RA";

  const roleTitle = user?.roleName || (user?.isStaff ? "Staff member" : "Restaurant admin");

  const isItemVisible = (item) => {
    if (!user?.isStaff && (user?.isOwner || user?.roleId === "admin")) return true;
    if (item.adminOnly) return false;
    if (item.requiredPerm) {
      return Array.isArray(user?.permissions) && user.permissions.includes(item.requiredPerm);
    }
    return true;
  };

  const handleNavClick = (path) => {
    if (path) navigate(path);
    onClose?.();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto flex flex-col h-dvh bg-surface border-r border-theme transition-[width,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "lg:w-16 w-64" : "w-64"}`}
      >
        {/* Sidebar Header */}
        <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-theme">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title={`Expand sidebar (${roleTitle})`}
              aria-label="Expand sidebar"
              className="hidden lg:flex w-8 h-8 mx-auto rounded-lg bg-surface-raised border border-theme items-center justify-center text-secondary hover:text-theme transition-colors duration-150 cursor-pointer"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-primary shrink-0 flex items-center justify-center text-white font-medium text-xs">
                {roleInitials}
              </div>
              <div className="min-w-0">
                <span className="font-medium text-theme text-sm truncate block leading-tight">
                  {roleTitle}
                </span>
                {user?.name && (
                  <span className="text-[11px] text-muted truncate block leading-tight mt-0.5">
                    {user.name}
                  </span>
                )}
              </div>
            </div>
          )}

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden lg:flex p-1.5 rounded-lg text-secondary hover:text-theme hover:bg-surface-raised transition-colors duration-150 cursor-pointer shrink-0"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-secondary hover:text-theme hover:bg-surface-raised transition-colors cursor-pointer"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Grouped Navigation (36px row height, aligned 16px icon box) */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group, groupIdx) => {
            const visibleItems = group.items.filter(isItemVisible);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className={groupIdx > 0 ? "mt-6" : ""}>
                {!collapsed && (
                  <p className="px-2.5 mb-2 text-xs font-medium text-muted">
                    {group.label}
                  </p>
                )}
                <div className="space-y-0.5">
                  {visibleItems.map(({ label, icon: Icon, path, featureKey }) => {
                    const isLocked = featureKey && !hasFeature(featureKey);

                    return (
                      <NavLink
                        key={path}
                        to={path}
                        end={path === "/"}
                        onClick={() => onClose?.()}
                        title={collapsed ? label : undefined}
                        className={({ isActive }) =>
                          `h-9 flex items-center justify-between gap-2 px-2.5 rounded-lg text-sm transition-colors duration-150 ${
                            collapsed ? "lg:justify-center lg:px-0" : ""
                          } ${
                            isActive
                              ? "bg-surface-raised text-theme font-medium"
                              : "text-secondary hover:text-theme hover:bg-surface-raised/60 font-normal"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-4 h-4 flex items-center justify-center shrink-0">
                                <Icon
                                  size={16}
                                  strokeWidth={1.5}
                                  className={isActive ? "text-primary" : "text-muted"}
                                />
                              </span>
                              <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>
                                {label}
                              </span>
                            </div>

                            {!collapsed && isLocked && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded bg-surface border border-theme text-muted shrink-0">
                                <Lock size={10} strokeWidth={1.5} />
                                <span>{getModule(featureKey)?.reason === "maintenance" ? "Paused" : "Locked"}</span>
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Utility Row */}
        <div
          className={`border-t border-theme p-3 flex ${
            collapsed
              ? "lg:flex-col lg:items-center gap-2"
              : "items-center gap-2"
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick("/account")}
            title="Account"
            aria-label="Account"
            className={`h-9 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors duration-150 cursor-pointer ${
              collapsed ? "flex-1 px-2.5 lg:flex-none lg:w-9 lg:px-0" : "flex-1 px-2.5"
            } ${
              isAccountActive
                ? "bg-surface-raised text-theme font-medium"
                : "text-secondary hover:text-theme hover:bg-surface-raised/60"
            }`}
          >
            <User size={16} strokeWidth={1.5} className={isAccountActive ? "text-primary" : ""} />
            <span className={`text-xs ${collapsed ? "lg:hidden" : ""}`}>Account</span>
          </button>

          {(!user?.isStaff || user?.roleId === "admin") && (
            <button
              type="button"
              onClick={() => handleNavClick("/settings")}
              title="Settings"
              aria-label="Settings"
              className={`h-9 rounded-lg flex items-center justify-center gap-2 text-sm transition-colors duration-150 cursor-pointer ${
                collapsed ? "flex-1 px-2.5 lg:flex-none lg:w-9 lg:px-0" : "flex-1 px-2.5"
              } ${
                isSettingsActive
                  ? "bg-surface-raised text-theme font-medium"
                  : "text-secondary hover:text-theme hover:bg-surface-raised/60"
              }`}
            >
              <Settings size={16} strokeWidth={1.5} className={isSettingsActive ? "text-primary" : ""} />
              <span className={`text-xs ${collapsed ? "lg:hidden" : ""}`}>Settings</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            disabled={isLoggingOut}
            title="Sign out"
            aria-label="Sign out"
            className="h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-muted hover:text-red-600 hover:bg-red-500/10 transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoggingOut ? (
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-red-600" />
            ) : (
              <LogOut size={16} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
