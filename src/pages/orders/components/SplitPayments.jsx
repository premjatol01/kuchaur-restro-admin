import { Plus, Trash2 } from "lucide-react";
import { FIELD } from "../constants";
import { formatCurrency } from "../utils/orderUtils";
import { round2 } from "../utils/billing";
import { ORDER_FIELD_LIMITS } from "../utils/orderValidation";

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "online", label: "Online" },
  { value: "other", label: "Other" },
];
const MAX_ROWS = 5;

export const newSplit = () => [
  { method: "cash", amount: "", ref: "" },
  { method: "upi", amount: "", ref: "" },
];

const amountOf = (row) => round2(parseFloat(row.amount) || 0);

/** Empty text when the rows add up to the bill. */
export function splitError(rows, total) {
  if (rows.some((row) => !(amountOf(row) > 0))) return "Enter an amount for each payment.";
  const left = round2(total - rows.reduce((sum, row) => sum + amountOf(row), 0));
  if (left > 0) return `${formatCurrency(left)} still to add.`;
  if (left < 0) return `${formatCurrency(-left)} more than the bill.`;
  return "";
}

export const splitPayload = (rows) =>
  rows.map((row) => ({ method: row.method, amount: amountOf(row), ref: row.ref.trim() || undefined }));

/** Part cash, part UPI and so on. The rows must add up to the bill. */
export default function SplitPayments({ rows, onChange, total }) {
  const update = (index, patch) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    // With two rows the other one fills in the rest by itself
    if (patch.amount !== undefined && rows.length === 2) {
      const other = index === 0 ? 1 : 0;
      const rest = round2(total - amountOf(next[index]));
      next[other] = { ...next[other], amount: rest > 0 ? String(rest) : "" };
    }
    onChange(next);
  };
  const error = splitError(rows, total);

  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            aria-label={`Payment ${i + 1} method`}
            value={row.method}
            onChange={(e) => update(i, { method: e.target.value })}
            className={`${FIELD} sm:w-28`}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <input
            aria-label={`Payment ${i + 1} amount`}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Amount ₹"
            value={row.amount}
            onChange={(e) => update(i, { amount: e.target.value })}
            className={`${FIELD} flex-1 sm:w-32 font-mono-tabular`}
          />
          <input
            aria-label={`Payment ${i + 1} reference`}
            placeholder="Reference (optional)"
            maxLength={ORDER_FIELD_LIMITS.PAYMENT_REF}
            value={row.ref}
            onChange={(e) => update(i, { ref: e.target.value })}
            className={`${FIELD} flex-1`}
          />
          {rows.length > 2 && (
            <button
              type="button"
              aria-label={`Remove payment ${i + 1}`}
              onClick={() => onChange(rows.filter((_, r) => r !== i))}
              className="p-2 rounded-lg text-secondary hover:text-red-600 cursor-pointer"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ))}
      <div className="flex items-center justify-between gap-2 text-xs">
        {rows.length < MAX_ROWS ? (
          <button
            type="button"
            onClick={() => onChange([...rows, { method: "card", amount: "", ref: "" }])}
            className="inline-flex items-center gap-1 text-primary font-medium cursor-pointer py-1"
          >
            <Plus size={14} /> Add payment
          </button>
        ) : <span />}
        <span className={error ? "text-amber-700 dark:text-amber-400" : "text-emerald-600"} role="status">
          {error || "Adds up to the bill."}
        </span>
      </div>
    </div>
  );
}
