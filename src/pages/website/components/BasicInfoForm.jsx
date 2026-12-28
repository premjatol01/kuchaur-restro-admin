import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useWebsiteStore } from "../../../store/websiteStore";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";
import Button from "../../../components/ui/Button";

const LIMITS = {
  name: 120,
  phone: 10,
  email: 120,
  address: 250,
  description: 1000,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;

export default function BasicInfoForm() {
  const { restaurantName, description, phone, email, address, updateBasicInfo } = useWebsiteStore();
  const [basicInfo, setBasicInfo] = useState({ restaurantName, description, phone, email, address });
  const [touched, setTouched] = useState({});
  const [phoneWarning, setPhoneWarning] = useState("");
  const [saving, setSaving] = useState(false);

  // Sync local state whenever store values are loaded/updated from API
  useEffect(() => {
    setBasicInfo({
      restaurantName: restaurantName || "",
      description: description || "",
      phone: String(phone || "").replace(/\D/g, "").slice(-10),
      email: email || "",
      address: address || "",
    });
    setTouched({});
    setPhoneWarning("");
  }, [restaurantName, description, phone, email, address]);

  const validateFields = (data = basicInfo) => {
    const errs = {};
    const trimmedName = (data.restaurantName || "").trim();
    if (!trimmedName) {
      errs.restaurantName = data.restaurantName?.length > 0 ? "Restaurant name cannot contain only spaces." : "Restaurant name is required.";
    } else if (trimmedName.length < 2) {
      errs.restaurantName = "Restaurant name must be at least 2 characters.";
    } else if (data.restaurantName.length > LIMITS.name) {
      errs.restaurantName = `Cannot exceed ${LIMITS.name} characters.`;
    }

    if (data.phone) {
      if (data.phone.length < 10) {
        errs.phone = `Enter a 10-digit mobile number (${data.phone.length}/10 digits).`;
      } else if (!MOBILE_REGEX.test(data.phone)) {
        errs.phone = "Mobile number must start with 6, 7, 8, or 9.";
      }
    } else if (phoneWarning) {
      errs.phone = phoneWarning;
    }

    const trimmedEmail = (data.email || "").trim();
    if (trimmedEmail) {
      if (trimmedEmail.length > LIMITS.email) {
        errs.email = `Email cannot exceed ${LIMITS.email} characters.`;
      } else if (!EMAIL_REGEX.test(trimmedEmail)) {
        errs.email = "Enter a valid email address.";
      }
    } else if ((data.email || "").length > 0) {
      errs.email = "Email cannot contain only spaces.";
    }

    if ((data.address || "").length > LIMITS.address) {
      errs.address = `Address cannot exceed ${LIMITS.address} characters.`;
    }

    if ((data.description || "").length > LIMITS.description) {
      errs.description = `Description cannot exceed ${LIMITS.description} characters.`;
    } else if ((data.description || "").length > 0 && data.description.trim().length === 0) {
      errs.description = "Description cannot contain only spaces.";
    }

    return errs;
  };

  const liveErrors = validateFields();
  const errFor = (key) => {
    if (key === "phone") return basicInfo.phone.length > 0 || phoneWarning ? liveErrors.phone : "";
    return touched[key] || String(basicInfo[key] || "").length > 0 ? liveErrors[key] : "";
  };

  const setField = (key, max) => (e) => {
    let val = e.target.value;
    if (max) val = val.slice(0, max);
    setTouched((prev) => ({ ...prev, [key]: true }));
    setBasicInfo((info) => ({ ...info, [key]: val }));
  };

  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    setTouched((prev) => ({ ...prev, phone: true }));
    setPhoneWarning(/[^\d]/.test(raw) ? "Phone number can contain digits (0-9) only." : "");
    setBasicInfo((info) => ({ ...info, phone: raw.replace(/\D/g, "").slice(0, LIMITS.phone) }));
  };

  const handleSave = async () => {
    setTouched({
      restaurantName: true,
      phone: true,
      email: true,
      address: true,
      description: true,
    });
    const errs = validateFields();
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setSaving(true);
    try {
      await updateBasicInfo({
        ...basicInfo,
        restaurantName: basicInfo.restaurantName.trim(),
        email: basicInfo.email.trim(),
        address: basicInfo.address.trim(),
        description: basicInfo.description.trim(),
      });
      toast.success("Basic information saved");
    } catch {
      toast.error("Failed to save basic information");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-surface border border-theme rounded-xl p-5 space-y-4">
      <h2 className="font-semibold text-theme">Basic Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Restaurant Name"
          required
          maxLength={LIMITS.name}
          showCount
          value={basicInfo.restaurantName}
          onChange={setField("restaurantName", LIMITS.name)}
          onBlur={() => setTouched((prev) => ({ ...prev, restaurantName: true }))}
          error={errFor("restaurantName")}
        />
        <Input
          label="Phone Number"
          type="tel"
          inputMode="numeric"
          maxLength={LIMITS.phone}
          showCount
          value={basicInfo.phone}
          onChange={handlePhoneChange}
          onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
          error={errFor("phone")}
        />
        <Input
          label="Email"
          type="email"
          maxLength={LIMITS.email}
          showCount
          value={basicInfo.email}
          onChange={setField("email", LIMITS.email)}
          onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
          error={errFor("email")}
        />
        <Input
          label="Address"
          maxLength={LIMITS.address}
          showCount
          value={basicInfo.address}
          onChange={setField("address", LIMITS.address)}
          onBlur={() => setTouched((prev) => ({ ...prev, address: true }))}
          error={errFor("address")}
        />
      </div>
      <Textarea
        label="Short Description"
        maxLength={LIMITS.description}
        value={basicInfo.description}
        onChange={setField("description", LIMITS.description)}
        onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
        error={errFor("description")}
        rows={3}
        placeholder="Brief description for your restaurant website..."
      />
      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} loading={saving}>Save changes</Button>
      </div>
    </div>
  );
}
