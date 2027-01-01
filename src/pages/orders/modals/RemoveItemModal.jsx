import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import Select from "../../../components/ui/Select";
import ModalShell from "./ModalShell";
import { CANCEL_REASONS, TINT_SOFT, btn } from "../constants";
import { formatCurrency, getActiveQty, isItemCancellable, itemLabel } from "../utils/orderUtils";
import FieldCounterLabel from "../components/FieldCounterLabel";
import {
  ORDER_FIELD_LIMITS,
  validateCancelComment,
  validateCancelReason,
} from "../utils/orderValidation";

// Removes an item the kitchen can't serve. It's recorded as a (partial)
// cancellation on the order, so the reason shows up in order history and in
// the Excel export, and the bill total drops automatically.
export default function RemoveItemModal({ orderId, itemId, onClose }) {
  const order = useOrdersStore((state) => state.orders.find((o) => o.id === orderId));
  const item = order?.items.find((i) => i.id === itemId);
  if (!order || !item || !isItemCancellable(item)) return null;
  return <RemoveForm order={order} item={item} onClose={onClose} />;
}

function RemoveForm({ order, item, onClose }) {
  const removeItem = useOrdersStore((state) => state.removeItem);
  const [reason, setReason] = useState("item_unavailable");
  const [comment, setComment] = useState("");
  const [commentLimitMsg, setCommentLimitMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({ reason: false, comment: false });

  const quantity = getActiveQty(item);
  const needsComment = reason === "other";

  const reasonError = touched.reason ? validateCancelReason(reason) : "";
  const commentError =
    (touched.comment || needsComment || comment.length > 0
      ? validateCancelComment(comment, reason)
      : "") || commentLimitMsg;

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

  const handleRemove = async () => {
    setTouched({ reason: true, comment: true });

    const rsnErr = validateCancelReason(reason);
    const cmtErr = validateCancelComment(comment, reason);
    const firstErr = rsnErr || cmtErr;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await removeItem(order.id, item.id, {
        reason,
        comment: comment.trim(),
      });
      if (!res.ok) return;
      toast.success(`${item.name} removed from ${order.orderNumber}.`);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="Remove item"
      subtitle={`From order ${order.orderNumber}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className={btn("outline", "lg")}>
            Keep Item
          </button>
          <button type="button" onClick={handleRemove} disabled={submitting} className={btn("danger", "lg")}>
            {submitting && <Loader2 size={15} className="animate-spin shrink-0" />}
            {submitting ? "Removing..." : "Remove Item"}
          </button>
        </>
      }
    >
      <div className={`flex items-start gap-3 rounded-lg p-3 ${TINT_SOFT}`}>
        <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <div className="text-sm">
          <p className="font-medium text-theme">
            {itemLabel(item)} <span className="text-secondary">× {quantity}</span>
          </p>
          <p className="text-secondary">
            {formatCurrency(item.price * quantity)} will be taken off the bill. This can&apos;t be undone.
          </p>
        </div>
      </div>

      <Select
        label="Reason"
        required
        value={reason}
        onChange={(val) => {
          setReason(val);
          setTouched((prev) => ({ ...prev, reason: true }));
        }}
        options={[{ value: "", label: "Select a reason" }, ...CANCEL_REASONS]}
        error={reasonError}
      />

      <div>
        <FieldCounterLabel
          htmlFor="remove-comment"
          label="Comment"
          required={needsComment}
          optional={!needsComment}
          count={comment.length}
          max={ORDER_FIELD_LIMITS.CANCEL_COMMENT}
          hasError={Boolean(commentError)}
        />
        <textarea
          id="remove-comment"
          rows={3}
          value={comment}
          onChange={handleCommentChange}
          onBlur={() => setTouched((prev) => ({ ...prev, comment: true }))}
          placeholder={
            needsComment
              ? "Please explain why this item is being removed (min 3 characters)"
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
    </ModalShell>
  );
}
