import { useState } from "react";
import { useOrdersStore } from "../../../store/ordersStore";
import SearchInput from "../../../components/ui/SearchInput";
import Select from "../../../components/ui/Select";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import SessionCard from "./SessionCard";
import MarkPaidModal from "../modals/MarkPaidModal";
import RemoveItemModal from "../modals/RemoveItemModal";
import { getSessionOrders, getUnresolvedItems, isItemCancelled } from "../utils/orderUtils";
import { ORDER_FIELD_LIMITS } from "../utils/orderValidation";

const FILTER_OPTIONS = [
  { value: "", label: "All Sessions" },
  { value: "ready", label: "Ready for payment" },
  { value: "unserved", label: "Has unserved items" },
  { value: "empty_or_cancelled", label: "Cancelled / Empty tables" },
];

export default function ActiveSessionsTab({ onViewOrder, onCancelOrder }) {
  const { sessions, orders, getTableName } = useOrdersStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [draftFilter, setDraftFilter] = useState("");
  const [payTarget, setPayTarget] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const rows = sessions
    .filter((session) => session.status === "active")
    .map((session) => {
      const sessionOrders = getSessionOrders(session, orders);
      return { session, orders: sessionOrders, unresolved: getUnresolvedItems(sessionOrders).length };
    })
    .sort((a, b) => new Date(a.session.startedAt) - new Date(b.session.startedAt));

  const term = search.trim().toLowerCase();
  const filteredRows = rows.filter(({ session, orders: sessionOrders, unresolved }) => {
    const matchSearch =
      !term ||
      getTableName(session.tableId).toLowerCase().includes(term) ||
      session.sessionNumber?.toLowerCase().includes(term) ||
      session.customerMobile?.includes(term) ||
      session.customerName?.toLowerCase().includes(term);

    const hasLiveOrders = sessionOrders.some(
      (o) => o.status !== "cancelled" && o.items.some((i) => !isItemCancelled(i))
    );

    let matchFilter = true;
    if (filter === "unserved") {
      matchFilter = unresolved > 0;
    } else if (filter === "ready") {
      matchFilter = unresolved === 0 && hasLiveOrders;
    } else if (filter === "empty_or_cancelled") {
      matchFilter = !hasLiveOrders;
    }

    return matchSearch && matchFilter;
  });

  const handleApplyFilter = () => {
    setFilter(draftFilter);
  };

  const clearFilters = () => {
    setSearch("");
    setDraftFilter("");
    setFilter("");
  };

  const hasFilters = search || filter;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-none mb-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-start">
        <div className="flex-1 w-full">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search table or session..."
            maxLength={ORDER_FIELD_LIMITS.SEARCH_QUERY}
            showCount
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={draftFilter} onChange={setDraftFilter} options={FILTER_OPTIONS} className="flex-1 sm:w-48" />
          <Button variant="secondary" onClick={handleApplyFilter} className="shrink-0">
            Apply
          </Button>
        </div>
      </div>

      {hasFilters && (
        <div className="flex-none mb-2.5">
          <button onClick={clearFilters} className="text-xs text-[color:var(--color-primary)] hover:underline cursor-pointer">
            Clear filters
          </button>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center bg-surface border border-theme rounded-xl p-6 overflow-hidden">
          <EmptyState
            title="No active table sessions"
            description="A session starts when a table places its first order and ends when the bill is paid."
          />
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center bg-surface border border-theme rounded-xl p-8 text-center text-sm text-secondary">
          No sessions match your filters.
        </div>
      ) : (
        <div className="flex-1 min-h-0 lg:overflow-y-auto">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {filteredRows.map(({ session, orders: sessionOrders }) => (
              <SessionCard
                key={session.id}
                session={session}
                orders={sessionOrders}
                onMarkPaid={setPayTarget}
                onRemoveItem={setRemoveTarget}
                onViewOrder={onViewOrder}
                onCancelOrder={onCancelOrder}
              />
            ))}
          </div>
        </div>
      )}

      {payTarget && <MarkPaidModal sessionId={payTarget} onClose={() => setPayTarget(null)} />}
      {removeTarget && (
        <RemoveItemModal
          orderId={removeTarget.orderId}
          itemId={removeTarget.itemId}
          onClose={() => setRemoveTarget(null)}
        />
      )}
    </div>
  );
}