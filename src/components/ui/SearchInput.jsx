import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

export default function SearchInput({
  value = "",
  onChange,
  placeholder = "Search",
  delay = 300,
  className = "",
  maxLength,
  showCount = false,
  error = "",
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const [limitError, setLimitError] = useState("");
  const timerRef = useRef(null);

  // Sync with external value changes (e.g. clear filters)
  useEffect(() => {
    const next = value || "";
    setDisplayValue(next);
    if (!maxLength || next.length < maxLength) {
      setLimitError("");
    }
  }, [value, maxLength]);

  const handleChange = (e) => {
    let val = e.target.value;
    if (typeof maxLength === "number" && maxLength > 0) {
      if (val.length > maxLength) {
        val = val.slice(0, maxLength);
        setLimitError(`Maximum ${maxLength} characters allowed.`);
      } else if (val.length === maxLength) {
        setLimitError(`Maximum ${maxLength} characters reached.`);
      } else {
        setLimitError("");
      }
    }
    setDisplayValue(val);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      onChange?.(val);
    }, delay);
  };

  const handleClear = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setDisplayValue("");
    setLimitError("");
    onChange?.("");
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const activeError = error || limitError;
  const hasCounter = Boolean(showCount && typeof maxLength === "number" && maxLength > 0);
  const count = displayValue.length;
  const isNearOrAtLimit = hasCounter && count >= Math.floor(maxLength * 0.85);

  return (
    <div className={className}>
      <div className="relative">
        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        <input
          type="text"
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          className={`w-full h-9 pl-9 ${
            displayValue && hasCounter ? "pr-20" : displayValue || hasCounter ? "pr-14" : "pr-8"
          } rounded-lg border text-sm text-theme bg-surface placeholder:text-secondary placeholder:opacity-100 focus:outline-none focus:ring-2 transition-[border-color,box-shadow] duration-150 ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-100"
              : limitError
              ? "border-amber-400 focus:border-amber-500 focus:ring-amber-100"
              : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
          }`}
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {hasCounter && count > 0 && (
            <span
              className={`text-[11px] font-mono-tabular pointer-events-none ${
                limitError || count >= maxLength
                  ? "text-amber-600 font-medium"
                  : isNearOrAtLimit
                  ? "text-amber-500"
                  : "text-muted"
              }`}
            >
              {count}/{maxLength}
            </span>
          )}
          {displayValue && (
            <button
              type="button"
              onClick={handleClear}
              className="text-muted hover:text-theme p-0.5 rounded cursor-pointer transition-colors duration-150"
              title="Clear search"
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
      {activeError && (
        <p className={`text-xs mt-1 ${error ? "text-red-500" : "text-amber-600"}`}>
          {activeError}
        </p>
      )}
    </div>
  );
}
