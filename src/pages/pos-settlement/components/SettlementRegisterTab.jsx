import { useMemo, useState } from "react";
import { Banknote, CreditCard, FileSpreadsheet, Layers, Printer, Smartphone } from "lucide-react";
import { toast } from "sonner";
import SearchInput from "../../../components/ui/SearchInput";
import { ORDER_FIELD_LIMITS } from "../../orders/utils/orderValidation";
import { formatCurrency } from "../../orders/utils/orderUtils";
import { billPayments, isPaid, methodLabel, moneyMoves, paidOn, paymentStatusLabel, refundedTotal, round2, startOfToday, sumMoves } from "../../orders/utils/billing";
import { downloadCsv } from "../../../utils/downloadCsv";

const DAY = 24 * 60 * 60 * 1000;

const METHOD_STYLES = {
  cash: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  upi: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  card: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
};
const METHOD_ICONS = { cash: Banknote, upi: Smartphone, card: CreditCard };

function PaymentBadge({ session }) {
  if (!isPaid(session)) {
    return (
      <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20">
        {paymentStatusLabel(session)}
      </span>
    );
  }
  const rows = billPayments(session);
  const method = rows.length > 1 ? "split" : rows[0].method;
  const Icon = METHOD_ICONS[method] || Layers;
  return (
    <span
      title={rows.map((p) => `${methodLabel(p.method)} ${formatCurrency(p.amount)}`).join(" + ")}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${METHOD_STYLES[method] || "bg-zinc-500/10 text-zinc-600 border-zinc-500/20"}`}
    >
      <Icon size={12} />
      {rows.length > 1 ? rows.map((p) => methodLabel(p.method)).join(" + ") : methodLabel(method)}
    </span>
  );
}

function RowActions({ session, onReprintReceipt, onRefund, onCorrect }) {
  const button = "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme bg-surface hover:bg-surface-raised text-theme text-xs font-semibold transition-colors cursor-pointer";
  if (!isPaid(session)) return <span className="text-secondary">{session.closeReason || "—"}</span>;
  return (
    <div className="inline-flex flex-wrap justify-end gap-1.5">
      <button type="button" onClick={() => onReprintReceipt(session)} className={button}>
        <Printer size={13} /> Bill
      </button>
      {refundedTotal(session) < session.total && (
        <button type="button" onClick={() => onRefund(session)} className={button}>Refund</button>
      )}
      <button type="button" onClick={() => onCorrect(session)} className={button} title="Correct the payment method">
        Fix method
      </button>
    </div>
  );
}

export default function SettlementRegisterTab({
  completedSessions = [],
  getTableName,
  onReprintReceipt,
  onRefund,
  onCorrect,
}) {
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("today"); // 'today' | 'yesterday' | '7days' | 'month' | 'all'

  // [from, to) of the chosen dates
  const [from, to] = useMemo(() => {
    const today = startOfToday();
    if (dateFilter === "today") return [today, Infinity];
    if (dateFilter === "yesterday") return [today - DAY, today];
    if (dateFilter === "7days") return [today - 6 * DAY, Infinity];
    if (dateFilter === "month") return [new Date(new Date(today).getFullYear(), new Date(today).getMonth(), 1).getTime(), Infinity];
    return [0, Infinity];
  }, [dateFilter]);

  // Everything but the date. A refund counts on the day it was given, so the totals need bills
  // that were paid on another day too.
  const matching = useMemo(() => {
    const q = search.trim().toLowerCase();
    return completedSessions.filter((s) => {
      if (s.paymentStatus === "not_required") return false;
      if (paymentFilter === "unpaid" && s.paymentStatus !== "unpaid") return false;
      if (paymentFilter !== "all" && paymentFilter !== "unpaid") {
        const methods = billPayments(s).map((p) => p.method);
        const known = ["cash", "upi", "card"];
        if (paymentFilter === "split" ? methods.length < 2 : paymentFilter === "other" ? !methods.some((m) => !known.includes(m)) : !methods.includes(paymentFilter)) return false;
      }
      if (!q) return true;
      return [getTableName(s.tableId), s.sessionNumber, s.billNumber, s.customerMobile, s.customerName, ...billPayments(s).map((p) => p.ref)]
        .some((text) => String(text || "").toLowerCase().includes(q));
    });
  }, [completedSessions, paymentFilter, search, getTableName]);

  const filteredSessions = useMemo(
    () =>
      matching
        .map((session) => ({ session, at: new Date(paidOn(session) || 0).getTime() }))
        .filter(({ at }) => at >= from && at < to)
        .sort((a, b) => b.at - a.at)
        .map(({ session }) => session),
    [matching, from, to]
  );

  const totals = useMemo(() => sumMoves(moneyMoves(matching).filter((m) => m.at >= from && m.at < to)), [matching, from, to]);

  const handleExportCSV = () => {
    if (filteredSessions.length === 0) {
      toast.error("No settlement records to export.");
      return;
    }
    const headers = [
      "Bill no.", "Session", "Date", "Time", "Table", "Customer mobile", "Customer name", "Status", "Payment", "Payment ref",
      "Subtotal", "Discount", "Taxable value", "CGST", "SGST", "Round off", "Bill total", "Refunded", "Net received",
    ];
    const rows = filteredSessions.map((s) => {
      const d = new Date(paidOn(s));
      const pays = billPayments(s);
      const refunded = refundedTotal(s);
      return [
        s.billNumber, s.sessionNumber, d.toLocaleDateString("en-IN"), d.toLocaleTimeString("en-IN"), getTableName(s.tableId),
        s.customerMobile, s.customerName, paymentStatusLabel(s),
        pays.map((p) => (pays.length > 1 ? `${methodLabel(p.method)} ${p.amount}` : methodLabel(p.method))).join(" + "),
        pays.map((p) => p.ref).filter(Boolean).join(" + "),
        s.subtotal || 0, s.discount || 0, s.bill?.taxableValue ?? "", s.bill?.cgst ?? round2((s.gst || 0) / 2), s.bill?.sgst ?? round2((s.gst || 0) / 2),
        s.roundOff || 0, s.total || 0, refunded, isPaid(s) ? round2((s.total || 0) - refunded) : 0,
      ];
    });
    downloadCsv(`settlements-${dateFilter}.csv`, [headers, ...rows]);
    toast.success("Settlements exported.");
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="bg-surface p-4 rounded-2xl border border-theme flex flex-col lg:flex-row items-stretch lg:items-start justify-between gap-3 shadow-xs">
        {/* Search */}
        <div className="flex-1 max-w-sm">
          <SearchInput
            value={search}
            onChange={setSearch}
            delay={150}
            placeholder="Search receipt, table, phone, or UTR..."
            maxLength={ORDER_FIELD_LIMITS.SEARCH_QUERY}
            showCount
          />
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Presets */}
          <div className="flex items-center gap-1 bg-theme p-1 rounded-xl border border-theme text-xs">
            {[
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "7days", label: "7 Days" },
              { id: "month", label: "This Month" },
              { id: "all", label: "All Time" },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setDateFilter(id)}
                className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  dateFilter === id
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-theme"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Payment Method Filter */}
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="flex-1 sm:flex-initial px-3 py-2 text-xs rounded-xl bg-surface border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer font-medium"
          >
            <option value="all">All Payment Modes</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="split">Split payments</option>
            <option value="other">Online / Other</option>
            <option value="unpaid">Closed without payment</option>
          </select>

          {/* Export Button */}
          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-initial justify-center inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-theme hover:bg-theme text-theme text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <FileSpreadsheet size={15} className="text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Aggregate Statistics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-primary-light/20 border border-theme p-3.5 rounded-2xl text-xs">
        <div>
          <span className="text-secondary block">Paid bills</span>
          <span className="text-base font-bold text-theme">{totals.bills} bills</span>
        </div>
        <div>
          <span className="text-secondary block">Total Discounts</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totals.discount)}
          </span>
        </div>
        <div>
          <span className="text-secondary block">Total GST Collected</span>
          <span className="text-base font-bold text-theme">{formatCurrency(totals.gst)}</span>
        </div>
        <div>
          <span className="text-secondary block">Refunds</span>
          <span className="text-base font-bold text-theme">{formatCurrency(totals.refunds)}</span>
        </div>
        <div>
          <span className="text-secondary block">Net collected</span>
          <span className="text-base font-bold text-primary font-mono">{formatCurrency(totals.net)}</span>
        </div>
      </div>

      {/* Data Table / Mobile Settlement Cards */}
      <div className="bg-surface rounded-2xl border border-theme shadow-xs overflow-hidden">
        {/* Mobile Settlement List */}
        <div className="md:hidden divide-y divide-theme-faded">
          {filteredSessions.length === 0 ? (
            <div className="p-8 text-center text-secondary text-xs">
              No completed settlements found for the selected filter.
            </div>
          ) : (
            filteredSessions.map((session) => {
              const d = new Date(session.paidAt || session.closedAt || session.updatedAt || Date.now());
              const formattedD = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
              const formattedT = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

              return (
                <div key={session.id || session._id} className="p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-theme">{session.billNumber || session.sessionNumber || "—"} · {getTableName(session.tableId)}</p>
                      <p className="text-secondary mt-0.5">{formattedD}, {formattedT}</p>
                    </div>
                    <span className="text-sm font-bold font-mono text-theme shrink-0">
                      {formatCurrency(session.total || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <span className="flex items-center gap-2 text-secondary">
                      {session.customerMobile ? `+91 ${session.customerMobile}` : "Counter guest"} <PaymentBadge session={session} />
                    </span>
                    <RowActions session={session} onReprintReceipt={onReprintReceipt} onRefund={onRefund} onCorrect={onCorrect} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-theme/50 border-b border-theme text-secondary font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3.5">Bill no.</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Table</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Payment Mode</th>
                <th className="px-4 py-3.5 text-right">Subtotal</th>
                <th className="px-4 py-3.5 text-right">Discount</th>
                <th className="px-4 py-3.5 text-right">GST</th>
                <th className="px-4 py-3.5 text-right">Bill total</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-theme">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-secondary">
                    No completed settlements found for the selected filter.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => {
                  const d = new Date(session.paidAt || session.closedAt || session.updatedAt || Date.now());
                  const formattedD = d.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                  });
                  const formattedT = d.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  });

                  return (
                    <tr key={session.id || session._id} className="hover:bg-theme/30 transition-colors">
                      <td className="px-4 py-3 font-semibold text-theme">
                        {session.billNumber || "—"}
                        <div className="text-[10px] font-normal text-secondary">{session.sessionNumber}</div>
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        <div>{formattedD}</div>
                        <div className="text-[10px] text-secondary/70">{formattedT}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-theme">
                          {getTableName(session.tableId)}
                        </span>
                        {session.section && (
                          <span className="text-[10px] text-secondary block">
                            {session.section}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        {session.customerMobile ? (
                          <div>
                            <span>+91 {session.customerMobile}</span>
                            {session.customerName && (
                              <span className="text-[10px] text-theme font-medium block">
                                {session.customerName}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-secondary/60">Counter Guest</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentBadge session={session} />
                        {session.paymentRef && (
                          <span className="text-[10px] text-secondary block mt-0.5 truncate max-w-[120px]" title={session.paymentRef}>
                            Ref: {session.paymentRef}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-secondary">
                        {formatCurrency(session.subtotal || 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                        {session.discount > 0 ? `-${formatCurrency(session.discount)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-secondary">
                        {session.gst > 0 ? formatCurrency(session.gst) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-theme font-mono">
                        {formatCurrency(session.total || 0)}
                        {refundedTotal(session) > 0 && (
                          <div className="text-[10px] font-normal text-red-500">-{formatCurrency(refundedTotal(session))} refunded</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <RowActions session={session} onReprintReceipt={onReprintReceipt} onRefund={onRefund} onCorrect={onCorrect} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
