import { useState } from "react";
import { Check, Crown, Zap, Layers, ArrowUpRight, Gift } from "lucide-react";
import Button from "../../../components/ui/Button";

const DEFAULT_DURATIONS = [
  { key: "3_months", label: "3 Months (90 Days)", durationDays: 90 },
  { key: "6_months", label: "6 Months (180 Days)", durationDays: 180 },
  { key: "12_months", label: "12 Months (1 Year)", durationDays: 365, badge: "Best Value" },
];

const tierFor = (pkg, option) =>
  pkg.pricing?.find((t) => t.duration === option.key || Number(t.durationDays) === Number(option.durationDays));

export default function AvailablePlansSection({
  packages = [],
  durations = [],
  currentSubscription,
  trialEligibility,
  onSelectPackage,
}) {
  const onSale = durations.length > 0 ? durations : DEFAULT_DURATIONS;
  // Only offer lengths that at least one paid plan is sold for
  const durationOptions = onSale.filter((d) => packages.some((p) => !p.isTrial && tierFor(p, d)));
  const [selectedDuration, setSelectedDuration] = useState(durationOptions[0]?.key || "");

  const activeDuration = durationOptions.find((d) => d.key === selectedDuration) || durationOptions[0];
  const canActivateFreeTrial = Boolean(trialEligibility?.isEligible);
  const moduleNames = Object.fromEntries((currentSubscription?.modules || []).map((m) => [m.key, m.name]));

  const visiblePackages = packages.filter((pkg) =>
    pkg.isTrial ? canActivateFreeTrial : activeDuration && tierFor(pkg, activeDuration)
  );

  return (
    <div id="available-packages-section" className="space-y-5">
      {/* Header & Duration Selector Buttons */}
      <div className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-theme">Plans</h2>
          <p className="text-xs text-secondary mt-1">
            {canActivateFreeTrial ? "Try everything free once, or choose a paid plan" : "Prices are for the whole period"}
          </p>
        </div>

        {/* Duration / Payment Cycle Selector Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {durationOptions.map((opt) => {
            const isSelected = activeDuration?.key === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSelectedDuration(opt.key)}
                className={`h-9 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? "bg-primary text-white border-primary"
                    : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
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

      {visiblePackages.length === 0 && (
        <p className="text-sm text-secondary">No plans are on sale right now. Raise a ticket and we will help you.</p>
      )}

      {/* Packages Grid: 2 cards per row on desktop/tablet */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {visiblePackages.map((pkg) => {
          const isFreeTrial = Boolean(pkg.isTrial);
          const isCurrentPlan = currentSubscription?.packageId === pkg._id;
          const pricingTier = isFreeTrial ? pkg.pricing?.[0] : tierFor(pkg, activeDuration);
          const isPopular = !isFreeTrial && Boolean(pricingTier.isPopular);

          return (
            <div
              key={pkg._id}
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
                <div className="pb-4 mb-4 border-b border-theme-faded flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-semibold font-mono-tabular text-theme">
                      {isFreeTrial ? "₹0" : `₹${Number(pricingTier.price).toLocaleString("en-IN")}`}
                    </span>
                    <span className="text-xs text-secondary font-medium">
                      for {pricingTier?.durationDisplay || `${pricingTier?.durationDays || 30} days`}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                    <Layers size={13} strokeWidth={1.5} />
                    <span>Up to {pkg.maxTables} tables</span>
                  </div>
                </div>

                {/* Feature Checklist */}
                <div className="space-y-2 mb-5">
                  <p className="text-xs font-medium text-secondary">Included</p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    {(pkg.features || []).filter((key) => moduleNames[key]).map((featKey) => (
                      <li key={featKey} className="flex items-start gap-2 text-xs text-theme">
                        <Check size={14} className="text-[#16a34a] shrink-0 mt-0.5" strokeWidth={2} />
                        <span className="leading-snug">{moduleNames[featKey]}</span>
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
                  onClick={() => onSelectPackage(pkg, pricingTier)}
                >
                  <span>
                    {isCurrentPlan
                      ? "Renew plan"
                      : isFreeTrial
                      ? "Start free trial"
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
