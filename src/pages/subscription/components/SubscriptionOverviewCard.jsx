import { Crown, RefreshCw, Clock, ArrowRightLeft, MessageSquare, Layers } from "lucide-react";
import Button from "../../../components/ui/Button";

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function SubscriptionOverviewCard({
  subscription,
  trialEligibility,
  hasPendingPayment,
  pendingPayment,
  onRenew,
  onChangePlan,
  onRaiseTicket,
}) {
  if (!subscription) return null;

  const planName = subscription.packageName || subscription.planName || "Standard";
  const amount = subscription.price || subscription.amount || 0;
  const isCurrentFreeTrial = planName.toLowerCase().includes("trial") || Number(amount) === 0;
  const durationDisplay = subscription.durationDisplay || (subscription.duration ? `${subscription.duration} Days` : "30 Days");
  const maxTables = subscription.maxTables || (planName.toLowerCase().includes("standard") ? 50 : 15);
  const daysRemaining = subscription.daysRemaining ?? 0;
  const isInGraceWindow = Boolean(subscription.isInGraceWindow || subscription.status === "grace");
  const graceHoursRemaining = subscription.graceHoursRemaining || 0;
  const isExpired = !isInGraceWindow && (subscription.status === "expired" || subscription.isExpired);
  const isExpiring = !isInGraceWindow && !isExpired && (subscription.status === "expiring" || subscription.isExpiring);

  // Progress percentage calculation
  let progressPercent = 0;
  if (subscription.startDate && subscription.endDate) {
    const start = new Date(subscription.startDate).getTime();
    const end = new Date(subscription.endDate).getTime();
    const now = Date.now();
    const total = end - start;
    if (total > 0) {
      const elapsed = now - start;
      progressPercent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
    }
  }

  return (
    <div className="bg-surface rounded-2xl border border-theme overflow-hidden divide-y divide-theme-faded">
      {/* Header: Plan Name, Price, and Action Buttons */}
      <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-surface-raised text-primary flex items-center justify-center shrink-0">
            <Crown size={20} strokeWidth={1.5} className="text-primary" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-medium text-secondary">Current subscription</span>
            <div className="flex items-center gap-2.5 flex-wrap mt-0.5">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-theme truncate">{planName} Plan</h2>
              {/* Status Badge */}
              {isInGraceWindow ? (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium bg-amber-500/15 text-[#c27803]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                  Grace active ({graceHoursRemaining}h left)
                </span>
              ) : hasPendingPayment ? (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium bg-amber-500/10 text-[#c27803]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                  Verification pending
                </span>
              ) : isExpired ? (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium bg-red-500/10 text-[#dc2626]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626]" />
                  Plan expired
                </span>
              ) : isExpiring ? (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium bg-amber-500/10 text-[#c27803]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c27803]" />
                  Expiring soon ({daysRemaining} days left)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium bg-emerald-500/10 text-[#16a34a]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                  Active plan
                </span>
              )}
            </div>
            <p className="text-xs text-secondary mt-1 font-mono-tabular">
              ₹{Number(amount).toLocaleString("en-IN")} · {durationDisplay} · Max {maxTables} tables
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <Button variant="secondary" size="sm" onClick={onRaiseTicket} title="Send note or get update" className="w-full sm:w-auto whitespace-nowrap">
            <MessageSquare size={14} className="shrink-0" />
            <span>Raise ticket</span>
          </Button>
          {!isCurrentFreeTrial && (
            <Button variant="secondary" size="sm" onClick={onChangePlan} title="Choose another package" className="w-full sm:w-auto whitespace-nowrap">
              <ArrowRightLeft size={14} className="shrink-0" />
              <span>Change plan</span>
            </Button>
          )}
          <Button
            size="sm"
            onClick={isCurrentFreeTrial ? onChangePlan : onRenew}
            disabled={hasPendingPayment}
            className={`${isCurrentFreeTrial ? "" : "col-span-2 sm:col-span-1"} w-full sm:w-auto whitespace-nowrap`}
            title={
              hasPendingPayment
                ? "Verification in progress"
                : isCurrentFreeTrial
                ? "Choose a paid subscription plan"
                : "Renew current plan"
            }
          >
            {hasPendingPayment ? <Clock size={14} className="shrink-0" /> : isCurrentFreeTrial ? <ArrowRightLeft size={14} className="shrink-0" /> : <RefreshCw size={14} className="shrink-0" />}
            <span>{hasPendingPayment ? "Verification pending" : isCurrentFreeTrial ? "Upgrade plan" : "Renew plan"}</span>
          </Button>
        </div>
      </div>

      {/* Validity & Progress Section */}
      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-secondary mb-1">Start date</p>
            <p className="text-sm font-medium font-mono-tabular text-theme">{formatDate(subscription.startDate)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Expiration date</p>
            <p className="text-sm font-medium font-mono-tabular text-theme">{formatDate(subscription.endDate)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Days remaining</p>
            <p className={`text-sm font-medium font-mono-tabular ${isExpired ? "text-[#dc2626]" : isExpiring ? "text-[#c27803]" : "text-[#16a34a]"}`}>
              {isExpired ? "0 days (expired)" : `${daysRemaining} days`}
            </p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Table capacity</p>
            <p className="text-sm font-medium font-mono-tabular text-theme flex items-center gap-1.5">
              <Layers size={14} strokeWidth={1.5} className="text-primary shrink-0" /> Up to {maxTables} tables
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex justify-between text-xs text-secondary mb-1.5 font-medium font-mono-tabular">
            <span>Period usage</span>
            <span>{isExpired ? "100% (ended)" : `${progressPercent}% used`}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-surface-raised overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isExpired ? "bg-[#dc2626]" : isExpiring ? "bg-[#c27803]" : "bg-primary"
              }`}
              style={{ width: `${isExpired ? 100 : progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
