import { Banknote, Smartphone, CreditCard, Layers } from "lucide-react";
import { formatCurrency } from "../../orders/utils/orderUtils";
import { sumMoves } from "../../orders/utils/billing";

export default function POSKPICards({
  activeUnsettledSessions = [],
  urgentSessions = [],
  todayMoves = [],
  onFilterUrgent,
  activeFilter
}) {
  const pendingAmount = activeUnsettledSessions.reduce((sum, s) => sum + (s.total || 0), 0);
  const urgentAmount = urgentSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  const today = sumMoves(todayMoves);
  const methodTotal = (method) => today.byMethod[method]?.amount || 0;
  const cashTotal = methodTotal("cash");
  const upiTotal = methodTotal("upi");
  const cardTotal = methodTotal("card");
  const otherTotal = today.net - cashTotal - upiTotal - cardTotal;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Pending Settlement Counter */}
      <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-3">
        <span className="text-xs font-medium text-secondary">
          Pending settlements
        </span>
        <div>
          <div className="text-2xl font-medium font-mono-tabular text-theme tracking-[-0.02em]">
            {formatCurrency(pendingAmount)}
          </div>
          <div className="text-xs text-muted font-mono-tabular mt-1">
            {activeUnsettledSessions.length} active tables
          </div>
        </div>
        <div className="pt-3 border-t border-theme-faded flex items-center justify-between text-xs text-muted">
          <span>Active tables</span>
          <span className="text-primary font-medium">Live counter</span>
        </div>
      </div>

      {/* 2. Urgent Bill Requests */}
      <div
        onClick={onFilterUrgent}
        className={`bg-surface rounded-2xl border p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-3 cursor-pointer transition-colors duration-150 ${
          activeFilter === "urgent"
            ? "border-amber-500 bg-amber-500/[0.06]"
            : urgentSessions.length > 0
            ? "border-amber-500/40 bg-amber-500/[0.03] hover:border-amber-500"
            : "border-theme hover:border-theme"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-secondary">
            Bills requested
          </span>
          {urgentSessions.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          )}
        </div>
        <div>
          <div className={`text-2xl font-medium font-mono-tabular tracking-[-0.02em] ${urgentSessions.length > 0 ? "text-amber-700 dark:text-amber-400" : "text-theme"}`}>
            {urgentSessions.length}
          </div>
          <div className="text-xs text-muted font-mono-tabular mt-1">
            {formatCurrency(urgentAmount)} · {urgentSessions.length > 0 ? "Action needed" : "No queue"}
          </div>
        </div>
        <div className="pt-3 border-t border-theme-faded flex items-center justify-between text-xs">
          <span className="text-muted">Guest requested</span>
          <span className="text-amber-700 dark:text-amber-400 font-medium">
            {urgentSessions.length > 0 ? "Filter queue" : "Clear"}
          </span>
        </div>
      </div>

      {/* 3. Settled Today */}
      <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-3">
        <span className="text-xs font-medium text-secondary">
          Settled today
        </span>
        <div>
          <div className="text-2xl font-medium font-mono-tabular text-theme tracking-[-0.02em]">
            {formatCurrency(today.net)}
          </div>
          <div className="text-xs text-muted font-mono-tabular mt-1">
            {today.bills} {today.bills === 1 ? "bill" : "bills"} paid today
          </div>
        </div>
        <div className="pt-3 border-t border-theme-faded flex items-center justify-between text-xs">
          <span className="text-muted">Refunds</span>
          <span className="font-medium font-mono-tabular text-theme">{formatCurrency(today.refunds)}</span>
        </div>
      </div>

      {/* 4. Payment Modes Breakdown */}
      <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-3">
        <span className="text-xs font-medium text-secondary">
          Today&apos;s payment mix
        </span>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <Banknote size={14} strokeWidth={1.5} className="text-muted" /> Cash
            </span>
            <span className="font-medium font-mono-tabular text-theme">{formatCurrency(cashTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <Smartphone size={14} strokeWidth={1.5} className="text-muted" /> UPI
            </span>
            <span className="font-medium font-mono-tabular text-theme">{formatCurrency(upiTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary flex items-center gap-1.5">
              <CreditCard size={14} strokeWidth={1.5} className="text-muted" /> Card
            </span>
            <span className="font-medium font-mono-tabular text-theme">{formatCurrency(cardTotal)}</span>
          </div>
          {Math.abs(otherTotal) >= 0.01 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-secondary flex items-center gap-1.5">
                <Layers size={14} strokeWidth={1.5} className="text-muted" /> Other
              </span>
              <span className="font-medium font-mono-tabular text-theme">{formatCurrency(otherTotal)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
