import { useRef } from "react";
import { Banknote, Clock, CreditCard, Layers, Printer, Smartphone } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";
import { formatCurrency } from "../../orders/utils/orderUtils";
import { round2, sumMoves } from "../../orders/utils/billing";
import { printElement } from "../../../utils/printElement";

export default function ShiftSummaryTab({ todayMoves = [], todayUnpaid = [] }) {
  const { user } = useAuth();
  const printRef = useRef(null);

  // Money received today less money given back today
  const today = sumMoves(todayMoves);
  const method = (name) => today.byMethod[name] || { amount: 0, count: 0 };
  const cash = method("cash");
  const upi = method("upi");
  const card = method("card");
  const other = {
    amount: round2(today.net - cash.amount - upi.amount - card.amount),
    count: Object.entries(today.byMethod).reduce((n, [name, row]) => (["cash", "upi", "card"].includes(name) ? n : n + row.count), 0),
  };
  const cashRefunds = round2(todayMoves.filter((m) => m.method === "cash").reduce((sum, m) => sum + m.refund, 0));
  const unpaidTotal = round2(todayUnpaid.reduce((sum, s) => sum + (s.total || 0), 0));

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
    printElement(printRef.current, { title: `Day summary ${formattedDate}`, pageStyles: true, css: "@page{margin:12mm}body{background:#fff}" });
  };

  return (
    <div className="space-y-6">
      {/* Header with Print action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface p-5 rounded-2xl border border-theme shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-theme">Today's cash and sales</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-semibold border border-emerald-500/20">
              Today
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
          <span>Print summary</span>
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
            <div className="text-2xl font-bold text-theme">{today.bills}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              Paid today
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Gross Food Sales
            </span>
            <div className="text-2xl font-bold text-theme">{formatCurrency(today.subtotal)}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              Before discounts & tax
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Total GST Collected
            </span>
            <div className="text-2xl font-bold text-theme">{formatCurrency(today.gst)}</div>
            <span className="text-[11px] text-secondary mt-0.5 block">
              CGST + SGST, less refunds
            </span>
          </div>

          <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs">
            <span className="text-xs font-medium text-secondary uppercase tracking-wider block mb-1">
              Net collected
            </span>
            <div className="text-2xl font-black text-primary font-mono">
              {formatCurrency(today.net)}
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 block font-semibold">
              Received, less refunds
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
                {cash.count} payments
              </span>
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 text-center">
              <span className="text-xs text-secondary block mb-1">Cash received today, less cash refunds</span>
              <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCurrency(cash.amount)}
              </span>
              <p className="text-[11px] text-secondary mt-1">
                Add the cash you started the day with to match the drawer.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              {[
                ["Cash refunds given", cashRefunds],
                ["Discounts given today", today.discount],
                ["All refunds today", today.refunds],
                [`Closed without payment (${todayUnpaid.length})`, unpaidTotal],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between text-secondary">
                  <span>{label}</span>
                  <span className="font-semibold text-theme">{formatCurrency(value)}</span>
                </div>
              ))}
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
                {formatCurrency(today.net - cash.amount)}
              </span>
            </div>

            <div className="space-y-3">
              {/* UPI */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                <div className="flex items-center gap-2.5">
                  <Smartphone size={17} className="text-indigo-500" />
                  <div>
                    <span className="text-xs font-bold text-theme block">UPI / QR Collections</span>
                    <span className="text-[11px] text-secondary">{upi.count} payments</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-theme font-mono">{formatCurrency(upi.amount)}</span>
              </div>

              {/* Card */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5 border border-purple-500/20">
                <div className="flex items-center gap-2.5">
                  <CreditCard size={17} className="text-purple-500" />
                  <div>
                    <span className="text-xs font-bold text-theme block">Card POS Machine</span>
                    <span className="text-[11px] text-secondary">{card.count} payments</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-theme font-mono">{formatCurrency(card.amount)}</span>
              </div>

              {/* Other / Split */}
              {(other.count > 0 || other.amount !== 0) && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-500/5 border border-zinc-500/20">
                  <div className="flex items-center gap-2.5">
                    <Layers size={17} className="text-zinc-500" />
                    <div>
                      <span className="text-xs font-bold text-theme block">Online / Other</span>
                      <span className="text-[11px] text-secondary">{other.count} payments</span>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-theme font-mono">{formatCurrency(other.amount)}</span>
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
