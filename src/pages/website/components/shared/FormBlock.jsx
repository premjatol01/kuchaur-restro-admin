// A titled hairline-separated group of fields inside an editor (avoids nested boxes).
export default function FormBlock({ title, description, action, children }) {
  return (
    <section className="pt-5 border-t border-theme space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-theme">{title}</h4>
          {description && <p className="text-xs text-secondary mt-0.5">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
