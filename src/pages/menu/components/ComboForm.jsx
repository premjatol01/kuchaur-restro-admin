import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useMenuStore } from "../../../store/menuStore";
import { menuApi } from "../../../api/menu.api";
import Drawer from "../../../components/ui/Drawer";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";
import ImageUploader from "../../../components/ui/ImageUploader";
import SearchInput from "../../../components/ui/SearchInput";
import Button from "../../../components/ui/Button";

const COMBO_NAME_MAX = 120;
const COMBO_DESC_MAX = 1000;
const COMBO_PRICE_MAX = 1000000;

export default function ComboForm({ isOpen, onClose, editCombo }) {
  const { menuItems, categories, addCombo, updateCombo } = useMenuStore();
  const [form, setForm] = useState({
    name: "",
    description: "",
    image: null,
    itemIds: [],
    price: "",
    status: "available",
  });
  const [touched, setTouched] = useState({
    name: false,
    description: false,
    itemIds: false,
    price: false,
  });
  const [saving, setSaving] = useState(false);
  const [itemSearch, setItemSearch] = useState("");

  useEffect(() => {
    if (editCombo) {
      setForm({
        name: editCombo.name || "",
        description: editCombo.description || "",
        image: editCombo.image || editCombo.imageUrl || null,
        itemIds: editCombo.itemIds || [],
        price: editCombo.price !== undefined ? editCombo.price.toString() : "",
        status: editCombo.status || "available",
      });
    } else {
      setForm({ name: "", description: "", image: null, itemIds: [], price: "", status: "available" });
    }
    setTouched({ name: false, description: false, itemIds: false, price: false });
    setItemSearch("");
  }, [editCombo, isOpen]);

  const originalTotal = useMemo(() => {
    return form.itemIds.reduce((sum, id) => {
      const item = menuItems.find((i) => i.id === id);
      return sum + (item?.price || 0);
    }, 0);
  }, [form.itemIds, menuItems]);

  const savings = originalTotal - (Number(form.price) || 0);

  const getCategoryName = (catId) => categories.find((c) => c.id === catId)?.name || "";

  // Search by item name, description or category name.
  // Selections are kept in form.itemIds, so they are not lost while filtering.
  const visibleItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter((item) => {
      const categoryName = categories.find((c) => c.id === item.categoryId)?.name || "";
      return (
        item.name.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        categoryName.toLowerCase().includes(q)
      );
    });
  }, [menuItems, categories, itemSearch]);

  const toggleItem = (itemId) => {
    setTouched((prev) => ({ ...prev, itemIds: true }));
    setForm((prev) => ({
      ...prev,
      itemIds: prev.itemIds.includes(itemId)
        ? prev.itemIds.filter((id) => id !== itemId)
        : [...prev.itemIds, itemId],
    }));
  };

  const validateFields = (nextForm = form) => {
    const errs = {};
    const trimmedName = nextForm.name.trim();
    if (!trimmedName) {
      errs.name = nextForm.name.length > 0 ? "Combo name cannot contain only spaces" : "Combo name is required";
    } else if (trimmedName.length < 2) {
      errs.name = "Combo name must be at least 2 characters";
    } else if (nextForm.name.length > COMBO_NAME_MAX) {
      errs.name = `Combo name cannot exceed ${COMBO_NAME_MAX} characters`;
    }

    if (nextForm.description.length > COMBO_DESC_MAX) {
      errs.description = `Description cannot exceed ${COMBO_DESC_MAX} characters`;
    } else if (nextForm.description.length > 0 && nextForm.description.trim().length === 0) {
      errs.description = "Description cannot contain only spaces";
    }

    if (nextForm.itemIds.length === 0) {
      errs.itemIds = "Select at least one menu item";
    }

    const rawPrice = String(nextForm.price ?? "").trim();
    const numPrice = Number(rawPrice);
    if (!rawPrice || Number.isNaN(numPrice) || numPrice <= 0) {
      errs.price = "Combo price must be greater than ₹0";
    } else if (numPrice > COMBO_PRICE_MAX) {
      errs.price = `Combo price cannot exceed ₹${COMBO_PRICE_MAX.toLocaleString("en-IN")}`;
    }

    return errs;
  };

  const liveErrors = validateFields(form);
  const nameError = touched.name ? liveErrors.name : "";
  const descriptionError = touched.description ? liveErrors.description : "";
  const itemIdsError = touched.itemIds ? liveErrors.itemIds : "";
  const priceError = touched.price ? liveErrors.price : "";

  const handleSubmit = async () => {
    setTouched({ name: true, description: true, itemIds: true, price: true });
    const errs = validateFields(form);
    const firstErr = errs.name || errs.description || errs.itemIds || errs.price;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setSaving(true);
    try {
      let imageUrl = form.image;
      if (form.image instanceof File) {
        const uploadRes = await menuApi.uploadImage(form.image);
        imageUrl = uploadRes.data?.data?.url || uploadRes.data?.url || imageUrl;
      }

      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        image: imageUrl,
      };

      if (editCombo) {
        await updateCombo(editCombo.id, payload);
        toast.success("Combo updated successfully.");
      } else {
        await addCombo(payload);
        toast.success("Combo created successfully.");
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save combo");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={editCombo ? "Edit Combo" : "Create Combo"} size="lg">
      <div className="space-y-6">
        <div className="space-y-4">
          <div className="pb-2 border-b border-theme-faded">
            <h3 className="text-sm font-semibold text-theme">Combo details</h3>
          </div>
          <div className="space-y-4">
            <Input
              label="Combo Name"
              required
              maxLength={COMBO_NAME_MAX}
              showCount
              placeholder="e.g., Burger Combo"
              value={form.name}
              onChange={(e) => {
                setTouched((prev) => ({ ...prev, name: true }));
                setForm({ ...form, name: e.target.value.slice(0, COMBO_NAME_MAX) });
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
              error={nameError}
            />
            <Textarea
              label="Description"
              maxLength={COMBO_DESC_MAX}
              placeholder="Describe this combo..."
              value={form.description}
              onChange={(e) => {
                setTouched((prev) => ({ ...prev, description: true }));
                setForm({ ...form, description: e.target.value.slice(0, COMBO_DESC_MAX) });
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
              error={descriptionError}
              rows={3}
            />
          </div>
        </div>

        <div className="pt-5 border-t border-theme space-y-3">
          <h3 className="text-sm font-semibold text-theme">Combo image (optional)</h3>
          <ImageUploader
            value={form.image}
            onChange={(img) => setForm({ ...form, image: img })}
          />
        </div>

        <div className="pt-5 border-t border-theme space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-theme">Select menu items</h3>
            <span className="text-xs font-mono-tabular text-secondary">{form.itemIds.length} selected</span>
          </div>
          {menuItems.length > 0 && (
            <SearchInput
              value={itemSearch}
              onChange={setItemSearch}
              placeholder="Search items by name or category..."
              maxLength={60}
              showCount
            />
          )}
          <div
            className={`divide-y divide-theme-faded max-h-60 overflow-y-auto border rounded-xl overflow-hidden ${
              itemIdsError ? "border-red-400" : "border-theme"
            }`}
          >
            {menuItems.length === 0 ? (
              <p className="text-sm text-secondary p-4">No menu items available. Create menu items first.</p>
            ) : visibleItems.length === 0 ? (
              <p className="text-sm text-secondary p-4">No items match &ldquo;{itemSearch.trim()}&rdquo;.</p>
            ) : (
              visibleItems.map((item) => {
                const isSelected = form.itemIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                      isSelected ? "bg-primary-light/20" : "hover:bg-surface-raised/60"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleItem(item.id)}
                      className="w-4 h-4 text-primary rounded shrink-0"
                      style={{ accentColor: "var(--color-primary)" }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-theme truncate">{item.name}</p>
                      {getCategoryName(item.categoryId) && (
                        <p className="text-xs text-secondary truncate">{getCategoryName(item.categoryId)}</p>
                      )}
                    </div>
                    <span className="text-sm font-mono-tabular text-secondary shrink-0">₹{item.price}</span>
                  </label>
                );
              })
            )}
          </div>
          {itemIdsError && <p className="text-xs text-red-500 mt-1">{itemIdsError}</p>}
        </div>

        {form.itemIds.length > 0 && (
          <div className="pt-5 border-t border-theme space-y-2.5">
            <h3 className="text-sm font-semibold text-theme">Selected items summary</h3>
            <div className="divide-y divide-theme-faded text-sm">
              {form.itemIds.map((id) => {
                const item = menuItems.find((i) => i.id === id);
                if (!item) return null;
                return (
                  <div key={id} className="py-1.5 flex justify-between gap-2">
                    <span className="text-theme truncate">{item.name}</span>
                    <span className="font-mono-tabular text-secondary shrink-0">₹{item.price}</span>
                  </div>
                );
              })}
              <div className="pt-2.5 mt-1 border-t border-theme flex justify-between font-medium">
                <span className="text-theme">Original total</span>
                <span className="font-mono-tabular text-theme">₹{originalTotal}</span>
              </div>
            </div>
          </div>
        )}

        <div className="pt-5 border-t border-theme space-y-4">
          <h3 className="text-sm font-semibold text-theme">Combo pricing &amp; status</h3>
          <div className="space-y-3">
            <Input
              label="Combo Price"
              required
              type="number"
              min="1"
              max={COMBO_PRICE_MAX}
              placeholder="399"
              value={form.price}
              onChange={(e) => {
                setTouched((prev) => ({ ...prev, price: true }));
                setForm({ ...form, price: e.target.value });
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, price: true }))}
              error={priceError}
            />
            {form.price && originalTotal > 0 && !priceError && (
              <div className={`text-xs font-medium ${savings > 0 ? "text-emerald-600" : "text-secondary"}`}>
                {savings > 0 ? `Customer saves ₹${savings}` : originalTotal - Number(form.price) < 0 ? "Price is higher than original total" : "No savings"}
              </div>
            )}
          </div>

          <div className="pt-2">
            <label className="block text-xs font-medium text-secondary mb-2">Availability status</label>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={form.status === "available"}
                  onChange={() => setForm({ ...form, status: "available" })}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Available</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  checked={form.status === "unavailable"}
                  onChange={() => setForm({ ...form, status: "unavailable" })}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Unavailable</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-theme">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button className="flex-1" onClick={handleSubmit} loading={saving}>{editCombo ? "Save Changes" : "Create Combo"}</Button>
        </div>
      </div>
    </Drawer>
  );
}
