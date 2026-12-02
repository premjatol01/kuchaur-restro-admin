import React, { useRef } from "react";
import { 
  Printer, 
  Calendar, 
  Banknote, 
  Smartphone, 
  CreditCard, 
  Layers, 
  CircleDollarSign,
  TrendingUp,
  Percent,
  Receipt,
  CheckCircle2,
  Clock
} from "lucide-react";
import { useProfileStore } from "../../../store/profileStore";
import { useAuth } from "../../../hooks/useAuth";
import { formatCurrency } from "../../orders/utils/orderUtils";

export default function ShiftSummaryTab({ todaySettledSessions = [] }) {
  const profile = useProfileStore((state) => state.profile);
  const { user } = useAuth();
  const printRef = useRef(null);

  // Financial aggregates for today
  const totalBills = todaySettledSessions.length;
  const grossSales = todaySettledSessions.reduce((sum, s) => sum + (s.subtotal || s.total || 0), 0);
  const totalDiscounts = todaySettledSessions.reduce((sum, s) => sum + (s.discount || 0), 0);
  const totalGst = todaySettledSessions.reduce((sum, s) => sum + (s.gst || 0), 0);
  const netRevenue = todaySettledSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  // Method breakdowns
  const cashSessions = todaySettledSessions.filter(
    (s) => (s.paymentMethod || "cash").toLowerCase() === "cash"
  );
  const cashTotal = cashSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  const upiSessions = todaySettledSessions.filter(
    (s) => (s.paymentMethod || "").toLowerCase() === "upi"
  );
  const upiTotal = upiSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  const cardSessions = todaySettledSessions.filter(
    (s) => (s.paymentMethod || "").toLowerCase() === "card"
  );
  const cardTotal = cardSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  const otherSessions = todaySettledSessions.filter((s) => {
    const m = (s.paymentMethod || "").toLowerCase();
    return m !== "cash" && m !== "upi" && m !== "card";
  });
  const otherTotal = otherSessions.reduce((sum, s) => sum + (s.total || 0), 0);

  const now = new Date();
  const formattedDate = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const formattedTime = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const handlePrintShiftReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header with Print action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface p-5 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-theme">Daily Shift & Drawer Summary</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20">
              Active Shift
            </span>
          </div>
          <p className="text-xs text-secondary mt-1">
            Cash in drawer, digital reconciliations, and tax summary for {formattedDate}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrintShiftReport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-xs shrink-0"
        >
          <Printer size={16} />
          <span>Print Shift Report</span>
        </button>
      </div>

      {/* Main Shift Report Card (Printable) */}
      <div ref={printRef} className="space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Total Bills Settled
            </span>
            <div className="text-2xl font-bold text-theme">{totalBills}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              Completed transactions
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Gross Food Sales
            </span>
            <div className="text-2xl font-bold text-theme">{formatCurrency(grossSales)}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              Before discounts & tax
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Total GST Collected
            </span>
            <div className="text-2xl font-bold text-theme">{formatCurrency(totalGst)}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              CGST + SGST tax pool
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Net Shift Revenue
            </span>
            <div className="text-2xl font-black text-primary font-mono">
              {formatCurrency(netRevenue)}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 block font-semibold">
              Actual collected amount
            </span>
          </div>
        </div>

        {/* Detailed Breakdown by Payment Mode & Cash in Drawer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cash Drawer Reconciliation */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-theme">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Banknote size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-theme">Cash Drawer Balance</h3>
                  <span className="text-xs text-secondary">Physical cash collected today</span>
                </div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 font-bold">
                {cashSessions.length} Bills
              </span>
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 text-center">
              <span className="text-xs text-secondary block mb-1">Total Physical Cash in Drawer</span>
              <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCurrency(cashTotal)}
              </span>
              <p className="text-[11px] text-secondary mt-1">
                Handover this amount to the restaurant manager at shift closure.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-secondary">
                <span>Average Cash Ticket:</span>
                <span className="font-semibold text-theme">
                  {cashSessions.length > 0 ? formatCurrency(Math.round(cashTotal / cashSessions.length)) : "₹0"}
                </span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Cash Share of Total Revenue:</span>
                <span className="font-semibold text-theme">
                  {netRevenue > 0 ? `${Math.round((cashTotal / netRevenue) * 100)}%` : "0%"}
                </span>
              </div>
            </div>
          </div>

          {/* Digital Collections (UPI + Card + Other) */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-theme">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-theme">Digital & Bank Collections</h3>
                  <span className="text-xs text-secondary">Direct bank / POS receipts</span>
                </div>
              </div>
              <span className="text-xs font-bold text-indigo-600">
                {formatCurrency(upiTotal + cardTotal + otherTotal)}
              </span>
            </div>

            <div className="space-y-3">
              {/* UPI */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                <div className="flex items-center gap-2.5">
                  <Smartphone size={17} className="text-indigo-500" />
                  <div>
                    <span className="text-xs font-bold text-theme block">UPI / QR Collections</span>
                    <span className="text-[11px] text-secondary">{upiSessions.length} settlements</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-theme font-mono">{formatCurrency(upiTotal)}</span>
              </div>

              {/* Card */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5 border border-purple-500/20">
                <div className="flex items-center gap-2.5">
                  <CreditCard size={17} className="text-purple-500" />
                  <div>
                    <span className="text-xs font-bold text-theme block">Card POS Machine</span>
                    <span className="text-[11px] text-secondary">{cardSessions.length} settlements</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-theme font-mono">{formatCurrency(cardTotal)}</span>
              </div>

              {/* Other / Split */}
              {otherSessions.length > 0 && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-500/5 border border-zinc-500/20">
                  <div className="flex items-center gap-2.5">
                    <Layers size={17} className="text-zinc-500" />
                    <div>
                      <span className="text-xs font-bold text-theme block">Split / Other Modes</span>
                      <span className="text-[11px] text-secondary">{otherSessions.length} settlements</span>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-theme font-mono">{formatCurrency(otherTotal)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Shift Signature & Closing Box */}
        <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-primary shrink-0" />
            <div>
              <span>Shift Generated On: </span>
              <strong className="text-theme">{formattedDate} at {formattedTime}</strong>
              <div className="text-[11px] text-secondary/80">
                Cashier In-Charge: <strong className="text-theme">{user?.name || "Cashier"}</strong> ({user?.roleName || "Cashier"})
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-theme w-full sm:w-auto justify-between sm:justify-end">
            <div className="text-center">
              <div className="w-28 border-b border-zinc-400 mb-1" />
              <span className="text-[10px]">Cashier Sign</span>
            </div>
            <div className="text-center">
              <div className="w-28 border-b border-zinc-400 mb-1" />
              <span className="text-[10px]">Manager Sign</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
