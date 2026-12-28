import { forwardRef } from "react";

const Input = forwardRef(({ label, error, required, hint, maxLength, showCount = false, count, className = "", ...props }, ref) => {
  const currentLength =
    typeof count === "number"
      ? count
      : typeof props.value === "string" || typeof props.value === "number"
      ? String(props.value).length
      : 0;
  const isNearLimit = showCount && maxLength ? currentLength >= Math.floor(maxLength * 0.85) && currentLength < maxLength : false;
  const isAtLimit = showCount && maxLength ? currentLength >= maxLength : false;

  return (
    <div className="flex flex-col gap-1">
      {(label || (showCount && maxLength)) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label className="text-sm font-medium text-theme">
              {label} {required && <span className="text-red-500">*</span>}
            </label>
          ) : (
            <span />
          )}
          {showCount && typeof maxLength === "number" && (
            <span
              className={`text-[11px] font-mono-tabular ${
                error || isAtLimit
                  ? "text-red-500 font-medium"
                  : isNearLimit
                  ? "text-amber-600 font-medium"
                  : "text-muted"
              }`}
            >
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      )}
      <input
        ref={ref}
        maxLength={maxLength}
        className={`w-full px-3 py-2 rounded-lg border text-sm text-theme bg-surface transition-colors placeholder:text-secondary placeholder:opacity-100
          ${error ? "border-red-400 focus:border-red-500" : "border-theme focus:border-[var(--color-primary)]"}
          focus:outline-none focus:ring-2 ${error ? "focus:ring-red-100" : "focus:ring-[var(--color-primary-light)]"}
          disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-secondary">{hint}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
});

export default Input;
