import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Store,
  UtensilsCrossed,
  QrCode,
  ClipboardList,
  Users,
  Palette,
  Tag,
  Globe,
  Star,
  ChevronLeft,
  ChevronRight,
  User,
  Settings,
  LogOut,
  CreditCard,
  TrendingUp,
  Smartphone,
  Lock,
  Receipt,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useSubscriptionPlan } from "../hooks/useSubscriptionPlan";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Restaurant Profile", icon: Store, path: "/profile", adminOnly: true },
  { label: "Menu", icon: UtensilsCrossed, path: "/menu", featureKey: "qr_menu", requiredPerm: "menu_view" },
  { label: "Tables & QR", icon: QrCode, path: "/tables", featureKey: "table_sessions", requiredPerm: "tables_view" },
  { label: "Portal Handler", icon: Smartphone, path: "/portal-handler", requiredPerm: "portal_handler" },
  { label: "Orders", icon: ClipboardList, path: "/orders", featureKey: "live_orders", requiredPerm: "orders_view" },
  { label: "POS Settlement", icon: Receipt, path: "/pos-settlement", featureKey: "live_orders", requiredPerm: "billing_settle" },
  { label: "Staff & RBAC", icon: Users, path: "/staff", featureKey: "multi_staff", tag: "ENT", requiredPerm: "staff_manage" },
  { label: "Subscription", icon: CreditCard, path: "/subscription", adminOnly: true },
  { label: "Offers & Promos", icon: Tag, path: "/offers-promos", featureKey: "offers_promos", tag: "PRO", requiredPerm: "offers_manage" },
  { label: "Website", icon: Globe, path: "/website", featureKey: "website", adminOnly: true },
  { label: "Reviews", icon: Star, path: "/reviews", featureKey: "google_review", tag: "PRO", requiredPerm: "reviews_manage" },
  { label: "Biz Growth", icon: TrendingUp, path: "/biz-growth", featureKey: "biz_growth", tag: "PRO", requiredPerm: "biz_growth" },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { hasFeature } = useSubscriptionPlan();

  const isProfileActive = location.pathname.startsWith("/account") || location.pathname.startsWith("/profile");
  const isSettingsActive = location.pathname.startsWith("/settings");

  // Determine user initials and role label
  const roleInitials = user?.roleId === "manager"
    ? "FM"
    : user?.roleId === "kitchen"
    ? "KC"
    : user?.roleId === "waiter"
    ? "WT"
    : user?.roleId === "cashier"
    ? "CA"
    : "RA";

  const roleTitle = user?.roleName || (user?.isStaff ? "Staff Member" : "Restaurant Admin");

  // Filter navigation items by staff permissions
  const visibleNavItems = navItems.filter((item) => {
    // Restaurant Admin / Owner sees everything
    if (!user?.isStaff && (user?.isOwner || user?.roleId === "admin")) return true;

    // Admin only pages hidden for staff
    if (item.adminOnly) return false;

    // Check specific required permission
    if (item.requiredPerm) {
      return Array.isArray(user?.permissions) && user.permissions.includes(item.requiredPerm);
    }

    return true;
  });

  return (
    <aside
      className={`relative flex flex-col h-screen bg-surface border-r border-theme transition-all duration-300 ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Sidebar Header */}
      {collapsed ? (
        <div className="h-16 shrink-0 flex items-center justify-center border-b border-theme px-2">
          <div
            className="relative w-8 h-8 group flex items-center justify-center cursor-pointer"
            onClick={() => setCollapsed(false)}
            title={`Expand sidebar (${roleTitle})`}
            aria-label="Expand sidebar"
          >
            {/* Logo initials matching user's role */}
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-xs shadow-xs transition-opacity duration-200 group-hover:opacity-0">
              {roleInitials}
            </div>
            {/* Expand button appears on hover */}
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary-light text-primary border border-theme opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xs hover:bg-primary hover:text-white">
              <ChevronRight size={18} />
            </div>
          </div>
        </div>
      ) : (
        <div className="h-16 shrink-0 flex items-center justify-between px-4 border-b border-theme">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary shrink-0 flex items-center justify-center text-white font-bold text-xs shadow-xs">
              {roleInitials}
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-theme text-sm truncate block leading-tight">
                {roleTitle}
              </span>
              {user?.name && (
                <span className="text-[11px] text-secondary truncate block leading-tight mt-0.5">
                  {user.name}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-lg text-secondary hover:text-theme hover:bg-primary-light transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft size={18} />
          </button>
        </div>
      )}

      {/* Nav Items filtered by role */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {visibleNavItems.map(({ label, icon: Icon, path, featureKey, tag }) => {
          const isLocked = featureKey && !hasFeature(featureKey);

          return (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? "bg-primary text-white shadow-xs font-bold"
                    : "text-secondary hover:text-theme hover:bg-primary-light/50"
                }`
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </div>

              {!collapsed && isLocked && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 shrink-0">
                  <Lock size={10} />
                  {tag || "PRO"}
                </span>
              )}

              {collapsed && isLocked && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom: Profile, Settings (Admin only), Logout */}
      <div className={`border-t border-theme p-2 flex ${collapsed ? "flex-col items-center gap-1" : "flex-row items-center justify-around"}`}>
        <button
          onClick={() => navigate("/account")}
          title="Account Profile"
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            isProfileActive
              ? "bg-primary text-white shadow-xs"
              : "text-theme hover:bg-primary-light"
          }`}
        >
          <User size={18} />
        </button>

        {(!user?.isStaff || user?.roleId === "admin") && (
          <button
            onClick={() => navigate("/settings")}
            title="Settings"
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isSettingsActive
                ? "bg-primary text-white shadow-xs"
                : "text-theme hover:bg-primary-light"
            }`}
          >
            <Settings size={18} />
          </button>
        )}

        <button
          onClick={logout}
          disabled={isLoggingOut}
          title="Logout"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-secondary hover:bg-red-100 hover:text-red-500 transition-colors cursor-pointer"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
