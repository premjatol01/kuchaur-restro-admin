import { getBackendOrigin } from "../../../utils/network";
import React, { useState, useMemo, useEffect } from "react";
import {
  Users,
  Clock,
  Receipt,
  Utensils,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  QrCode,
  Sparkles,
  DollarSign,
  Coffee,
  Check,
  ChevronRight,
  X,
  Layers,
  ArrowRight,
  LayoutGrid
} from "lucide-react";
import { toast } from "sonner";
import { useTablesQRStore } from "../../../store/tablesQRStore";
import { useOrdersStore } from "../../../store/ordersStore";
import { formatTableName } from "../../../utils/formatTableName";
import {
  getSessionOrders,
  getUnresolvedItems,
  getSessionTotal,
  formatCurrency,
  isItemCancelled
} from "../../orders/utils/orderUtils";
import SessionDetailsDrawer from "../../orders/components/SessionDetailsDrawer";
import MarkPaidModal from "../../orders/modals/MarkPaidModal";
import ManualOrderDrawer from "../../orders/components/ManualOrderDrawer";
import Button from "../../../components/ui/Button";
import SearchInput from "../../../components/ui/SearchInput";
import { useProfileStore } from "../../../store/profileStore";

  export default function FloorMapTab({ activeView = "floor", setActiveView, onSwitchToList }) {
    const { tables, qrCodes, fetchData: fetchTables, loading: tablesLoading } = useTablesQRStore();
    const {
      sessions,
      orders,
      fetchData: fetchOrders,
      requestBill,
      loading: ordersLoading
    } = useOrdersStore();

    const [selectedSection, setSelectedSection] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'free' | 'dining' | 'billed'
    const [search, setSearch] = useState("");

    // Modal / Drawer state
    const [viewSession, setViewSession] = useState(null);
    const [payTargetSessionId, setPayTargetSessionId] = useState(null);
    const [manualOrderTableId, setManualOrderTableId] = useState(null);
    const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
    const [viewQrTable, setViewQrTable] = useState(null);

    // Sync data on mount
    useEffect(() => {
      fetchTables();
      fetchOrders();
    }, [fetchTables, fetchOrders]);

    const profile = useProfileStore((state) => state.profile);

    // Derive unique sections from registered tables and configured floor sections
    const sections = useMemo(() => {
      const list = new Set();
      const customSections = profile?.floorSections;
      if (Array.isArray(customSections)) {
        customSections.forEach((s) => list.add(s));
      }
      tables.forEach((t) => {
        if (t.section) list.add(t.section);
      });
      const arr = Array.from(list);
      return arr.length > 0 ? ["all", ...arr] : ["all", "Main Hall"];
    }, [tables, profile?.floorSections]);

    // Compute table state & attach live session + order metrics
    const mappedTables = useMemo(() => {
      return tables.map((table) => {
        const tableIdStr = String(table.id || table._id);

        // Look for active session matching this table
        const activeSession = sessions.find((s) => {
          if (s.status !== "active") return false;
          const sTableId = String(s.tableId?._id || s.tableId || "");
          return sTableId === tableIdStr;
        });

        let status = "free"; // 'free' | 'dining' | 'billed' | 'inactive'
        let sessionOrders = [];
        let unresolvedCount = 0;
        let totalAmount = 0;
        let elapsedMins = 0;

        if (table.status === "inactive") {
          status = "inactive";
        } else if (activeSession) {
          sessionOrders = getSessionOrders(activeSession, orders);
          unresolvedCount = getUnresolvedItems(sessionOrders).length;
          totalAmount = getSessionTotal(sessionOrders, activeSession);

          if (activeSession.startedAt) {
            elapsedMins = Math.max(
              0,
              Math.floor((Date.now() - new Date(activeSession.startedAt).getTime()) / 60000)
            );
          }

          const hasLiveOrders = sessionOrders.some(
            (o) => o.status !== "cancelled" && o.items.some((i) => !isItemCancelled(i))
          );

          // A table is considered "BILLED" (Payment Pending) if bill was explicitly requested,
          // or if all food is delivered and payment is pending.
          if (activeSession.billRequested || (unresolvedCount === 0 && hasLiveOrders && activeSession.paymentStatus === "pending")) {
            status = "billed";
          } else {
            status = "dining";
          }
        }

        // Associate QR code
        let qr = null;
        if (table.qrCodeId) {
          if (typeof table.qrCodeId === "object" && table.qrCodeId.imageUrl) {
            qr = table.qrCodeId;
          } else {
            const qrId = String(table.qrCodeId?.id || table.qrCodeId?._id || table.qrCodeId);
            qr = qrCodes.find((q) => String(q.id || q._id) === qrId) || null;
          }
        }

        return {
          ...table,
          computedStatus: status,
          activeSession,
          sessionOrders,
          unresolvedCount,
          totalAmount,
          elapsedMins,
          qr
        };
      });
    }, [tables, sessions, orders, qrCodes]);

    // High-level counts for metrics banner
    const metrics = useMemo(() => {
      const total = mappedTables.filter((t) => t.computedStatus !== "inactive").length;
      const free = mappedTables.filter((t) => t.computedStatus === "free").length;
      const dining = mappedTables.filter((t) => t.computedStatus === "dining").length;
      const billed = mappedTables.filter((t) => t.computedStatus === "billed").length;
      const inactive = mappedTables.filter((t) => t.computedStatus === "inactive").length;
      const occupancyRate = total > 0 ? Math.round(((dining + billed) / total) * 100) : 0;

      return { total, free, dining, billed, inactive, occupancyRate };
    }, [mappedTables]);

    // Filtered view
    const filteredTables = useMemo(() => {
      return mappedTables.filter((t) => {
        // Section filter
        if (selectedSection !== "all" && (t.section || "Main Hall") !== selectedSection) {
          return false;
        }
        // Status filter
        if (statusFilter !== "all" && t.computedStatus !== statusFilter) {
          return false;
        }
        // Search term
        if (search.trim()) {
          const query = search.trim().toLowerCase();
          const label = formatTableName(t.tableNo || t.tableId || t.number).toLowerCase();
          const sec = (t.section || "").toLowerCase();
          return label.includes(query) || sec.includes(query);
        }
        return true;
      });
    }, [mappedTables, selectedSection, statusFilter, search]);

    const handleOpenSeatOrOrder = (table) => {
      setManualOrderTableId(table.id);
      setIsManualOrderOpen(true);
    };

    const handleRequestBill = async (session) => {
      try {
        await requestBill(session.id);
        toast.success(`Bill generated for ${session.sessionNumber || "table"}. Marked as Billed.`);
      } catch (err) {
        toast.error(err.message || "Failed to mark bill.");
      }
    };

    return (
        <div className="flex-1 flex flex-col min-h-0 h-full space-y-4">
          {/* ─── 1. TOP METRICS BAR ────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 shrink-0">
            <div
              onClick={() => setStatusFilter("all")}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${statusFilter === "all"
                  ? "bg-surface border-primary shadow-xs ring-1 ring-primary/30"
                  : "bg-surface border-theme hover:border-theme/80"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Total Active Tables</span>
                <span className="p-1 rounded-md bg-secondary/15 text-theme">
                  <Layers size={14} />
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-theme">{metrics.total}</span>
                <span className="text-[11px] text-secondary">registered</span>
              </div>
            </div>

            <div
              onClick={() => setStatusFilter(statusFilter === "free" ? "all" : "free")}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${statusFilter === "free"
                  ? "bg-emerald-500/10 border-emerald-500 shadow-xs ring-1 ring-emerald-500/30"
                  : "bg-surface border-theme hover:border-emerald-500/40"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Free / Vacant</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Clean
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{metrics.free}</span>
                <span className="text-[11px] text-secondary">ready to seat</span>
              </div>
            </div>

            <div
              onClick={() => setStatusFilter(statusFilter === "dining" ? "all" : "dining")}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${statusFilter === "dining"
                  ? "bg-blue-500/10 border-blue-500 shadow-xs ring-1 ring-blue-500/30"
                  : "bg-surface border-theme hover:border-blue-500/40"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">Dining</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  In-Service
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">{metrics.dining}</span>
                <span className="text-[11px] text-secondary">eating / cooking</span>
              </div>
            </div>

            <div
              onClick={() => setStatusFilter(statusFilter === "billed" ? "all" : "billed")}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${statusFilter === "billed"
                  ? "bg-amber-500/15 border-amber-500 shadow-xs ring-1 ring-amber-500/30"
                  : "bg-surface border-theme hover:border-amber-500/40"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-bounce" />
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Billed</span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  Pay Pending
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">{metrics.billed}</span>
                <span className="text-[11px] text-secondary">awaiting settle</span>
              </div>
            </div>

            <div className="col-span-2 lg:col-span-1 p-3.5 rounded-xl border border-theme bg-surface flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Floor Occupancy</span>
                <span className="text-xs font-bold text-theme">{metrics.occupancyRate}%</span>
              </div>
              <div className="mt-3">
                <div className="w-full h-2 rounded-full bg-theme overflow-hidden flex">
                  <div
                    style={{ width: `${(metrics.dining / (metrics.total || 1)) * 100}%` }}
                    className="bg-blue-500 h-full"
                    title="Dining"
                  />
                  <div
                    style={{ width: `${(metrics.billed / (metrics.total || 1)) * 100}%` }}
                    className="bg-amber-500 h-full"
                    title="Billed"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ─── 2. SECTION / CATEGORY TABS (SINGLE ROW) ─────────────────── */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none shrink-0">
            {sections.map((sec) => (
              <button
                key={sec}
                onClick={() => setSelectedSection(sec)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors ${selectedSection === sec
                    ? "bg-primary text-white shadow-xs font-semibold"
                    : "bg-surface border border-theme text-secondary hover:text-theme hover:bg-theme"
                  }`}
              >
                {sec === "all" ? "All Sections" : sec}
              </button>
            ))}
          </div>

          {/* ─── 3. ACTIONS & VIEW TOGGLE ROW ─────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            {/* Left: View Mode Toggles */}
            <div className="flex items-center gap-2">
              {setActiveView && (
                <>
                  <Button
                    variant={activeView === "floor" ? "primary" : "secondary"}
                    onClick={() => setActiveView("floor")}
                  >
                    <LayoutGrid size={15} />
                    <span>Floor Map</span>
                  </Button>
                  <Button
                    variant={activeView === "list" ? "primary" : "secondary"}
                    onClick={() => setActiveView("list")}
                  >
                    <QrCode size={15} />
                    <span>Table & QR List</span>
                  </Button>
                </>
              )}
            </div>

            {/* Right: Search, Take Order */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-48 sm:w-60">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Filter table or section..."
                />
              </div>

              <Button
                size="md"
                onClick={() => {
                  setManualOrderTableId("");
                  setIsManualOrderOpen(true);
                }}
              >
                <Plus size={15} />
                <span>Take Order</span>
              </Button>
            </div>
          </div>

            {/* ─── 3. INTERACTIVE FLOOR MAP GRID ────────────────────────────── */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1.5">
                {filteredTables.length === 0 ? (
                  <div className="bg-surface rounded-2xl border border-theme p-12 text-center my-8 max-w-md mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-secondary/20 text-secondary flex items-center justify-center mx-auto mb-3">
                      <Coffee size={24} />
                    </div>
                    <h3 className="text-base font-bold text-theme mb-1">No tables found</h3>
                    <p className="text-xs text-secondary leading-relaxed mb-4">
                      {tables.length === 0
                        ? "No tables configured yet. Switch to the Table & QR List tab to add tables."
                        : "No tables match your selected section or status filter."}
                    </p>
                    {tables.length === 0 ? (
                        <Button size="sm" onClick={onSwitchToList || (() => setActiveView?.("list"))}>
                          Go to Table Setup
                        </Button>
                        ) : (
                        <button
                          onClick={() => {
                            setSelectedSection("all");
                            setStatusFilter("all");
                            setSearch("");
                          }}
                          className="text-xs text-primary font-semibold hover:underline"
                        >
                          Reset All Filters
                        </button>
            )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 pb-6">
                        {filteredTables.map((table) => {
                          const tableName = formatTableName(table.tableNo || table.tableId || table.number);
                          const capacity = table.capacity || 4;
                          const section = table.section || "Main Hall";
                          const status = table.computedStatus;
                          const session = table.activeSession;

                          // Border and card styling based on state
                          let statusClasses = "border-theme bg-surface hover:border-theme/80";
                          let badgeColor = "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
                          let statusDot = "bg-gray-400";
                          let statusLabel = "Free";

                          if (status === "free") {
                            statusClasses =
                              "border-emerald-500/30 bg-emerald-500/[0.02] dark:bg-emerald-500/[0.04] hover:border-emerald-500/60 shadow-xs";
                            badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300";
                            statusDot = "bg-emerald-500";
                            statusLabel = "Free";
                          } else if (status === "dining") {
                            statusClasses =
                              "border-blue-500/40 bg-blue-500/[0.02] dark:bg-blue-500/[0.04] hover:border-blue-500/70 shadow-sm ring-1 ring-blue-500/20";
                            badgeColor = "bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300";
                            statusDot = "bg-blue-500 animate-pulse";
                            statusLabel = "Dining";
                          } else if (status === "billed") {
                            statusClasses =
                              "border-amber-500/60 bg-amber-500/[0.04] dark:bg-amber-500/[0.06] hover:border-amber-500 shadow-md ring-1 ring-amber-500/40";
                            badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300";
                            statusDot = "bg-amber-500 animate-ping";
                            statusLabel = "Billed";
                          } else if (status === "inactive") {
                            statusClasses = "border-theme/40 bg-theme/50 opacity-60";
                            badgeColor = "bg-gray-100 text-gray-500 dark:bg-gray-800";
                            statusDot = "bg-gray-400";
                            statusLabel = "Inactive";
                          }

                          return (
                            <div
                              key={table.id}
                              className={`relative rounded-2xl border flex flex-col justify-between p-4 transition-all duration-200 group ${statusClasses}`}
                            >
                              {/* Top Bar: Table Label, Capacity, Status Badge */}
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-3">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="text-base font-bold text-theme tracking-tight">{tableName}</h4>
                                      {table.qr && (
                                        <button
                                          onClick={() => setViewQrTable(table)}
                                          className="text-secondary hover:text-primary transition-colors p-0.5"
                                          title="View table QR"
                                        >
                                          <QrCode size={14} />
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-secondary font-medium">{section}</p>
                                  </div>

                                  <div className="flex flex-col items-end gap-1">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeColor}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                                      <span>{statusLabel}</span>
                                    </span>
                                    <span className="text-[10px] text-secondary font-medium flex items-center gap-1">
                                      <Users size={11} /> {capacity} seats
                                    </span>
                                  </div>
                                </div>

                                {/* Middle: Live State Details */}
                                {status === "free" && (
                                  <div className="py-5 text-center flex flex-col items-center justify-center">
                                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2">
                                      <CheckCircle2 size={20} />
                                    </div>
                                    <p className="text-xs font-semibold text-theme">Ready for Guests</p>
                                    <p className="text-[11px] text-secondary mt-0.5">Vacant & sanitized</p>
                                  </div>
                                )}

                                {status === "dining" && (
                                  <div className="space-y-2.5 py-2">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-secondary flex items-center gap-1">
                                        <Clock size={12} /> Seated:
                                      </span>
                                      <span className="font-semibold text-theme">
                                        {table.elapsedMins > 0 ? `${table.elapsedMins}m ago` : "Just now"}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-secondary flex items-center gap-1">
                                        <Utensils size={12} /> Orders:
                                      </span>
                                      <span className="font-semibold text-theme">
                                        {table.sessionOrders.length} order(s)
                                      </span>
                                    </div>

                                    {table.unresolvedCount > 0 ? (
                                      <div className="bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[11px] font-semibold px-2 py-1 rounded-md flex items-center gap-1">
                                        <span>🍳 {table.unresolvedCount} items in kitchen</span>
                                      </div>
                                    ) : (
                                      <div className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold px-2 py-1 rounded-md flex items-center gap-1">
                                        <Check size={12} /> All items delivered
                                      </div>
                                    )}

                                    <div className="pt-2 border-t border-theme/60 flex items-baseline justify-between">
                                      <span className="text-xs text-secondary">Running Bill:</span>
                                      <span className="text-base font-bold text-primary">
                                        {formatCurrency(table.totalAmount)}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {status === "billed" && (
                                  <div className="space-y-2.5 py-2">
                                    <div className="bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                                      <span className="flex items-center gap-1">
                                        <Receipt size={13} /> Bill Presented
                                      </span>
                                      <span className="text-[10px] uppercase font-mono tracking-wider">Unpaid</span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs text-secondary">
                                      <span>Seated Time:</span>
                                      <span className="font-medium text-theme">
                                        {table.elapsedMins > 0 ? `${table.elapsedMins} mins` : "—"}
                                      </span>
                                    </div>

                                    <div className="pt-2 border-t border-amber-500/30 flex items-baseline justify-between">
                                      <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                                        Total Due:
                                      </span>
                                      <span className="text-lg font-extrabold text-amber-600 dark:text-amber-400">
                                        {formatCurrency(table.totalAmount)}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {status === "inactive" && (
                                  <div className="py-5 text-center">
                                    <p className="text-xs text-secondary font-medium">Table Inactive / Disabled</p>
                                  </div>
                                )}
                              </div>

                              {/* Bottom: Context Actions */}
                              <div className="pt-3 border-t border-theme/60 mt-2">
                                {status === "free" && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleOpenSeatOrOrder(table)}
                                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                                    >
                                      <Plus size={13} /> Take Order
                                    </button>
                                  </div>
                                )}

                                {status === "dining" && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => setViewSession(session)}
                                      className="flex-1 py-1.5 px-2.5 rounded-lg border border-theme bg-surface hover:bg-theme text-theme text-xs font-semibold transition-colors flex items-center justify-center gap-1"
                                    >
                                      <Eye size={12} /> View Orders
                                    </button>
                                    <button
                                      onClick={() => handleRequestBill(session)}
                                      className="py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-xs"
                                      title="Generate bill for table"
                                    >
                                      <Receipt size={12} /> Bill
                                    </button>
                                  </div>
                                )}

                                {status === "billed" && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => setViewSession(session)}
                                      className="py-1.5 px-2 rounded-lg border border-theme bg-surface hover:bg-theme text-theme text-xs font-semibold"
                                      title="View order summary"
                                    >
                                      <Eye size={13} />
                                    </button>
                                    <button
                                      onClick={() => setPayTargetSessionId(session.id)}
                                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                                    >
                                      <CheckCircle2 size={13} /> Settle & Clear
                                    </button>
                                  </div>
                                )}

                                {status === "inactive" && (
                                  <button
                                    onClick={onSwitchToList || (() => setActiveView?.("list"))}
                                    className="w-full py-1 text-center text-xs text-primary hover:underline font-medium"
                                  >
                                    Manage in Table List
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

      {/* ─── 4. CONNECTED MODALS & DRAWERS ────────────────────────────── */}
                {/* 1. Session Details Drawer */}
                {viewSession && (
                  <SessionDetailsDrawer
                    session={viewSession}
                    onClose={() => setViewSession(null)}
                    onMarkPayment={() => {
                      setPayTargetSessionId(viewSession.id);
                      setViewSession(null);
                    }}
                    onCloseSession={() => {
                      setPayTargetSessionId(viewSession.id);
                      setViewSession(null);
                    }}
                  />
                )}

                {/* 2. Settle & Mark Paid Modal (Directly frees the table) */}
                {payTargetSessionId && (
                  <MarkPaidModal
                    sessionId={payTargetSessionId}
                    onClose={() => {
                      setPayTargetSessionId(null);
                      fetchOrders();
                      fetchTables();
                    }}
                  />
                )}

                {/* 3. Manual Order / Seat Table Drawer */}
                <ManualOrderDrawer
                  isOpen={isManualOrderOpen}
                  initialTableId={manualOrderTableId}
                  onClose={() => {
                    setIsManualOrderOpen(false);
                    setManualOrderTableId(null);
                    fetchOrders();
                  }}
                />

                {/* 4. Table QR Preview Modal */}
                {viewQrTable && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                    <div className="bg-surface border border-theme rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95">
                      <div className="flex items-center justify-between pb-3 border-b border-theme">
                        <div className="text-left">
                          <h3 className="font-bold text-base text-theme">
                            {formatTableName(viewQrTable.tableNo || viewQrTable.tableId || viewQrTable.number)}
                          </h3>
                          <p className="text-xs text-secondary">{viewQrTable.section || "Main Hall"}</p>
                        </div>
                        <button
                          onClick={() => setViewQrTable(null)}
                          className="p-1 rounded-lg text-secondary hover:text-theme"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      <div className="p-4 bg-white rounded-xl border border-gray-200 inline-block">
                        {viewQrTable.qr?.imageUrl ? (
                          <img
                            src={
                              viewQrTable.qr.imageUrl.startsWith("http")
                                ? viewQrTable.qr.imageUrl
                                : `${getBackendOrigin()}${viewQrTable.qr.imageUrl}`
                            }
                            alt={viewQrTable.tableNo}
                            className="w-48 h-48 object-contain mx-auto"
                          />
                        ) : (
                          <div className="w-48 h-48 flex items-center justify-center text-gray-400">
                            <QrCode size={48} />
                          </div>
                        )}
                      </div>

                      {viewQrTable.qr?.scanUrl && (
                        <p className="text-[11px] font-mono text-secondary break-all bg-theme p-2 rounded-lg">
                          {viewQrTable.qr.scanUrl}
                        </p>
                      )}

                      <div className="pt-2">
                        <Button variant="secondary" className="w-full" onClick={() => setViewQrTable(null)}>
                          Close
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              );
}
