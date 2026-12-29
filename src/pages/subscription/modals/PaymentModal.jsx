import { useState, useEffect } from "react";
import { Upload, X, Copy, Check, AlertCircle, Gift } from "lucide-react";
import { toast } from "sonner";
import { useSubscriptionStore } from "../../../store/subscriptionStore";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { getImageUrl } from "../../../utils/getImageUrl";
import { DUMMY_PAYMENT_QR } from "../data/paymentQr";

export default function PaymentModal({ isOpen, onClose, targetPackage, selectedPricing, requestType = "renew" }) {
  const { paymentConfig, submitPayment, submitting } = useSubscriptionStore();

  const [screenshotFile, setScreenshotFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [transactionRef, setTransactionRef] = useState("");
  const [userNote, setUserNote] = useState("");
  const [touched, setTouched] = useState({ ref: false, note: false });
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setScreenshotFile(null);
      setPreviewUrl(null);
      setTransactionRef("");
      setUserNote("");
      setTouched({ ref: false, note: false });
      setFileError("");
      setCopied(false);
    }
  }, [isOpen]);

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

  if (!targetPackage) return null;

  const packageName = targetPackage.name;
  const packageId = targetPackage._id || targetPackage.id;
  const price = selectedPricing?.price ?? targetPackage.price ?? 0;
  const duration = selectedPricing?.duration ?? targetPackage.duration ?? "30_days";
  const durationDays = selectedPricing?.durationDays ?? targetPackage.durationDays ?? 30;
  const durationDisplay = selectedPricing?.durationDisplay ?? targetPackage.durationDisplay ?? `${durationDays} Days`;
  const isTrial = Number(price) === 0 || packageName.toLowerCase().includes("trial");

  const upiId = paymentConfig?.paymentUpiId || "kuchaur@upi";
  const accountName = paymentConfig?.paymentAccountName || "KuchAur Technologies";
  const bankDetails = paymentConfig?.paymentBankDetails || "";
  const instructions = paymentConfig?.paymentInstructions || "Scan the QR code using any UPI app (GPay, PhonePe, Paytm), pay the amount, and upload the screenshot.";
  const qrImage = paymentConfig?.paymentQrUrl ? getImageUrl(paymentConfig.paymentQrUrl) : DUMMY_PAYMENT_QR;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    toast.success("UPI ID copied to clipboard!");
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ ref: true, note: true });
    if (!isTrial && !screenshotFile) {
      setFileError("Please upload your payment screenshot.");
      return;
    }
    const errs = validateFields();
    const firstErr = errs.ref || errs.note;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    try {
      const formData = new FormData();
      if (screenshotFile) {
        formData.append("screenshot", screenshotFile);
      }
      formData.append("packageId", packageId);
      formData.append("packageName", packageName);
      formData.append("duration", duration);
      formData.append("durationDays", durationDays);
      formData.append("durationDisplay", durationDisplay);
      formData.append("amount", price);
      formData.append("transactionRef", transactionRef.trim());
      formData.append("userNote", userNote.trim());
      formData.append("requestType", requestType);

      const res = await submitPayment(formData);
      if (isTrial) {
        toast.success(res?.message || "1-Month Free Trial activated successfully!");
      } else {
        toast.success("Payment submitted! Super admin will verify your screenshot and confirm your subscription.");
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to submit request");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isTrial ? "Activate 1-Month Free Trial" : requestType === "renew" ? "Renew Subscription Plan" : `Buy ${packageName} Plan`} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Package & Amount Summary */}
        <div className="pb-4 border-b border-theme-faded flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-xs font-medium text-primary">Selected package</span>
            <h3 className="text-lg font-semibold text-theme">{packageName}</h3>
            <p className="text-xs text-secondary mt-0.5">Billing duration: <strong className="font-medium text-theme">{durationDisplay}</strong></p>
          </div>
          <div className="sm:text-right">
            <span className="text-xs text-secondary block">Payable amount</span>
            <div className="text-xl font-semibold font-mono-tabular text-theme">
              {isTrial ? (
                <span className="text-[#16a34a]">₹0 · Free</span>
              ) : (
                `₹${Number(price).toLocaleString("en-IN")}`
              )}
            </div>
          </div>
        </div>

        {/* If Free Trial: Show Instant Free Activation Summary */}
        {isTrial ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-[#16a34a] flex items-center justify-center shrink-0">
                <Gift size={18} strokeWidth={1.75} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-medium text-theme">Full Access Included for 30 Days</h4>
                <p className="text-xs text-secondary leading-relaxed">
                  Start your 30 days free trial with zero payment and no credit card required. You get up to 15 tables capacity, digital QR ordering, table games, waiter calling, and marketing features immediately.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-theme-faded">
              <Input
                label="Optional Note / Remarks"
                maxLength={500}
                showCount
                placeholder="e.g., Excited to try KuchAur for our cafe!"
                value={userNote}
                onChange={(e) => {
                  setTouched((prev) => ({ ...prev, note: true }));
                  setUserNote(e.target.value.slice(0, 500));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, note: true }))}
                error={noteError}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Step 1: Scan QR Code & Pay */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-medium shrink-0">1</span>
                <h4 className="text-sm font-medium text-theme">Scan QR Code & Pay</h4>
              </div>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                {/* QR Code Container */}
                <div className="p-2 bg-white border border-theme rounded-xl shrink-0 flex flex-col items-center">
                  <img
                    src={qrImage}
                    alt="Payment QR Code"
                    className="w-36 h-36 object-contain rounded"
                  />
                  <span className="text-[10px] text-gray-500 font-medium mt-1">GPay / PhonePe / Paytm</span>
                </div>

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
                    <p><strong className="text-theme font-medium">Account Name:</strong> {accountName}</p>
                    {bankDetails && <p><strong className="text-theme font-medium">Bank Details:</strong> {bankDetails}</p>}
                    <p className="text-[11px] leading-relaxed">{instructions}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Upload Screenshot & Enter Reference */}
            <div className="pt-4 border-t border-theme-faded space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-medium shrink-0">2</span>
                <h4 className="text-sm font-medium text-theme">Upload Payment Proof & Reference</h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Transaction ID / UTR Number"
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
                  label="Optional Note"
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
                  Payment Screenshot <span className="text-red-500">*</span>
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
                Uploading your payment screenshot immediately keeps your outlet active under a{" "}
                <strong className="text-theme font-medium">72-hour verification grace window</strong> while Super Admin verifies your transaction.
              </p>
            </div>
          </>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-3 border-t border-theme-faded">
          <Button type="button" variant="secondary" className="w-full sm:flex-1 whitespace-nowrap" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:flex-1 whitespace-nowrap" loading={submitting} disabled={submitting || (!isTrial && !screenshotFile)}>
            {isTrial ? "Activate Free Trial" : "Submit Payment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
