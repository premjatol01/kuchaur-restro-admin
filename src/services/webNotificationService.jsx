import React from "react";
import { toast } from "sonner";
import { 
  BellRing, 
  Receipt, 
  UtensilsCrossed, 
  UserCheck, 
  Star, 
  MessageSquare,
  X, 
  ExternalLink,
  Volume2
} from "lucide-react";
import { playNotificationChime } from "../store/notificationStore";

/**
 * Checks if the browser supports native desktop/OS Web Notifications.
 */
export function isBrowserNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

/**
 * Returns current permission status: 'default' | 'granted' | 'denied'
 */
export function getBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return "denied";
  return Notification.permission;
}

/**
 * Requests native browser notification permission from the user.
 */
export async function requestBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) return "unsupported";
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    console.error("Error requesting notification permission:", err);
    return "denied";
  }
}

/**
 * Fires a native OS/Desktop notification popup (shows even if browser is minimized or in another tab).
 */
export function showDesktopNotification({ title, body, icon = "/favicon.png", tag, onClick }) {
  if (!isBrowserNotificationSupported() || Notification.permission !== "granted") {
    return null;
  }

  try {
    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: tag || String(Date.now()),
      renotify: true,
      silent: false,
    });

    notification.onclick = (e) => {
      e.preventDefault();
      window.focus();
      if (typeof onClick === "function") {
        onClick();
      }
      notification.close();
    };

    return notification;
  } catch (err) {
    console.warn("Could not display desktop notification:", err);
    return null;
  }
}

/**
 * Determines category styling and icon for popup banners.
 */
function getCategoryInfo(category = "") {
  const cat = String(category).toLowerCase();
  if (cat === "order" || cat.includes("order")) {
    return {
      icon: UtensilsCrossed,
      bgColor: "bg-primary/10",
      textColor: "text-primary",
      borderColor: "border-primary/30",
      defaultRoute: "/orders",
      actionLabel: "View Order",
    };
  }
  if (cat === "waiter_call" || cat.includes("bill") || cat.includes("settle")) {
    return {
      icon: Receipt,
      bgColor: "bg-amber-500/10",
      textColor: "text-amber-600 dark:text-amber-400",
      borderColor: "border-amber-500/30",
      defaultRoute: "/pos-settlement",
      actionLabel: "Open Settlement",
    };
  }
  if (cat === "review") {
    return {
      icon: Star,
      bgColor: "bg-emerald-500/10",
      textColor: "text-emerald-600",
      borderColor: "border-emerald-500/30",
      defaultRoute: "/reviews",
      actionLabel: "View Review",
    };
  }
  if (cat === "inquiry" || cat.includes("inquiry")) {
    return {
      icon: MessageSquare,
      bgColor: "bg-primary/10",
      textColor: "text-primary",
      borderColor: "border-primary/30",
      defaultRoute: "/website?tab=inquiries",
      actionLabel: "View Inquiry",
    };
  }
  return {
    icon: BellRing,
    bgColor: "bg-indigo-500/10",
    textColor: "text-indigo-600",
    borderColor: "border-indigo-500/30",
    defaultRoute: "/orders",
    actionLabel: "View",
  };
}

const alertedNotificationIds = new Set();

/**
 * Triggers both:
 * 1. Native Desktop / OS notification popup (if browser is in background or minimized)
 * 2. High-visibility interactive on-screen floating toast popup
 * (Audio chime is played once by notificationStore.addNotification before triggering this alert.)
 */
export function triggerWebPopupAlert(notification, navigate) {
  if (!notification) return;

  const notifId = notification._id || notification.id;
  if (notifId) {
    if (alertedNotificationIds.has(notifId)) return;
    alertedNotificationIds.add(notifId);
    if (alertedNotificationIds.size > 100) {
      const firstKey = alertedNotificationIds.values().next().value;
      alertedNotificationIds.delete(firstKey);
    }
  }

  const { title, message, actionUrl, category } = notification;
  const config = getCategoryInfo(category);
  const targetRoute = actionUrl || config.defaultRoute;

  // 1. Trigger native OS Desktop Popup (appears in Windows/Mac notification center even when tab is minimized)
  showDesktopNotification({
    title: title || "KuchAur Alert",
    body: message || "You have a new restaurant alert",
    tag: notifId || String(Date.now()),
    onClick: () => {
      if (typeof navigate === "function") {
        navigate(targetRoute);
      }
    },
  });

  // 3. Trigger Interactive Floating Heads-Up Toast Popup
  const Icon = config.icon;

  toast.custom((t) => (
    <div className={`w-full max-w-sm bg-surface rounded-2xl border ${config.borderColor} shadow-2xl p-4 flex flex-col gap-2.5 animate-in slide-in-from-top-4 duration-200 select-none ring-1 ring-black/5`}>
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl ${config.bgColor} ${config.textColor} flex items-center justify-center shrink-0`}>
            <Icon size={18} className="animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-theme leading-tight line-clamp-1">
              {title || "New Notification"}
            </h4>
            <span className="text-[10px] text-secondary font-medium">
              Just now • Live Alert
            </span>
          </div>
        </div>
        <button
          onClick={() => toast.dismiss(t)}
          className="text-secondary hover:text-theme p-1 rounded-lg hover:bg-theme transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Message Body */}
      {message && (
        <p className="text-xs text-secondary leading-relaxed pl-1">
          {message}
        </p>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-theme/60 mt-0.5">
        <button
          onClick={() => {
            playNotificationChime();
          }}
          title="Replay alert chime"
          className="text-secondary hover:text-theme p-1.5 rounded-lg hover:bg-theme transition-colors cursor-pointer text-[11px] flex items-center gap-1"
        >
          <Volume2 size={13} />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => toast.dismiss(t)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-secondary hover:text-theme hover:bg-theme transition-colors cursor-pointer"
          >
            Dismiss
          </button>
          <button
            onClick={() => {
              toast.dismiss(t);
              if (typeof navigate === "function") {
                navigate(targetRoute);
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-xs"
          >
            <span>{config.actionLabel}</span>
            <ExternalLink size={12} />
          </button>
        </div>
      </div>
    </div>
  ), {
    id: notifId ? `notif-${notifId}` : undefined,
    duration: 9000,
  });
}
