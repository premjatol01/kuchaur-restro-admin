import { useEffect, useMemo, useRef, useState } from "react";
import { 
  LayoutList, 
  History, 
  Coins
} from "lucide-react";
import { useOrdersStore } from "../../store/ordersStore";
import { useTablesQRStore } from "../../store/tablesQRStore";
import { useProfileStore } from "../../store/profileStore";
import POSKPICards from "./components/POSKPICards";
import LiveCounterTab from "./components/LiveCounterTab";
import SettlementRegisterTab from "./components/SettlementRegisterTab";
import ShiftSummaryTab from "./components/ShiftSummaryTab";
import POSCheckoutDrawer from "./components/POSCheckoutDrawer";
import BillModal from "../orders/modals/BillModal";
import EndSessionModal from "../orders/modals/EndSessionModal";
import PaidBillModal from "../orders/modals/PaidBillModal";
import { moneyMoves, startOfToday } from "../orders/utils/billing";
import { useLiveOrders } from "../../hooks/useLiveOrders";

export default function POSSettlementPage() {
  const [activeTab, setActiveTab] = useState("counter"); // 'counter' | 'register' | 'shift'
  const [filterUrgentOnly, setFilterUrgentOnly] = useState(false);

  // Modal / Drawer states
  const [checkoutId, setCheckoutId] = useState(null);
  const [billSession, setBillSession] = useState(null);
  const [endingSession, setEndingSession] = useState(null);
  const [paidAction, setPaidAction] = useState(null); // { session, mode: 'refund' | 'correct' }

  useLiveOrders();

  // Stores
  const sessions = useOrdersStore((state) => state.sessions);
  const completedSessions = useOrdersStore((state) => state.completedSessions);
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const fetchOrdersData = useOrdersStore((state) => state.fetchData);
  const ordersError = useOrdersStore((state) => state.error);
  const fetchTablesData = useTablesQRStore((state) => state.fetchData);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);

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

  // Read from the store, so the drawer shows what the table orders while it is open
  const checkoutSession = useMemo(
    () => (checkoutId && [...sessions, ...completedSessions].find((s) => s.id === checkoutId)) || null,
    [checkoutId, sessions, completedSessions]
  );

  // Money received and given back today
  const todayMoves = useMemo(() => {
    const from = startOfToday();
    return moneyMoves(completedSessions).filter((m) => m.at >= from);
  }, [completedSessions]);
  const todayUnpaid = useMemo(() => {
    const from = startOfToday();
    return completedSessions.filter((s) => s.paymentStatus === "unpaid" && new Date(s.closedAt || 0).getTime() >= from);
  }, [completedSessions]);

  // Chime only when one more table asks for its bill
  const lastUrgent = useRef(null);
  useEffect(() => {
    const before = lastUrgent.current;
    lastUrgent.current = urgentSessions.length;
    if (before === null || urgentSessions.length <= before) return;
    const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
    audio.volume = 0.3;
    audio.play().catch(() => {});
  }, [urgentSessions.length]);

  const handleSettled = (paidSession, showBill) => {
    setCheckoutId(null);
    if (showBill) setBillSession(paidSession);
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
        todayMoves={todayMoves}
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
          onOpenCheckout={(session) => setCheckoutId(session.id)}
          onOpenProvisional={(session) => setBillSession(session)}
          onEndSession={(session) => setEndingSession(session)}
          filterUrgentOnly={filterUrgentOnly}
          onToggleUrgentFilter={() => setFilterUrgentOnly((prev) => !prev)}
        />
      )}

      {activeTab === "register" && (
        <SettlementRegisterTab
          completedSessions={completedSessions}
          getTableName={getTableName}
          onReprintReceipt={(session) => setBillSession(session)}
          onRefund={(session) => setPaidAction({ session, mode: "refund" })}
          onCorrect={(session) => setPaidAction({ session, mode: "correct" })}
        />
      )}

      {activeTab === "shift" && (
        <ShiftSummaryTab todayMoves={todayMoves} todayUnpaid={todayUnpaid} />
      )}

      {/* 1. Fast Checkout Drawer */}
      {checkoutSession && (
        <POSCheckoutDrawer
          session={checkoutSession}
          isOpen={Boolean(checkoutSession)}
          onClose={() => setCheckoutId(null)}
          onSettled={handleSettled}
        />
      )}

      {billSession && <BillModal session={billSession} onClose={() => setBillSession(null)} />}
      {endingSession && <EndSessionModal session={endingSession} isOpen onClose={() => setEndingSession(null)} />}
      {paidAction && (
        <PaidBillModal session={paidAction.session} mode={paidAction.mode} onClose={() => setPaidAction(null)} />
      )}
    </div>
  );
}
