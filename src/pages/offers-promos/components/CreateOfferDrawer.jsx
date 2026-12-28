import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useOffersStore } from "../../../store/offersStore";
import { useMenuStore } from "../../../store/menuStore";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";
import Select from "../../../components/ui/Select";
import ImageUpload from "../../website/components/shared/ImageUpload";

const OFFER_LIMITS = {
  NAME: 120,
  AMOUNT_MAX: 1000000,
  REPEAT_DAYS_MAX: 365,
  TERMS: 2000,
};

const OFFER_TYPES = [
  { id: "repeat_order", label: "Repeat Order Offer", description: "Reward customers who order again" },
  { id: "order_value", label: "Order Value-Based Offer", description: "Encourage higher order values" },
  { id: "low_traffic", label: "Low-Traffic / Promotional Offer", description: "Promote specific days/items" },
];

const DAYS_OF_WEEK = [
  { value: "Monday", label: "Monday" },
  { value: "Tuesday", label: "Tuesday" },
  { value: "Wednesday", label: "Wednesday" },
  { value: "Thursday", label: "Thursday" },
  { value: "Friday", label: "Friday" },
  { value: "Saturday", label: "Saturday" },
  { value: "Sunday", label: "Sunday" },
];

const toDateInputString = (dateVal) => {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().split("T")[0];
  } catch {
    return "";
  }
};

export default function CreateOfferDrawer({ isOpen, onClose, editOffer }) {
  const { addOffer, updateOffer } = useOffersStore();
  const { menuItems, fetchMenuData } = useMenuStore();

  const [step, setStep] = useState(editOffer ? 2 : 1);
  const [offerType, setOfferType] = useState(editOffer?.type || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState({});

  const [formData, setFormData] = useState({
    name: editOffer?.name || "",
    benefitType: editOffer?.benefit?.type || "percentage",
    benefitValue: editOffer?.benefit?.value !== undefined ? String(editOffer.benefit.value) : "",
    previousOrderAmount: editOffer?.previousOrderAmount !== undefined ? String(editOffer.previousOrderAmount) : "",
    repeatWithinDays: editOffer?.repeatWithinDays !== undefined ? String(editOffer.repeatWithinDays) : "",
    minimumOrderAmount: editOffer?.minimumOrderAmount !== undefined ? String(editOffer.minimumOrderAmount) : "",
    promotionMode: editOffer?.promotionMode || "order_value",
    dayType: editOffer?.dayType || "day_of_week",
    dayOfWeek: editOffer?.dayOfWeek || "Tuesday",
    specificDate: toDateInputString(editOffer?.specificDate),
    menuItemId: editOffer?.menuItemId || "",
    startDate: toDateInputString(editOffer?.validity?.startDate),
    endDate: toDateInputString(editOffer?.validity?.endDate),
    terms: editOffer?.terms || "",
    image: editOffer?.image || "",
    status: editOffer?.status === "inactive" ? "inactive" : "active",
  });

  useEffect(() => {
    if (menuItems.length === 0 && fetchMenuData) {
      fetchMenuData();
    }
  }, [menuItems.length, fetchMenuData]);

  // Sync state if editOffer or drawer open changes
  useEffect(() => {
    if (!isOpen) return;
    setTouched({});
    if (editOffer) {
      setOfferType(editOffer.type || "order_value");
      setStep(2);
      setFormData({
        name: editOffer.name || "",
        benefitType: editOffer.benefit?.type || "percentage",
        benefitValue: editOffer.benefit?.value !== undefined ? String(editOffer.benefit.value) : "",
        previousOrderAmount: editOffer.previousOrderAmount !== undefined ? String(editOffer.previousOrderAmount) : "",
        repeatWithinDays: editOffer.repeatWithinDays !== undefined ? String(editOffer.repeatWithinDays) : "",
        minimumOrderAmount: editOffer.minimumOrderAmount !== undefined ? String(editOffer.minimumOrderAmount) : "",
        promotionMode: editOffer.promotionMode || "order_value",
        dayType: editOffer.dayType || "day_of_week",
        dayOfWeek: editOffer.dayOfWeek || "Tuesday",
        specificDate: toDateInputString(editOffer.specificDate),
        menuItemId: editOffer.menuItemId || "",
        startDate: toDateInputString(editOffer.validity?.startDate),
        endDate: toDateInputString(editOffer.validity?.endDate),
        terms: editOffer.terms || "",
        image: editOffer.image || "",
        status: editOffer.status === "inactive" ? "inactive" : "active",
      });
    } else {
      setOfferType("");
      setStep(1);
      setFormData({
        name: "",
        benefitType: "percentage",
        benefitValue: "",
        previousOrderAmount: "",
        repeatWithinDays: "",
        minimumOrderAmount: "",
        promotionMode: "order_value",
        dayType: "day_of_week",
        dayOfWeek: "Tuesday",
        specificDate: "",
        menuItemId: "",
        startDate: "",
        endDate: "",
        terms: "",
        image: "",
        status: "active",
      });
    }
  }, [editOffer, isOpen]);

  const menuItemOptions = menuItems.map((item) => ({ value: item.id, label: item.name }));

  const handleChange = (field, value) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const validateFields = (data = formData) => {
    const errs = {};

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      errs.name = data.name.length > 0 ? "Offer name cannot contain only spaces." : "Offer name is required.";
    } else if (trimmedName.length < 2) {
      errs.name = "Offer name must be at least 2 characters.";
    } else if (data.name.length > OFFER_LIMITS.NAME) {
      errs.name = `Offer name cannot exceed ${OFFER_LIMITS.NAME} characters.`;
    }

    const discountVal = parseFloat(data.benefitValue);
    if (String(data.benefitValue).trim() === "" || isNaN(discountVal) || discountVal <= 0) {
      errs.benefitValue = "Discount value must be greater than 0.";
    } else if (data.benefitType === "percentage" && (discountVal < 1 || discountVal > 100)) {
      errs.benefitValue = "Percentage discount must be between 1% and 100%.";
    } else if (data.benefitType === "flat" && discountVal > OFFER_LIMITS.AMOUNT_MAX) {
      errs.benefitValue = `Flat discount cannot exceed ₹${OFFER_LIMITS.AMOUNT_MAX.toLocaleString("en-IN")}.`;
    }

    if (offerType === "repeat_order") {
      const prevOrder = parseFloat(data.previousOrderAmount);
      if (String(data.previousOrderAmount).trim() === "" || isNaN(prevOrder) || prevOrder <= 0) {
        errs.previousOrderAmount = "Previous order amount must be greater than ₹0.";
      } else if (prevOrder > OFFER_LIMITS.AMOUNT_MAX) {
        errs.previousOrderAmount = `Amount cannot exceed ₹${OFFER_LIMITS.AMOUNT_MAX.toLocaleString("en-IN")}.`;
      }

      const repeatDays = Number(data.repeatWithinDays);
      if (String(data.repeatWithinDays).trim() === "" || isNaN(repeatDays) || !Number.isInteger(repeatDays) || repeatDays < 1) {
        errs.repeatWithinDays = "Enter a whole number of at least 1 day.";
      } else if (repeatDays > OFFER_LIMITS.REPEAT_DAYS_MAX) {
        errs.repeatWithinDays = `Repeat window cannot exceed ${OFFER_LIMITS.REPEAT_DAYS_MAX} days.`;
      }
    }

    if (offerType === "order_value" || (offerType === "low_traffic" && data.promotionMode === "order_value")) {
      const minAmount = parseFloat(data.minimumOrderAmount);
      if (String(data.minimumOrderAmount).trim() === "" || isNaN(minAmount) || minAmount <= 0) {
        errs.minimumOrderAmount = "Minimum order amount must be greater than ₹0.";
      } else if (minAmount > OFFER_LIMITS.AMOUNT_MAX) {
        errs.minimumOrderAmount = `Amount cannot exceed ₹${OFFER_LIMITS.AMOUNT_MAX.toLocaleString("en-IN")}.`;
      }
    }

    if (offerType === "low_traffic") {
      if (data.dayType === "specific_date" && !data.specificDate) {
        errs.specificDate = "Please choose a specific date.";
      }
      if (data.promotionMode === "menu_item" && !data.menuItemId) {
        errs.menuItemId = "Please select a target menu item.";
      }
    }

    if (!data.startDate) {
      errs.startDate = "Start date is required.";
    }
    if (!data.endDate) {
      errs.endDate = "End date is required.";
    } else if (data.startDate && new Date(data.endDate) < new Date(data.startDate)) {
      errs.endDate = "End date cannot be earlier than start date.";
    }

    if (data.terms.length > OFFER_LIMITS.TERMS) {
      errs.terms = `Terms & conditions cannot exceed ${OFFER_LIMITS.TERMS} characters.`;
    } else if (data.terms.length > 0 && data.terms.trim().length === 0) {
      errs.terms = "Terms & conditions cannot contain only spaces.";
    }

    return errs;
  };

  const liveErrors = step === 2 ? validateFields(formData) : {};
  const errFor = (field) => (touched[field] ? liveErrors[field] : "");

  const handleSave = async () => {
    setTouched({
      name: true,
      benefitValue: true,
      previousOrderAmount: true,
      repeatWithinDays: true,
      minimumOrderAmount: true,
      specificDate: true,
      menuItemId: true,
      startDate: true,
      endDate: true,
      terms: true,
    });

    const errs = validateFields(formData);
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    const discountVal = parseFloat(formData.benefitValue);
    const offerData = {
      name: formData.name.trim(),
      type: offerType,
      benefit: {
        type: formData.benefitType,
        value: discountVal,
      },
      validity: {
        startDate: formData.startDate,
        endDate: formData.endDate,
      },
      terms: formData.terms.trim(),
      image: formData.image || "",
      status: formData.status,
    };

    if (offerType === "repeat_order") {
      Object.assign(offerData, {
        previousOrderAmount: parseFloat(formData.previousOrderAmount),
        repeatWithinDays: parseInt(formData.repeatWithinDays, 10),
      });
    } else if (offerType === "order_value") {
      Object.assign(offerData, {
        minimumOrderAmount: parseFloat(formData.minimumOrderAmount),
      });
    } else if (offerType === "low_traffic") {
      if (formData.promotionMode === "order_value") {
        Object.assign(offerData, {
          promotionMode: "order_value",
          dayType: formData.dayType,
          dayOfWeek: formData.dayType === "day_of_week" ? formData.dayOfWeek : undefined,
          specificDate: formData.dayType === "specific_date" ? formData.specificDate : undefined,
          minimumOrderAmount: parseFloat(formData.minimumOrderAmount),
        });
      } else {
        const selectedMenuItem = menuItems.find((m) => m.id === formData.menuItemId);
        Object.assign(offerData, {
          promotionMode: "menu_item",
          dayType: formData.dayType,
          dayOfWeek: formData.dayType === "day_of_week" ? formData.dayOfWeek : undefined,
          specificDate: formData.dayType === "specific_date" ? formData.specificDate : undefined,
          menuItemId: formData.menuItemId,
          menuItemName: selectedMenuItem?.name || "",
        });
      }
    }

    setIsSubmitting(true);
    try {
      if (editOffer) {
        await updateOffer(editOffer.id, offerData);
        toast.success("Offer updated successfully.");
      } else {
        await addOffer(offerData);
        toast.success("Offer created successfully.");
      }
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to save offer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const renderStep1 = () => (
    <div className="space-y-4">
      <h3 className="font-medium text-theme">Choose Offer Type</h3>
      <div className="space-y-3">
        {OFFER_TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            onClick={() => {
              setOfferType(type.id);
              setStep(2);
            }}
            className={`w-full p-4 text-left border rounded-lg transition-colors ${
              offerType === type.id ? "border-primary bg-primary-light/20" : "border-theme hover:border-primary"
            }`}
          >
            <p className="font-medium text-theme">{type.label}</p>
            <p className="text-sm text-secondary">{type.description}</p>
          </button>
        ))}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-theme">Configure Offer</h3>
        {!editOffer && (
          <button type="button" onClick={() => setStep(1)} className="text-sm text-primary hover:underline">
            Change Type
          </button>
        )}
      </div>

      <Input
        label="Offer Name"
        required
        maxLength={OFFER_LIMITS.NAME}
        showCount
        value={formData.name}
        onChange={(e) => handleChange("name", e.target.value.slice(0, OFFER_LIMITS.NAME))}
        onBlur={() => handleBlur("name")}
        placeholder="e.g., Tuesday Special, Big Order Bonus"
        error={errFor("name")}
      />

      {/* Discount Type and Value */}
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Discount Type"
          value={formData.benefitType}
          onChange={(v) => handleChange("benefitType", v)}
          options={[
            { value: "percentage", label: "Percentage (%)" },
            { value: "flat", label: "Flat Amount (₹)" },
          ]}
        />
        <Input
          label={formData.benefitType === "percentage" ? "Discount (%)" : "Flat Discount (₹)"}
          required
          type="number"
          min="1"
          max={formData.benefitType === "percentage" ? 100 : OFFER_LIMITS.AMOUNT_MAX}
          value={formData.benefitValue}
          onChange={(e) => handleChange("benefitValue", e.target.value)}
          onBlur={() => handleBlur("benefitValue")}
          placeholder={formData.benefitType === "percentage" ? "e.g., 15" : "e.g., 150"}
          error={errFor("benefitValue")}
        />
      </div>

      <Select
        label="Status"
        value={formData.status}
        onChange={(v) => handleChange("status", v)}
        options={[
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
        ]}
      />

      {/* Repeat Order Fields */}
      {offerType === "repeat_order" && (
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Previous Order Min Amount (₹)"
            required
            type="number"
            min="1"
            max={OFFER_LIMITS.AMOUNT_MAX}
            value={formData.previousOrderAmount}
            onChange={(e) => handleChange("previousOrderAmount", e.target.value)}
            onBlur={() => handleBlur("previousOrderAmount")}
            placeholder="1000"
            error={errFor("previousOrderAmount")}
          />
          <Input
            label="Repeat Within (Days)"
            required
            type="number"
            min="1"
            max={OFFER_LIMITS.REPEAT_DAYS_MAX}
            value={formData.repeatWithinDays}
            onChange={(e) => handleChange("repeatWithinDays", e.target.value)}
            onBlur={() => handleBlur("repeatWithinDays")}
            placeholder="7"
            error={errFor("repeatWithinDays")}
          />
        </div>
      )}

      {/* Order Value Fields */}
      {offerType === "order_value" && (
        <Input
          label="Minimum Order Amount (₹)"
          required
          type="number"
          min="1"
          max={OFFER_LIMITS.AMOUNT_MAX}
          value={formData.minimumOrderAmount}
          onChange={(e) => handleChange("minimumOrderAmount", e.target.value)}
          onBlur={() => handleBlur("minimumOrderAmount")}
          placeholder="1500"
          error={errFor("minimumOrderAmount")}
        />
      )}

      {/* Low Traffic Fields */}
      {offerType === "low_traffic" && (
        <>
          <div>
            <label className="text-sm font-medium text-theme block mb-2">Promotion Based On</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="promotionMode"
                  checked={formData.promotionMode === "order_value"}
                  onChange={() => handleChange("promotionMode", "order_value")}
                />
                <span className="text-sm text-theme">Order Value</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="promotionMode"
                  checked={formData.promotionMode === "menu_item"}
                  onChange={() => handleChange("promotionMode", "menu_item")}
                />
                <span className="text-sm text-theme">Specific Menu Item</span>
              </label>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-theme block mb-2">Apply On</label>
            <div className="flex gap-4 mb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="dayType"
                  checked={formData.dayType === "day_of_week"}
                  onChange={() => handleChange("dayType", "day_of_week")}
                />
                <span className="text-sm text-theme">Day of Week</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="dayType"
                  checked={formData.dayType === "specific_date"}
                  onChange={() => handleChange("dayType", "specific_date")}
                />
                <span className="text-sm text-theme">Specific Date</span>
              </label>
            </div>
            {formData.dayType === "day_of_week" ? (
              <Select
                value={formData.dayOfWeek}
                onChange={(v) => handleChange("dayOfWeek", v)}
                options={DAYS_OF_WEEK}
                placeholder="Select day"
              />
            ) : (
              <Input
                type="date"
                required
                value={formData.specificDate}
                onChange={(e) => handleChange("specificDate", e.target.value)}
                onBlur={() => handleBlur("specificDate")}
                error={errFor("specificDate")}
              />
            )}
          </div>

          {formData.promotionMode === "order_value" ? (
            <Input
              label="Minimum Order Amount (₹)"
              required
              type="number"
              min="1"
              max={OFFER_LIMITS.AMOUNT_MAX}
              value={formData.minimumOrderAmount}
              onChange={(e) => handleChange("minimumOrderAmount", e.target.value)}
              onBlur={() => handleBlur("minimumOrderAmount")}
              placeholder="1000"
              error={errFor("minimumOrderAmount")}
            />
          ) : (
            <Select
              label="Menu Item"
              required
              value={formData.menuItemId}
              onChange={(v) => handleChange("menuItemId", v)}
              options={menuItemOptions}
              placeholder="Select menu item"
              error={errFor("menuItemId")}
            />
          )}
        </>
      )}

      {/* Common Validity Dates */}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Start Date"
          required
          type="date"
          value={formData.startDate}
          onChange={(e) => handleChange("startDate", e.target.value)}
          onBlur={() => handleBlur("startDate")}
          error={errFor("startDate")}
        />
        <Input
          label="End Date"
          required
          type="date"
          min={formData.startDate || undefined}
          value={formData.endDate}
          onChange={(e) => handleChange("endDate", e.target.value)}
          onBlur={() => handleBlur("endDate")}
          error={errFor("endDate")}
        />
      </div>

      <Textarea
        label="Terms & Conditions"
        rows={3}
        maxLength={OFFER_LIMITS.TERMS}
        value={formData.terms}
        onChange={(e) => handleChange("terms", e.target.value.slice(0, OFFER_LIMITS.TERMS))}
        onBlur={() => handleBlur("terms")}
        placeholder="Enter offer terms and conditions..."
        error={errFor("terms")}
      />

      <ImageUpload
        label="Offer Dish / Promo Image (Optional)"
        value={formData.image}
        onChange={(url) => handleChange("image", url)}
        hint="Displayed on your website's Special Offers cards (JPG, PNG or WebP, up to 5 MB)"
        aspectClass="aspect-[4/3]"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-surface w-full max-w-lg h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
          <h2 className="text-lg font-semibold text-theme">
            {editOffer ? "Edit Offer" : step === 1 ? "Create Offer" : "Configure Offer"}
          </h2>
          <button onClick={onClose} className="p-1 text-secondary hover:text-theme rounded">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 ? renderStep1() : renderStep2()}
        </div>

        <div className="px-6 py-4 border-t border-theme flex gap-3">
          {step === 2 && !editOffer && (
            <Button variant="secondary" className="flex-1" onClick={() => setStep(1)} disabled={isSubmitting}>
              Back
            </Button>
          )}
          {step === 2 ? (
            <Button className="flex-1" onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : editOffer ? "Update Offer" : "Save Offer"}
            </Button>
          ) : (
            <Button
              className="flex-1"
              onClick={() => {
                if (offerType) setStep(2);
                else toast.error("Please select an offer type.");
              }}
            >
              Continue
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
