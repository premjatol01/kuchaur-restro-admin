import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import FieldCounterLabel from "../components/FieldCounterLabel";
import SplitPayments, { PAYMENT_METHODS, newSplit, splitError, splitPayload } from "../components/SplitPayments";
import { FIELD, btn } from "../constants";
import { billPayments, methodLabel, refundedTotal, round2 } from "../utils/billing";
import { formatCurrency } from "../utils/orderUtils";
import { ORDER_FIELD_LIMITS } from "../utils/orderValidation";
import ModalShell from "./ModalShell";

/** Refund a paid bill, or fix a payment method that was picked by mistake. */
export default function PaidBillModal({ session, mode, onClose }) {
  const isRefund = mode === "refund";
  const refundSession = useOrdersStore((state) => state.refundSession);
  const correctPayment = useOrdersStore((state) => state.correctPayment);
  const left = round2((session.total || 0) - refundedTotal(session));

  const [method, setMethod] = useState(billPayments(session)[0]?.method || "cash");
  const [amount, setAmount] = useState(String(left));
  const [ref, setRef] = useState("");
  const [rows, setRows] = useState(newSplit);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isSplit = !isRefund && method === "split";

  const save = async (event) => {
    event.preventDefault();
    const value = round2(parseFloat(amount) || 0);
    let problem = "";
    if (isRefund && !(value > 0 && value <= left)) problem = `Enter an amount between ₹1 and ${formatCurrency(left)}.`;
    else if (isSplit) problem = splitError(rows, session.total);
    if (!problem && reason.trim().length < 3) problem = "Please write a reason.";
    setError(problem);
    if (problem) return;

    setSaving(true);
    const res = isRefund
      ? await refundSession(session.id, { amount: value, method, reason: reason.trim(), ref: ref.trim() || undefined })
      : await correctPayment(session.id, {
          ...(isSplit ? { payments: splitPayload(rows) } : { paymentMethod: method, paymentRef: ref.trim() || undefined }),
          reason: reason.trim(),
        });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    toast.success(isRefund ? `Refund of ${formatCurrency(value)} recorded.` : "Payment method corrected.");
    onClose();
  };

  return (
    <ModalShell
      title={isRefund ? "Record a refund" : "Correct payment method"}
      subtitle={`${session.billNumber || session.sessionNumber} · ${formatCurrency(session.total)} · ${billPayments(session).map((p) => methodLabel(p.method)).join(" + ")}`}
      onClose={onClose}
    >
      <form onSubmit={save} className="space-y-4">
        {isRefund && (
          <>
            <p className="text-sm text-secondary">
              This records money you give back to the customer. It does not send money by itself.
            </p>
            <label className="block text-sm font-medium text-theme">
              Amount (₹) <span className="text-red-500">*</span>
              <input
                type="number" min="0" max={left} step="0.01" inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`${FIELD} mt-1 font-mono-tabular`}
              />
              <span className="text-xs text-secondary font-normal">Up to {formatCurrency(left)}</span>
            </label>
          </>
        )}

        <label className="block text-sm font-medium text-theme">
          {isRefund ? "Refund by" : "Customer paid by"} <span className="text-red-500">*</span>
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={`${FIELD} mt-1`}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
            {!isRefund && <option value="split">Split payment</option>}
          </select>
        </label>

        {isSplit ? (
          <SplitPayments rows={rows} onChange={setRows} total={session.total} />
        ) : (
          <label className="block text-sm font-medium text-theme">
            Reference (optional)
            <input value={ref} maxLength={ORDER_FIELD_LIMITS.PAYMENT_REF} onChange={(e) => setRef(e.target.value)} className={`${FIELD} mt-1`} />
          </label>
        )}

        <div>
          <FieldCounterLabel htmlFor="paid-bill-reason" label="Reason" required count={reason.length} max={ORDER_FIELD_LIMITS.CANCEL_REASON} />
          <textarea
            id="paid-bill-reason" rows={2}
            maxLength={ORDER_FIELD_LIMITS.CANCEL_REASON}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={FIELD}
          />
        </div>

        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={saving} onClick={onClose} className={`${btn("secondary", "lg")} disabled:opacity-50 disabled:cursor-not-allowed`}>Cancel</button>
          <button type="submit" disabled={saving} className={btn("primary", "lg")}>
            {saving && <Loader2 size={15} className="animate-spin shrink-0" />}
            {saving ? "Saving..." : isRefund ? "Record refund" : "Save"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
