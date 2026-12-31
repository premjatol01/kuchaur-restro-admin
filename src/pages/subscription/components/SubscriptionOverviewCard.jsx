import { Crown, RefreshCw, Clock, ArrowRightLeft, MessageSquare, Layers } from "lucide-react";
import Button from "../../../components/ui/Button";
import { formatDate } from "../utils/dateUtils";

const BADGES = {
  amber: "bg-amber-500/10 text-[#c27803]",
  red: "bg-red-500/10 text-[#dc2626]",
  green: "bg-emerald-500/10 text-[#16a34a]",
};

const dayText = (n) => `${n} ${n === 1 ? "day" : "days"}`;

function badgeFor(subscription, hasPendingPayment) {
  const { status, daysRemaining, cancelAtEnd, endDate, scheduled } = subscription;
  if (hasPendingPayment) return ["amber", "Checking payment"];
  if (status === "grace") return ["amber", "Ended, renew soon"];
  if (status === "expired") return ["red", "Ended"];
  if (status === "cancelled") return ["red", "Cancelled"];
  if (status === "scheduled") return ["amber", `Starts ${formatDate(subscription.startDate)}`];
  if (cancelAtEnd && !scheduled) return ["amber", `Stops on ${formatDate(endDate)}`];
  if (status === "expiring") return ["amber", `${dayText(daysRemaining)} left`];
  return ["green", "Active"];
}

export default function SubscriptionOverviewCard({ subscription, hasPendingPayment, onRenew, onChangePlan, onRaiseTicket }) {
  if (!subscription || subscription.status === "none") return null;

  const planName = subscription.packageName || "Your plan";
  const amount = Number(subscription.price) || 0;
  const isTrial = Boolean(subscription.isTrial);
  const durationDisplay = subscription.durationDisplay || (subscription.duration ? `${subscription.duration} days` : "");
  const maxTables = subscription.maxTables;
  const daysRemaining = subscription.daysRemaining ?? 0;
  const isExpired = ["expired", "cancelled", "grace"].includes(subscription.status);
  const isExpiring = subscription.status === "expiring";
  const [tone, badge] = badgeFor(subscription, hasPendingPayment);
  // A trial, a cancelled plan and a booked change all continue by choosing a plan
  const renewable = !isTrial && !subscription.scheduled && subscription.status !== "scheduled";

  // Progress percentage calculation
  let progressPercent = 0;
  if (subscription.startDate && subscription.endDate) {
    const start = new Date(subscription.startDate).getTime();
    const end = new Date(subscription.endDate).getTime();
    const total = end - start;
    if (total > 0 && !isExpired) {
      const left = daysRemaining * 24 * 60 * 60 * 1000;
      progressPercent = Math.min(100, Math.max(0, Math.round(((total - left) / total) * 100)));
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
            <span className="text-xs font-medium text-secondary">Current plan</span>
            <div className="flex items-center gap-2.5 flex-wrap mt-0.5">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-theme truncate">{planName}</h2>
              <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-md font-medium ${BADGES[tone]}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {badge}
              </span>
            </div>
            <p className="text-xs text-secondary mt-1 font-mono-tabular">
              {isTrial ? "Free" : `₹${amount.toLocaleString("en-IN")}`}
              {durationDisplay && ` for ${durationDisplay}`}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <Button variant="secondary" size="sm" onClick={onRaiseTicket} title="Send note or get update" className="w-full sm:w-auto whitespace-nowrap">
            <MessageSquare size={14} className="shrink-0" />
            <span>Raise ticket</span>
          </Button>
          {renewable && (
            <Button variant="secondary" size="sm" onClick={onChangePlan} className="w-full sm:w-auto whitespace-nowrap">
              <ArrowRightLeft size={14} className="shrink-0" />
              <span>Change plan</span>
            </Button>
          )}
          <Button
            size="sm"
            onClick={renewable ? onRenew : onChangePlan}
            disabled={hasPendingPayment}
            className={`${renewable ? "col-span-2 sm:col-span-1" : ""} w-full sm:w-auto whitespace-nowrap`}
          >
            {hasPendingPayment ? <Clock size={14} className="shrink-0" /> : renewable ? <RefreshCw size={14} className="shrink-0" /> : <ArrowRightLeft size={14} className="shrink-0" />}
            <span>{hasPendingPayment ? "Checking payment" : renewable ? "Renew plan" : "View plans"}</span>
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
            <p className="text-xs text-secondary mb-1">End date</p>
            <p className="text-sm font-medium font-mono-tabular text-theme">{formatDate(subscription.endDate)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Days remaining</p>
            <p className={`text-sm font-medium font-mono-tabular ${isExpired ? "text-[#dc2626]" : isExpiring ? "text-[#c27803]" : "text-[#16a34a]"}`}>
              {isExpired ? "0 days" : dayText(daysRemaining)}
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
