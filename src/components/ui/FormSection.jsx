export default function FormSection({ title, description, children }) {
  return (
    <div className="bg-surface rounded-2xl border border-theme p-5 sm:p-6">
      {(title || description) && (
        <div className="mb-5 pb-4 border-b border-theme">
          {title && <h3 className="text-base font-medium text-theme">{title}</h3>}
          {description && <p className="text-xs text-secondary mt-1">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}
