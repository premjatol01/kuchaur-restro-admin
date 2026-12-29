import { useEffect, useState } from "react";
import { AlertTriangle, Clock, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useSubscriptionStore } from "../../store/subscriptionStore";
import SubscriptionSkeleton from "./components/SubscriptionSkeleton";
import SubscriptionOverviewCard from "./components/SubscriptionOverviewCard";
import AvailablePlansSection from "./components/AvailablePlansSection";
import PlanHistoryAndTickets from "./components/PlanHistoryAndTickets";
import StateMessage from "./components/StateMessage";
import PaymentModal from "./modals/PaymentModal";
import TicketModal from "./modals/TicketModal";
import ScreenshotPreviewModal from "./modals/ScreenshotPreviewModal";

export default function SubscriptionPage() {
  const store = useSubscriptionStore();
  const {
    subscription,
    trialEligibility,
    packages,
    durations,
    hasPendingPayment,
    pendingPayment,
    latestRejectedRequest,
    history,
    tickets,
    status,
    error,
    loadSubscription,
  } = store;

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedPackageData, setSelectedPackageData] = useState(null); // { pkg, pricingTier, requestType }
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [previewRequest, setPreviewRequest] = useState(null);

  const load = async (force = false) => {
    const ok = await loadSubscription(force);
    if (!ok && force && useSubscriptionStore.getState().status === "error") {
      toast.error("Couldn't load your subscription. Please try again.");
    }
  };

  useEffect(() => {
    load(false);
  }, []);

  const currentPkgLower = (subscription?.packageName || subscription?.planName || "").toLowerCase();
  const isCurrentFreeTrial = currentPkgLower.includes("trial") || Number(subscription?.price) === 0;
  const isTrialEligible = trialEligibility ? Boolean(trialEligibility.isEligible) : false;

  // Quick handler to renew current plan
  const handleRenewCurrent = () => {
    if (hasPendingPayment) {
      toast.error("A payment verification request is already pending super admin review.");
      return;
    }
    if (isCurrentFreeTrial) {
      toast.info("The 1-Month Free Trial is a one-time offer and cannot be renewed. Please choose a paid plan to continue.");
      handleChangePlan();
      return;
    }
    const currentPkg = packages.find(
      (p) => p.name.toLowerCase() === currentPkgLower
    ) || packages.find((p) => Number(p.price) > 0) || packages[0];

    const defaultTier = currentPkg?.pricing?.[0];
    setSelectedPackageData({
      pkg: currentPkg,
      pricingTier: defaultTier || {
        duration: subscription?.duration || "3_months",
        durationDays: subscription?.duration ? Number(subscription.duration) : 90,
        durationDisplay: subscription?.durationDisplay || "3 Months (90 Days)",
        price: subscription?.price || subscription?.amount || currentPkg?.price || 1497,
      },
      requestType: "renew",
    });
    setPaymentModalOpen(true);
  };

  // Handler to buy any package from the packages section
  const handleSelectPackage = (pkg, pricingTier) => {
    if (hasPendingPayment) {
      toast.error("A payment verification request is already pending super admin review.");
      return;
    }
    const selectingTrial = Number(pkg?.price ?? 0) === 0 || (pkg?.name || "").toLowerCase().includes("trial");
    if (selectingTrial && !isTrialEligible) {
      toast.error(
        trialEligibility?.message ||
          "Your restaurant is not eligible for the 1-Month Free Trial. Please select a paid plan."
      );
      return;
    }
    const isSamePlan = currentPkgLower === pkg.name.toLowerCase();
    setSelectedPackageData({
      pkg,
      pricingTier,
      requestType: isSamePlan ? "renew" : "buy",
    });
    setPaymentModalOpen(true);
  };

  // Scroll to packages section
  const handleChangePlan = () => {
    const el = document.getElementById("available-packages-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Loading state */}
      {(status === "idle" || status === "loading") && <SubscriptionSkeleton />}

      {/* Error state */}
      {status === "error" && (
        <StateMessage
          tone="error"
          icon={AlertTriangle}
          title="Couldn't load your subscription"
          description={error || "Something went wrong while loading your subscription details."}
          actionLabel="Try Again"
          actionIcon={RefreshCw}
          onAction={() => load(true)}
        />
      )}

      {/* Ready State */}
      {status === "ready" && (
        <>
          {/* Top Alerts */}
          {subscription?.isInGraceWindow && (
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-800 dark:text-amber-300">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <Clock size={18} strokeWidth={1.5} className="shrink-0 mt-0.5 text-amber-600" />
                <div className="min-w-0">
                  <h4 className="text-sm font-medium text-theme">
                    Grace period active ({subscription.graceHoursRemaining} hours remaining)
                  </h4>
                  <p className="text-xs text-secondary mt-0.5">
                    Your subscription expired, but all restaurant operations stay active until{" "}
                    <strong className="font-medium text-theme">
                      {subscription.graceUntil
                        ? new Date(subscription.graceUntil).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "verification completes"}
                    </strong>{" "}
                    while Super Admin verifies your submitted payment screenshot.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTicketModalOpen(true)}
                className="w-full sm:w-auto text-xs font-medium px-3.5 py-2 rounded-lg bg-surface border border-theme hover:bg-surface-raised text-theme shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                Send note
              </button>
            </div>
          )}

          {hasPendingPayment && pendingPayment && !subscription?.isInGraceWindow && (
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-[#c27803]">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <Clock size={18} strokeWidth={1.5} className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h4 className="text-sm font-medium text-theme">Payment verification pending</h4>
                  <p className="text-xs text-secondary mt-0.5">
                    You submitted payment of <strong className="font-medium font-mono-tabular text-theme">₹{Number(pendingPayment.amount).toLocaleString("en-IN")}</strong> for the <strong className="font-medium text-theme">{pendingPayment.planName}</strong> plan (Ref: <span className="font-mono-tabular">{pendingPayment.transactionRef || "N/A"}</span>).
                    Super admin is reviewing your screenshot. Your plan will be confirmed shortly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTicketModalOpen(true)}
                className="w-full sm:w-auto text-xs font-medium px-3.5 py-2 rounded-lg bg-surface border border-theme hover:bg-surface-raised text-theme shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                Send note
              </button>
            </div>
          )}

          {!hasPendingPayment && latestRejectedRequest && (
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-[#dc2626]">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <XCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h4 className="text-sm font-medium text-theme">Payment screenshot rejected</h4>
                  <p className="text-xs text-secondary mt-0.5">
                    Your recent payment proof for <strong className="text-theme">{latestRejectedRequest.planName}</strong> was not approved
                    {latestRejectedRequest.reviewNote ? `: "${latestRejectedRequest.reviewNote}".` : "."} Please upload a valid payment screenshot.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRenewCurrent}
                className="w-full sm:w-auto text-xs font-medium px-3.5 py-2 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                Upload again
              </button>
            </div>
          )}

          {!hasPendingPayment && !subscription?.isInGraceWindow && subscription?.isExpired && (
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-[#dc2626]">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <XCircle size={18} strokeWidth={1.5} className="shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h4 className="text-sm font-medium text-theme">Subscription plan expired</h4>
                  <p className="text-xs text-secondary mt-0.5">
                    Your subscription period ended. Renew your plan and upload your payment screenshot to immediately start a 72-hour verification grace window.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRenewCurrent}
                className="w-full sm:w-auto text-xs font-medium px-3.5 py-2 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isCurrentFreeTrial ? "Choose paid plan" : "Renew now"}
              </button>
            </div>
          )}

          {/* Section 1: Current Plan Overview */}
          <SubscriptionOverviewCard
            subscription={subscription}
            trialEligibility={trialEligibility}
            hasPendingPayment={hasPendingPayment}
            pendingPayment={pendingPayment}
            onRenew={handleRenewCurrent}
            onChangePlan={handleChangePlan}
            onRaiseTicket={() => setTicketModalOpen(true)}
          />

          {/* Section 2: Available Packages (Buy according to new package details) */}
          <AvailablePlansSection
            packages={packages}
            durations={durations}
            currentSubscription={subscription}
            trialEligibility={trialEligibility}
            onSelectPackage={handleSelectPackage}
          />

          {/* Section 3: Payment History & Support Tickets */}
          <PlanHistoryAndTickets
            history={history}
            tickets={tickets}
            onViewScreenshot={(req) => setPreviewRequest(req)}
            onRaiseTicket={() => setTicketModalOpen(true)}
          />

          {/* Modals */}
          {selectedPackageData && (
            <PaymentModal
              isOpen={paymentModalOpen}
              onClose={() => {
                setPaymentModalOpen(false);
                setSelectedPackageData(null);
              }}
              targetPackage={selectedPackageData.pkg}
              selectedPricing={selectedPackageData.pricingTier}
              requestType={selectedPackageData.requestType}
            />
          )}

          <TicketModal
            isOpen={ticketModalOpen}
            onClose={() => setTicketModalOpen(false)}
          />

          <ScreenshotPreviewModal
            request={previewRequest}
            onClose={() => setPreviewRequest(null)}
          />
        </>
      )}
    </div>
  );
}
