import { useState } from "react";
import { Check, Crown, Zap, IndianRupee, Layers, ArrowUpRight, Sparkles, Gift } from "lucide-react";
import Button from "../../../components/ui/Button";

const FEATURE_NAMES = {
  qr: "Digital QR Menu & Ordering",
  qr_menu: "Digital QR Menu & Contactless Ordering",
  plain_qr: "Printable QR Code Generation & PNG Downloads",
  premium_qr: "Custom Branded QR Standee Templates",
  designer_qr: "Custom Branded Designer QR Standee Templates",
  sharp_download: "High-Res Sharp PNG & ZIP Batch Downloads",
  additional_qr: "Multi-Zone QR Codes",
  table_sessions: "Live Table Sessions & Bill Calculation",
  waiter_request: "Request Waiter Handler (Call, Water, Bill)",
  live_orders: "Live Kitchen Display & Order Management",
  table_games: "Interactive Table Games (Trivia, Dare Spin, Tic-Tac-Toe)",
  website: "Dedicated Restaurant Website & Subdomain",
  inquiry: "Customer Inquiries & Lead Capture",
  offers: "Special Offers & Promotional Banners",
  offers_promos: "Promotional Offers & Coupon Code Engine",
  social_campaign: "Instagram Follow & Win 10% Discount Campaign",
  wifi_sharing: "Guest Wi-Fi QR Code Sharing",
  google_review: "Google Review Booster (Boost 5-Star Dine-In Ratings)",
  biz_growth: "Biz Growth Hub & Masterclasses",
  multi_staff: "Multi-Staff & Role Access Control",
  gst_reports: "Advanced Billing, GST Management & Sales Reports",
  vip_support: "Dedicated Account Manager & 24/7 VIP Support",
  priority_support: "Priority WhatsApp & Phone Support",
  email_support: "Email & Community Support",
  trial_full_access: "Full Platform Access for 30 Days",
};

const DEFAULT_DURATIONS = [
  { key: "3_months", label: "3 Months (90 Days)", durationDays: 90 },
  { key: "6_months", label: "6 Months (180 Days)", durationDays: 180 },
  { key: "12_months", label: "12 Months (1 Year)", durationDays: 365, badge: "Best Value" },
];

export default function AvailablePlansSection({
  packages = [],
  durations = [],
  currentSubscription,
  trialEligibility,
  onSelectPackage,
}) {
  const durationOptions = Array.isArray(durations) && durations.length > 0 ? durations : DEFAULT_DURATIONS;
  const [selectedDuration, setSelectedDuration] = useState(durationOptions[0]?.key || "3_months");

  const currentPlanName = (currentSubscription?.packageName || currentSubscription?.planName || "").toLowerCase();
  const canActivateFreeTrial = trialEligibility ? Boolean(trialEligibility.isEligible) : false;

  const visiblePackages = packages.filter((pkg) => {
    const isTrialPkg = pkg.price === 0 || (pkg.name || "").toLowerCase().includes("trial");
    return !isTrialPkg || canActivateFreeTrial;
  });

  return (
    <div id="available-packages-section" className="bg-surface rounded-2xl border border-theme p-6 space-y-6">
      {/* Header & Duration Selector Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-theme-faded pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-semibold text-theme">Subscription Packages</h2>
            {canActivateFreeTrial ? (
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-[#16a34a] border border-emerald-500/20">
                1-Month Free Trial Available (One-Time Offer)
              </span>
            ) : trialEligibility?.reason === "trial_active" ? (
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-[#c27803] border border-amber-500/20">
                Free Trial Active · Choose a Paid Plan to Upgrade
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-surface-raised text-secondary border border-theme">
                Free Trial Already Used · Paid Plans Only
              </span>
            )}
          </div>
          <p className="text-xs text-secondary mt-1">
            {canActivateFreeTrial
              ? "Start with your one-time 30-day free trial or select a paid plan based on table capacity."
              : "Select any paid subscription package based on your restaurant table capacity and feature requirements."}
          </p>
        </div>

        {/* Duration / Payment Cycle Selector Buttons */}
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-surface-raised border border-theme rounded-xl self-start lg:self-auto">
          {durationOptions.map((opt) => {
            const isSelected = selectedDuration === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedDuration(opt.key)}
                className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "text-secondary hover:text-theme hover:bg-surface/70"
                }`}
              >
                <span>{opt.label}</span>
                {opt.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-primary/15 text-primary"
                    }`}
                  >
                    {opt.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Packages Grid: 2 cards per row on desktop/tablet */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {visiblePackages.map((pkg) => {
          const isFreeTrial = pkg.price === 0 || pkg.name.toLowerCase().includes("trial");
          const isCurrentPlan = currentPlanName === pkg.name.toLowerCase() || (isFreeTrial && currentPlanName.includes("trial"));

          // Match pricing tier for selected duration
          let pricingTier = null;
          if (isFreeTrial) {
            pricingTier = pkg.pricing?.[0] || {
              duration: "free_trial",
              durationDays: 30,
              durationDisplay: "1 Month Free Trial (30 Days)",
              price: 0,
            };
          } else {
            const activeOpt = durationOptions.find((d) => d.key === selectedDuration) || durationOptions[0];
            pricingTier =
              pkg.pricing?.find(
                (p) => p.duration === selectedDuration || Number(p.durationDays) === Number(activeOpt?.durationDays)
              ) ||
              pkg.pricing?.[0] || {
                duration: selectedDuration,
                durationDays: activeOpt?.durationDays || 90,
                durationDisplay: activeOpt?.label || "3 Months (90 Days)",
                price: pkg.price || 0,
              };
          }

          const isPopular = pkg.name.toLowerCase().includes("growth") || pkg.name.toLowerCase() === "standard" || (!isFreeTrial && pricingTier?.isPopular);

          return (
            <div
              key={pkg._id || pkg.id || pkg.name}
              className={`relative rounded-xl border p-5 sm:p-6 flex flex-col justify-between transition-colors ${
                isCurrentPlan
                  ? "border-primary bg-primary-light/10"
                  : isPopular
                  ? "border-primary/60 bg-surface"
                  : isFreeTrial
                  ? "border-emerald-500/35 bg-emerald-500/[0.03]"
                  : "border-theme bg-surface hover:border-theme-strong"
              }`}
            >
              <div>
                {/* Header & Badges */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-theme">{pkg.name}</h3>
                    <p className="text-xs text-secondary mt-1 line-clamp-2 leading-relaxed">{pkg.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isCurrentPlan && (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium bg-primary text-white">
                        <Crown size={11} /> Current
                      </span>
                    )}
                    {isFreeTrial && !isCurrentPlan && (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium bg-emerald-600 text-white">
                        <Gift size={11} /> Free Trial
                      </span>
                    )}
                    {isPopular && !isCurrentPlan && (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400">
                        <Zap size={11} /> Popular
                      </span>
                    )}
                  </div>
                </div>

                {/* Price & Capacity Summary */}
                <div className="py-3 px-4 mb-4 rounded-xl bg-surface-raised border border-theme-faded flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-semibold font-mono-tabular text-theme">
                      {isFreeTrial ? "₹0" : `₹${Number(pricingTier.price).toLocaleString("en-IN")}`}
                    </span>
                    <span className="text-xs text-secondary font-medium">
                      {isFreeTrial ? "/ 30 Days" : `/ ${pricingTier.durationDisplay}`}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                    <Layers size={13} strokeWidth={1.5} />
                    <span>Up to {pkg.maxTables || 15} tables</span>
                  </div>
                </div>

                {/* Feature Checklist */}
                <div className="space-y-2 mb-5">
                  <p className="text-xs font-medium text-secondary">Included features</p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    {(pkg.features || [])
                      .filter((featKey) => featKey !== "biz_growth")
                      .map((featKey) => (
                      <li key={featKey} className="flex items-start gap-2 text-xs text-theme">
                        <Check size={14} className="text-[#16a34a] shrink-0 mt-0.5" strokeWidth={2} />
                        <span className="leading-snug">{FEATURE_NAMES[featKey] || featKey}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-theme-faded">
                <Button
                  size="md"
                  variant={isCurrentPlan ? "secondary" : "primary"}
                  className="w-full cursor-pointer"
                  disabled={isFreeTrial && !canActivateFreeTrial}
                  onClick={() => onSelectPackage(pkg, pricingTier)}
                >
                  <span>
                    {isCurrentPlan
                      ? "Renew Current Plan"
                      : isFreeTrial
                      ? "Activate 1-Month Free Trial"
                      : `Choose ${pkg.name}`}
                  </span>
                  <ArrowUpRight size={15} strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
