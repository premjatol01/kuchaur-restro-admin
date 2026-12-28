import { useState } from "react";
import { toast } from "sonner";
import Input from "../../../../components/ui/Input";
import Textarea from "../../../../components/ui/Textarea";
import EditorShell from "../shared/EditorShell";

const TITLE_MAX = 80;
const DESC_MAX = 300;

export default function OffersEditor({ section, onSave, onCancel }) {
  const [content, setContent] = useState({
    ...section.content,
    title: section.content?.title || "",
    description: section.content?.description || "",
  });
  const [touched, setTouched] = useState({ title: false, description: false });

  const titleTrimmed = (content.title || "").trim();
  const titleError =
    touched.title || content.title.length > 0
      ? !titleTrimmed
        ? content.title.length > 0
          ? "Section title cannot contain only spaces."
          : "Section title is required."
        : titleTrimmed.length < 2
        ? "Section title must be at least 2 characters."
        : ""
      : "";

  const descError =
    touched.description && content.description.length > 0 && content.description.trim().length === 0
      ? "Description cannot contain only spaces."
      : "";

  const handleSave = () => {
    setTouched({ title: true, description: true });
    if (!titleTrimmed || titleTrimmed.length < 2 || descError) {
      toast.error(titleError || descError || "Please check section fields.");
      return;
    }
    onSave({
      ...content,
      title: titleTrimmed,
      description: content.description.trim(),
    });
  };

  return (
    <EditorShell
      title="Offers Section"
      description="Offers are sourced from your Offers & Promotions"
      onBack={onCancel}
      onSave={handleSave}
    >
      <Input
        label="Section Title"
        required
        maxLength={TITLE_MAX}
        showCount
        value={content.title}
        onChange={(e) => {
          setTouched((prev) => ({ ...prev, title: true }));
          setContent((c) => ({ ...c, title: e.target.value.slice(0, TITLE_MAX) }));
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
        error={titleError}
        placeholder="Special Offers"
      />
      <Textarea
        label="Description"
        maxLength={DESC_MAX}
        value={content.description}
        onChange={(e) => {
          setTouched((prev) => ({ ...prev, description: true }));
          setContent((c) => ({ ...c, description: e.target.value.slice(0, DESC_MAX) }));
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
        error={descError}
        placeholder="Check out our latest deals..."
        rows={3}
      />
    </EditorShell>
  );
}
