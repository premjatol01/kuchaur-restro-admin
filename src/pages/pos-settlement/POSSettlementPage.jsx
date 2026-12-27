import React, { useEffect, useState, useMemo } from "react";
import { 
  BellRing, 
  CheckCircle2, 
  LayoutList, 
  History, 
  Coins,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../store/ordersStore";
import { useTablesQRStore } from "../../store/tablesQRStore";
import { useProfileStore } from "../../store/profileStore";
import POSKPICards from "./components/POSKPICards";
import LiveCounterTab from "./components/LiveCounterTab";
import SettlementRegisterTab from "./components/SettlementRegisterTab";
import ShiftSummaryTab from "./components/ShiftSummaryTab";
import POSCheckoutDrawer from "./components/POSCheckoutDrawer";
import ProvisionalBillModal from "./components/ProvisionalBillModal";
import POSReceiptModal from "./components/POSReceiptModal";

export default function POSSettlementPage() {
  const [activeTab, setActiveTab] = useState("counter"); // 'counter' | 'register' | 'shift'
  const [filterUrgentOnly, setFilterUrgentOnly] = useState(false);

  // Modal / Drawer states
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [provisionalSession, setProvisionalSession] = useState(null);
  const [receiptSession, setReceiptSession] = useState(null);

  // Stores
  const sessions = useOrdersStore((state) => state.sessions);
  const completedSessions = useOrdersStore((state) => state.completedSessions);
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const fetchOrdersData = useOrdersStore((state) => state.fetchData);
  const ordersError = useOrdersStore((state) => state.error);
  const fetchTablesData = useTablesQRStore((state) => state.fetchData);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);
  const endSession = useOrdersStore((state) => state.endSession);

  // On render & tab switch, fetch latest data
  useEffect(() => {
    fetchOrdersData();
    fetchTablesData();
    fetchProfile();
  }, [activeTab, fetchOrdersData, fetchTablesData, fetchProfile]);

  // Filter urgent sessions (billRequested: true)
  const urgentSessions = useMemo(() => {
    return sessions.filter((s) => s.billRequested);
  }, [sessions]);

  // Today's completed settlements
  const todaySettledSessions = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return completedSessions.filter((s) => {
      const settledDate = new Date(s.paidAt || s.closedAt || s.updatedAt || 0).getTime();
      return settledDate >= startOfToday;
    });
  }, [completedSessions]);

  // Audio alert chime when bill is requested
  useEffect(() => {
    if (urgentSessions.length > 0) {
      // Optional browser audio chime
      try {
        const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
        audio.volume = 0.3;
        audio.play().catch(() => {});
      } catch (e) {}
    }
  }, [urgentSessions.length]);

  // Callback when a bill is settled from checkout drawer
  const handleSettled = (settledData, shouldPrint) => {
    if (shouldPrint) {
      setReceiptSession(settledData);
    }
    fetchOrdersData();
  };

  // End session handler (e.g. empty table)
  const handleEndSession = async (sessionId) => {
    if (!window.confirm("Are you sure you want to clear and end this table session?")) return;
    try {
      const res = await endSession(sessionId);
      if (res.ok) {
        toast.success("Session closed and table released.");
      } else {
        toast.error(res.message || "Failed to end session.");
      }
    } catch (e) {
      toast.error("Error closing session.");
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {ordersError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-3">
          <span className="font-medium">{ordersError}</span>
          <button
            type="button"
            onClick={() => fetchOrdersData(true)}
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {/* KPI Cards Ribbon */}
      <POSKPICards
        activeUnsettledSessions={sessions}
        urgentSessions={urgentSessions}
        todaySettledSessions={todaySettledSessions}
        activeFilter={filterUrgentOnly ? "urgent" : "all"}
        onFilterUrgent={() => {
          setActiveTab("counter");
          setFilterUrgentOnly((prev) => !prev);
        }}
      />

      {/* Navigation Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex flex-wrap items-center gap-1 bg-surface-raised p-1 rounded-xl border border-theme">
          <button
            type="button"
            onClick={() => setActiveTab("counter")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
              activeTab === "counter"
                ? "bg-surface text-theme shadow-xs"
                : "text-secondary hover:text-theme"
            }`}
          >
            <LayoutList size={14} strokeWidth={1.5} className={activeTab === "counter" ? "text-primary" : "text-muted"} />
            <span>Live counter</span>
            {sessions.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-surface-raised border border-theme text-[11px] font-mono-tabular text-theme">
                {sessions.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("register")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
              activeTab === "register"
                ? "bg-surface text-theme shadow-xs"
                : "text-secondary hover:text-theme"
            }`}
          >
            <History size={14} strokeWidth={1.5} className={activeTab === "register" ? "text-primary" : "text-muted"} />
            <span>Settlement register</span>
            {completedSessions.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-surface-raised border border-theme text-[11px] font-mono-tabular text-secondary">
                {completedSessions.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shift")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
              activeTab === "shift"
                ? "bg-surface text-theme shadow-xs"
                : "text-secondary hover:text-theme"
            }`}
          >
            <Coins size={14} strokeWidth={1.5} className={activeTab === "shift" ? "text-primary" : "text-muted"} />
            <span>Cash drawer</span>
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === "counter" && (
        <LiveCounterTab
          sessions={sessions}
          orders={orders}
          getTableName={getTableName}
          onOpenCheckout={(session) => setCheckoutSession(session)}
          onOpenProvisional={(session) => setProvisionalSession(session)}
          onEndSession={handleEndSession}
          filterUrgentOnly={filterUrgentOnly}
          onToggleUrgentFilter={() => setFilterUrgentOnly((prev) => !prev)}
        />
      )}

      {activeTab === "register" && (
        <SettlementRegisterTab
          completedSessions={completedSessions}
          getTableName={getTableName}
          onReprintReceipt={(session) => setReceiptSession(session)}
        />
      )}

      {activeTab === "shift" && (
        <ShiftSummaryTab todaySettledSessions={todaySettledSessions} />
      )}

      {/* 1. Fast Checkout Drawer */}
      {checkoutSession && (
        <POSCheckoutDrawer
          session={checkoutSession}
          isOpen={Boolean(checkoutSession)}
          onClose={() => setCheckoutSession(null)}
          onSettled={handleSettled}
        />
      )}

      {/* 2. Estimate / Provisional Bill Modal */}
      {provisionalSession && (
        <ProvisionalBillModal
          session={provisionalSession}
          isOpen={Boolean(provisionalSession)}
          onClose={() => setProvisionalSession(null)}
        />
      )}

      {/* 3. Final Settlement Tax Receipt Modal */}
      {receiptSession && (
        <POSReceiptModal
          session={receiptSession}
          isOpen={Boolean(receiptSession)}
          onClose={() => setReceiptSession(null)}
        />
      )}
    </div>
  );
}
