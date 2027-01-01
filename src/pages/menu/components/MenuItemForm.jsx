import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { useMenuStore } from "../../../store/menuStore";
import { menuApi } from "../../../api/menu.api";
import { useAsyncAction } from "../../../utils/useAsyncAction";
import Drawer from "../../../components/ui/Drawer";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";
import ReactSelect from "react-select";
import ImageUploader from "../../../components/ui/ImageUploader";
import Button from "../../../components/ui/Button";

export default function MenuItemForm({ isOpen, onClose, editItem }) {
  const { categories, addMenuItem, updateMenuItem, addCategory } = useMenuStore();
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [newCategoryError, setNewCategoryError] = useState("");
  const { isBusy, run } = useAsyncAction();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      name: "",
      categoryId: "",
      description: "",
      price: "",
      hasVariants: false,
      portion1Name: "Quarter",
      portion1Price: "",
      portion2Name: "Medium",
      portion2Price: "",
      portion3Name: "Large",
      portion3Price: "",
      quarterPrice: "",
      halfPrice: "",
      fullPrice: "",
      image: null,
      isPopular: false,
      status: "available",
    },
  });

  const categoryId = watch("categoryId");
  const isPopular = watch("isPopular");
  const status = watch("status");
  const image = watch("image");
  const hasVariants = watch("hasVariants");
  const watchedName = watch("name") || "";
  const watchedDescription = watch("description") || "";
  const watchedP1Name = watch("portion1Name") || "";
  const watchedP2Name = watch("portion2Name") || "";
  const watchedP3Name = watch("portion3Name") || "";
  const watchedP1Price = watch("portion1Price") || "";
  const watchedP2Price = watch("portion2Price") || "";
  const watchedP3Price = watch("portion3Price") || "";

  useEffect(() => {
    if (editItem && isOpen) {
      const vList = editItem.variants || [];
      const v1 = vList[0];
      const v2 = vList[1];
      const v3 = vList[2];

      const qVar = vList.find((v) => /quarter|small/i.test(v.name));
      const hVar = vList.find((v) => /half|medium/i.test(v.name));
      const fVar = vList.find((v) => /full|large/i.test(v.name));

      reset({
        name: editItem.name || "",
        categoryId: editItem.categoryId?._id || editItem.categoryId || "",
        description: editItem.description || "",
        price: editItem.price !== undefined ? editItem.price.toString() : "",
        hasVariants: Boolean(editItem.hasVariants),
        portion1Name: v1?.name || (qVar ? qVar.name : "Quarter"),
        portion1Price: v1?.price !== undefined ? v1.price.toString() : (qVar ? qVar.price.toString() : ""),
        portion2Name: v2?.name || (hVar ? hVar.name : "Medium"),
        portion2Price: v2?.price !== undefined ? v2.price.toString() : (hVar ? hVar.price.toString() : ""),
        portion3Name: v3?.name || (fVar ? fVar.name : "Large"),
        portion3Price: v3?.price !== undefined ? v3.price.toString() : (fVar ? fVar.price.toString() : ""),
        quarterPrice: qVar ? qVar.price.toString() : "",
        halfPrice: hVar ? hVar.price.toString() : "",
        fullPrice: fVar ? fVar.price.toString() : "",
        image: editItem.image || editItem.imageUrl || null,
        isPopular: !!editItem.isPopular,
        status: editItem.status || "available",
      });
    } else if (isOpen) {
      reset({
        name: "",
        categoryId: "",
        description: "",
        price: "",
        hasVariants: false,
        portion1Name: "Quarter",
        portion1Price: "",
        portion2Name: "Medium",
        portion2Price: "",
        portion3Name: "Large",
        portion3Price: "",
        quarterPrice: "",
        halfPrice: "",
        fullPrice: "",
        image: null,
        isPopular: false,
        status: "available",
      });
    }
    setShowNewCategory(false);
    setNewCategory("");
    setNewCategoryError("");
  }, [editItem, isOpen, reset]);

  const handleCreateCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) {
      setNewCategoryError("Category name is required");
      return;
    }
    if (trimmed.length < 2) {
      setNewCategoryError("Must be at least 2 characters");
      return;
    }
    if (trimmed.length > 100) {
      setNewCategoryError("Cannot exceed 100 characters");
      return;
    }
    if (categories.some((c) => c.name?.trim().toLowerCase() === trimmed.toLowerCase())) {
      setNewCategoryError("Category already exists");
      return;
    }
    return run("addCategory", async () => {
      try {
        const created = await addCategory({ name: trimmed, description: "", status: "active" });
        setValue("categoryId", created.id, { shouldValidate: true });
        setNewCategory("");
        setNewCategoryError("");
        setShowNewCategory(false);
        toast.success("Category created successfully.");
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to create category");
      }
    });
  };

  const onSubmit = async (data) => {
    try {
      let imageUrl = data.image;
      if (data.image instanceof File) {
        const uploadRes = await menuApi.uploadImage(data.image);
        imageUrl = uploadRes.data?.data?.url || uploadRes.data?.url || imageUrl;
      }

      const variants = [];
      if (data.hasVariants) {
        const p1Name = (data.portion1Name || "Quarter").trim();
        const p2Name = (data.portion2Name || "Medium").trim();
        const p3Name = (data.portion3Name || "Large").trim();

        const p1Val = data.portion1Price || data.quarterPrice;
        const p2Val = data.portion2Price || data.halfPrice;
        const p3Val = data.portion3Price || data.fullPrice;

        if (p1Val && Number(p1Val) > 0) {
          variants.push({ name: p1Name, price: Number(p1Val), status: "available" });
        }
        if (p2Val && Number(p2Val) > 0) {
          variants.push({ name: p2Name, price: Number(p2Val), status: "available" });
        }
        if (p3Val && Number(p3Val) > 0) {
          variants.push({ name: p3Name, price: Number(p3Val), status: "available", isDefault: true });
        }

        if (variants.length === 0) {
          toast.error("Please provide a price for at least one portion size (Quarter, Medium, or Large).");
          return;
        }
      }

      const basePrice = data.hasVariants
        ? variants.find((v) => v.isDefault)?.price || variants[variants.length - 1]?.price || variants[0]?.price || Number(data.price) || 0
        : Number(data.price);

      const payload = {
        name: data.name,
        categoryId: data.categoryId || undefined,
        description: data.description,
        price: basePrice,
        hasVariants: Boolean(data.hasVariants),
        variants: data.hasVariants ? variants : [],
        image: imageUrl,
        isPopular: Boolean(data.isPopular),
        status: data.status,
      };

      if (editItem) {
        await updateMenuItem(editItem.id, payload);
        toast.success("Menu item updated successfully.");
      } else {
        await addMenuItem(payload);
        toast.success("Menu item added successfully.");
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save item");
    }
  };

  const categoryOptions = [
    ...categories.map((c) => ({ value: c.id, label: c.name })),
    { value: "__new__", label: "+ Create New Category" },
  ];

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={editItem ? "Edit Menu Item" : "Add Menu Item"} size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <div className="pb-2 border-b border-theme-faded">
            <h3 className="text-sm font-semibold text-theme">Basic information</h3>
          </div>
          <div className="space-y-4">
            <Input
              label="Item Name"
              required
              maxLength={100}
              showCount
              count={watchedName.length}
              placeholder="Enter item name"
              {...register("name", {
                required: "Item name is required",
                validate: (val) => {
                  const trimmed = (val || "").trim();
                  if (!trimmed) return "Item name cannot contain only spaces";
                  if (trimmed.length < 2) return "Item name must be at least 2 characters";
                  if (val.length > 100) return "Item name cannot exceed 100 characters";
                  return true;
                },
              })}
              error={errors.name?.message}
            />
            <div>
              <label className="block text-sm font-medium text-theme mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <Controller
                name="categoryId"
                control={control}
                rules={{ required: "Category is required" }}
                render={({ field }) => (
                  <ReactSelect
                    placeholder="Select category..."
                    menuPortalTarget={document.body}
                    styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                    value={categoryOptions.find((opt) => opt.value === field.value) || null}
                    onChange={(opt) => {
                      if (opt?.value === "__new__") {
                        setShowNewCategory(true);
                      } else {
                        setShowNewCategory(false);
                        field.onChange(opt?.value || "");
                      }
                    }}
                    options={categoryOptions}
                    className="text-sm"
                    classNamePrefix="select"
                  />
                )}
              />
              {errors.categoryId && <p className="mt-1 text-xs text-red-500">{errors.categoryId.message}</p>}

              {showNewCategory && (
                <div className="mt-2 flex items-start gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="New category name"
                      maxLength={100}
                      showCount
                      value={newCategory}
                      onChange={(e) => {
                        const val = e.target.value.slice(0, 100);
                        setNewCategory(val);
                        const trimmed = val.trim();
                        if (!trimmed && val.length > 0) {
                          setNewCategoryError("Cannot contain only spaces");
                        } else if (trimmed.length === 1) {
                          setNewCategoryError("Must be at least 2 characters");
                        } else if (categories.some((c) => c.name?.trim().toLowerCase() === trimmed.toLowerCase())) {
                          setNewCategoryError("Category already exists");
                        } else {
                          setNewCategoryError("");
                        }
                      }}
                      error={newCategoryError}
                    />
                  </div>
                  <Button type="button" size="sm" loading={isBusy("addCategory")} onClick={handleCreateCategory} className="mt-6">Add</Button>
                </div>
              )}
            </div>

            <Textarea
              label="Description"
              maxLength={1000}
              count={watchedDescription.length}
              placeholder="Describe this menu item..."
              {...register("description", {
                maxLength: { value: 1000, message: "Description cannot exceed 1,000 characters" },
                validate: (val) => {
                  if (val && val.length > 0 && val.trim().length === 0) {
                    return "Description cannot contain only spaces";
                  }
                  return true;
                },
              })}
              error={errors.description?.message}
              rows={3}
            />

            {/* Portion Sizes / Variants Toggle */}
            <div className="pt-2 border-t border-theme-faded">
              <label className="flex items-start gap-2.5 py-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register("hasVariants")}
                  className="mt-0.5 w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <div>
                  <p className="text-sm font-medium text-theme">Enable portion sizes (Quarter, Medium &amp; Large)</p>
                  <p className="text-xs text-secondary mt-0.5">Set split prices for Quarter, Medium/Half, and Large/Full portion sizes.</p>
                </div>
              </label>
            </div>

            {hasVariants ? (
              <div className="pt-3 border-t border-theme-faded space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="text-xs font-semibold text-theme">Portion price split</p>
                  <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                    <span className="text-secondary">Presets:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setValue("portion1Name", "Quarter");
                        setValue("portion2Name", "Medium");
                        setValue("portion3Name", "Large");
                      }}
                      className="px-2.5 py-1 rounded-md bg-surface-raised border border-theme hover:border-primary text-theme font-medium text-[11px] cursor-pointer transition-colors"
                    >
                      Quarter / Medium / Large
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setValue("portion1Name", "Quarter");
                        setValue("portion2Name", "Half");
                        setValue("portion3Name", "Full");
                      }}
                      className="px-2.5 py-1 rounded-md bg-surface-raised border border-theme hover:border-primary text-theme font-medium text-[11px] cursor-pointer transition-colors"
                    >
                      Quarter / Half / Full
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setValue("portion1Name", "Small");
                        setValue("portion2Name", "Medium");
                        setValue("portion3Name", "Large");
                      }}
                      className="px-2.5 py-1 rounded-md bg-surface-raised border border-theme hover:border-primary text-theme font-medium text-[11px] cursor-pointer transition-colors"
                    >
                      Small / Med / Large
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2 pb-3 sm:pb-0 border-b sm:border-b-0 border-theme-faded">
                    <label className="text-xs font-medium text-secondary block">Portion 1</label>
                    <Input
                      label="Name"
                      maxLength={50}
                      showCount
                      count={watchedP1Name.length}
                      placeholder="e.g. Quarter"
                      {...register("portion1Name", {
                        maxLength: { value: 50, message: "Max 50 chars" },
                        validate: (val) => {
                          if (watchedP1Price && Number(watchedP1Price) > 0 && !(val || "").trim()) {
                            return "Portion name is required";
                          }
                          return true;
                        },
                      })}
                      error={errors.portion1Name?.message}
                    />
                    <Input
                      label="Price (₹)"
                      type="number"
                      min="1"
                      max="1000000"
                      placeholder="e.g. 99"
                      {...register("portion1Price", {
                        validate: (val) => {
                          if (!val) return true;
                          const num = Number(val);
                          if (Number.isNaN(num) || num <= 0) return "Must be > 0";
                          if (num > 1000000) return "Max ₹1,000,000";
                          return true;
                        },
                      })}
                      error={errors.portion1Price?.message}
                    />
                  </div>

                  <div className="space-y-2 pb-3 sm:pb-0 border-b sm:border-b-0 border-theme-faded">
                    <label className="text-xs font-medium text-secondary block">Portion 2</label>
                    <Input
                      label="Name"
                      maxLength={50}
                      showCount
                      count={watchedP2Name.length}
                      placeholder="e.g. Medium"
                      {...register("portion2Name", {
                        maxLength: { value: 50, message: "Max 50 chars" },
                        validate: (val) => {
                          if (watchedP2Price && Number(watchedP2Price) > 0 && !(val || "").trim()) {
                            return "Portion name is required";
                          }
                          return true;
                        },
                      })}
                      error={errors.portion2Name?.message}
                    />
                    <Input
                      label="Price (₹)"
                      type="number"
                      min="1"
                      max="1000000"
                      placeholder="e.g. 179"
                      {...register("portion2Price", {
                        validate: (val) => {
                          if (!val) return true;
                          const num = Number(val);
                          if (Number.isNaN(num) || num <= 0) return "Must be > 0";
                          if (num > 1000000) return "Max ₹1,000,000";
                          return true;
                        },
                      })}
                      error={errors.portion2Price?.message}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-primary block">Portion 3</label>
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-primary/10 text-primary">Default</span>
                    </div>
                    <Input
                      label="Name"
                      maxLength={50}
                      showCount
                      count={watchedP3Name.length}
                      placeholder="e.g. Large"
                      {...register("portion3Name", {
                        maxLength: { value: 50, message: "Max 50 chars" },
                        validate: (val) => {
                          if (watchedP3Price && Number(watchedP3Price) > 0 && !(val || "").trim()) {
                            return "Portion name is required";
                          }
                          return true;
                        },
                      })}
                      error={errors.portion3Name?.message}
                    />
                    <Input
                      label="Price (₹)"
                      type="number"
                      min="1"
                      max="1000000"
                      placeholder="e.g. 299"
                      {...register("portion3Price", {
                        validate: (val) => {
                          if (!val) return true;
                          const num = Number(val);
                          if (Number.isNaN(num) || num <= 0) return "Must be > 0";
                          if (num > 1000000) return "Max ₹1,000,000";
                          return true;
                        },
                      })}
                      error={errors.portion3Price?.message}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-secondary">
                  Provide a price for at least one portion size. The default portion serves as the base starting price.
                </p>
              </div>
            ) : (
              <Input
                label="Price"
                required={!hasVariants}
                type="number"
                min="1"
                max="1000000"
                placeholder="299"
                {...register("price", {
                  validate: (val) => {
                    if (!hasVariants) {
                      if (!val || Number(val) <= 0) return "Price must be greater than 0";
                      if (Number(val) > 1000000) return "Price cannot exceed ₹1,000,000";
                    }
                    return true;
                  },
                })}
                error={errors.price?.message}
              />
            )}
          </div>
        </div>

        <div className="pt-5 border-t border-theme space-y-3">
          <h3 className="text-sm font-semibold text-theme">Item image (optional)</h3>
          <Controller
            name="image"
            control={control}
            render={({ field }) => (
              <ImageUploader
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        <div className="pt-5 border-t border-theme space-y-4">
          <h3 className="text-sm font-semibold text-theme">Visibility &amp; status</h3>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("isPopular")}
              className="mt-0.5 w-4 h-4"
              style={{ accentColor: "var(--color-primary)" }}
            />
            <div>
              <p className="text-sm font-medium text-theme flex items-center gap-1.5">
                <Star size={14} className="text-amber-500" fill="currentColor" /> Mark as popular
              </p>
              <p className="text-xs text-secondary mt-0.5">Popular items are featured in the menu section of your restaurant website.</p>
            </div>
          </label>

          <div className="pt-2">
            <label className="block text-xs font-medium text-secondary mb-2">Availability status</label>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="available"
                  {...register("status")}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Available</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="unavailable"
                  {...register("status")}
                  className="w-4 h-4 text-primary"
                  style={{ accentColor: "var(--color-primary)" }}
                />
                <span className="text-sm text-theme">Unavailable</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-theme">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" loading={isSubmitting}>
            {editItem ? "Save Changes" : "Save Item"}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}