import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  CreditCard,
  UtensilsCrossed,
  Sparkles,
  BellRing,
  LifeBuoy,
  Info,
  Trash2,
  Volume2,
  VolumeX,
  ExternalLink,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useNotificationStore } from "../store/notificationStore";
import { useAsyncAction } from "../utils/useAsyncAction";

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState("all"); // 'all' | 'unread'
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { isBusy, run } = useAsyncAction();

  const {
    notifications,
    unreadCount,
    soundEnabled,
    setSoundEnabled,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotificationStore();

  // Load initial notifications on mount (real-time pushes handled once by WebNotificationManager)
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const visibleNotifications = notifications.filter(
    (n) => n.category !== "biz_growth" && n.actionUrl !== "/biz-growth"
  );

  const filteredList =
    filter === "unread"
      ? visibleNotifications.filter((n) => !n.isRead)
      : visibleNotifications;

  const getCategoryConfig = (category) => {
    switch (category) {
      case "order":
        return { icon: UtensilsCrossed, badge: "Order" };
      case "subscription":
        return { icon: CreditCard, badge: "Subscription" };
      case "waiter_call":
        return { icon: BellRing, badge: "Table service" };
      case "biz_growth":
        return { icon: Sparkles, badge: "Biz growth" };
      case "ticket":
        return { icon: LifeBuoy, badge: "Support" };
      case "inquiry":
        return { icon: MessageSquare, badge: "Inquiry" };
      default:
        return { icon: Info, badge: "Alert" };
    }
  };

  const handleItemClick = (notif) => {
    if (!notif.isRead) {
      markAsRead(notif._id);
    }
    if (notif.actionUrl) {
      setIsOpen(false);
      navigate(notif.actionUrl);
    }
  };

  const formatTime = (dateStr) => {
    try {
      return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
    } catch {
      return "just now";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative w-9 h-9 rounded-lg flex items-center justify-center text-secondary hover:bg-surface-raised hover:text-theme transition-colors duration-150 cursor-pointer"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell size={16} strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="font-mono-tabular absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-medium flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-surface rounded-2xl border border-theme shadow-[0_8px_24px_rgba(0,0,0,0.08)] z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-theme flex items-center justify-between bg-surface">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm text-theme">Notifications</span>
              {unreadCount > 0 && (
                <span className="font-mono-tabular text-xs font-medium px-2 py-0.5 rounded-md bg-surface-raised text-secondary">
                  {unreadCount} unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                  soundEnabled
                    ? "text-theme hover:bg-surface-raised"
                    : "text-muted hover:bg-surface-raised"
                }`}
                title={soundEnabled ? "Sound on" : "Sound muted"}
              >
                {soundEnabled ? <Volume2 size={15} strokeWidth={1.5} /> : <VolumeX size={15} strokeWidth={1.5} />}
              </button>

              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={isBusy("markAll")}
                  onClick={() => run("markAll", markAllAsRead)}
                  className="flex items-center gap-1 text-xs font-medium text-secondary hover:text-theme px-2 py-1 rounded-lg hover:bg-surface-raised transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Mark all as read"
                >
                  {isBusy("markAll") ? (
                    <Loader2 size={14} strokeWidth={1.5} className="text-primary animate-spin" />
                  ) : (
                    <CheckCheck size={14} strokeWidth={1.5} className="text-primary" />
                  )}
                  <span>Mark read</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-1 p-2 border-b border-theme bg-surface-raised/60 text-xs font-medium">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-center transition-colors duration-150 cursor-pointer ${
                filter === "all"
                  ? "bg-surface text-theme border border-theme"
                  : "text-secondary hover:text-theme"
              }`}
            >
              <span className="font-mono-tabular">All ({notifications.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-center transition-colors duration-150 cursor-pointer ${
                filter === "unread"
                  ? "bg-surface text-theme border border-theme"
                  : "text-secondary hover:text-theme"
              }`}
            >
              <span className="font-mono-tabular">Unread ({unreadCount})</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-theme-faded">
            {filteredList.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 rounded-xl bg-surface-raised border border-theme text-secondary flex items-center justify-center mx-auto mb-3">
                  <CheckCheck size={18} strokeWidth={1.5} />
                </div>
                <p className="text-sm font-medium text-theme">No new notifications</p>
                <p className="text-xs text-muted mt-1">
                  {filter === "unread"
                    ? "All notifications have been read"
                    : "Updates will appear here when received"}
                </p>
              </div>
            ) : (
              filteredList.map((notif) => {
                const config = getCategoryConfig(notif.category);
                const IconComponent = config.icon;

                return (
                  <div
                    key={notif._id}
                    onClick={() => handleItemClick(notif)}
                    className={`group p-3.5 flex items-start gap-3 transition-colors duration-150 cursor-pointer ${
                      notif.isRead
                        ? "bg-surface hover:bg-surface-raised/60"
                        : "bg-surface-raised/70 hover:bg-surface-raised shadow-[inset_2px_0_0_var(--color-primary)]"
                    }`}
                  >
                    {/* Category Icon */}
                    <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme flex items-center justify-center shrink-0 mt-0.5 text-secondary">
                      <IconComponent size={16} strokeWidth={1.5} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-secondary">
                          {config.badge}
                        </span>
                        <span className="text-[11px] text-muted shrink-0">
                          {formatTime(notif.createdAt)}
                        </span>
                      </div>

                      <p
                        className={`text-xs mt-0.5 truncate ${
                          notif.isRead ? "font-normal text-secondary" : "font-medium text-theme"
                        }`}
                      >
                        {notif.title}
                      </p>

                      <p className="text-xs text-muted mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>

                      {notif.actionUrl && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-1.5 hover:underline">
                          <span>View details</span>
                          <ExternalLink size={12} strokeWidth={1.5} />
                        </span>
                      )}
                    </div>

                    {/* Delete Action on Hover */}
                    <button
                      type="button"
                      disabled={isBusy(`delete:${notif._id}`)}
                      onClick={(e) => {
                        e.stopPropagation();
                        run(`delete:${notif._id}`, () => deleteNotification(notif._id));
                      }}
                      className={`p-1 text-muted hover:text-red-600 rounded transition-opacity duration-150 shrink-0 cursor-pointer disabled:opacity-50 ${
                        isBusy(`delete:${notif._id}`) ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                      title="Dismiss"
                    >
                      {isBusy(`delete:${notif._id}`) ? (
                        <Loader2 size={14} strokeWidth={1.5} className="animate-spin text-red-600" />
                      ) : (
                        <Trash2 size={14} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
