import { useState } from "react";
import { Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import Select from "../../../components/ui/Select";
import ModalShell from "./ModalShell";
import { CANCEL_REASONS, TINT, TINT_SOFT, btn } from "../constants";
import {
  canCancelOrder,
  formatCurrency,
  getActiveQty,
  isItemCancellable,
  isItemCancelled,
  itemLabel,
} from "../utils/orderUtils";
import FieldCounterLabel from "../components/FieldCounterLabel";
import {
  ORDER_FIELD_LIMITS,
  validateCancelComment,
  validateCancelReason,
} from "../utils/orderValidation";

// Cancel a whole order, or only some items / quantities, with a reason.
// Served items can't be cancelled, so a full cancellation is only offered
// while nothing on the order has been served.
export default function CancelOrderModal({ orderId, onClose }) {
  const resolvedId = typeof orderId === "object" ? (orderId?.id || orderId?._id) : orderId;
  const order = useOrdersStore((state) =>
    state.orders.find((o) => o.id === resolvedId || o._id === resolvedId || String(o.id) === String(resolvedId))
  );
  if (!order || !canCancelOrder(order)) return null;
  return <CancelForm order={order} onClose={onClose} />;
}

function CancelForm({ order, onClose }) {
  const getTableName = useOrdersStore((state) => state.getTableName);
  const cancelOrderItems = useOrdersStore((state) => state.cancelOrderItems);

  const cancellable = order.items.filter(isItemCancellable);
  const served = order.items.filter((item) => !isItemCancelled(item) && item.status === "served");
  const canFull = served.length === 0;

  const [mode, setMode] = useState(canFull ? "full" : "partial");
  const [quantities, setQuantities] = useState({});
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [commentLimitMsg, setCommentLimitMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({
    selections: false,
    reason: false,
    comment: false,
  });

  const selections =
    mode === "full"
      ? cancellable.map((item) => ({ itemId: item.id, quantity: getActiveQty(item) }))
      : cancellable
          .map((item) => ({ itemId: item.id, quantity: quantities[item.id] || 0 }))
          .filter((s) => s.quantity > 0);

  const cancelAmount = selections.reduce((sum, s) => {
    const item = order.items.find((i) => i.id === s.itemId);
    return sum + (item ? item.price * s.quantity : 0);
  }, 0);
  const remainingTotal = Math.max(0, order.total - cancelAmount);

  const needsComment = reason === "other";

  // Live validation errors
  const selectionsError =
    touched.selections && selections.length === 0
      ? "Please select at least 1 item quantity to cancel."
      : "";
  const reasonError = touched.reason ? validateCancelReason(reason) : "";
  const commentError =
    (touched.comment || needsComment || comment.length > 0
      ? validateCancelComment(comment, reason)
      : "") || commentLimitMsg;

  const changeQuantity = (item, delta) => {
    setTouched((prev) => ({ ...prev, selections: true }));
    setQuantities((prev) => {
      const next = Math.min(getActiveQty(item), Math.max(0, (prev[item.id] || 0) + delta));
      return { ...prev, [item.id]: next };
    });
  };

  const handleReasonChange = (val) => {
    setReason(val);
    setTouched((prev) => ({ ...prev, reason: true }));
  };

  const handleCommentChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, comment: true }));
    if (val.length > ORDER_FIELD_LIMITS.CANCEL_COMMENT) {
      val = val.slice(0, ORDER_FIELD_LIMITS.CANCEL_COMMENT);
      setCommentLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CANCEL_COMMENT} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.CANCEL_COMMENT) {
      setCommentLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CANCEL_COMMENT} characters reached.`);
    } else {
      setCommentLimitMsg("");
    }
    setComment(val);
  };

  const handleSubmit = async () => {
    setTouched({ selections: true, reason: true, comment: true });

    const selErr = selections.length === 0 ? "Please select at least 1 item quantity to cancel." : "";
    const rsnErr = validateCancelReason(reason);
    const cmtErr = validateCancelComment(comment, reason);
    const firstErr = selErr || rsnErr || cmtErr;

    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await cancelOrderItems(order.id, selections, {
        reason,
        comment: comment.trim(),
      });
      if (!res.ok) return;
      toast.success(
        mode === "full"
          ? `Order ${order.orderNumber} cancelled.`
          : `Cancelled ${selections.reduce((n, s) => n + s.quantity, 0)} item(s) from ${order.orderNumber}.`
      );
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const modes = [
    { id: "full", title: "Full cancellation", description: "Cancel the entire order.", disabled: !canFull },
    { id: "partial", title: "Partial cancellation", description: "Choose items and quantities.", disabled: false },
  ];

  return (
    <ModalShell
      title={`Cancel Order ${order.orderNumber}`}
      subtitle={getTableName(order.tableId)}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className={btn("outline", "lg")}>
            Keep Order
          </button>
          <button type="button" onClick={handleSubmit} disabled={submitting} className={btn("danger", "lg")}>
            {submitting && <Loader2 size={15} className="animate-spin shrink-0" />}
            {submitting
              ? "Cancelling..."
              : mode === "full"
              ? "Cancel Order"
              : "Cancel Selected Items"}
          </button>
        </>
      }
    >
      {/* Mode */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {modes.map((m) => {
            const selected = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={m.disabled}
                onClick={() => setMode(m.id)}
                className={`text-left rounded-lg p-3 border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  selected ? `border-[color:var(--color-primary)] ${TINT}` : "border-theme"
                }`}
              >
                <p className="text-sm font-medium text-theme">{m.title}</p>
                <p className="text-xs text-secondary">{m.description}</p>
              </button>
            );
          })}
        </div>
        {!canFull && (
          <p className="text-xs text-secondary">
            Some items are already served, so only partial cancellation is available.
          </p>
        )}
      </div>

      {/* Items */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-theme">
          {mode === "full" ? "Items that will be cancelled" : "Select what to cancel"}{" "}
          {mode === "partial" && <span className="text-red-500">*</span>}
        </h3>
        <div
          className={`border rounded-lg divide-y divide-[color:var(--color-border)] ${
            selectionsError ? "border-red-400" : "border-theme"
          }`}
        >
          {cancellable.map((item) => {
            const max = getActiveQty(item);
            const value = quantities[item.id] || 0;
            return (
              <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm text-theme">
                    {itemLabel(item)} <span className="text-secondary">× {max}</span>
                  </p>
                  <p className="text-xs text-secondary">{formatCurrency(item.price)} each</p>
                </div>

                {mode === "full" ? (
                  <span className="text-sm text-theme">{formatCurrency(item.price * max)}</span>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => changeQuantity(item, -1)}
                      disabled={value === 0}
                      aria-label={`Decrease ${item.name}`}
                      className="w-7 h-7 rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-10 text-center text-sm text-theme">
                      {value}/{max}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item, 1)}
                      disabled={value >= max}
                      aria-label={`Increase ${item.name}`}
                      className="w-7 h-7 rounded-full bg-primary text-white hover:opacity-90 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {served.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5 opacity-60">
              <p className="text-sm text-theme">
                {itemLabel(item)} <span className="text-secondary">× {getActiveQty(item)}</span>
              </p>
              <span className="text-xs text-secondary">Served – can&apos;t be cancelled</span>
            </div>
          ))}
        </div>
        {selectionsError && <p className="text-xs text-red-500">{selectionsError}</p>}
      </div>

      {/* Reason */}
      <Select
        label="Reason for cancellation"
        required
        value={reason}
        onChange={handleReasonChange}
        options={[{ value: "", label: "Select a reason" }, ...CANCEL_REASONS]}
        error={reasonError}
      />

      {/* Comment */}
      <div>
        <FieldCounterLabel
          htmlFor="cancel-comment"
          label="Comment"
          required={needsComment}
          optional={!needsComment}
          count={comment.length}
          max={ORDER_FIELD_LIMITS.CANCEL_COMMENT}
          hasError={Boolean(commentError)}
        />
        <textarea
          id="cancel-comment"
          rows={3}
          value={comment}
          onChange={handleCommentChange}
          onBlur={() => setTouched((prev) => ({ ...prev, comment: true }))}
          placeholder={
            needsComment
              ? "Please explain why this order is being cancelled (min 3 characters)"
              : "Add a note for your records"
          }
          className={`w-full rounded-lg border bg-surface text-theme px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
            commentError
              ? "border-red-400 focus:border-red-500 focus:ring-red-100"
              : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
          }`}
        />
        {commentError && <p className="text-xs text-red-500 mt-1">{commentError}</p>}
      </div>

      {/* Summary */}
      <div className={`rounded-lg p-3 space-y-1 text-sm ${TINT_SOFT}`}>
        <div className="flex justify-between">
          <span className="text-secondary">Amount being cancelled</span>
          <span className="font-medium text-red-600">−{formatCurrency(cancelAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-secondary">Order total after cancellation</span>
          <span className="font-medium text-theme">{formatCurrency(remainingTotal)}</span>
        </div>
      </div>
    </ModalShell>
  );
}
