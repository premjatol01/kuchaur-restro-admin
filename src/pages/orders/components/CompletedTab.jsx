import { useState, useMemo, useEffect } from "react";
import { isToday, isYesterday } from "date-fns";
import { useOrdersStore } from "../../../store/ordersStore";
import SearchInput from "../../../components/ui/SearchInput";
import Select from "../../../components/ui/Select";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import Pagination from "../../../components/ui/Pagination";
import CompletedSessionDetails from "./CompletedSessionDetails";
import BillModal from "../modals/BillModal";
import { formatCurrency } from "../utils/orderUtils";
import { isPaid, paymentStatusLabel } from "../utils/billing";
import { ORDER_FIELD_LIMITS } from "../utils/orderValidation";

const closedAt = (session) =>
  session.closedAt
    ? new Date(session.closedAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true })
    : "—";

const STATUS_TONE = {
  successful: "bg-green-100 text-green-700",
  unpaid: "bg-red-100 text-red-700",
};

const PaymentChip = ({ session }) => (
  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_TONE[session.paymentStatus] || "bg-gray-100 text-gray-600"}`}>
    {paymentStatusLabel(session)}
  </span>
);

export default function CompletedTab() {
  const { completedSessions, getTableName, orders } = useOrdersStore();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [tableFilter, setTableFilter] = useState("");
  const [draftDate, setDraftDate] = useState("");
  const [draftTable, setDraftTable] = useState("");
  const [viewSession, setViewSession] = useState(null);
  const [receiptSession, setReceiptSession] = useState(null);

  // Pagination state
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  const filteredSessions = useMemo(() => {
    return completedSessions.filter((session) => {
      const term = search.trim().toLowerCase();
      const matchSearch =
        !term ||
        session.sessionNumber?.toLowerCase().includes(term) ||
        getTableName(session.tableId).toLowerCase().includes(term) ||
        session.billNumber?.toLowerCase().includes(term) ||
        session.customerMobile?.includes(term) ||
        session.customerName?.toLowerCase().includes(term);

      const matchTable = !tableFilter || String(session.tableId) === String(tableFilter);

      let matchDate = true;
      if (dateFilter) {
        const d = new Date(session.closedAt || session.paidAt || session.updatedAt || session.startedAt);
        if (dateFilter === "today") {
          matchDate = isToday(d);
        } else if (dateFilter === "yesterday") {
          matchDate = isYesterday(d);
        }
      }

      return matchSearch && matchTable && matchDate;
    });
  }, [completedSessions, search, tableFilter, dateFilter, getTableName]);

  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [search, dateFilter, tableFilter]);

  const paginatedSessions = useMemo(() => {
    const start = (pagination.page - 1) * pagination.limit;
    return filteredSessions.slice(start, start + pagination.limit);
  }, [filteredSessions, pagination]);

  const handleApplyFilters = () => {
    setDateFilter(draftDate);
    setTableFilter(draftTable);
  };

  const clearFilters = () => {
    setSearch("");
    setDraftDate("");
    setDraftTable("");
    setDateFilter("");
    setTableFilter("");
  };

  const hasFilters = search || tableFilter || dateFilter;

  const uniqueTables = [...new Set(completedSessions.map((s) => s.tableId))];

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-none mb-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-start">
        <div className="flex-1 w-full">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search sessions..."
            maxLength={ORDER_FIELD_LIMITS.SEARCH_QUERY}
            showCount
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
          <Select
            value={draftDate}
            onChange={setDraftDate}
            options={[
              { value: "", label: "All Dates" },
              { value: "today", label: "Today" },
              { value: "yesterday", label: "Yesterday" }
            ]}
            className="flex-1 min-w-[7.5rem] sm:flex-none sm:w-36"
          />
          <Select
            value={draftTable}
            onChange={setDraftTable}
            options={[
              { value: "", label: "All Tables" },
              ...uniqueTables.map((t) => ({ value: t, label: getTableName(t) }))
            ]}
            className="flex-1 min-w-[7.5rem] sm:flex-none sm:w-36"
          />
          <Button variant="secondary" onClick={handleApplyFilters} className="w-full sm:w-auto justify-center shrink-0">
            Apply
          </Button>
        </div>
      </div>

      {hasFilters && (
        <div className="flex-none mb-2.5">
          <button onClick={clearFilters} className="text-xs text-primary hover:underline cursor-pointer">
            Clear filters
          </button>
        </div>
      )}

      {!completedSessions.length ? (
        <div className="flex-1 min-h-0 flex items-center justify-center bg-surface border border-theme rounded-xl p-8">
          <EmptyState
            title="No completed sessions"
            description="Completed table sessions will appear here."
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col bg-surface border border-theme rounded-xl overflow-hidden">
          {/* Mobile Completed Sessions List */}
          <div className="md:hidden divide-y divide-theme-faded lg:flex-1 lg:overflow-y-auto">
            {filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                No sessions match your filters
              </div>
            ) : (
              paginatedSessions.map((session) => (
                <div key={session.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm font-mono-tabular text-theme">{session.billNumber || session.sessionNumber}</p>
                      <p className="text-xs text-secondary mt-0.5">
                        {getTableName(session.tableId)} · {session.orderIds.length} orders
                      </p>
                    </div>
                    <span className="font-semibold font-mono-tabular text-sm text-theme">{formatCurrency(session.total)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-secondary">
                      Closed {closedAt(session)} <PaymentChip session={session} />
                    </span>
                    <div className="flex items-center gap-3">
                      {isPaid(session) && (
                      <button
                        type="button"
                        onClick={() => setReceiptSession(session)}
                        className="text-secondary hover:text-theme font-medium cursor-pointer"
                      >
                        Bill
                      </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewSession(session)}
                        className="text-primary hover:underline font-semibold cursor-pointer"
                      >
                        View →
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <table className="w-full text-sm border-collapse text-left">
              <thead className="bg-surface border-b border-theme sticky top-0 z-10">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-medium text-muted">Session</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted">Table</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted">Orders</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted">Total</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted">Payment</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-muted">Closed at</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-20 text-center text-sm text-muted">
                      No sessions match your filters
                    </td>
                  </tr>
                ) : (
                  paginatedSessions.map((session) => (
                    <tr key={session.id} className="border-b border-theme-faded last:border-0 hover:bg-surface-raised/45 transition-colors duration-150">
                      <td className="px-5 py-3.5 font-medium font-mono-tabular text-theme">
                        {session.sessionNumber}
                        {session.billNumber && <span className="block text-xs font-normal text-secondary">{session.billNumber}</span>}
                      </td>
                      <td className="px-4 py-3.5 text-theme">{getTableName(session.tableId)}</td>
                      <td className="px-4 py-3.5 font-mono-tabular text-secondary">{session.orderIds.length}</td>
                      <td className="px-4 py-3.5 font-medium font-mono-tabular text-theme">{formatCurrency(session.total)}</td>
                      <td className="px-4 py-3.5"><PaymentChip session={session} /></td>
                      <td className="px-4 py-3.5 text-secondary">
                        {closedAt(session)}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {isPaid(session) && (
                        <button
                          type="button"
                          onClick={() => setReceiptSession(session)}
                          className="text-secondary hover:text-theme text-sm font-medium cursor-pointer"
                          title="View bill"
                        >
                          Bill
                        </button>
                        )}
                        {isPaid(session) && <span className="text-secondary/40">·</span>}
                        <button
                          type="button"
                          onClick={() => setViewSession(session)}
                          className="text-primary hover:underline text-sm font-semibold cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pinned Bottom Pagination */}
          <Pagination
            pagination={pagination}
            totalItems={filteredSessions.length}
            onPageChange={(newPage) => setPagination((prev) => ({ ...prev, page: newPage }))}
            onLimitChange={(newLimit) => setPagination({ page: 1, limit: newLimit })}
            itemName="sessions"
          />
        </div>
      )}

      {viewSession && (
        <CompletedSessionDetails
          session={viewSession}
          onClose={() => setViewSession(null)}
        />
      )}

      {receiptSession && <BillModal session={receiptSession} onClose={() => setReceiptSession(null)} />}
    </div>
  );
}
