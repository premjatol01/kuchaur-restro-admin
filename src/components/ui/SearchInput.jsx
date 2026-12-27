import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

export default function SearchInput({ 
  value = "", 
  onChange, 
  placeholder = "Search",
  delay = 300,
  className = ""
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const timerRef = useRef(null);

  // Sync with external value changes (e.g. clear filters)
  useEffect(() => {
    setDisplayValue(value || "");
  }, [value]);

  const handleChange = (e) => {
    const val = e.target.value;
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
    onChange?.("");
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      <input
        type="text"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full h-9 pl-9 pr-8 rounded-lg border border-theme text-sm text-theme bg-surface placeholder:text-secondary placeholder:opacity-100 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)] transition-[border-color,box-shadow] duration-150"
      />
      {displayValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-theme p-0.5 rounded cursor-pointer transition-colors duration-150"
          title="Clear search"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
}
