import { useLocation } from "react-router-dom";
import NotificationDropdown from "./NotificationDropdown";
import { useAuth } from "../hooks/useAuth";

const ROUTE_TITLES = {
  "/": { title: "Dashboard", desc: "Overview of your restaurant" },
  "/profile": { title: "Restaurant Profile", desc: "Manage your restaurant information" },
  "/menu": { title: "Menu", desc: "Manage your restaurant menu, categories, items and combos." },
  "/tables": { title: "Tables & QR", desc: "Manage your restaurant tables, assign QR codes and download them." },
  "/qr-config": { title: "QR Configuration", desc: "Manage QR codes and control who they're visible to." },
  "/orders": { title: "Orders", desc: "Manage incoming orders" },
  "/pos-settlement": { title: "POS Settlement Counter", desc: "Live billing counter, bill settlements, cash register & receipt printing" },
  "/staff": { title: "Staff & RBAC", desc: "Manage restaurant staff members and permissions" },
  "/subscription": { title: "Subscription", desc: "Manage your subscription" },
  "/offers-promos": { title: "Offers & Promos", desc: "Manage discounts and offers" },
  "/website": { title: "Website", desc: "Manage your online presence" },
  "/reviews": { title: "Reviews", desc: "Manage customer reviews" },
  "/biz-growth": { title: "Biz Growth", desc: "Masterclasses, playbooks, and strategies to grow and scale your restaurant" },
  "/portal-handler": { title: "Portal Handler", desc: "Configure customer portal and landing behavior" },
  "/account": { title: "Account & Profile", desc: "Manage credentials, personal details & security" },
  "/settings": { title: "Settings", desc: "Application settings" },
};

export default function Header() {
  const location = useLocation();
  const { user } = useAuth();

  const current = ROUTE_TITLES[location.pathname] || {
    title: user?.roleName ? `${user.roleName} Workspace` : "Restaurant Admin",
    desc: ""
  };

  const roleBadgeText = user?.roleName || (user?.isStaff ? "Staff Member" : "Restaurant Admin");

  return (
    <header className="h-16 bg-surface border-b border-theme flex items-center justify-between px-6 shrink-0">
      <div>
        <h1 className="text-theme font-semibold text-lg leading-tight">{current.title}</h1>
        {current.desc && <p className="text-xs text-secondary">{current.desc}</p>}
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-light/40 border border-theme text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-semibold text-primary">{roleBadgeText}</span>
            {user.name && (
              <>
                <span className="text-secondary/40">•</span>
                <span className="text-secondary font-medium truncate max-w-[150px]">{user.name}</span>
              </>
            )}
          </div>
        )}
        <NotificationDropdown />
      </div>
    </header>
  );
}
