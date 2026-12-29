import { Plus } from "lucide-react";
import Button from "./Button";

export default function EmptyState({ title, description, actionLabel, onAction }) {
  const cleanActionLabel = actionLabel ? String(actionLabel).replace(/^\+\s*/, '') : '';

  return (
    <div className="flex flex-col items-center justify-center py-8 sm:py-10 px-4 text-center">
      <div className="w-12 h-12 rounded-xl bg-surface-raised border border-theme flex items-center justify-center mb-4">
        <Plus size={20} strokeWidth={1.5} className="text-secondary" />
      </div>
      <h3 className="text-base font-medium text-theme mb-1.5">{title}</h3>
      <p className="text-sm text-secondary mb-6 max-w-sm">{description}</p>
      {onAction && (
        <Button onClick={onAction}>
          <Plus size={16} strokeWidth={1.5} /> {cleanActionLabel}
        </Button>
      )}
    </div>
  );
}