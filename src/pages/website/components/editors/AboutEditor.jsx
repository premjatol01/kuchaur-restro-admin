import { useState } from "react";
import { toast } from "sonner";
import Input from "../../../../components/ui/Input";
import Textarea from "../../../../components/ui/Textarea";
import EditorShell from "../shared/EditorShell";
import FormBlock from "../shared/FormBlock";
import ImageUpload from "../shared/ImageUpload";
import { checkboxClass } from "../shared/fieldStyles";

const LIMITS = {
  title: 80,
  description: 1000,
  buttonText: 40,
  buttonUrl: 300,
};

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
    title: section.content?.title || "",
    description: section.content?.description || "",
    showButton: Boolean(section.content?.showButton),
    buttonText: section.content?.buttonText || "Explore Our Menu",
    buttonUrl: section.content?.buttonUrl || "",
  });
  const [touched, setTouched] = useState({
    title: false,
    description: false,
    buttonText: false,
    buttonUrl: false,
  });

  const validateFields = (data = content) => {
    const errs = {};
    const trimmedTitle = (data.title || "").trim();
    if (!trimmedTitle) {
      errs.title = data.title?.length > 0 ? "Title cannot contain only spaces." : "Enter a section title.";
    } else if (trimmedTitle.length < 2) {
      errs.title = "Title must be at least 2 characters.";
    }

    if (data.description?.length > 0 && data.description.trim().length === 0) {
      errs.description = "Description cannot contain only spaces.";
    }

    if (data.showButton) {
      if (!(data.buttonText || "").trim()) {
        errs.buttonText = "Enter button text when the button is active.";
      }
      if (!isValidButtonUrl(data.buttonUrl)) {
        errs.buttonUrl = "Enter a valid URL (https://..., /path, or #section).";
      }
    }
    return errs;
  };

  const liveErrors = validateFields();
  const titleError = touched.title || content.title.length > 0 ? liveErrors.title : "";
  const descriptionError = touched.description ? liveErrors.description : "";
  const buttonTextError = touched.buttonText ? liveErrors.buttonText : "";
  const buttonUrlError = touched.buttonUrl || (content.showButton && content.buttonUrl.length > 0) ? liveErrors.buttonUrl : "";

  const handleSave = () => {
    setTouched({ title: true, description: true, buttonText: true, buttonUrl: true });
    const errs = validateFields();
    const firstErr = errs.title || errs.description || errs.buttonText || errs.buttonUrl;
    if (firstErr) {
      toast.error(firstErr);
      return;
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
      <Input
        label="Title"
        required
        maxLength={LIMITS.title}
        showCount
        value={content.title}
        onChange={(e) => {
          setTouched((prev) => ({ ...prev, title: true }));
          setContent((c) => ({ ...c, title: e.target.value.slice(0, LIMITS.title) }));
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
        error={titleError}
        placeholder="About Our Kitchen"
      />

      <Textarea
        label="Description"
        maxLength={LIMITS.description}
        value={content.description}
        onChange={(e) => {
          setTouched((prev) => ({ ...prev, description: true }));
          setContent((c) => ({ ...c, description: e.target.value.slice(0, LIMITS.description) }));
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
        error={descriptionError}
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
                maxLength={LIMITS.buttonText}
                showCount
                value={content.buttonText || ""}
                onChange={(e) => {
                  setTouched((prev) => ({ ...prev, buttonText: true }));
                  setContent((c) => ({ ...c, buttonText: e.target.value.slice(0, LIMITS.buttonText) }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, buttonText: true }))}
                error={buttonTextError}
                placeholder="e.g. Explore Our Menu"
                required
              />
              <Input
                label="Button Link URL"
                maxLength={LIMITS.buttonUrl}
                showCount
                value={content.buttonUrl || ""}
                onChange={(e) => {
                  setTouched((prev) => ({ ...prev, buttonUrl: true }));
                  setContent((c) => ({ ...c, buttonUrl: e.target.value.slice(0, LIMITS.buttonUrl) }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, buttonUrl: true }))}
                error={buttonUrlError}
                placeholder="https://... or #menu"
                required
              />
            </div>
          )}
        </div>
      </FormBlock>
    </EditorShell>
  );
}
