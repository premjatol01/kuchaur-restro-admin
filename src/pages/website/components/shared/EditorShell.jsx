import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import Button from "../../../../components/ui/Button";
import { useWebsiteStore } from "../../../../store/websiteStore";

// Common frame for every section editor: back link, loading bar while saving, title, content and Cancel / Save actions.
export default function EditorShell({ title, description, onBack, onSave, saving = false, children }) {
  const storeSaving = useWebsiteStore((state) => state.savingSection);
  const [localSaving, setLocalSaving] = useState(false);

  const isSaving = Boolean(saving || localSaving || storeSaving);

  const handleSaveClick = async () => {
    if (isSaving || !onSave) return;
    setLocalSaving(true);
    try {
      await onSave();
    } finally {
      setLocalSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {isSaving && (
        <div
          role="progressbar"
          aria-label="Saving section changes"
          className="w-full h-1 rounded-full bg-surface-raised overflow-hidden"
        >
          <div className="h-full w-1/3 rounded-full bg-primary animate-loading-bar" />
        </div>
      )}

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isSaving}
          className="p-1.5 mt-0.5 text-secondary hover:text-theme hover:bg-surface-raised rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          title="Back to sections"
          aria-label="Back to sections"
        >
          <ArrowLeft size={18} strokeWidth={1.5} />
        </button>
        <div>
          <h3 className="font-semibold text-theme">{title}</h3>
          {description && <p className="text-xs text-secondary">{description}</p>}
        </div>
      </div>

      <div className="space-y-4">{children}</div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t border-theme">
        <Button variant="secondary" onClick={onBack} disabled={isSaving} className="w-full sm:w-auto">
          Cancel
        </Button>
        <Button onClick={handleSaveClick} loading={isSaving} disabled={isSaving} className="w-full sm:w-auto">
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
