import { forwardRef } from "react";

const Textarea = forwardRef(({ label, error, required, hint, maxLength, count, className = "", ...props }, ref) => {
  const currentLength = typeof count === "number" ? count : (props.value?.length || 0);
  const isNearLimit = maxLength ? currentLength >= Math.floor(maxLength * 0.85) && currentLength < maxLength : false;
  const isAtLimit = maxLength ? currentLength >= maxLength : false;

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-theme">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        maxLength={maxLength}
        className={`w-full px-3 py-2 rounded-lg border text-sm text-theme bg-surface resize-none transition-colors placeholder:text-secondary placeholder:opacity-100
          ${error ? "border-red-400 focus:border-red-500" : "border-theme focus:border-[var(--color-primary)]"}
          focus:outline-none focus:ring-2 ${error ? "focus:ring-red-100" : "focus:ring-[var(--color-primary-light)]"}
          disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
      <div className="flex justify-between items-center gap-2">
        <span>
          {error ? (
            <p className="text-xs text-red-500">{error}</p>
          ) : hint ? (
            <p className="text-xs text-secondary">{hint}</p>
          ) : null}
        </span>
        {maxLength && (
          <span
            className={`text-xs font-mono-tabular ml-auto ${
              isAtLimit ? "text-red-500 font-medium" : isNearLimit ? "text-amber-600 font-medium" : "text-secondary"
            }`}
          >
            {currentLength} / {maxLength}
          </span>
        )}
      </div>
    </div>
  );
});

export default Textarea;
