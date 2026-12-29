import React, { useState, useMemo } from "react";
import { 
  Download, 
  Printer, 
  Calendar, 
  Banknote, 
  Smartphone, 
  CreditCard, 
  Layers, 
  Receipt,
  FileSpreadsheet,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import SearchInput from "../../../components/ui/SearchInput";
import { ORDER_FIELD_LIMITS } from "../../orders/utils/orderValidation";
import { formatCurrency } from "../../orders/utils/orderUtils";

export default function SettlementRegisterTab({
  completedSessions = [],
  getTableName,
  onReprintReceipt
}) {
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("today"); // 'today' | 'yesterday' | '7days' | 'month' | 'all'

  // Date filtering logic
  const filteredSessions = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
    const startOf7Days = startOfToday - 7 * 24 * 60 * 60 * 1000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return completedSessions.filter((s) => {
      const settledDate = new Date(s.paidAt || s.closedAt || s.updatedAt || 0).getTime();

      // Date check
      if (dateFilter === "today" && settledDate < startOfToday) return false;
      if (dateFilter === "yesterday" && (settledDate < startOfYesterday || settledDate >= startOfToday)) return false;
      if (dateFilter === "7days" && settledDate < startOf7Days) return false;
      if (dateFilter === "month" && settledDate < startOfMonth) return false;

      // Payment method check
      if (paymentFilter !== "all") {
        const method = (s.paymentMethod || "cash").toLowerCase();
        if (method !== paymentFilter) return false;
      }

      // Search check
      if (search.trim()) {
        const q = search.toLowerCase();
        const tName = getTableName(s.tableId).toLowerCase();
        const sNum = (s.sessionNumber || "").toLowerCase();
        const phone = (s.customerMobile || "").toLowerCase();
        const guestName = (s.customerName || "").toLowerCase();
        const pRef = (s.paymentRef || "").toLowerCase();
        return tName.includes(q) || sNum.includes(q) || phone.includes(q) || guestName.includes(q) || pRef.includes(q);
      }

      return true;
    }).sort((a, b) => new Date(b.paidAt || b.closedAt || 0) - new Date(a.paidAt || a.closedAt || 0));
  }, [completedSessions, dateFilter, paymentFilter, search, getTableName]);

  // Aggregates for filtered set
  const totalSettled = filteredSessions.reduce((sum, s) => sum + (s.total || 0), 0);
  const totalDiscount = filteredSessions.reduce((sum, s) => sum + (s.discount || 0), 0);
  const totalGst = filteredSessions.reduce((sum, s) => sum + (s.gst || 0), 0);
  const totalSubtotal = filteredSessions.reduce((sum, s) => sum + (s.subtotal || s.total || 0), 0);

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredSessions.length === 0) {
      toast.error("No settlement records to export.");
      return;
    }

    const headers = [
      "Receipt / Session #",
      "Date",
      "Time",
      "Table",
      "Customer Phone",
      "Customer Name",
      "Payment Mode",
      "Payment Ref",
      "Subtotal",
      "Discount",
      "GST",
      "Net Settled Total",
    ];

    const rows = filteredSessions.map((s) => {
      const d = new Date(s.paidAt || s.closedAt || Date.now());
      return [
        `"${s.sessionNumber || ""}"`,
        `"${d.toLocaleDateString("en-IN")}"`,
        `"${d.toLocaleTimeString("en-IN")}"`,
        `"${getTableName(s.tableId)}"`,
        `"${s.customerMobile || ""}"`,
        `"${s.customerName || ""}"`,
        `"${(s.paymentMethod || "CASH").toUpperCase()}"`,
        `"${s.paymentRef || ""}"`,
        s.subtotal || 0,
        s.discount || 0,
        s.gst || 0,
        s.total || 0,
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `POS_Settlements_${dateFilter}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Settlements CSV exported successfully!");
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
            <option value="cash">Cash Only</option>
            <option value="upi">UPI / QR Only</option>
            <option value="card">Card POS Only</option>
            <option value="other">Split / Other</option>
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-primary-light/20 border border-theme p-3.5 rounded-2xl text-xs">
        <div>
          <span className="text-secondary block">Settled Receipts</span>
          <span className="text-base font-bold text-theme">{filteredSessions.length} bills</span>
        </div>
        <div>
          <span className="text-secondary block">Total Discounts</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalDiscount)}
          </span>
        </div>
        <div>
          <span className="text-secondary block">Total GST Collected</span>
          <span className="text-base font-bold text-theme">{formatCurrency(totalGst)}</span>
        </div>
        <div>
          <span className="text-secondary block">Net Collected Revenue</span>
          <span className="text-base font-bold text-primary font-mono">{formatCurrency(totalSettled)}</span>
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
              const method = (session.paymentMethod || "cash").toLowerCase();

              return (
                <div key={session.id || session._id} className="p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-theme">{session.sessionNumber || "—"} · {getTableName(session.tableId)}</p>
                      <p className="text-secondary mt-0.5">{formattedD}, {formattedT}</p>
                    </div>
                    <span className="text-sm font-bold font-mono text-theme shrink-0">
                      {formatCurrency(session.total || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                    <span className="text-secondary">
                      {session.customerMobile ? `+91 ${session.customerMobile}` : "Counter Guest"} · <strong className="uppercase text-theme">{method}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onReprintReceipt(session)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme bg-surface hover:bg-surface-raised text-theme font-semibold cursor-pointer"
                    >
                      <Printer size={13} />
                      <span>Receipt</span>
                    </button>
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
                <th className="px-4 py-3.5">Receipt #</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Table</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Payment Mode</th>
                <th className="px-4 py-3.5 text-right">Subtotal</th>
                <th className="px-4 py-3.5 text-right">Discount</th>
                <th className="px-4 py-3.5 text-right">GST</th>
                <th className="px-4 py-3.5 text-right">Net Paid</th>
                <th className="px-4 py-3.5 text-center">Actions</th>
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

                  const method = (session.paymentMethod || "cash").toLowerCase();

                  return (
                    <tr key={session.id || session._id} className="hover:bg-theme/30 transition-colors">
                      <td className="px-4 py-3 font-semibold text-theme">
                        {session.sessionNumber || "—"}
                      </td>
                      <td className="px-4 py-3 text-secondary">
                        <div>{formattedD}</div>
                        <div className="text-[10px] text-secondary/70">{formattedT}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-theme">
                          {getTableName(session.tableId)}
                        </span>
                        {session.tableId?.section && (
                          <span className="text-[10px] text-secondary block">
                            {session.tableId.section}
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
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase ${
                            method === "cash"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                              : method === "upi"
                              ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                              : method === "card"
                              ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                              : "bg-zinc-500/10 text-zinc-600 border border-zinc-500/20"
                          }`}
                        >
                          {method === "cash" && <Banknote size={12} />}
                          {method === "upi" && <Smartphone size={12} />}
                          {method === "card" && <CreditCard size={12} />}
                          {method === "other" && <Layers size={12} />}
                          {method}
                        </span>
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
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onReprintReceipt(session)}
                          title="Reprint receipt slip"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme bg-surface hover:bg-theme text-theme text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                        >
                          <Printer size={13} />
                          <span>Receipt</span>
                        </button>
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
