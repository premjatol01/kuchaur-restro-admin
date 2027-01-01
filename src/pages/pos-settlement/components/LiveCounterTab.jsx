import React, { useState, useMemo } from "react";
import { 
  Receipt, 
  BellRing, 
  Users, 
  Clock, 
  Printer, 
  CheckCircle2, 
  ChevronRight, 
  CreditCard, 
  AlertCircle,
  FileText,
  Ban,
  Sparkles
} from "lucide-react";
import SearchInput from "../../../components/ui/SearchInput";
import { ORDER_FIELD_LIMITS } from "../../orders/utils/orderValidation";
import { formatCurrency, formatTime, getSessionOrders, getActiveQty } from "../../orders/utils/orderUtils";

export default function LiveCounterTab({
  sessions = [],
  orders = [],
  getTableName,
  onOpenCheckout,
  onOpenProvisional,
  onEndSession,
  filterUrgentOnly,
  onToggleUrgentFilter,
}) {
  const [search, setSearch] = useState("");
  const [selectedSection, setSelectedSection] = useState("all");

  // Extract unique sections from tables
  const sections = useMemo(() => {
    const set = new Set();
    sessions.forEach((s) => {
      const sec = s.section;
      if (sec) set.add(sec);
    });
    return ["all", ...Array.from(set)];
  }, [sessions]);

  // Filter sessions
  const filteredSessions = useMemo(() => {
    let result = sessions;

    if (filterUrgentOnly) {
      result = result.filter((s) => s.billRequested);
    }

    if (selectedSection !== "all") {
      result = result.filter((s) => {
        const sec = s.section;
        return sec === selectedSection;
      });
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((s) => {
        const tName = getTableName(s.tableId).toLowerCase();
        const sNum = (s.sessionNumber || "").toLowerCase();
        const phone = (s.customerMobile || "").toLowerCase();
        const guestName = (s.customerName || "").toLowerCase();
        return tName.includes(q) || sNum.includes(q) || phone.includes(q) || guestName.includes(q);
      });
    }

    // Sort: Urgent first, then by oldest seated (startedAt ascending)
    return [...result].sort((a, b) => {
      if (a.billRequested && !b.billRequested) return -1;
      if (!a.billRequested && b.billRequested) return 1;
      return new Date(a.startedAt || 0) - new Date(b.startedAt || 0);
    });
  }, [sessions, filterUrgentOnly, selectedSection, search, getTableName]);

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-3 bg-surface p-3.5 rounded-2xl border border-theme">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <SearchInput
            value={search}
            onChange={setSearch}
            delay={150}
            placeholder="Search by table, session #, or customer phone..."
            maxLength={ORDER_FIELD_LIMITS.SEARCH_QUERY}
            showCount
          />
        </div>

        {/* Section and Filter Pills */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
          {sections.length > 2 && (
            <div className="flex items-center gap-1 bg-surface-raised p-1 rounded-xl border border-theme overflow-x-auto scrollbar-none max-w-full">
              {sections.map((sec) => (
                <button
                  key={sec}
                  onClick={() => setSelectedSection(sec)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedSection === sec
                      ? "bg-surface text-primary border border-theme"
                      : "text-secondary hover:text-theme"
                  }`}
                >
                  {sec === "all" ? "All Sections" : sec}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={onToggleUrgentFilter}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              filterUrgentOnly
                ? "bg-amber-600 text-white"
                : "bg-surface border border-theme text-secondary hover:text-theme"
            }`}
          >
            <BellRing size={13} />
            <span>Bills Requested</span>
          </button>
        </div>
      </div>

      {/* Grid of Active Tables for Settlement */}
      {filteredSessions.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-theme p-12 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 size={28} />
          </div>
          <h3 className="text-base font-bold text-theme mb-1">
            {search || filterUrgentOnly || selectedSection !== "all"
              ? "No matching tables found"
              : "All Dining Tables Settled!"}
          </h3>
          <p className="text-xs text-secondary max-w-sm mx-auto">
            {search || filterUrgentOnly || selectedSection !== "all"
              ? "Try resetting filters or searching with a different table number."
              : "There are currently no active tables awaiting payment at the settlement counter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSessions.map((session) => {
            const tableName = getTableName(session.tableId);
            const sectionName = session.section || "Main Dining";
            const sessionOrders = getSessionOrders(session, orders);
            
            // Item count
            const totalUnits = sessionOrders.reduce((sum, o) => {
              return sum + (o.items || []).reduce((iSum, it) => iSum + getActiveQty(it), 0);
            }, 0);

            // Time elapsed
            const elapsedMins = session.startedAt
              ? Math.max(1, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 60000))
              : 0;

            const isUrgent = Boolean(session.billRequested);

            return (
              <div
                key={session.id || session._id}
                className={`bg-surface rounded-2xl border p-4 flex flex-col justify-between transition-colors ${
                  isUrgent
                    ? "border-amber-500/60 bg-amber-500/5"
                    : "border-theme hover:border-theme-strong"
                }`}
              >
                {/* Card Top: Table & Status Header */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-theme">{tableName}</h3>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                          {sectionName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-secondary mt-0.5">
                        <span>{session.sessionNumber}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {elapsedMins}m seated
                        </span>
                        {session.guestCount && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Users size={12} /> {session.guestCount}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {isUrgent && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400">
                        <BellRing size={12} />
                        Bill called
                      </span>
                    )}
                  </div>

                  {/* Customer details if any */}
                  {session.customerMobile && (
                    <div className="text-[11px] text-secondary bg-theme/50 px-2.5 py-1 rounded-lg border border-theme/60 mb-3 flex items-center justify-between">
                      <span>Customer: +91 {session.customerMobile}</span>
                      {session.customerName && <span className="font-medium text-theme">{session.customerName}</span>}
                    </div>
                  )}

                  {/* Order summary stats */}
                  <div className="py-2.5 border-y border-theme/60 flex items-center justify-between text-xs text-secondary mb-3">
                    <span>
                      {sessionOrders.length} order(s) • <strong className="text-theme font-semibold">{totalUnits} units</strong>
                    </span>
                    <span className="font-medium text-secondary">
                      Subtotal: {formatCurrency(session.subtotal || 0)}
                    </span>
                  </div>
                </div>

                {/* Card Bottom: Total & Action Buttons */}
                <div className="pt-2 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-medium text-secondary">
                      Payable amount
                    </span>
                    <span className="text-xl font-semibold text-theme font-mono-tabular">
                      {formatCurrency(session.total || 0)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProvisional(session)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-theme bg-surface hover:bg-theme text-secondary hover:text-theme text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <FileText size={14} />
                      <span>Estimate Slip</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (session.total > 0 ? onOpenCheckout(session) : onEndSession(session))}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-xs"
                    >
                      <CreditCard size={14} />
                      <span>{session.total > 0 ? "Settle Bill" : "Close Table"}</span>
                    </button>
                  </div>
                  {session.total > 0 && (
                    <button
                      type="button"
                      onClick={() => onEndSession(session)}
                      className="w-full py-1.5 text-xs text-secondary hover:text-red-600 cursor-pointer"
                    >
                      Close without payment
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
