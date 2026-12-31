import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarClock, Check, CreditCard } from "lucide-react";
import { differenceInCalendarDays, format } from "date-fns";
import { useProfileStore } from "../../../store/profileStore";

const STATUS = {
  active: { label: "Active", badge: "bg-green-100 text-green-700", dot: "bg-green-500" },
  expiring: { label: "Ends soon", badge: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  grace: { label: "Ended, renew soon", badge: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  scheduled: { label: "Not started yet", badge: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  trial: { label: "Trial", badge: "bg-blue-100 text-blue-700", dot: "bg-blue-500" },
  expired: { label: "Ended", badge: "bg-red-100 text-red-700", dot: "bg-red-500" },
  pending: { label: "Pending Verification", badge: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  cancelled: { label: "Cancelled", badge: "bg-gray-100 text-gray-500", dot: "bg-gray-400" },
};

const USAGE_LABELS = { tables: "Tables", menuItems: "Menu items", staff: "Staff accounts" };

const formatDate = (value) => (value ? format(new Date(value), "dd MMM yyyy") : "—");

const formatPrice = (price, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(price);

function Detail({ label, children }) {
  return (
    <div>
      <p className="text-xs text-secondary">{label}</p>
      <div className="text-sm font-medium text-theme">{children}</div>
    </div>
  );
}

function SkeletonLoader() {
  return (
    <div className="animate-pulse bg-surface rounded-xl border border-theme p-6 space-y-3">
      <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />)}
      </div>
    </div>
  );
}

export default function SubscriptionSection() {
  const { subscription: sub, fetchSubscription, subscriptionLoading } = useProfileStore();

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  if (subscriptionLoading && !sub) return <SkeletonLoader />;

  if (!sub) {
    return (
      <div className="p-6 sm:p-8 text-center bg-surface rounded-2xl border border-theme space-y-4">
        <CreditCard size={36} className="mx-auto text-secondary opacity-60" />
        <div>
          <h3 className="text-base font-semibold text-theme">No Active Subscription</h3>
          <p className="text-xs text-secondary mt-1">
            Your restaurant does not currently have an active plan. Browse our packages to get started.
          </p>
        </div>
        <Link
          to="/subscription"
          className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
        >
          <span>View Packages</span>
          <ArrowUpRight size={15} />
        </Link>
      </div>
    );
  }

  const status = STATUS[sub.status] || STATUS.active;
  const daysLeft = sub.renewalDate ? differenceInCalendarDays(new Date(sub.renewalDate), new Date()) : null;
  const usage = Object.entries(sub.usage || {}).filter(([, v]) => v && typeof v.limit === "number");

  const renewalNote =
    daysLeft === null ? null
    : daysLeft < 0 ? "Ended"
    : daysLeft === 0 ? "Today"
    : `In ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      <div className="space-y-5">
        <div className="pb-3 border-b border-theme-faded">
          <h3 className="text-base font-medium text-theme">Current Plan</h3>
          <p className="text-xs text-secondary mt-1">Your restaurant's active subscription and billing details.</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-surface-raised flex items-center justify-center flex-shrink-0">
              <CreditCard size={18} className="text-[var(--color-primary)]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-theme">{sub.planName}</h3>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                  {status.label}
                </span>
              </div>
              {sub.price != null && (
                <p className="text-sm text-secondary">
                  {formatPrice(sub.price, sub.currency)}{sub.billingCycle ? ` / ${sub.billingCycle === "yearly" ? "year" : sub.billingCycle === "monthly" ? "month" : sub.billingCycle}` : ""}
                </p>
              )}
            </div>
          </div>

          <Link
            to="/subscription"
            className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto h-9 px-4 text-sm font-medium rounded-lg border border-theme bg-surface text-theme hover:bg-surface-raised transition-colors shrink-0"
          >
            <span>Manage Subscription</span>
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Detail label="Started on">{formatDate(sub.startDate)}</Detail>
          <Detail label={["expired", "cancelled", "grace"].includes(sub.status) ? "Ended on" : "Ends on"}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock size={14} className="text-secondary" />
              {formatDate(sub.renewalDate)}
            </span>
            {renewalNote && <span className="block text-xs font-normal text-secondary">{renewalNote}</span>}
          </Detail>
          {sub.billingCycle && <Detail label="Billing cycle"><span className="capitalize">{sub.billingCycle}</span></Detail>}
        </div>
      </div>

      {usage.length > 0 && (
        <div className="pt-6 border-t border-theme-faded space-y-4">
          <div className="pb-3 border-b border-theme-faded">
            <h3 className="text-base font-medium text-theme">Plan Usage</h3>
            <p className="text-xs text-secondary mt-1">How much of your plan limits you're using.</p>
          </div>
          <div className="space-y-4">
            {usage.map(([key, { used, limit }]) => {
              const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
              return (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-theme">{USAGE_LABELS[key] || key}</span>
                    <span className="text-xs font-mono-tabular text-secondary">{used} of {limit}</span>
                  </div>
                  <div className="w-full bg-surface-raised rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${pct >= 90 ? "bg-red-400" : "bg-[var(--color-primary)]"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sub.features?.length > 0 && (
        <div className="pt-6 border-t border-theme-faded space-y-4">
          <div className="pb-3 border-b border-theme-faded">
            <h3 className="text-base font-medium text-theme">Included in Your Plan</h3>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sub.features.map((feature) => (
              <li key={feature} className="flex items-center gap-2 text-sm text-theme">
                <Check size={15} className="text-green-500 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
