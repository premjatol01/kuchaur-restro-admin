import { useRef, useState } from "react";
import { Upload, X, Image } from "lucide-react";
import { toast } from "sonner";
import { useProfileStore } from "../../../store/profileStore";
import Button from "../../../components/ui/Button";

const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;

function ImageUploader({ label, hint, value, onUpload, onRemove, aspectClass = "aspect-square", previewClass = "" }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  const validate = (file) => {
    if (!ACCEPTED.includes(file.type)) return "Only JPG, JPEG, PNG, WebP formats are allowed.";
    if (file.size > MAX_SIZE) return "File size must be under 2MB.";
    return null;
  };

  const handleFile = async (file) => {
    const err = validate(file);
    if (err) { toast.error(err); return; }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setUploading(true);
    const result = await onUpload(file);
    setUploading(false);
    if (!result.success) {
      toast.error(result.message);
      setPreview(null);
    } else {
      toast.success(`${label} updated successfully.`);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleRemove = async () => {
    setUploading(true);
    const result = await onRemove();
    setUploading(false);
    setPreview(null);
    if (result.success) toast.success(`${label} removed.`);
    else toast.error(result.message);
  };

  const displaySrc = preview || value;

  return (
    <div className="space-y-3">
      <div
        className={`relative border border-dashed rounded-xl overflow-hidden transition-colors ${dragging ? "border-[var(--color-primary)] bg-primary-light" : "border-theme"} ${aspectClass} ${previewClass}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {displaySrc ? (
          <img src={displaySrc} alt={label} className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-secondary px-3 text-center">
            <Image size={28} strokeWidth={1.5} className="opacity-45" />
            <p className="text-xs">Drag & drop or tap Upload</p>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <svg className="animate-spin w-6 h-6 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading} className="flex-1 sm:flex-none">
          <Upload size={14} strokeWidth={1.5} />
          <span>{displaySrc ? "Replace" : "Upload"}</span>
        </Button>
        {displaySrc && (
          <Button type="button" variant="danger" onClick={handleRemove} disabled={uploading} className="flex-1 sm:flex-none">
            <X size={14} strokeWidth={1.5} />
            <span>Remove</span>
          </Button>
        )}
      </div>
      <p className="text-xs text-secondary">{hint}</p>
      <input ref={inputRef} type="file" accept={ACCEPTED.join(",")} className="hidden" onChange={(e) => { if (e.target.files[0]) handleFile(e.target.files[0]); }} />
    </div>
  );
}

export default function BrandingForm() {
  const { profile, uploadLogo, removeLogo, uploadCover, removeCover } = useProfileStore();

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      <div className="space-y-4">
        <div className="pb-3 border-b border-theme-faded">
          <h3 className="text-base font-medium text-theme">Restaurant Logo</h3>
          <p className="text-xs text-secondary mt-1">Square image recommended. Shown on menus, website, and receipts.</p>
        </div>
        <div className="max-w-xs">
          <ImageUploader
            label="Logo"
            hint="Recommended: Square image, JPG/PNG/WebP, max 2MB"
            value={profile?.logo}
            onUpload={uploadLogo}
            onRemove={removeLogo}
            aspectClass="aspect-square max-w-[160px]"
          />
        </div>
      </div>

      <div className="pt-6 border-t border-theme-faded space-y-4">
        <div className="pb-3 border-b border-theme-faded">
          <h3 className="text-base font-medium text-theme">Cover / Banner Image</h3>
          <p className="text-xs text-secondary mt-1">Wide banner image shown on your restaurant website and profile.</p>
        </div>
        <ImageUploader
          label="Cover Image"
          hint="Recommended: 1200×400px, JPG/PNG/WebP, max 2MB"
          value={profile?.coverImage}
          onUpload={uploadCover}
          onRemove={removeCover}
          aspectClass="aspect-[3/1]"
          previewClass="w-full"
        />
      </div>
    </div>
  );
}