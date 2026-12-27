import { useState } from "react";
import Input from "../../../../components/ui/Input";
import Textarea from "../../../../components/ui/Textarea";
import EditorShell from "../shared/EditorShell";
import FormBlock from "../shared/FormBlock";
import ImageUpload from "../shared/ImageUpload";
import FieldError from "../shared/FieldError";
import { checkboxClass } from "../shared/fieldStyles";

const isValidButtonUrl = (val) => {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

export default function AboutEditor({ section, onSave, onCancel }) {
  const [content, setContent] = useState({
    ...section.content,
    showButton: Boolean(section.content?.showButton),
    buttonText: section.content?.buttonText || "Explore Our Menu",
    buttonUrl: section.content?.buttonUrl || "",
  });
  const [error, setError] = useState("");
  const [buttonError, setButtonError] = useState("");

  const handleSave = () => {
    setError("");
    setButtonError("");

    if (!content.title?.trim()) {
      setError("Enter a section title");
      return;
    }

    if (content.showButton) {
      if (!content.buttonText?.trim()) {
        setButtonError("Enter button text when the button is active");
        return;
      }
      if (!isValidButtonUrl(content.buttonUrl)) {
        setButtonError("Enter a valid URL (https://..., /path, or #section)");
        return;
      }
    }

    onSave({
      ...content,
      title: content.title.trim(),
      description: content.description || "",
      showButton: Boolean(content.showButton),
      buttonText: (content.buttonText || "").trim() || "Explore Our Menu",
      buttonUrl: (content.buttonUrl || "").trim(),
    });
  };

  return (
    <EditorShell
      title="About Section"
      description="Tell visitors your restaurant's story with a horizontal image and optional action button."
      onBack={onCancel}
      onSave={handleSave}
    >
      <div>
        <Input
          label="Title"
          value={content.title || ""}
          onChange={(e) => setContent((c) => ({ ...c, title: e.target.value }))}
          placeholder="About Our Kitchen"
        />
        <FieldError message={error} />
      </div>

      <Textarea
        label="Description"
        value={content.description || ""}
        onChange={(e) => setContent((c) => ({ ...c, description: e.target.value }))}
        placeholder="Restaurant description..."
        rows={4}
      />

      <ImageUpload
        label="About Us image (Horizontal)"
        value={content.imageUrl}
        onChange={(url) => setContent((c) => ({ ...c, imageUrl: url }))}
        hint="Recommended high-resolution landscape 1600 x 1000 px. JPG, PNG or WebP, up to 5 MB"
        aspectClass="aspect-[16/10]"
      />

      <FormBlock
        title="About Action Button"
        description="Optionally display a clickable call-to-action button below your About description."
      >
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(content.showButton)}
              onChange={(e) => {
                setContent((c) => ({ ...c, showButton: e.target.checked }));
                if (buttonError) setButtonError("");
              }}
              className={checkboxClass}
            />
            <span className="text-sm font-medium text-theme">
              Show button on website
            </span>
          </label>

          {content.showButton && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <Input
                label="Button Text"
                value={content.buttonText || ""}
                onChange={(e) => {
                  setContent((c) => ({ ...c, buttonText: e.target.value }));
                  if (buttonError) setButtonError("");
                }}
                placeholder="e.g. Explore Our Menu"
                required
              />
              <Input
                label="Button Link URL"
                value={content.buttonUrl || ""}
                onChange={(e) => {
                  setContent((c) => ({ ...c, buttonUrl: e.target.value }));
                  if (buttonError) setButtonError("");
                }}
                placeholder="https://... or #menu"
                required
              />
            </div>
          )}

          <FieldError message={buttonError} />
        </div>
      </FormBlock>
    </EditorShell>
  );
}
