import { useNavigate } from "react-router-dom";
import { ArrowRight, Lock, Wrench } from "lucide-react";
import Button from "./ui/Button";
import { useAuth } from "../hooks/useAuth";
import { useSubscriptionPlan } from "../hooks/useSubscriptionPlan";

/** Shown in place of a page whose module is off. Says why, and what to do about it. */
export default function FeatureLockedScreen({ featureKey, title, description }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getModule, getRequiredPlan, isLocked } = useSubscriptionPlan();

  const module = getModule(featureKey);
  const reason = module?.reason || "plan";
  const paused = reason === "maintenance";
  const planChoice = isLocked || reason === "plan" || reason === "ended";
  const requiredPlan = planChoice && !isLocked && featureKey ? getRequiredPlan(featureKey) : "";
  const Icon = paused ? Wrench : Lock;

  const text =
    reason === "plan"
      ? description || module?.description || "This page is not included in your plan"
      : module?.message || description;

  const nextStep = !planChoice
    ? ""
    : user?.isStaff
    ? "Ask the restaurant owner to change the plan."
    : requiredPlan
    ? `Included from ${requiredPlan}.`
    : "";

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-surface border border-theme rounded-2xl p-6 sm:p-8">
        <Icon size={20} strokeWidth={1.5} className="text-primary mb-4" />
        <h2 className="text-lg font-medium text-theme">{title || module?.name || "This page is locked"}</h2>
        {text && <p className="text-sm text-secondary leading-relaxed mt-2">{text}</p>}
        {nextStep && <p className="text-sm text-theme mt-2">{nextStep}</p>}

        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          {planChoice && !user?.isStaff && (
            <Button onClick={() => navigate("/subscription")}>
              <span>View plans</span>
              <ArrowRight size={15} strokeWidth={1.5} />
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate("/")}>
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
