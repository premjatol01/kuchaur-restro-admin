import { useState, useEffect } from "react";
import { Upload, X, Copy, Check, AlertCircle, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { useSubscriptionStore } from "../../../store/subscriptionStore";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { getImageUrl } from "../../../utils/getImageUrl";
import { subscriptionApi } from "../../../api/subscription.api";
import { formatDate } from "../utils/dateUtils";
import { formatCurrency } from "../utils/subscriptionUtils";

const errorText = (err, fallback) => err.response?.data?.message || fallback;

/** Pays for a plan (`pkg` and `tier`) or for an open `invoice`. Prices always come from the server. */
export default function PaymentModal({ pkg, tier, invoice, onClose }) {
  const { paymentConfig, onlinePayment, submitPayment, payOnline, submitting } = useSubscriptionStore();
  const packageId = pkg?._id;
  const duration = tier?.durationDays;

  const [method, setMethod] = useState(onlinePayment ? "online" : "upi");
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [userNote, setUserNote] = useState("");
  const [touched, setTouched] = useState({ ref: false, note: false });
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    if (!packageId) return undefined;
    let current = true;
    subscriptionApi
      .getQuote({ packageId, duration })
      .then((res) => current && setQuote(res.data))
      .catch((err) => current && setQuoteError(errorText(err, "Couldn't get the price. Please try again.")));
    return () => {
      current = false;
    };
  }, [packageId, duration]);

  const validateFields = () => {
    const errs = {};
    const trimmedRef = transactionRef.trim();
    if (transactionRef.length > 0 && trimmedRef.length === 0) {
      errs.ref = "Transaction reference cannot contain only spaces.";
    } else if (trimmedRef && trimmedRef.length < 3) {
      errs.ref = "Transaction reference must be at least 3 characters.";
    } else if (trimmedRef && !/^[A-Za-z0-9\-_/.@#:\s]+$/.test(trimmedRef)) {
      errs.ref = "Use only letters, numbers, spaces, and - _ / . @ # :";
    } else if (transactionRef.length > 100) {
      errs.ref = "Cannot exceed 100 characters.";
    }

    if (userNote.length > 0 && userNote.trim().length === 0) {
      errs.note = "Note cannot contain only spaces.";
    } else if (userNote.length > 500) {
      errs.note = "Note cannot exceed 500 characters.";
    }
    return errs;
  };

  const liveErrors = validateFields();
  const refError = touched.ref || transactionRef.length > 0 ? liveErrors.ref : "";
  const noteError = touched.note || userNote.length > 0 ? liveErrors.note : "";

  const total = invoice ? invoice.total : quote?.total;
  const ready = invoice ? true : Boolean(quote);
  const isFree = ready && total === 0;
  const paying = submitting || leaving;

  const upiId = paymentConfig?.paymentUpiId;
  const accountName = paymentConfig?.paymentAccountName;
  const bankDetails = paymentConfig?.paymentBankDetails;
  const instructions = paymentConfig?.paymentInstructions;
  const qrImage = paymentConfig?.paymentQrUrl ? getImageUrl(paymentConfig.paymentQrUrl) : null;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    toast.success("UPI ID copied");
    setTimeout(() => setCopied(false), 2500);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFileError("Only image files (JPG, PNG, WebP) are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError("Screenshot size must be under 5 MB.");
      return;
    }

    setFileError("");
    setScreenshotFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setFileError("Only image files are allowed.");
        return;
      }
      setFileError("");
      setScreenshotFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handlePayOnline = async () => {
    try {
      const res = await payOnline({ invoiceId: invoice?._id, packageId, duration });
      if (res.activated) {
        toast.success(res.message || "Your plan is active");
        onClose();
        return;
      }
      setLeaving(true);
      window.location.assign(res.url);
    } catch (err) {
      toast.error(errorText(err, "Couldn't open the payment page. Please try again."));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isFree || method === "online") {
      await handlePayOnline();
      return;
    }
    setTouched({ ref: true, note: true });
    if (!screenshotFile) {
      setFileError("Please upload your payment screenshot.");
      return;
    }
    const errs = validateFields();
    if (errs.ref || errs.note) return;

    const formData = new FormData();
    formData.append("screenshot", screenshotFile);
    if (invoice) {
      formData.append("invoiceId", invoice._id);
    } else {
      formData.append("packageId", packageId);
      formData.append("duration", duration);
    }
    formData.append("transactionRef", transactionRef.trim());
    formData.append("userNote", userNote.trim());
    try {
      const res = await submitPayment(formData);
      toast.success(res?.message || "Screenshot sent. We will check your payment.");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't send your payment. Please try again."));
    }
  };

  const lines = invoice
    ? invoice.lines.map((l) => [l.label, l.amount])
    : quote
    ? [
        [`${quote.packageName}, ${quote.durationDisplay}`, quote.price],
        ...(quote.credit > 0 ? [["Credit for unused days", -quote.credit]] : []),
      ]
    : [];
  if (invoice?.discount > 0) lines.push(["Discount", -invoice.discount]);
  const tax = invoice ? invoice.tax : quote?.tax;
  if (tax > 0) lines.push([`GST ${invoice ? invoice.taxRate : quote.gstRate}%`, tax]);

  const title = invoice ? `Pay invoice ${invoice.number}` : quote?.kind === "renew" ? `Renew ${pkg.name}` : `Get ${pkg.name}`;
  const submitLabel = isFree
    ? quote?.isTrial ? "Start free trial" : "Activate plan"
    : method === "online" ? "Continue to payment" : "Send screenshot";

  return (
    <Modal isOpen onClose={onClose} title={title} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {quoteError ? (
          <p role="alert" className="text-sm text-red-600 flex items-start gap-2">
            <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" /> {quoteError}
          </p>
        ) : !ready ? (
          <div className="space-y-3 animate-pulse" aria-label="Loading price">
            <div className="h-4 w-2/3 rounded bg-surface-raised" />
            <div className="h-6 w-1/3 rounded bg-surface-raised" />
          </div>
        ) : (
          <div className="space-y-2">
            {lines.map(([label, amount], i) => (
              <div key={i} className="flex justify-between gap-4 text-sm text-secondary">
                <span>{label}</span>
                <span className="font-mono-tabular shrink-0">
                  {amount < 0 ? "-" : ""}
                  {formatCurrency(Math.abs(amount))}
                </span>
              </div>
            ))}
            <div className="flex justify-between gap-4 pt-2 border-t border-theme-faded text-base font-medium text-theme">
              <span>Total</span>
              <span className="font-mono-tabular">{formatCurrency(total)}</span>
            </div>
            {quote && (
              <p className="text-xs text-secondary">
                Runs from {formatDate(quote.startsAt)} to {formatDate(quote.endsAt)}
              </p>
            )}
          </div>
        )}

        {ready && !isFree && onlinePayment && (
          <div role="radiogroup" aria-label="How to pay" className="flex gap-2">
            {[
              ["online", "Pay online"],
              ["upi", "UPI screenshot"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={method === id}
                onClick={() => setMethod(id)}
                className={`h-11 flex-1 px-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                  method === id
                    ? "border-[var(--color-primary)] text-theme bg-surface-raised"
                    : "border-theme text-secondary hover:text-theme"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {ready && !isFree && method === "online" && (
          <p className="text-sm text-secondary">
            Pay by UPI, card or net banking on Razorpay. Your plan updates as soon as the payment goes through.
          </p>
        )}

        {ready && !isFree && method === "upi" && (
          <>
            {/* Step 1: Pay by UPI */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-medium shrink-0">1</span>
                <h4 className="text-sm font-medium text-theme">Pay by UPI</h4>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                {/* QR Code Container */}
                {qrImage && (
                <div className="p-2 bg-white border border-theme rounded-xl shrink-0 flex flex-col items-center">
                  <img
                    src={qrImage}
                    alt="Payment QR Code"
                    className="w-36 h-36 object-contain rounded"
                  />
                  <span className="text-[10px] text-gray-500 font-medium mt-1">GPay / PhonePe / Paytm</span>
                </div>
                )}

                {/* UPI & Bank Details */}
                <div className="flex-1 space-y-2.5 w-full min-w-0">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-raised">
                    <div className="min-w-0">
                      <span className="text-[11px] text-secondary block">UPI ID</span>
                      <span className="text-sm font-mono font-medium text-theme select-all truncate block">{upiId}</span>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyUpi}
                      className="shrink-0 whitespace-nowrap"
                    >
                      {copied ? <Check size={12} className="text-[#16a34a]" /> : <Copy size={12} />}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </Button>
                  </div>

                  <div className="text-xs space-y-1 text-secondary">
                    {accountName && <p><strong className="text-theme font-medium">Account name:</strong> {accountName}</p>}
                    {bankDetails && <p><strong className="text-theme font-medium">Bank details:</strong> {bankDetails}</p>}
                    <p className="text-[11px] leading-relaxed">{instructions}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Upload Screenshot & Enter Reference */}
            <div className="pt-4 border-t border-theme-faded space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-medium shrink-0">2</span>
                <h4 className="text-sm font-medium text-theme">Send the screenshot</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="UTR or transaction ID"
                  maxLength={100}
                  showCount
                  placeholder="e.g., 402198765432"
                  value={transactionRef}
                  onChange={(e) => {
                    setTouched((prev) => ({ ...prev, ref: true }));
                    setTransactionRef(e.target.value.slice(0, 100));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, ref: true }))}
                  hint="12-digit UTR from your UPI payment app"
                  error={refError}
                />
                <Input
                  label="Note (optional)"
                  maxLength={500}
                  showCount
                  placeholder="e.g., Paid via HDFC account"
                  value={userNote}
                  onChange={(e) => {
                    setTouched((prev) => ({ ...prev, note: true }));
                    setUserNote(e.target.value.slice(0, 500));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, note: true }))}
                  error={noteError}
                />
              </div>

              {/* Screenshot Uploader */}
              <div>
                <label className="text-xs font-medium text-theme block mb-1">
                  Payment screenshot <span className="text-red-500">*</span>
                </label>

                {!previewUrl ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    className="border border-dashed border-theme rounded-xl p-5 text-center hover:border-primary/60 transition-colors cursor-pointer"
                    onClick={() => document.getElementById("payment-ss-input")?.click()}
                  >
                    <Upload size={24} className="mx-auto text-secondary mb-2" />
                    <p className="text-xs font-medium text-theme">Tap to upload or drag & drop payment screenshot</p>
                    <p className="text-[11px] text-secondary mt-1">PNG, JPG, WebP up to 5 MB</p>
                    <input
                      id="payment-ss-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </div>
                ) : (
                  <div className="relative border border-theme rounded-xl p-3 bg-surface-raised flex items-center gap-3">
                    <img
                      src={previewUrl}
                      alt="Payment screenshot preview"
                      className="w-14 h-14 object-cover rounded-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-theme truncate">{screenshotFile?.name}</p>
                      <p className="text-[11px] text-secondary">
                        {screenshotFile?.size ? `${(screenshotFile.size / 1024).toFixed(1)} KB` : "Uploaded screenshot"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScreenshotFile(null);
                        setPreviewUrl(null);
                      }}
                      className="p-1.5 text-secondary hover:text-red-500 rounded-lg hover:bg-red-500/10 transition-colors"
                      title="Remove screenshot"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {fileError && <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><AlertCircle size={12} /> {fileError}</p>}
              </div>

              <p className="text-xs text-secondary leading-relaxed">
                Your service stays on for 72 hours while we check the payment.
              </p>
            </div>
          </>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-3 border-t border-theme-faded">
          <Button type="button" variant="secondary" className="w-full sm:flex-1 whitespace-nowrap" onClick={onClose} disabled={paying}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="w-full sm:flex-1 whitespace-nowrap"
            loading={paying}
            disabled={paying || !ready || Boolean(quoteError)}
          >
            {submitLabel}
            {ready && !isFree && method === "online" && <ArrowUpRight size={15} strokeWidth={1.5} />}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
