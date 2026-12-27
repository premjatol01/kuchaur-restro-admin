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
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${statusFilter === "all"
                  ? "bg-surface border-primary shadow-[inset_2px_0_0_var(--color-primary)]"
                  : "bg-surface border-theme hover:border-theme-strong"
                }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Active tables</span>
                <Layers size={14} strokeWidth={1.5} className="text-muted" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-medium font-mono-tabular text-theme">{metrics.total}</span>
                <span className="text-[11px] text-secondary">registered</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "free" ? "all" : "free")}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${statusFilter === "free"
                  ? "bg-surface border-[#16a34a] shadow-[inset_2px_0_0_#16a34a]"
                  : "bg-surface border-theme hover:border-[#16a34a]/50"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                  <span className="text-xs font-medium text-theme">Vacant</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 text-[#16a34a]">
                  Clean
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-medium font-mono-tabular text-[#16a34a]">{metrics.free}</span>
                <span className="text-[11px] text-secondary">ready to seat</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "dining" ? "all" : "dining")}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${statusFilter === "dining"
                  ? "bg-surface border-[#2563eb] shadow-[inset_2px_0_0_#2563eb]"
                  : "bg-surface border-theme hover:border-[#2563eb]/50"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb]" />
                  <span className="text-xs font-medium text-theme">Dining</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-blue-500/10 text-[#2563eb]">
                  In service
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-medium font-mono-tabular text-[#2563eb]">{metrics.dining}</span>
                <span className="text-[11px] text-secondary">active guests</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "billed" ? "all" : "billed")}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${statusFilter === "billed"
                  ? "bg-surface border-[#c27803] shadow-[inset_2px_0_0_#c27803]"
                  : "bg-surface border-theme hover:border-[#c27803]/50"
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                  <span className="text-xs font-medium text-theme">Billed</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-500/10 text-[#c27803]">
                  Pay pending
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-medium font-mono-tabular text-[#c27803]">{metrics.billed}</span>
                <span className="text-[11px] text-secondary">awaiting settle</span>
              </div>
            </button>

            <div className="col-span-2 lg:col-span-1 p-3.5 rounded-xl border border-theme bg-surface flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Floor occupancy</span>
                <span className="text-xs font-medium font-mono-tabular text-theme">{metrics.occupancyRate}%</span>
              </div>
              <div className="mt-3">
                <div className="w-full h-2 rounded-full bg-surface-raised overflow-hidden flex">
                  <div
                    style={{ width: `${(metrics.dining / (metrics.total || 1)) * 100}%` }}
                    className="bg-[#2563eb] h-full"
                    title="Dining"
                  />
                  <div
                    style={{ width: `${(metrics.billed / (metrics.total || 1)) * 100}%` }}
                    className="bg-[#c27803] h-full"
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${selectedSection === sec
                    ? "bg-primary text-white"
                    : "bg-surface border border-theme text-secondary hover:text-theme hover:bg-surface-raised"
                  }`}
              >
                {sec === "all" ? "All sections" : sec}
              </button>
            ))}
          </div>

          {/* ─── 3. ACTIONS & VIEW TOGGLE ROW ─────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            {/* Left: View Mode Toggles */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-raised border border-theme">
              {setActiveView && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveView("floor")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                      activeView === "floor"
                        ? "bg-surface text-theme border border-theme"
                        : "text-secondary hover:text-theme"
                    }`}
                  >
                    <LayoutGrid size={15} strokeWidth={1.5} />
                    <span>Floor map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView("list")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                      activeView === "list"
                        ? "bg-surface text-theme border border-theme"
                        : "text-secondary hover:text-theme"
                    }`}
                  >
                    <QrCode size={15} strokeWidth={1.5} />
                    <span>Tables & QR</span>
                  </button>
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
                <span>Take order</span>
              </Button>
            </div>
          </div>

            {/* ─── 3. INTERACTIVE FLOOR MAP GRID ────────────────────────────── */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1.5">
                {filteredTables.length === 0 ? (
                  <div className="bg-surface rounded-2xl border border-theme p-12 text-center my-8 max-w-md mx-auto">
                    <div className="w-11 h-11 rounded-xl bg-surface-raised border border-theme text-secondary flex items-center justify-center mx-auto mb-3">
                      <Coffee size={20} strokeWidth={1.5} />
                    </div>
                    <h3 className="text-[15px] font-semibold text-theme mb-1">No tables found</h3>
                    <p className="text-xs text-secondary leading-relaxed mb-4">
                      {tables.length === 0
                        ? "No tables configured yet. Switch to Tables & QR to add tables."
                        : "No tables match your selected section or status filter."}
                    </p>
                    {tables.length === 0 ? (
                        <Button size="sm" onClick={onSwitchToList || (() => setActiveView?.("list"))}>
                          Go to table setup
                        </Button>
                        ) : (
                        <button
                          onClick={() => {
                            setSelectedSection("all");
                            setStatusFilter("all");
                            setSearch("");
                          }}
                          className="text-xs text-primary font-medium hover:underline cursor-pointer"
                        >
                          Reset all filters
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
                          let statusClasses = "border-theme bg-surface hover:border-theme-strong";
                          let badgeColor = "bg-surface-raised border border-theme text-secondary";
                          let statusDot = "bg-theme-strong";
                          let statusLabel = "Free";

                          if (status === "free") {
                            statusClasses =
                              "border-theme bg-surface hover:border-[#16a34a]/50";
                            badgeColor = "bg-emerald-500/10 text-[#16a34a]";
                            statusDot = "bg-[#16a34a]";
                            statusLabel = "Free";
                          } else if (status === "dining") {
                            statusClasses =
                              "border-[#2563eb]/35 bg-surface shadow-[inset_3px_0_0_#2563eb] hover:border-[#2563eb]/60";
                            badgeColor = "bg-blue-500/10 text-[#2563eb]";
                            statusDot = "bg-[#2563eb]";
                            statusLabel = "Dining";
                          } else if (status === "billed") {
                            statusClasses =
                              "border-[#c27803]/45 bg-surface shadow-[inset_3px_0_0_#c27803] hover:border-[#c27803]/70";
                            badgeColor = "bg-amber-500/10 text-[#c27803]";
                            statusDot = "bg-[#c27803]";
                            statusLabel = "Billed";
                          } else if (status === "inactive") {
                            statusClasses = "border-theme bg-surface-raised/50 opacity-60";
                            badgeColor = "bg-surface-raised text-muted";
                            statusDot = "bg-theme-strong";
                            statusLabel = "Inactive";
                          }

                          return (
                            <div
                              key={table.id}
                              className={`relative rounded-2xl border flex flex-col justify-between p-4 transition-colors group ${statusClasses}`}
                            >
                              {/* Top Bar: Table Label, Capacity, Status Badge */}
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-3">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="text-[15px] font-semibold text-theme tracking-tight">{tableName}</h4>
                                      {table.qr && (
                                        <button
                                          onClick={() => setViewQrTable(table)}
                                          className="text-secondary hover:text-primary transition-colors p-0.5 cursor-pointer"
                                          title="View table QR"
                                        >
                                          <QrCode size={14} strokeWidth={1.5} />
                                        </button>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-secondary font-medium">{section}</p>
                                  </div>

                                  <div className="flex flex-col items-end gap-1">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium ${badgeColor}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                                      <span>{statusLabel}</span>
                                    </span>
                                    <span className="text-[11px] text-secondary font-medium font-mono-tabular flex items-center gap-1">
                                      <Users size={11} strokeWidth={1.5} /> {capacity} seats
                                    </span>
                                  </div>
                                </div>

                                {/* Middle: Live State Details */}
                                {status === "free" && (
                                  <div className="py-5 text-center flex flex-col items-center justify-center">
                                    <div className="w-9 h-9 rounded-full bg-emerald-500/10 text-[#16a34a] flex items-center justify-center mb-2">
                                      <CheckCircle2 size={18} strokeWidth={1.5} />
                                    </div>
                                    <p className="text-xs font-medium text-theme">Ready for guests</p>
                                    <p className="text-[11px] text-secondary mt-0.5">Vacant & sanitized</p>
                                  </div>
                                )}

                                {status === "dining" && (
                                  <div className="space-y-2 py-2">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-secondary flex items-center gap-1">
                                        <Clock size={12} strokeWidth={1.5} /> Seated
                                      </span>
                                      <span className="font-medium font-mono-tabular text-theme">
                                        {table.elapsedMins > 0 ? `${table.elapsedMins}m ago` : "Just now"}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-secondary flex items-center gap-1">
                                        <Utensils size={12} strokeWidth={1.5} /> Orders
                                      </span>
                                      <span className="font-medium font-mono-tabular text-theme">
                                        {table.sessionOrders.length} order(s)
                                      </span>
                                    </div>

                                    {table.unresolvedCount > 0 ? (
                                      <div className="bg-blue-500/10 text-[#2563eb] text-[11px] font-medium px-2 py-1 rounded-md flex items-center gap-1.5 font-mono-tabular">
                                        <Utensils size={11} strokeWidth={1.5} />
                                        <span>{table.unresolvedCount} items in kitchen</span>
                                      </div>
                                    ) : (
                                      <div className="bg-emerald-500/10 text-[#16a34a] text-[11px] font-medium px-2 py-1 rounded-md flex items-center gap-1.5">
                                        <Check size={12} /> All items delivered
                                      </div>
                                    )}

                                    <div className="pt-2 border-t border-theme flex items-baseline justify-between">
                                      <span className="text-xs text-secondary">Running bill</span>
                                      <span className="text-[15px] font-medium font-mono-tabular text-theme">
                                        {formatCurrency(table.totalAmount)}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {status === "billed" && (
                                  <div className="space-y-2 py-2">
                                    <div className="bg-amber-500/10 border border-amber-500/20 text-[#c27803] text-xs font-medium px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                                      <span className="flex items-center gap-1">
                                        <Receipt size={13} strokeWidth={1.5} /> Bill presented
                                      </span>
                                      <span className="text-[11px] font-mono-tabular">Unpaid</span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs text-secondary">
                                      <span>Seated time</span>
                                      <span className="font-medium font-mono-tabular text-theme">
                                        {table.elapsedMins > 0 ? `${table.elapsedMins}m` : "—"}
                                      </span>
                                    </div>

                                    <div className="pt-2 border-t border-theme flex items-baseline justify-between">
                                      <span className="text-xs font-medium text-secondary">
                                        Total due
                                      </span>
                                      <span className="text-lg font-medium font-mono-tabular text-[#c27803]">
                                        {formatCurrency(table.totalAmount)}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {status === "inactive" && (
                                  <div className="py-5 text-center">
                                    <p className="text-xs text-secondary font-medium">Table inactive</p>
                                  </div>
                                )}
                              </div>

                              {/* Bottom: Context Actions */}
                              <div className="pt-3 border-t border-theme mt-2">
                                {status === "free" && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleOpenSeatOrOrder(table)}
                                      className="flex-1 h-8 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <Plus size={13} /> Take order
                                    </button>
                                  </div>
                                )}

                                {status === "dining" && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => setViewSession(session)}
                                      className="flex-1 h-8 px-2.5 rounded-lg border border-theme bg-surface hover:bg-surface-raised text-theme text-xs font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                      <Eye size={12} /> View orders
                                    </button>
                                    <button
                                      onClick={() => handleRequestBill(session)}
                                      className="h-8 px-3 rounded-lg bg-[#c27803] hover:bg-[#a66502] text-white text-xs font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer"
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
                                      className="h-8 px-2.5 rounded-lg border border-theme bg-surface hover:bg-surface-raised text-theme text-xs font-medium cursor-pointer"
                                      title="View order summary"
                                    >
                                      <Eye size={13} />
                                    </button>
                                    <button
                                      onClick={() => setPayTargetSessionId(session.id)}
                                      className="flex-1 h-8 px-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      <CheckCircle2 size={13} /> Settle & clear
                                    </button>
                                  </div>
                                )}

                                {status === "inactive" && (
                                  <button
                                    onClick={onSwitchToList || (() => setActiveView?.("list"))}
                                    className="w-full py-1 text-center text-xs text-primary hover:underline font-medium cursor-pointer"
                                  >
                                    Manage in table list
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
