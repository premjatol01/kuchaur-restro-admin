/**
 * Reusable label row with required/optional indicator and live character counter.
 */
export default function FieldCounterLabel({
  htmlFor,
  label,
  required = false,
  optional = false,
  count = 0,
  max,
  hasError = false,
}) {
  const isNearLimit = max ? count >= Math.floor(max * 0.85) && count < max : false;
  const isAtOrOverLimit = max ? count >= max : false;

  return (
    <div className="flex items-center justify-between gap-2 mb-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-theme">
        {label}{" "}
        {required && <span className="text-red-500">*</span>}
        {!required && optional && (
          <span className="text-xs font-normal text-secondary">(optional)</span>
        )}
      </label>
      {typeof max === "number" && (
        <span
          className={`text-[11px] font-mono-tabular transition-colors ${
            hasError || isAtOrOverLimit
              ? "text-red-500 font-medium"
              : isNearLimit
              ? "text-amber-600 font-medium"
              : "text-muted"
          }`}
        >
          {count}/{max}
        </span>
      )}
    </div>
  );
}
