import React from "react";
import { 
  Receipt, 
  BellRing, 
  CircleDollarSign, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  TrendingUp,
  Clock,
  Sparkles
} from "lucide-react";
import { formatCurrency } from "../../orders/utils/orderUtils";

export default function POSKPICards({
  activeUnsettledSessions = [],
  urgentSessions = [],
  todaySettledSessions = [],
  onFilterUrgent,
  activeFilter
}) {
  // Pending amounts
  const pendingAmount = activeUnsettledSessions.reduce((sum, s) => sum + (s.total || 0), 0);
  const urgentAmount = urgentSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  // Today settled amounts & method breakdown
  const todayTotal = todaySettledSessions.reduce((sum, s) => sum + (s.total || 0), 0);
  const cashTotal = todaySettledSessions
    .filter((s) => (s.paymentMethod || "cash").toLowerCase() === "cash")
    .reduce((sum, s) => sum + (s.total || 0), 0);
  const upiTotal = todaySettledSessions
    .filter((s) => (s.paymentMethod || "").toLowerCase() === "upi")
    .reduce((sum, s) => sum + (s.total || 0), 0);
  const cardTotal = todaySettledSessions
    .filter((s) => (s.paymentMethod || "").toLowerCase() === "card")
    .reduce((sum, s) => sum + (s.total || 0), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Pending Settlement Counter */}
      <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden transition-all duration-200 hover:shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-secondary uppercase tracking-wider">
            Pending Settlements
          </span>
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Receipt size={18} />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-2xl font-bold text-theme tracking-tight">
              {formatCurrency(pendingAmount)}
            </div>
            <div className="text-xs text-secondary mt-0.5">
              <span className="font-semibold text-theme">{activeUnsettledSessions.length}</span> active tables awaiting bill
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-theme/60 flex items-center justify-between text-[11px] text-secondary">
          <span>Active dining tables</span>
          <span className="text-primary font-medium">Live counter</span>
        </div>
      </div>

      {/* 2. Urgent Bill Requests */}
      <div
        onClick={onFilterUrgent}
        className={`bg-surface rounded-2xl border p-4.5 shadow-xs relative overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-sm ${
          urgentSessions.length > 0
            ? "border-amber-500/50 bg-amber-500/5 ring-1 ring-amber-500/20"
            : "border-theme"
        } ${activeFilter === "urgent" ? "ring-2 ring-amber-500" : ""}`}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider">
              Bills Requested
            </span>
            {urgentSessions.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            )}
          </div>
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              urgentSessions.length > 0
                ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                : "bg-secondary/15 text-secondary"
            }`}
          >
            <BellRing size={18} className={urgentSessions.length > 0 ? "animate-bounce" : ""} />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <div className={`text-2xl font-bold tracking-tight ${urgentSessions.length > 0 ? "text-amber-600 dark:text-amber-400" : "text-theme"}`}>
              {urgentSessions.length}
            </div>
            <div className="text-xs text-secondary mt-0.5">
              Total {formatCurrency(urgentAmount)} • {urgentSessions.length > 0 ? "Urgent attention" : "No queue"}
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-theme/60 flex items-center justify-between text-[11px]">
          <span className="text-secondary">Customer called bill</span>
          <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
            {urgentSessions.length > 0 ? "Click to filter" : "All clear"}
          </span>
        </div>
      </div>

      {/* 3. Settled Today */}
      <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden transition-all duration-200 hover:shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-secondary uppercase tracking-wider">
            Settled Today
          </span>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CircleDollarSign size={18} />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-2xl font-bold text-theme tracking-tight">
              {formatCurrency(todayTotal)}
            </div>
            <div className="text-xs text-secondary mt-0.5">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{todaySettledSessions.length}</span> bills closed today
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-theme/60 flex items-center justify-between text-[11px] text-secondary">
          <span>Gross collection</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Completed</span>
        </div>
      </div>

      {/* 4. Payment Modes Breakdown */}
      <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden transition-all duration-200 hover:shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-secondary uppercase tracking-wider">
            Today's Payment Mix
          </span>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <Banknote size={13} className="text-emerald-500" /> Cash:
            </span>
            <span className="font-semibold text-theme">{formatCurrency(cashTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <Smartphone size={13} className="text-indigo-500" /> UPI:
            </span>
            <span className="font-semibold text-theme">{formatCurrency(upiTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <CreditCard size={13} className="text-purple-500" /> Card:
            </span>
            <span className="font-semibold text-theme">{formatCurrency(cardTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
