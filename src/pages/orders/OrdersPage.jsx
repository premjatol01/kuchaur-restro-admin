import { useState, useEffect } from "react";
import { isToday } from "date-fns";
import { useOrdersStore } from "../../store/ordersStore";
import { useTablesQRStore } from "../../store/tablesQRStore";
import { useMenuStore } from "../../store/menuStore";
import PendingOrdersTab from "./components/PendingOrdersTab";
import ActiveSessionsTab from "./components/ActiveSessionsTab";
import CompletedTab from "./components/CompletedTab";
import ExportControls from "./components/ExportControls";
import AnimatedCount from "./components/AnimatedCount";
import OrderDetailsDrawer from "./components/OrderDetailsDrawer";
import CancelOrderModal from "./modals/CancelOrderModal";
import { formatCurrency } from "./utils/orderUtils";
import { connectAdminSocket } from "../../services/socket";
import { useProfileStore } from "../../store/profileStore";

const TABS = [
  { id: "pending", label: "Pending orders" },
  { id: "sessions", label: "Active sessions" },
  { id: "completed", label: "Completed sessions" },
];

function SummaryCards() {
  const orders = useOrdersStore((state) => state.orders);
  const sessions = useOrdersStore((state) => state.sessions);

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const processingCount = orders.filter((o) => o.status === "processing").length;
  const todayRevenue = orders
    .filter((o) => isToday(new Date(o.createdAt)) && o.status !== "cancelled")
    .reduce((sum, o) => sum + (o.total || 0), 0);

  return (
    <div className="bg-surface rounded-2xl border border-theme grid grid-cols-2 lg:grid-cols-4 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="px-4 sm:px-5 py-3.5 border-b border-r lg:border-b-0 border-theme-faded">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <p className="text-xs text-secondary">Pending orders</p>
        </div>
        <p className="text-xl sm:text-2xl font-medium font-mono-tabular text-theme mt-1">
          <AnimatedCount value={pendingCount} />
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-b lg:border-b-0 lg:border-r border-theme-faded">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          <p className="text-xs text-secondary">In kitchen</p>
        </div>
        <p className="text-xl sm:text-2xl font-medium font-mono-tabular text-theme mt-1">
          <AnimatedCount value={processingCount} />
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-r border-theme-faded">
        <p className="text-xs text-secondary">Active tables</p>
        <p className="text-xl sm:text-2xl font-medium font-mono-tabular text-theme mt-1">
          {sessions.length}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-3.5">
        <p className="text-xs text-secondary">Today&apos;s revenue</p>
        <p className="text-xl sm:text-2xl font-medium font-mono-tabular text-theme mt-1">
          {formatCurrency(todayRevenue)}
        </p>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState("pending");
  const [viewOrder, setViewOrder] = useState(null);
  const [cancelOrderId, setCancelOrderId] = useState(null);

  const handleViewOrder = (orderOrId) => {
    setViewOrder(orderOrId);
  };

  const handleCancelOrder = (orderOrId) => {
    const id = typeof orderOrId === "object" ? (orderOrId?.id || orderOrId?._id) : orderOrId;
    setCancelOrderId(id);
  };
  const pendingCount = useOrdersStore((state) => state.orders.filter((o) => o.status === "pending").length);
  const fetchData = useOrdersStore((state) => state.fetchData);
  const ordersError = useOrdersStore((state) => state.error);

  // Fetch latest orders, tables, and menu data on render and tab switch
  useEffect(() => {
    fetchData();
    useTablesQRStore.getState().fetchData();
    useMenuStore.getState().fetchMenuData();
  }, [activeTab, fetchData]);

  useEffect(() => {
    let isMounted = true;
    let cleanupSocket = null;

    // Connect real-time WebSocket for live table & order refresh
    const setupSocket = async () => {
      let rId = useProfileStore.getState().profile?._id;
      if (!rId) {
        await useProfileStore.getState().fetchProfile();
        rId = useProfileStore.getState().profile?._id;
      }

      if (!isMounted) return;

      cleanupSocket = connectAdminSocket(rId, {
        onOrderCreated: () => {
          useOrdersStore.getState().fetchData();
        },
        onOrderUpdated: () => {
          useOrdersStore.getState().fetchData();
          useTablesQRStore.getState().fetchData();
        },
        onOrderStatusUpdated: () => {
          useOrdersStore.getState().fetchData();
        },
        onSessionUpdated: () => {
          useOrdersStore.getState().fetchData();
          useTablesQRStore.getState().fetchData();
        },
        onSessionCompleted: () => {
          useOrdersStore.getState().fetchData();
        },
      });
    };

    setupSocket();

    return () => {
      isMounted = false;
      if (cleanupSocket) cleanupSocket();
    };
  }, []);

  return (
    <div className="flex flex-col min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
      {ordersError && (
        <div className="flex-none mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-center justify-between gap-3">
          <span className="font-medium">{ordersError}</span>
          <button
            type="button"
            onClick={() => fetchData(true)}
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium shrink-0 cursor-pointer transition-colors duration-150"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex-none mb-4">
        <SummaryCards />
      </div>

      {/* Left: 3 view buttons · Right: 3 export controls */}
      <div className="flex-none mb-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 lg:pb-0"
          role="tablist"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0 border ${
                  isActive
                    ? "bg-primary text-white border-primary"
                    : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "pending" && (
                  <AnimatedCount
                    variant="badge"
                    value={pendingCount}
                    className={
                      isActive
                        ? "!bg-white/25 !text-white !ring-0 !min-w-5 !h-5 text-[11px]"
                        : "!min-w-5 !h-5 !ring-0 text-[11px]"
                    }
                  />
                )}
              </button>
            );
          })}
        </div>

        <ExportControls />
      </div>

      {/* Direct filter bar & content without extra outer container */}
      <div className="flex-1 min-h-0 flex flex-col">
        {activeTab === "pending" && <PendingOrdersTab onViewOrder={handleViewOrder} onCancelOrder={handleCancelOrder} />}
        {activeTab === "sessions" && <ActiveSessionsTab onViewOrder={handleViewOrder} onCancelOrder={handleCancelOrder} />}
        {activeTab === "completed" && <CompletedTab />}
      </div>

      {viewOrder && (
        <OrderDetailsDrawer
          order={typeof viewOrder === "object" ? viewOrder : null}
          orderId={typeof viewOrder === "string" ? viewOrder : (viewOrder?.id || viewOrder?._id)}
          onClose={() => setViewOrder(null)}
          onCancel={(id) => {
            setViewOrder(null);
            setCancelOrderId(id);
          }}
        />
      )}
      {cancelOrderId && (
        <CancelOrderModal orderId={cancelOrderId} onClose={() => setCancelOrderId(null)} />
      )}
    </div>
  );
}
