import { useState } from "react";
import { CheckCheck, CircleCheck, Loader2, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import ModalShell from "./ModalShell";
import RemoveItemModal from "./RemoveItemModal";
import BillModal from "./BillModal";
import Select from "../../../components/ui/Select";
import { ITEM_STATUS_OPTIONS, btn } from "../constants";
import {
  formatCurrency,
  getActiveQty,
  getCancelledAmount,
  getSessionOrders,
  getUnresolvedItems,
  itemLabel,
} from "../utils/orderUtils";
import { methodLabel, round2 } from "../utils/billing";
import SplitPayments, { newSplit, splitError, splitPayload } from "../components/SplitPayments";
import FieldCounterLabel from "../components/FieldCounterLabel";
import {
  ORDER_FIELD_LIMITS,
  validatePaymentNote,
  validatePaymentRef,
} from "../utils/orderValidation";

// Confirmation step before a bill is marked as paid.
// If any item is still Pending / Under Process, an alert lists them and the
// admin can update their status, deliver all, or confirm payment directly.
export default function MarkPaidModal({ sessionId, onClose }) {
  const session = useOrdersStore(
    (state) =>
      state.sessions.find(
        (s) =>
          s.id === sessionId ||
          s._id === sessionId ||
          String(s.id) === String(sessionId) ||
          String(s._id) === String(sessionId)
      ) ||
      state.completedSessions.find(
        (s) =>
          s.id === sessionId ||
          s._id === sessionId ||
          String(s.id) === String(sessionId) ||
          String(s._id) === String(sessionId)
      )
  );
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const updateItemStatus = useOrdersStore((state) => state.updateItemStatus);
  const serveAllInSession = useOrdersStore((state) => state.serveAllInSession);
  const markSessionPaid = useOrdersStore((state) => state.markSessionPaid);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [splitRows, setSplitRows] = useState(newSplit);
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [refLimitMsg, setRefLimitMsg] = useState("");
  const [noteLimitMsg, setNoteLimitMsg] = useState("");
  const [touched, setTouched] = useState({ ref: false, note: false });
  const [removeTarget, setRemoveTarget] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isServingAll, setIsServingAll] = useState(false);
  const [paidSession, setPaidSession] = useState(null);

  if (paidSession) {
    return (
      <BillModal session={paidSession} onClose={onClose} />
    );
  }

  if (!session) return null;

  const sessionOrders = getSessionOrders(session, orders);
  const unresolved = getUnresolvedItems(sessionOrders);
  // Worked out by the server, offer and GST included
  const { subtotal = 0, discount = 0, gst = 0, roundOff = 0, total = 0 } = session;
  const alreadyClosed = session.status === "completed" && !isSubmitting;
  const cancelledTotal = sessionOrders.reduce((sum, o) => sum + getCancelledAmount(o), 0);
  const tableName = getTableName(session.tableId);

  const refError =
    (touched.ref || paymentRef.length > 0 ? validatePaymentRef(paymentRef) : "") || refLimitMsg;
  const noteError =
    (touched.note || paymentNote.length > 0 ? validatePaymentNote(paymentNote) : "") || noteLimitMsg;

  const handlePaymentRefChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, ref: true }));
    if (val.length > ORDER_FIELD_LIMITS.PAYMENT_REF) {
      val = val.slice(0, ORDER_FIELD_LIMITS.PAYMENT_REF);
      setRefLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_REF} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.PAYMENT_REF) {
      setRefLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_REF} characters reached.`);
    } else {
      setRefLimitMsg("");
    }
    setPaymentRef(val);
  };

  const handlePaymentNoteChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, note: true }));
    if (val.length > ORDER_FIELD_LIMITS.PAYMENT_NOTE) {
      val = val.slice(0, ORDER_FIELD_LIMITS.PAYMENT_NOTE);
      setNoteLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_NOTE} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.PAYMENT_NOTE) {
      setNoteLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_NOTE} characters reached.`);
    } else {
      setNoteLimitMsg("");
    }
    setPaymentNote(val);
  };

  const handleServeAll = async () => {
    setIsServingAll(true);
    try {
      const res = await serveAllInSession(session.id);
      if (res.ok) toast.success(`Marked all items as Delivered for ${tableName}.`);
    } catch (err) {
      toast.error(err.message || "Failed to update item statuses.");
    } finally {
      setIsServingAll(false);
    }
  };

  const handleConfirm = async () => {
    setTouched({ ref: true, note: true });
    const nextRefErr = validatePaymentRef(paymentRef);
    const nextNoteErr = validatePaymentNote(paymentNote);
    const nextSplitErr = paymentMethod === "split" && total > 0 ? splitError(splitRows, total) : "";
    const firstErr = nextSplitErr || nextRefErr || nextNoteErr;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await markSessionPaid(session.id, {
        ...(paymentMethod === "split" && total > 0
          ? { payments: splitPayload(splitRows) }
          : { paymentMethod: paymentMethod === "split" ? "cash" : paymentMethod, paymentRef: paymentRef.trim() || undefined }),
        paymentNote: paymentNote.trim() || undefined,
        // The button says "Deliver & confirm" while items are waiting
        markDelivered: unresolved.length > 0 || undefined,
        expectedTotal: total,
      });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      if (!res.data.bill) {
        toast.success(`${tableName} closed. Nothing to pay.`);
        onClose();
        return;
      }
      toast.success(`${formatCurrency(res.data.total)} received for ${tableName} (${methodLabel(res.data.paymentMethod)}).`);
      setPaidSession(res.data);
    } catch (err) {
      toast.error(err.message || "Failed to mark session as paid.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ModalShell
        title={`Collect payment: ${tableName}`}
        subtitle={`Session ${session.sessionNumber}`}
        onClose={onClose}
        size="lg"
      >
        <div className="space-y-5">
          {/* Unresolved items banner */}
          {unresolved.length > 0 ? (
            <div className="rounded-xl border border-amber-300/60 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-theme">
                    Delivery Verification ({unresolved.length} {unresolved.length === 1 ? "item" : "items"} not delivered yet)
                  </p>
                  <p className="text-sm text-secondary">
                    Please verify if these items have been sent to {tableName}. You can confirm them as delivered or proceed with payment to auto-deliver all.
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-[color:var(--color-border)]">
                {unresolved.map(({ order, item }) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-theme">
                          {itemLabel(item)} <span className="text-secondary font-normal">× {getActiveQty(item)}</span>
                        </p>
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          item.status === "pending" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                        }`}>
                          {item.status === "pending" ? "Pending in Kitchen" : "Cooking / In Kitchen"}
                        </span>
                      </div>
                      <p className="text-xs text-secondary mt-0.5">Order {order.orderNumber}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await updateItemStatus(order.id, item.id, "served");
                          if (res.ok) toast.success(`Marked "${item.name}" as Delivered.`);
                        }}
                        className="px-2.5 py-1 text-xs font-medium bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                        title="Confirm this item has been sent/delivered to the table"
                      >
                        <CircleCheck size={13} /> Delivered
                      </button>

                      <Select
                        aria-label={`Status of ${item.name}`}
                        value={item.status}
                        onChange={(val) => updateItemStatus(order.id, item.id, val)}
                        options={ITEM_STATUS_OPTIONS}
                        className="w-32"
                        isSearchable={false}
                      />

                      <button
                        type="button"
                        onClick={() => setRemoveTarget({ orderId: order.id, itemId: item.id })}
                        className="p-1.5 text-red-600 hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
                        title="Not sent (Remove / Cancel item)"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-300/40">
                <span className="text-xs text-amber-700 font-medium">
                  Sent all orders to the table?
                </span>
                <button
                  type="button"
                  disabled={isServingAll}
                  onClick={handleServeAll}
                  className={`${btn("outline")} cursor-pointer`}
                >
                  <CheckCheck size={14} /> {isServingAll ? "Delivering..." : "Deliver All Items"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400">
              <CircleCheck size={18} /> All ordered items have been served. You can safely close the bill.
            </div>
          )}

          {/* Bill summary */}
          <section className="rounded-xl border border-theme p-4 space-y-2 text-sm bg-surface">
            <h4 className="font-semibold text-theme mb-2">Bill Summary</h4>
            <div className="flex justify-between text-secondary">
              <span>Subtotal</span>
              <span className="text-theme">{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>{session.offerDiscount > 0 ? `Offer: ${session.appliedOffer?.name || ""}` : "Discount"}</span>
                <span>-{formatCurrency(discount)}</span>
              </div>
            )}
            {gst > 0 && (
              <>
                <div className="flex justify-between text-secondary">
                  <span>CGST</span>
                  <span className="text-theme">{formatCurrency(round2(gst / 2))}</span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>SGST</span>
                  <span className="text-theme">{formatCurrency(round2(gst / 2))}</span>
                </div>
              </>
            )}
            {Boolean(roundOff) && (
              <div className="flex justify-between text-secondary">
                <span>Round off</span>
                <span className="text-theme">{formatCurrency(roundOff)}</span>
              </div>
            )}
            {cancelledTotal > 0 && (
              <div className="flex justify-between text-red-500 line-through text-xs">
                <span>Cancelled items (excluded)</span>
                <span>{formatCurrency(cancelledTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-theme pt-2 border-t border-theme">
              <span>Total Payable</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </section>

          {/* Payment method selector */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-theme">Payment Method</legend>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: "cash", label: "Cash" },
                { id: "upi", label: "UPI / QR" },
                { id: "card", label: "Card" },
                { id: "split", label: "Split" },
                { id: "other", label: "Other" },
              ].map(({ id, label }) => (
                <label
                  key={id}
                  className={`flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                    paymentMethod === id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-theme text-theme hover:bg-primary-light/20"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={id}
                    checked={paymentMethod === id}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="sr-only"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {paymentMethod === "split" && (
            <SplitPayments rows={splitRows} onChange={setSplitRows} total={total} />
          )}

          {alreadyClosed && (
            <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
              This table was already closed from another screen.
            </p>
          )}

          {/* Optional payment reference & note */}
          <div className="space-y-3">
            <div className={paymentMethod === "split" ? "hidden" : ""}>
              <FieldCounterLabel
                htmlFor="payment-ref"
                label={paymentMethod === "cash" ? "Receipt / Reference No." : "Transaction / UTR Reference"}
                optional
                count={paymentRef.length}
                max={ORDER_FIELD_LIMITS.PAYMENT_REF}
                hasError={Boolean(refError)}
              />
              <input
                id="payment-ref"
                type="text"
                value={paymentRef}
                onChange={handlePaymentRefChange}
                onBlur={() => setTouched((prev) => ({ ...prev, ref: true }))}
                placeholder={
                  paymentMethod === "upi"
                    ? "e.g. UPI Ref / UTR number"
                    : paymentMethod === "card"
                    ? "e.g. Card approval code / last 4 digits"
                    : "e.g. Cash voucher or bill reference"
                }
                className={`w-full px-3 py-2 rounded-lg border text-sm text-theme bg-surface transition-colors placeholder:text-secondary focus:outline-none focus:ring-2 ${
                  refError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                }`}
              />
              {refError && <p className="text-xs text-red-500 mt-1">{refError}</p>}
            </div>

            <div>
              <FieldCounterLabel
                htmlFor="payment-note"
                label="Payment Note"
                optional
                count={paymentNote.length}
                max={ORDER_FIELD_LIMITS.PAYMENT_NOTE}
                hasError={Boolean(noteError)}
              />
              <textarea
                id="payment-note"
                rows={2}
                value={paymentNote}
                onChange={handlePaymentNoteChange}
                onBlur={() => setTouched((prev) => ({ ...prev, note: true }))}
                placeholder="Anything to remember about this payment..."
                className={`w-full px-3 py-2 rounded-lg border text-sm text-theme bg-surface transition-colors placeholder:text-secondary focus:outline-none focus:ring-2 ${
                  noteError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                }`}
              />
              {noteError && <p className="text-xs text-red-500 mt-1">{noteError}</p>}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-theme">
            <button type="button" disabled={isSubmitting} onClick={onClose} className={`${btn("secondary")} cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}>
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting || alreadyClosed}
              onClick={handleConfirm}
              className={`${btn("primary")} cursor-pointer`}
            >
              {isSubmitting && <Loader2 size={15} className="animate-spin shrink-0" />}
              {isSubmitting
                ? "Processing..."
                : unresolved.length > 0
                ? `Deliver & Confirm Payment (${formatCurrency(total)})`
                : `Confirm Payment (${formatCurrency(total)})`}
            </button>
          </div>
        </div>
      </ModalShell>

      {removeTarget && (
        <RemoveItemModal
          orderId={removeTarget.orderId}
          itemId={removeTarget.itemId}
          onClose={() => setRemoveTarget(null)}
        />
      )}
    </>
  );
}
