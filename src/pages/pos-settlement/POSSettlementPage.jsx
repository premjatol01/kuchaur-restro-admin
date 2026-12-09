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

      {/* Navigation Tabs & Actions Bar */}
      <div className="flex items-center justify-between border-b border-theme pb-2 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("counter")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "counter"
                ? "bg-primary text-white shadow-xs"
                : "text-secondary hover:text-theme hover:bg-theme"
            }`}
          >
            <LayoutList size={15} />
            <span>Live Counter</span>
            {sessions.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === "counter" ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
                }`}
              >
                {sessions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("register")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "register"
                ? "bg-primary text-white shadow-xs"
                : "text-secondary hover:text-theme hover:bg-theme"
            }`}
          >
            <History size={15} />
            <span>Settlement Register</span>
            {completedSessions.length > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === "register" ? "bg-white/20 text-white" : "bg-theme border border-theme text-secondary"
                }`}
              >
                {completedSessions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("shift")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "shift"
                ? "bg-primary text-white shadow-xs"
                : "text-secondary hover:text-theme hover:bg-theme"
            }`}
          >
            <Coins size={15} />
            <span>Daily Cash Drawer</span>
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
