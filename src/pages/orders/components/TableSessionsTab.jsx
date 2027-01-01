import { useState } from "react";
import { useOrdersStore } from "../../../store/ordersStore";
import SearchInput from "../../../components/ui/SearchInput";
import Select from "../../../components/ui/Select";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import { formatCurrency } from "../utils/orderUtils";
import SessionDetailsDrawer from "./SessionDetailsDrawer";
import MarkPaidModal from "../modals/MarkPaidModal";
import { ORDER_FIELD_LIMITS } from "../utils/orderValidation";

export default function TableSessionsTab() {
  const { sessions, getTableName } = useOrdersStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [viewSession, setViewSession] = useState(null);
  const [payTarget, setPayTarget] = useState(null);

  const activeSessions = sessions.filter((s) => s.status === "active");

  const filteredSessions = activeSessions.filter((session) => {
    const matchSearch = !search || getTableName(session.tableId).toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || session.paymentStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleApplyFilter = () => {
    setStatusFilter(draftStatus);
  };

  const clearFilters = () => { 
    setSearch(""); 
    setDraftStatus(""); 
    setStatusFilter(""); 
  };
  const hasFilters = search || statusFilter;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <div className="flex-1 w-full">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search table..."
            maxLength={ORDER_FIELD_LIMITS.SEARCH_QUERY}
            showCount
          />
        </div>
        <div className="flex items-center gap-2">
          <Select value={draftStatus} onChange={setDraftStatus} options={[{ value: "", label: "All Status" }, { value: "pending", label: "Payment Pending" }, { value: "successful", label: "Payment Successful" }]} className="w-full sm:w-44" />
          <Button variant="secondary" onClick={handleApplyFilter}>
            Apply
          </Button>
        </div>
      </div>

      {hasFilters && <button onClick={clearFilters} className="text-sm text-primary hover:underline cursor-pointer">Clear filters</button>}

      {!activeSessions.length ? (
        <EmptyState title="No active table sessions" description="There are currently no active sessions." />
      ) : filteredSessions.length === 0 ? (
        <div className="p-8 text-center text-secondary">No sessions match your filters.</div>
      ) : (
        <>
          {/* Mobile Session Cards */}
          <div className="md:hidden border border-theme rounded-2xl divide-y divide-theme-faded bg-surface overflow-hidden">
            {filteredSessions.map((session) => (
              <div key={session.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-theme">{getTableName(session.tableId)}</p>
                    <p className="text-xs text-secondary mt-0.5">
                      {session.orderIds.length} orders · {new Date(session.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className="font-bold font-mono-tabular text-theme text-sm">{formatCurrency(session.total)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${session.paymentStatus === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                    {session.paymentStatus === "pending" ? "Payment Pending" : "Payment Successful"}
                  </span>
                  <div className="flex items-center gap-3 text-xs">
                    <button type="button" onClick={() => setViewSession(session)} className="text-secondary hover:text-theme font-medium cursor-pointer">
                      View
                    </button>
                    <button type="button" onClick={() => setPayTarget(session.id)} className="text-primary font-semibold hover:underline cursor-pointer">
                      Mark Paid
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto border border-theme rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-primary-light/30 border-b border-theme">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-theme">Table</th>
                  <th className="text-left px-4 py-3 font-medium text-theme">Orders</th>
                  <th className="text-left px-4 py-3 font-medium text-theme">Started</th>
                  <th className="text-left px-4 py-3 font-medium text-theme">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-theme">Payment</th>
                  <th className="text-right px-4 py-3 font-medium text-theme">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((session) => (
                  <tr key={session.id} className="border-b border-theme last:border-0 hover:bg-primary-light/10">
                    <td className="px-4 py-3 font-medium text-theme">{getTableName(session.tableId)}</td>
                    <td className="px-4 py-3 text-theme">{session.orderIds.length}</td>
                    <td className="px-4 py-3 text-secondary">{new Date(session.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-4 py-3 font-medium text-theme">{formatCurrency(session.total)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${session.paymentStatus === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                        {session.paymentStatus === "pending" ? "Payment Pending" : "Payment Successful"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-3">
                      <button onClick={() => setViewSession(session)} className="text-secondary hover:text-theme text-sm">
                        View
                      </button>
                      <button onClick={() => setPayTarget(session.id)} className="text-primary font-medium hover:underline text-sm">
                        Mark as Paid
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {viewSession && (
        <SessionDetailsDrawer
          session={viewSession}
          onClose={() => setViewSession(null)}
          onMarkPayment={() => { setPayTarget(viewSession.id); setViewSession(null); }}
          onCloseSession={() => { setPayTarget(viewSession.id); setViewSession(null); }}
        />
      )}

      {payTarget && (
        <MarkPaidModal
          sessionId={payTarget}
          onClose={() => setPayTarget(null)}
        />
      )}
    </div>
  );
}