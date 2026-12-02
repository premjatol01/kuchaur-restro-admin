import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellRing, X, Check, ShieldCheck } from "lucide-react";
import { onNewNotification } from "../services/socket";
import { useNotificationStore } from "../store/notificationStore";
import { 
  getBrowserNotificationPermission, 
  requestBrowserNotificationPermission, 
  triggerWebPopupAlert 
} from "../services/webNotificationService";

export default function WebNotificationManager() {
  const navigate = useNavigate();
  const addNotification = useNotificationStore((state) => state.addNotification);
  const [permission, setPermission] = useState(getBrowserNotificationPermission());
  const [showPromptBanner, setShowPromptBanner] = useState(false);

  useEffect(() => {
    const currentPerm = getBrowserNotificationPermission();
    setPermission(currentPerm);

    // If permission has not been asked yet and user has not dismissed it in this session
    const dismissed = sessionStorage.getItem("kuchaur_dismissed_notif_prompt");
    if (currentPerm === "default" && !dismissed) {
      // Show subtle banner after 3 seconds of browsing
      const timer = setTimeout(() => {
        setShowPromptBanner(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Listen for real-time notifications arriving from the backend
  useEffect(() => {
    const handleNotification = (newNotif) => {
      // 1. Add to store
      addNotification(newNotif);

      // 2. Trigger desktop notification + floating popup toast
      triggerWebPopupAlert(newNotif, navigate);
    };

    onNewNotification(handleNotification);
  }, [addNotification, navigate]);

  // Request browser permission handler
  const handleEnableDesktopNotifications = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    setShowPromptBanner(false);
  };

  const handleDismissPrompt = () => {
    setShowPromptBanner(false);
    sessionStorage.setItem("kuchaur_dismissed_notif_prompt", "true");
  };

  if (!showPromptBanner || permission === "granted" || permission === "denied") {
    return null;
  }

  return (
    <div className="bg-primary/10 border-b border-primary/20 px-6 py-2.5 flex items-center justify-between gap-3 text-xs shrink-0 animate-in fade-in duration-200">
      <div className="flex items-center gap-2.5">
        <div className="w-6 h-6 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
          <BellRing size={13} className="animate-pulse" />
        </div>
        <span className="text-theme">
          <strong>Enable Desktop Popups:</strong> Get instant notification popups on your screen whenever a new order is placed or a customer requests the bill.
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleEnableDesktopNotifications}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary text-white font-semibold text-xs hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-xs"
        >
          <Bell size={13} />
          <span>Enable Notifications</span>
        </button>
        <button
          onClick={handleDismissPrompt}
          className="text-secondary hover:text-theme p-1 rounded-lg hover:bg-primary/15 transition-colors cursor-pointer"
          title="Dismiss"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
