import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useMenuStore } from "../../../store/menuStore";
import { menuApi } from "../../../api/menu.api";
import Drawer from "../../../components/ui/Drawer";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";
import ImageUploader from "../../../components/ui/ImageUploader";
import Button from "../../../components/ui/Button";

const CATEGORY_NAME_MAX = 100;
const CATEGORY_DESC_MAX = 500;

export default function CategoryForm({ isOpen, onClose, editCategory }) {
  const { categories, addCategory, updateCategory } = useMenuStore();
  const [form, setForm] = useState({ name: "", description: "", image: null, status: "active", isTopCategory: false });
  const [touched, setTouched] = useState({ name: false, description: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editCategory) {
      setForm({
        name: editCategory.name || "",
        description: editCategory.description || "",
        image: editCategory.image || editCategory.imageUrl || null,
        status: editCategory.status || "active",
        isTopCategory: Boolean(editCategory.isTopCategory),
      });
    } else {
      setForm({ name: "", description: "", image: null, status: "active", isTopCategory: false });
    }
    setTouched({ name: false, description: false });
  }, [editCategory, isOpen]);

  const validateFields = (nextForm = form) => {
    const errs = {};
    const trimmedName = nextForm.name.trim();
    if (!trimmedName) {
      errs.name = nextForm.name.length > 0 ? "Category name cannot contain only spaces" : "Category name is required";
    } else if (trimmedName.length < 2) {
      errs.name = "Category name must be at least 2 characters";
    } else if (nextForm.name.length > CATEGORY_NAME_MAX) {
      errs.name = `Category name cannot exceed ${CATEGORY_NAME_MAX} characters`;
    } else if (
      categories.some(
        (c) =>
          c.name?.trim().toLowerCase() === trimmedName.toLowerCase() &&
          String(c.id || c._id) !== String(editCategory?.id || editCategory?._id)
      )
    ) {
      errs.name = "A category with this name already exists";
    }

    if (nextForm.description.length > CATEGORY_DESC_MAX) {
      errs.description = `Description cannot exceed ${CATEGORY_DESC_MAX} characters`;
    } else if (nextForm.description.length > 0 && nextForm.description.trim().length === 0) {
      errs.description = "Description cannot contain only spaces";
    }
    return errs;
  };

  const liveErrors = validateFields(form);
  const nameError = touched.name ? liveErrors.name : "";
  const descriptionError = touched.description ? liveErrors.description : "";

  const handleSubmit = async () => {
    setTouched({ name: true, description: true });
    const errs = validateFields(form);
    const firstErr = errs.name || errs.description;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setSaving(true);
    try {
      let imageUrl = form.image;
      if (form.image instanceof File) {
        const uploadRes = await menuApi.uploadImage(form.image);
        imageUrl = uploadRes.data.data.url;
      }

      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        image: imageUrl,
      };

      if (editCategory) {
        await updateCategory(editCategory.id, payload);
        toast.success("Category updated successfully.");
      } else {
        await addCategory(payload);
        toast.success("Category added successfully.");
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={editCategory ? "Edit Category" : "Add Category"} size="sm">
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="pb-2 border-b border-theme-faded">
            <h3 className="text-sm font-semibold text-theme">Category details</h3>
          </div>
          <div className="space-y-4">
            <Input
              label="Category Name"
              required
              maxLength={CATEGORY_NAME_MAX}
              showCount
              placeholder="e.g., Starters"
              value={form.name}
              onChange={(e) => {
                setTouched((prev) => ({ ...prev, name: true }));
                setForm({ ...form, name: e.target.value.slice(0, CATEGORY_NAME_MAX) });
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
              error={nameError}
            />
            <Textarea
              label="Description"
              maxLength={CATEGORY_DESC_MAX}
              placeholder="Brief description of this category..."
              value={form.description}
              onChange={(e) => {
                setTouched((prev) => ({ ...prev, description: true }));
                setForm({ ...form, description: e.target.value.slice(0, CATEGORY_DESC_MAX) });
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
              error={descriptionError}
              rows={3}
            />
          </div>
        </div>

        <div className="pt-5 border-t border-theme space-y-3">
          <h3 className="text-sm font-semibold text-theme">Category image (optional)</h3>
          <ImageUploader
            value={form.image}
            onChange={(img) => setForm({ ...form, image: img })}
          />
        </div>

        <div className="pt-5 border-t border-theme space-y-4">
          <h3 className="text-sm font-semibold text-theme">Visibility &amp; status</h3>

          <div>
            <label className="block text-xs font-medium text-secondary mb-2">Category status</label>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={form.status === "active"}
                  onChange={() => setForm({ ...form, status: "active" })}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Active</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={form.status === "inactive"}
                  onChange={() => setForm({ ...form, status: "inactive" })}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Inactive</span>
              </label>
            </div>
          </div>

          <div className="pt-2 border-t border-theme-faded">
            <label className="flex items-start gap-2.5 py-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isTopCategory}
                onChange={(e) => setForm({ ...form, isTopCategory: e.target.checked })}
                className="mt-0.5 w-4 h-4 rounded text-primary focus:ring-primary border-theme"
                style={{ accentColor: "var(--color-primary)" }}
              />
              <div>
                <span className="text-sm font-medium text-theme flex items-center gap-1.5">
                  <Star size={14} className="fill-amber-400 text-amber-500" /> Feature in Top 5 Categories
                </span>
                <p className="text-xs text-secondary mt-0.5">
                  Display this category in the top 5 featured categories on the customer order portal.
                </p>
              </div>
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-theme">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button className="flex-1" onClick={handleSubmit} loading={saving}>{editCategory ? "Save Changes" : "Save Category"}</Button>
        </div>
      </div>
    </Drawer>
  );
}
