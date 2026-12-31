import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarClock, Clock, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useSubscriptionStore } from "../../store/subscriptionStore";
import Button from "../../components/ui/Button";
import SubscriptionSkeleton from "./components/SubscriptionSkeleton";
import SubscriptionOverviewCard from "./components/SubscriptionOverviewCard";
import AvailablePlansSection from "./components/AvailablePlansSection";
import PlanHistoryAndTickets from "./components/PlanHistoryAndTickets";
import StateMessage from "./components/StateMessage";
import PaymentModal from "./modals/PaymentModal";
import TicketModal from "./modals/TicketModal";
import ScreenshotPreviewModal from "./modals/ScreenshotPreviewModal";
import { formatDate, formatDateTime } from "./utils/dateUtils";
import { formatCurrency } from "./utils/subscriptionUtils";

const TONES = {
  amber: "border-amber-500/30 bg-amber-500/10 text-[#c27803]",
  red: "border-red-500/30 bg-red-500/10 text-[#dc2626]",
  neutral: "border-theme bg-surface text-secondary",
};

function Notice({ tone, icon: Icon, title, children, actionLabel, onAction }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border p-4 ${TONES[tone]}`}>
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <Icon size={18} strokeWidth={1.5} className="shrink-0 mt-0.5" />
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-theme">{title}</h4>
          <p className="text-xs text-secondary mt-0.5">{children}</p>
        </div>
      </div>
      {actionLabel && (
        <Button size="sm" variant="secondary" onClick={onAction} className="w-full sm:w-auto shrink-0">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

const scrollToPlans = () =>
  document.getElementById("available-packages-section")?.scrollIntoView({ behavior: "smooth" });

export default function SubscriptionPage() {
  const {
    subscription,
    trialEligibility,
    packages,
    durations,
    hasPendingPayment,
    pendingPayment,
    latestRejectedRequest,
    history,
    invoices,
    tickets,
    status,
    error,
    loadSubscription,
    verifyInvoice,
  } = useSubscriptionStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const returnedInvoice = searchParams.get("invoice");
  const checkedInvoice = useRef(null);
  const [payFor, setPayFor] = useState(null); // { pkg, tier } or { invoice }
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [previewRequest, setPreviewRequest] = useState(null);

  const load = useCallback(
    async (force = false) => {
      const ok = await loadSubscription(force);
      if (!ok && force && useSubscriptionStore.getState().status === "error") {
        toast.error("Couldn't load your subscription. Please try again.");
      }
    },
    [loadSubscription]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  // Back from the Razorpay page: confirm the payment with the server once
  useEffect(() => {
    if (!returnedInvoice || checkedInvoice.current === returnedInvoice) return;
    checkedInvoice.current = returnedInvoice;
    verifyInvoice(returnedInvoice)
      .then((data) => {
        if (data?.status === "paid") toast.success(`Payment received for ${data.number}`);
        else toast.info("Payment not received yet. If you paid, this page updates in a few minutes.");
      })
      .catch((err) => toast.error(err.response?.data?.message || "Couldn't check your payment. Please refresh in a minute."))
      .finally(() => setSearchParams({}, { replace: true }));
  }, [returnedInvoice, verifyInvoice, setSearchParams]);

  const canPay = () => {
    if (!hasPendingPayment) return true;
    toast.error("Your last payment is still being checked. Please wait for that first.");
    return false;
  };

  const handleRenewCurrent = () => {
    if (!canPay()) return;
    const pkg = packages.find((p) => p._id === subscription?.packageId);
    if (!pkg || pkg.isTrial) {
      if (pkg?.isTrial) toast.info("The free trial can be used once. Choose a paid plan to continue.");
      scrollToPlans();
      return;
    }
    const days = Number(subscription.duration);
    setPayFor({ pkg, tier: pkg.pricing?.find((t) => Number(t.durationDays) === days) || pkg.pricing?.[0] });
  };

  const handleSelectPackage = (pkg, tier) => {
    if (canPay()) setPayFor({ pkg, tier });
  };

  const handlePayInvoice = (invoice) => {
    if (canPay()) setPayFor({ invoice });
  };

  const openTicket = () => setTicketModalOpen(true);
  const waitingForProof = subscription?.waitingForProof || hasPendingPayment;
  const dueInvoice = invoices.find((i) => i.status === "issued" && i.source !== "checkout" && i.dueAt);

  return (
    <div className="space-y-6 pb-12">
      {(status === "idle" || status === "loading") && <SubscriptionSkeleton />}

      {status === "error" && (
        <StateMessage
          tone="error"
          icon={AlertTriangle}
          title="Couldn't load your subscription"
          description={error || "Something went wrong while loading your subscription details."}
          actionLabel="Try again"
          actionIcon={RefreshCw}
          onAction={() => load(true)}
        />
      )}

      {status === "ready" && (
        <>
          {waitingForProof && (
            <Notice tone="amber" icon={Clock} title="We are checking your payment" actionLabel="Send note" onAction={openTicket}>
              {pendingPayment
                ? `${formatCurrency(pendingPayment.amount)} for ${pendingPayment.planName}${
                    pendingPayment.transactionRef ? `, reference ${pendingPayment.transactionRef}` : ""
                  }. `
                : ""}
              {subscription?.isInGraceWindow && subscription.graceUntil
                ? `Everything stays on until ${formatDateTime(subscription.graceUntil)}.`
                : "Your plan updates as soon as it is confirmed."}
            </Notice>
          )}

          {!waitingForProof && latestRejectedRequest && (
            <Notice tone="red" icon={XCircle} title="Payment screenshot not accepted" actionLabel="Pay again" onAction={handleRenewCurrent}>
              {latestRejectedRequest.reviewNote || `We could not confirm your payment for ${latestRejectedRequest.planName}.`}
            </Notice>
          )}

          {!waitingForProof && subscription?.isInGraceWindow && (
            <Notice tone="amber" icon={Clock} title="Your plan has ended" actionLabel="Renew plan" onAction={handleRenewCurrent}>
              Renew before {formatDateTime(subscription.graceUntil)} to keep everything on.
            </Notice>
          )}

          {!waitingForProof && ["expired", "cancelled"].includes(subscription?.status) && (
            <Notice
              tone="red"
              icon={XCircle}
              title={subscription.status === "cancelled" ? "Your plan was cancelled" : "Your plan has ended"}
              actionLabel="View plans"
              onAction={scrollToPlans}
            >
              Choose a plan to open your pages again.
            </Notice>
          )}

          {subscription?.scheduled && (
            <Notice tone="neutral" icon={CalendarClock} title={`${subscription.scheduled.packageName} is booked`}>
              Starts on {formatDate(subscription.scheduled.startDate)} and runs until {formatDate(subscription.scheduled.endDate)}.
            </Notice>
          )}

          {!waitingForProof && dueInvoice && (
            <Notice
              tone="neutral"
              icon={CalendarClock}
              title={`${formatCurrency(dueInvoice.total)} due by ${formatDate(dueInvoice.dueAt)}`}
              actionLabel="Pay invoice"
              onAction={() => handlePayInvoice(dueInvoice)}
            >
              Invoice {dueInvoice.number}
              {dueInvoice.order?.packageName ? ` for ${dueInvoice.order.packageName}` : ""}
            </Notice>
          )}

          <SubscriptionOverviewCard
            subscription={subscription}
            hasPendingPayment={hasPendingPayment}
            onRenew={handleRenewCurrent}
            onChangePlan={scrollToPlans}
            onRaiseTicket={openTicket}
          />

          <AvailablePlansSection
            packages={packages}
            durations={durations}
            currentSubscription={subscription}
            trialEligibility={trialEligibility}
            onSelectPackage={handleSelectPackage}
          />

          <PlanHistoryAndTickets
            invoices={invoices}
            history={history}
            tickets={tickets}
            onPayInvoice={handlePayInvoice}
            onViewScreenshot={setPreviewRequest}
            onRaiseTicket={openTicket}
          />

          {payFor && <PaymentModal {...payFor} onClose={() => setPayFor(null)} />}
          <TicketModal isOpen={ticketModalOpen} onClose={() => setTicketModalOpen(false)} />
          <ScreenshotPreviewModal request={previewRequest} onClose={() => setPreviewRequest(null)} />
        </>
      )}
    </div>
  );
}
