import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellRing, X, Check, ShieldCheck } from "lucide-react";
import { onNewNotification } from "../services/socket";
import { useNotificationStore } from "../store/notificationStore";
import { useWebsiteStore } from "../store/websiteStore";
import { 
  getBrowserNotificationPermission, 
  requestBrowserNotificationPermission, 
  triggerWebPopupAlert 
} from "../services/webNotificationService";

export default function WebNotificationManager() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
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

  // Listen for real-time notifications arriving from the backend (single global subscriber)
  useEffect(() => {
    const handleNotification = (newNotif) => {
      const inserted = addNotification(newNotif);
      if (inserted) {
        triggerWebPopupAlert(newNotif, navigateRef.current);
        if (newNotif?.category === "inquiry") {
          useWebsiteStore.getState().loadInquiryStats();
        }
      }
    };

    const unsubscribe = onNewNotification(handleNotification);
    return unsubscribe;
  }, [addNotification]);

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
    <div className="bg-surface-raised border-b border-theme px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-6 h-6 rounded-md bg-surface border border-theme text-primary flex items-center justify-center shrink-0">
          <BellRing size={13} strokeWidth={1.5} />
        </div>
        <span className="text-secondary truncate sm:whitespace-normal">
          <strong className="font-medium text-theme">Desktop alerts:</strong> Get live popups when diners place orders or request bills
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleEnableDesktopNotifications}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white font-medium text-xs hover:bg-[var(--color-primary-hover)] transition-colors duration-150 cursor-pointer"
        >
          <Bell size={13} strokeWidth={1.5} />
          <span>Enable alerts</span>
        </button>
        <button
          onClick={handleDismissPrompt}
          className="text-muted hover:text-theme p-1 rounded-lg hover:bg-surface transition-colors duration-150 cursor-pointer"
          title="Dismiss"
          aria-label="Dismiss alert banner"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
