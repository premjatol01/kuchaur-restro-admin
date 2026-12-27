import React from "react";
import { useNavigate } from "react-router-dom";
import { Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import Button from "./ui/Button";
import { useSubscriptionPlan, FEATURE_INFO } from "../hooks/useSubscriptionPlan";

export default function FeatureLockedScreen({ featureKey, title, description, requiredTier }) {
  const navigate = useNavigate();
  const { planName, getRequiredPlan } = useSubscriptionPlan();

  const feature = FEATURE_INFO[featureKey] || {};
  const displayTitle = title || feature.name || "Upgrade plan module";
  const displayDesc =
    description ||
    feature.description ||
    "This module is included in higher subscription tiers. Upgrade your restaurant plan to enable access.";
  const displayTier = requiredTier || feature.tier || getRequiredPlan(featureKey) || "Pro Plan";

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-surface border border-theme rounded-2xl p-6 sm:p-8 text-center shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
        {/* Lock Icon */}
        <div className="mx-auto w-12 h-12 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-secondary mb-5">
          <Lock size={20} strokeWidth={1.5} className="text-primary" />
        </div>

        {/* Plan Restriction Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-surface-raised text-secondary border border-theme mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span>Requires {displayTier}</span>
        </div>

        {/* Title & Description */}
        <h2 className="text-xl font-medium text-theme mb-2">{displayTitle}</h2>
        <p className="text-sm text-secondary leading-relaxed mb-6 max-w-md mx-auto">
          {displayDesc}
        </p>

        {/* Current vs Required Plan Comparison Box */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-theme border border-theme rounded-xl text-left mb-6">
          <div className="p-3 rounded-lg bg-surface border border-theme">
            <span className="text-xs text-muted block">Current plan</span>
            <span className="text-sm font-medium text-theme truncate block mt-0.5">{planName}</span>
            <span className="text-xs text-red-600 font-medium block mt-1">Locked</span>
          </div>

          <div className="p-3 rounded-lg bg-surface border border-[var(--color-primary)]/40">
            <span className="text-xs text-primary block">Available in</span>
            <span className="text-sm font-medium text-theme truncate block mt-0.5">{displayTier}</span>
            <span className="text-xs text-[#16a34a] font-medium flex items-center gap-1 mt-1">
              <CheckCircle2 size={12} strokeWidth={1.5} /> Ready to activate
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button
            variant="secondary"
            className="w-full sm:flex-1"
            onClick={() => navigate("/")}
          >
            Back to dashboard
          </Button>

          <Button
            className="w-full sm:flex-1"
            onClick={() => navigate("/subscription")}
          >
            <span>Upgrade to {displayTier}</span>
            <ArrowRight size={15} strokeWidth={1.5} />
          </Button>
        </div>

        <p className="text-xs text-muted mt-5">
          View all tiers on{" "}
          <button
            onClick={() => navigate("/subscription")}
            className="text-primary hover:underline font-medium cursor-pointer"
          >
            Subscription & Plans
          </button>
        </p>
      </div>
    </div>
  );
}
