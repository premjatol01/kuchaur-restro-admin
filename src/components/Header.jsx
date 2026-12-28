import { useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import NotificationDropdown from "./NotificationDropdown";
import { useAuth } from "../hooks/useAuth";

const ROUTE_TITLES = {
  "/": { title: "Operations overview", desc: "Live orders, tables, settlements and ratings" },
  "/profile": { title: "Restaurant profile", desc: "Manage outlet information, hours and branding" },
  "/menu": { title: "Menu", desc: "Manage categories, dishes and combos" },
  "/floor-map": { title: "Floor map", desc: "Live table occupancy, seating, and active floor sessions" },
  "/tables": { title: "Tables & QR", desc: "Manage floor tables and table QR codes" },
  "/qr-config": { title: "QR configuration", desc: "Manage QR codes and visibility" },
  "/orders": { title: "Orders", desc: "Monitor incoming table orders and sessions" },
  "/pos-settlement": { title: "POS settlement", desc: "Live billing counter, settlements and receipts" },
  "/staff": { title: "Staff & RBAC", desc: "Manage team members and role permissions" },
  "/subscription": { title: "Subscription", desc: "Manage plan tier and payment renewals" },
  "/offers-promos": { title: "Offers & promos", desc: "Configure dine-in discounts and promo codes" },
  "/website": { title: "Website", desc: "Manage sections, domain and live website content" },
  "/reviews": { title: "Reviews", desc: "Moderate diner reviews and Google review link" },
  "/biz-growth": { title: "Biz growth", desc: "Guides, masterclasses and playbooks for your outlet" },
  "/portal-handler": { title: "Portal handler", desc: "Configure customer ordering portal behavior" },
  "/account": { title: "Account & profile", desc: "Manage personal details and password" },
  "/settings": { title: "Settings", desc: "Application preferences and notifications" },
};

export default function Header({ onOpenMobileMenu }) {
  const location = useLocation();
  const { user } = useAuth();

  const current = ROUTE_TITLES[location.pathname] || {
    title: user?.roleName ? `${user.roleName} workspace` : "Restaurant admin",
    desc: "",
  };

  const roleBadgeText = user?.roleName || (user?.isStaff ? "Staff member" : "Restaurant admin");

  return (
    <header className="h-16 bg-surface border-b border-theme flex items-center justify-between gap-4 px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 rounded-lg flex items-center justify-center text-secondary hover:text-theme hover:bg-surface-raised transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Menu size={18} strokeWidth={1.5} />
        </button>

        <div className="min-w-0">
          <h1 className="text-theme font-medium text-base sm:text-lg leading-tight truncate">
            {current.title}
          </h1>
          {current.desc && (
            <p className="text-xs text-muted truncate mt-0.5 hidden sm:block">
              {current.desc}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {user && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-surface-raised border border-theme text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] shrink-0" />
            <span className="font-medium text-theme">{roleBadgeText}</span>
            {user.name && (
              <>
                <span className="text-muted">·</span>
                <span className="text-secondary truncate max-w-[140px]">{user.name}</span>
              </>
            )}
          </div>
        )}
        <NotificationDropdown />
      </div>
    </header>
  );
}
