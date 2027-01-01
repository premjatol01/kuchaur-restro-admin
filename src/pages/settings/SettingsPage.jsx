import React, { useState, useEffect } from "react";
import { 
  Receipt, 
  Percent, 
  Building2, 
  ShieldCheck, 
  Save, 
  HelpCircle, 
  Sparkles, 
  UtensilsCrossed,
  Info,
  CheckCircle2,
  MessageCircle,
  Share2,
  Globe,
  Layers,
  Plus,
  X,
  RotateCcw
} from "lucide-react";
import { computeBill } from "../orders/utils/billing";
import { formatCurrency } from "../orders/utils/orderUtils";
import { toast } from "sonner";
import { useProfileStore } from "../../store/profileStore";
import Button from "../../components/ui/Button";

const InstagramIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-pink-600">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const FacebookIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const TwitterIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-sky-500">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
  </svg>
);

const YoutubeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-600">
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"></path>
    <polygon points="10 15 15 12 10 9 10 15"></polygon>
  </svg>
);

const GST_PRESETS = [
  { label: "5% (most restaurants)", value: 5 },
  { label: "18% (inside a hotel that is \"specified premises\")", value: 18 },
];

const GST_SCHEMES = [
  { value: "regular", title: "Regular GST", text: "You charge GST on the bill as CGST and SGST and print a tax invoice." },
  { value: "composition", title: "Composition scheme", text: "You pay a fixed share of sales yourself. No GST is charged and the diner gets a bill of supply." },
];

export default function SettingsPage() {
  const profile = useProfileStore((state) => state.profile);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);
  const saveProfile = useProfileStore((state) => state.saveProfile);

  const [saving, setSaving] = useState(false);
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstPercentage, setGstPercentage] = useState(5);
  const [gstNumber, setGstNumber] = useState("");
  const [gstScheme, setGstScheme] = useState("regular");
  const [chargeType, setChargeType] = useState("exclusive");

  const [acceptOrders, setAcceptOrders] = useState(true);
  const [isActive, setIsActive] = useState(true);

  // Floor / Section categories
  const DEFAULT_SECTIONS = ["Main Hall", "AC Dining", "Balcony", "Outdoor", "Rooftop", "Lounge"];
  const [floorSections, setFloorSections] = useState(DEFAULT_SECTIONS);
  const [newSectionInput, setNewSectionInput] = useState("");
  const [sectionTouched, setSectionTouched] = useState(false);

  const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  const trimmedGstNumber = gstNumber.trim().toUpperCase();
  const gstNumberError =
    gstEnabled && !GSTIN_REGEX.test(trimmedGstNumber)
      ? trimmedGstNumber.length === 0
        ? "Enter your GSTIN. Only a registered restaurant may charge GST."
        : `Enter a valid 15-character GSTIN (${trimmedGstNumber.length}/15, e.g. 27AAAAA0000A1Z5).`
      : "";

  const isComposition = gstScheme === "composition";
  const numGstPct = Number(gstPercentage);
  const gstPercentageError =
    gstEnabled && !isComposition && !GST_PRESETS.some((p) => p.value === numGstPct)
      ? "Choose 5% or 18%. Other rates do not apply to restaurant food."
      : "";

  const trimmedSection = newSectionInput.trim();
  let newSectionError = "";
  if (sectionTouched || newSectionInput.length > 0) {
    if (!trimmedSection && newSectionInput.length > 0) {
      newSectionError = "Category name cannot contain only spaces.";
    } else if (trimmedSection && trimmedSection.length < 2) {
      newSectionError = "Category name must be at least 2 characters.";
    } else if (
      trimmedSection &&
      floorSections.some((s) => s.toLowerCase() === trimmedSection.toLowerCase())
    ) {
      newSectionError = `"${trimmedSection}" category already exists.`;
    } else if (newSectionInput.length >= 60) {
      newSectionError = "Maximum 60 characters reached.";
    }
  }

  const [socialLinks, setSocialLinks] = useState({
    instagram: "",
    facebook: "",
    twitter: "",
    youtube: "",
    whatsapp: "",
  });

  // Fetch latest profile settings on mount
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Sync state from profile
  useEffect(() => {
    if (profile) {
      setGstEnabled(Boolean(profile.gstSettings?.enabled));
      setGstPercentage(profile.gstSettings?.percentage ?? 5);
      setGstNumber(profile.gstSettings?.gstNumber || "");
      setGstScheme(profile.gstSettings?.scheme || "regular");
      setChargeType(profile.gstSettings?.chargeType || "exclusive");
      setAcceptOrders(profile.settings?.acceptOrders !== false);
      setIsActive(profile.settings?.isActive !== false);

      if (Array.isArray(profile.floorSections) && profile.floorSections.length > 0) {
        setFloorSections(profile.floorSections);
      } else {
        setFloorSections(DEFAULT_SECTIONS);
      }

      setSocialLinks({
        instagram: profile.socialLinks?.instagram || "",
        facebook: profile.socialLinks?.facebook || "",
        twitter: profile.socialLinks?.twitter || "",
        youtube: profile.socialLinks?.youtube || "",
        whatsapp: profile.socialLinks?.whatsapp || "",
      });
    }
  }, [profile]);

  const handleAddSection = () => {
    setSectionTouched(true);
    const trimmed = newSectionInput.trim();
    if (!trimmed) {
      toast.error("Please enter a category name.");
      return;
    }
    if (trimmed.length < 2) {
      toast.error("Category name must be at least 2 characters.");
      return;
    }

    const exists = floorSections.some(
      (s) => s.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      toast.error(`"${trimmed}" category already exists.`);
      return;
    }

    setFloorSections([...floorSections, trimmed]);
    setNewSectionInput("");
    setSectionTouched(false);
    toast.success(`Added "${trimmed}". Click "Save Settings" to persist.`);
  };

  const handleRemoveSection = (secToRemove) => {
    if (floorSections.length <= 1) {
      toast.error("At least one floor / section category is required.");
      return;
    }
    setFloorSections(floorSections.filter((s) => s !== secToRemove));
    toast.info(`Removed "${secToRemove}". Click "Save Settings" to persist.`);
  };

  const handleResetDefaultSections = () => {
    setFloorSections(DEFAULT_SECTIONS);
    toast.info("Floor categories reset to default list.");
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (gstNumberError) {
      toast.error(gstNumberError);
      return;
    }
    if (gstPercentageError) {
      toast.error(gstPercentageError);
      return;
    }

    setSaving(true);
    try {
      const gstSettings = {
        enabled: Boolean(gstEnabled),
        scheme: gstScheme,
        percentage: numGstPct || 0,
        gstNumber: trimmedGstNumber,
        chargeType: chargeType || "exclusive",
      };
      // Only the owner may change GST, so other staff can still save the rest of this page
      const saved = { scheme: "regular", ...profile?.gstSettings };
      const gstChanged = Object.entries(gstSettings).some(([key, value]) => (saved[key] ?? "") !== value);
      const payload = {
        ...(gstChanged ? { gstSettings } : {}),
        settings: {
          acceptOrders: Boolean(acceptOrders),
          isActive: Boolean(isActive),
        },
        floorSections: floorSections.length > 0 ? floorSections : DEFAULT_SECTIONS,
      };

      const res = await saveProfile(payload);
      if (res?.success) {
        toast.success("Settings updated successfully!");
      } else {
        toast.error(res?.message || "Failed to update settings");
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
      toast.error(err.response?.data?.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  };

  // The same sum the server does for a real bill
  const preview = computeBill({
    subtotal: 499,
    gstSettings: { enabled: gstEnabled, scheme: gstScheme, percentage: gstPercentageError ? 0 : numGstPct, chargeType },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 pt-2">
      {/* Main GST Control Section */}
      <section className="bg-surface rounded-2xl border border-theme overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-theme bg-surface-raised/60">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface border border-theme flex items-center justify-center text-primary shrink-0 mt-0.5">
                <Percent size={18} strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-theme">GST &amp; tax configuration</h2>
                <p className="text-xs text-secondary mt-0.5">
                  Control how GST is calculated on manual orders, table bills, and the customer QR ordering portal.
                </p>
              </div>
            </div>

            {/* Main Toggle */}
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={gstEnabled}
                onChange={(e) => setGstEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-theme/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {!gstEnabled ? (
            <div className="rounded-xl border border-dashed border-theme p-5 bg-surface/50 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-theme/10 flex items-center justify-center mx-auto text-secondary">
                <Percent size={18} />
              </div>
              <h3 className="text-sm font-semibold text-theme">GST Billing is Currently Disabled</h3>
              <p className="text-xs text-secondary max-w-md mx-auto">
                Customer orders will be charged without additional taxes. Turn on the switch above to collect GST on orders and show tax breakdown on bills.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* GSTIN / Number */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-sm font-medium text-theme">
                    GSTIN (Goods and Services Tax Identification Number)
                  </label>
                  <span
                    className={`text-[11px] font-mono-tabular ${
                      gstNumberError
                        ? "text-red-500 font-medium"
                        : trimmedGstNumber.length === 15
                        ? "text-emerald-600 font-medium"
                        : "text-muted"
                    }`}
                  >
                    {gstNumber.length}/15
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary">
                    <Building2 size={16} />
                  </div>
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 15))}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    maxLength={15}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-surface text-theme font-mono uppercase text-sm focus:outline-none focus:ring-2 ${
                      gstNumberError
                        ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                        : "border-theme focus:ring-primary/20 focus:border-primary"
                    }`}
                  />
                </div>
                {gstNumberError ? (
                  <p className="text-xs text-red-500 mt-1">{gstNumberError}</p>
                ) : (
                  <p className="text-[11px] text-secondary mt-1">
                    Printed on digital receipts and shown on final customer invoices.
                  </p>
                )}
              </div>

              <fieldset>
                <legend className="block text-sm font-medium text-theme mb-2">GST scheme</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GST_SCHEMES.map((scheme) => (
                    <label
                      key={scheme.value}
                      className={`cursor-pointer rounded-xl p-4 border transition-colors ${
                        gstScheme === scheme.value ? "border-primary bg-primary-light/15" : "border-theme bg-surface hover:border-theme-strong"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-theme">
                        <input
                          type="radio"
                          name="gst-scheme"
                          checked={gstScheme === scheme.value}
                          onChange={() => setGstScheme(scheme.value)}
                          className="accent-[var(--color-primary)]"
                        />
                        {scheme.title}
                      </span>
                      <span className="block text-xs text-secondary leading-relaxed mt-1">{scheme.text}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {!isComposition && (<>
              {/* Tax Percentage */}
              <div>
                <label className="block text-sm font-medium text-theme mb-1.5">
                  GST rate
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {GST_PRESETS.map((preset) => {
                    const isSelected = Number(gstPercentage) === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setGstPercentage(preset.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary text-white border-primary"
                            : "bg-surface border-theme text-theme hover:bg-surface-raised"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {gstPercentageError && <p className="text-xs text-red-500 mt-1">{gstPercentageError}</p>}
              </div>

              {/* Charge Type */}
              <div>
                <label className="block text-sm font-medium text-theme mb-2">
                  Tax Application Method
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setChargeType("exclusive")}
                    className={`cursor-pointer rounded-xl p-4 border transition-colors ${
                      chargeType === "exclusive"
                        ? "border-primary bg-primary-light/15"
                        : "border-theme bg-surface hover:border-theme-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-theme">Exclusive (Added on top)</span>
                      {chargeType === "exclusive" && <CheckCircle2 size={16} strokeWidth={1.5} className="text-primary" />}
                    </div>
                    <p className="text-xs text-secondary leading-relaxed">
                      GST is added on top of the menu price when the bill is made.
                    </p>
                  </div>

                  <div
                    onClick={() => setChargeType("inclusive")}
                    className={`cursor-pointer rounded-xl p-4 border transition-colors ${
                      chargeType === "inclusive"
                        ? "border-primary bg-primary-light/15"
                        : "border-theme bg-surface hover:border-theme-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-theme">Inclusive (Prices include GST)</span>
                      {chargeType === "inclusive" && <CheckCircle2 size={16} strokeWidth={1.5} className="text-primary" />}
                    </div>
                    <p className="text-xs text-secondary leading-relaxed">
                      Menu prices already include GST. The GST amount is shown as a tax breakup on the customer bill without adding extra cost.
                    </p>
                  </div>
                </div>
              </div>

              </>)}

              {/* Bill Simulation Preview */}
              <div className="rounded-xl border border-theme bg-surface-raised p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-primary">
                  <Sparkles size={14} strokeWidth={1.5} />
                  Example: food worth ₹499
                </div>
                <div className="text-xs space-y-1.5 pt-1 font-mono-tabular">
                  {[
                    ["Taxable value", preview.taxableValue],
                    ...(preview.gst > 0
                      ? [
                          [`CGST ${numGstPct / 2}%`, preview.cgst],
                          [`SGST ${numGstPct / 2}%`, preview.sgst],
                        ]
                      : []),
                    ...(preview.roundOff ? [["Round off", preview.roundOff]] : []),
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between text-secondary">
                      <span>{label}</span>
                      <span className="font-medium text-theme">{formatCurrency(value)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-semibold text-theme pt-1.5 border-t border-theme">
                    <span>Final bill total</span>
                    <span>{formatCurrency(preview.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Operations & Ordering Controls */}
      <section className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-theme">
          <div className="w-10 h-10 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-primary">
            <UtensilsCrossed size={18} strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-theme">Ordering &amp; operations</h2>
            <p className="text-xs text-secondary mt-0.5">
              Control ordering availability on customer digital menus and table QR codes.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-theme bg-surface hover:bg-surface-raised/60 transition-colors">
            <div>
              <p className="text-sm font-medium text-theme">Accept QR &amp; online orders</p>
              <p className="text-xs text-secondary mt-0.5">
                When disabled, customers can view menu items but cannot place new orders from their phones.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={acceptOrders}
                onChange={(e) => setAcceptOrders(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-theme/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-theme bg-surface hover:bg-surface-raised/60 transition-colors">
            <div>
              <p className="text-sm font-medium text-theme">Restaurant active status</p>
              <p className="text-xs text-secondary mt-0.5">
                Mark restaurant as active or temporarily closed for maintenance.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-theme/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        </div>
      </section>

      {/* Floor / Section Management */}
      <section className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-theme">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-secondary shrink-0 mt-0.5">
              <Layers size={18} strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-theme">Floor / section categories</h2>
              <p className="text-xs text-secondary mt-0.5">
                Configure floor zones &amp; dining areas for table assignment in &ldquo;Add Table&rdquo; and the Floor Map.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetDefaultSections}
            className="text-xs text-secondary hover:text-primary transition-colors flex items-center gap-1 font-medium shrink-0 pt-1 cursor-pointer"
            title="Reset to default sections"
          >
            <RotateCcw size={12} />
            <span>Reset defaults</span>
          </button>
        </div>

        <div className="space-y-4">
          {/* Add New Section Input */}
          <div className="space-y-1">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  maxLength={60}
                  value={newSectionInput}
                  onChange={(e) => {
                    setSectionTouched(true);
                    setNewSectionInput(e.target.value.slice(0, 60));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSection();
                    }
                  }}
                  placeholder="e.g. Garden Patio, VIP Lounge, Terrace, Bar Counter..."
                  className={`w-full h-9 pl-3.5 pr-14 rounded-xl border bg-surface text-sm text-theme outline-none focus:ring-2 placeholder:text-muted ${
                    newSectionError
                      ? "border-red-400 focus:ring-red-200 focus:border-red-500"
                      : "border-theme focus:ring-primary/20 focus:border-primary"
                  }`}
                />
                {newSectionInput.length > 0 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono-tabular text-muted pointer-events-none">
                    {newSectionInput.length}/60
                  </span>
                )}
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={handleAddSection}
                className="shrink-0"
              >
                <Plus size={15} />
                <span>Add category</span>
              </Button>
            </div>
            {newSectionError && <p className="text-xs text-red-500">{newSectionError}</p>}
          </div>

          {/* Active Section Tags */}
          <div>
            <label className="block text-xs font-medium text-secondary mb-2.5">
              Configured categories ({floorSections.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {floorSections.map((sec) => (
                <div
                  key={sec}
                  className="group flex items-center gap-2 px-3 py-1.5 rounded-lg border border-theme bg-surface-raised hover:border-theme-strong transition-colors"
                >
                  <span className="text-xs font-medium text-theme">{sec}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSection(sec)}
                    disabled={floorSections.length <= 1}
                    className="p-0.5 rounded text-secondary hover:text-[#dc2626] hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    title={floorSections.length <= 1 ? "At least one section required" : `Remove ${sec}`}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-secondary mt-2.5 flex items-center gap-1.5">
              <Info size={12} strokeWidth={1.5} className="shrink-0 text-muted" />
              <span>These categories appear in the &ldquo;Floor / Section&rdquo; selector when adding or editing tables.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex sm:justify-end pt-2">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5"
        >
          <Save size={16} />
          {saving ? "Saving Changes..." : "Save Settings"}
        </Button>
      </div>
    </div>
  );
}
