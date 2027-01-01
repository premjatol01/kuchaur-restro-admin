export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  className = "",
  ...props
}) {
  const base = "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap rounded-lg cursor-pointer transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "h-8 px-3 text-xs", md: "h-9 px-4 text-sm", lg: "h-11 px-5 text-sm", icon: "h-9 w-9 p-0" };
  const variants = {
    primary: "bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-[var(--color-primary-hover)]",
    secondary: "bg-surface border border-theme text-theme hover:bg-surface-raised",
    outline: "bg-surface border border-theme text-theme hover:bg-surface-raised",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "text-secondary hover:text-theme hover:bg-surface-raised",
  };

  const buttonType = props.type || "button";

  return (
    <button
      type={buttonType}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <svg className="animate-spin w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      )}
      {loading && size === "icon" ? null : loading && loadingText ? loadingText : children}
    </button>
  );
}
